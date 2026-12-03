<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Enums\MomentType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\IndexLookbackRequest;
use App\Http\Responses\ApiResponse;
use App\Models\Kid;
use App\Models\Moment;
use App\Models\User;
use App\Support\FamilyTime;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

/**
 * Look-back: on this day, then and now (docs/reference/api.md section 7).
 */
class LookbackController extends Controller
{
    private const string DISPLAY_DATE = 'COALESCE(exif_date, created_at)';

    public function index(IndexLookbackRequest $request): JsonResponse
    {
        $date = Carbon::parse($request->validated('date') ?? FamilyTime::today()->toDateString());
        $user = $request->user();

        return ApiResponse::success([
            'on_this_day' => $this->onThisDay($user, $date),
            'then_and_now' => $this->thenAndNow($user),
        ]);
    }

    /**
     * Photo, video and story moments of the same month and day in earlier years, newest year first.
     */
    private function onThisDay(User $user, Carbon $date): array
    {
        $monthDay = DB::getDriverName() === 'pgsql'
            ? 'to_char('.self::DISPLAY_DATE.", 'MM-DD')"
            : "strftime('%m-%d', ".self::DISPLAY_DATE.')';

        // The database holds UTC, and SQLite cannot change zones: the query takes the UTC days next to the date,
        // and PHP keeps the moments whose day in the family zone is the date.
        $days = [$date->copy()->subDay()->format('m-d'), $date->format('m-d'), $date->copy()->addDay()->format('m-d')];
        $local = fn (Moment $m) => FamilyTime::local($m->display_date);

        return Moment::has('kid')
            ->forPayload($user)
            ->whereIn('moment_type', [MomentType::Photo, MomentType::Video, MomentType::Story])
            ->whereRaw("{$monthDay} IN (?, ?, ?)", $days)
            ->whereRaw(self::DISPLAY_DATE.' < ?', [FamilyTime::startOfDayUtc($date->copy()->startOfYear()->toDateString())->toDateTimeString()])
            ->orderByDate('desc')
            ->get()
            ->filter(fn (Moment $m) => $local($m)->format('m-d') === $date->format('m-d') && $local($m)->year < $date->year)
            ->groupBy(fn (Moment $m) => $local($m)->year)
            ->map(fn ($moments, $year) => [
                'years_ago' => $date->year - $year,
                'date' => $local($moments->first())->toDateString(),
                'moments' => $moments->take(10)->values()->toArray(),
            ])
            ->values()
            ->all();
    }

    /**
     * For each born kid, the first photo taken on or after the birth day and the latest photo,
     * when they are at least 6 months apart. Only photos with a photo date (exif_date) count:
     * the upload date of a scan or a screenshot says nothing about the kid's age.
     */
    private function thenAndNow(User $user): array
    {
        $pairs = [];

        foreach (Kid::whereNotNull('date_of_birth')->orderBy('created_at')->get() as $kid) {
            $photos = fn () => Moment::forPayload($user)
                ->where('kid_id', $kid->id)
                ->where('moment_type', MomentType::Photo)
                ->whereNotNull('exif_date')
                ->where('exif_date', '>=', FamilyTime::startOfDayUtc($kid->date_of_birth->toDateString())->toDateTimeString());
            $then = $photos()->orderBy('exif_date')->first();
            $now = $photos()->orderByDesc('exif_date')->first();

            if ($then && $now && $then->display_date->copy()->addMonths(6)->lte($now->display_date)) {
                $pairs[] = [
                    'kid_id' => $kid->id,
                    'kid_name' => $kid->name,
                    'then' => $then->toArray(),
                    'now' => $now->toArray(),
                ];
            }
        }

        return $pairs;
    }
}
