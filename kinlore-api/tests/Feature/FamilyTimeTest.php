<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Kid;
use App\Models\Moment;
use App\Models\User;
use App\Support\FamilyTime;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\File;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * The family time zone: found from the host, and used for the family's calendar day.
 * 2026-03-10 23:30 UTC is already 2026-03-11 08:30 in Tokyo.
 */
class FamilyTimeTest extends TestCase
{
    use RefreshDatabase;

    private string $dir;

    protected function setUp(): void
    {
        parent::setUp();
        $this->dir = sys_get_temp_dir().'/kinlore-tz-'.uniqid();
        File::ensureDirectoryExists($this->dir);
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->dir);
        Carbon::setTestNow();
        parent::tearDown();
    }

    /** detect() with every source in the temp folder; a missing path stands for a source the host does not have. */
    private function detect(?string $tz = '', string $host = 'none', string $localtime = 'none', string $timezoneFile = 'none'): string
    {
        return FamilyTime::detect($tz, "{$this->dir}/{$host}", "{$this->dir}/{$localtime}", "{$this->dir}/{$timezoneFile}");
    }

    public function test_detect_takes_tz_first_then_the_mounted_host_file_then_the_link_then_etc_timezone(): void
    {
        copy('/usr/share/zoneinfo/Asia/Tokyo', "{$this->dir}/host");
        symlink('/usr/share/zoneinfo/America/New_York', "{$this->dir}/link");
        file_put_contents("{$this->dir}/timezone", "Europe/Brussels\n");

        $this->assertSame('Australia/Sydney', $this->detect('Australia/Sydney', 'host', 'link', 'timezone'));
        $this->assertSame('Asia/Tokyo', $this->detect('Not/AZone', 'host', 'link', 'timezone'));
        $this->assertSame('America/New_York', $this->detect('', 'none', 'link', 'timezone'));
        $this->assertSame('Europe/Brussels', $this->detect('', 'none', 'none', 'timezone'));
        $this->assertSame('UTC', $this->detect());
    }

    public function test_detect_skips_a_folder_that_docker_made_for_a_missing_host_file(): void
    {
        // Docker makes a folder when the host has no /etc/localtime (Windows): the next source wins
        mkdir("{$this->dir}/host");
        file_put_contents("{$this->dir}/timezone", 'Europe/Brussels');

        $this->assertSame('Europe/Brussels', $this->detect('', 'host', 'none', 'timezone'));
    }

    public function test_detect_matches_a_file_from_another_tzdata_version_by_its_rule(): void
    {
        // Other bytes, same POSIX rule at the end: a zone with the same rule for today and later
        $bytes = (string) file_get_contents('/usr/share/zoneinfo/Asia/Tokyo');
        file_put_contents("{$this->dir}/host", substr($bytes, 0, 20).str_repeat("\0", 8).substr($bytes, 28));

        $zone = $this->detect('', 'host');
        $at = Carbon::parse('2026-07-01 12:00:00', 'UTC');
        $this->assertSame($at->copy()->setTimezone('Asia/Tokyo')->format('c'), $at->copy()->setTimezone($zone)->format('c'));
    }

    public function test_today_is_the_family_day(): void
    {
        Carbon::setTestNow('2026-03-10 23:30:00');

        config(['app.family_timezone' => 'UTC']);
        $this->assertSame('2026-03-10', FamilyTime::today()->toDateString());
        config(['app.family_timezone' => 'Asia/Tokyo']);
        $this->assertSame('2026-03-11', FamilyTime::today()->toDateString());
        $this->assertSame('2026-03-10 15:00:00', FamilyTime::startOfDayUtc('2026-03-11')->toDateTimeString());
    }

    public function test_a_birthday_starts_at_the_family_midnight(): void
    {
        Carbon::setTestNow('2026-03-10 23:30:00');
        $kid = Kid::factory()->create(['date_of_birth' => '2025-03-11']);

        config(['app.family_timezone' => 'UTC']);
        $this->assertSame(0, $kid->fresh()->age);
        config(['app.family_timezone' => 'Asia/Tokyo']);
        $this->assertSame(1, $kid->fresh()->age);
        $this->assertSame('1 year', $kid->fresh()->age_detailed);
    }

    public function test_look_back_and_date_filters_use_the_family_day(): void
    {
        Carbon::setTestNow('2026-03-10 23:30:00');
        $kid = Kid::factory()->create();
        // 2025-03-10 23:30 UTC: 2025-03-11 in Tokyo
        $photo = Moment::factory()->create(['kid_id' => $kid->id, 'moment_type' => 'photo', 'exif_date' => '2025-03-10 23:30:00']);
        Sanctum::actingAs(User::factory()->create());

        config(['app.family_timezone' => 'Asia/Tokyo']);
        $days = $this->getJson('/api/v1/lookback')->assertOk()->json('data.on_this_day');
        $this->assertSame([[$photo->id], '2025-03-11'], [array_column($days[0]['moments'], 'id'), $days[0]['date']]);
        $this->assertSame([], $this->getJson('/api/v1/lookback?date=2026-03-10')->json('data.on_this_day'));
        $this->assertSame([$photo->id], array_column($this->getJson('/api/v1/moments?from=2025-03-11&to=2025-03-11')->json('data'), 'id'));

        config(['app.family_timezone' => 'UTC']);
        $this->assertSame('2025-03-10', $this->getJson('/api/v1/lookback')->json('data.on_this_day.0.date'));
        $this->assertSame([], $this->getJson('/api/v1/moments?from=2025-03-11&to=2025-03-11')->json('data'));
    }

    public function test_a_birth_date_up_to_tomorrow_of_the_family_day_is_accepted(): void
    {
        Carbon::setTestNow('2026-03-10 23:30:00');
        config(['app.family_timezone' => 'Asia/Tokyo']);
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/v1/kids', ['name' => 'Tomorrow', 'date_of_birth' => '2026-03-12'])->assertCreated();
        $this->postJson('/api/v1/kids', ['name' => 'Too far', 'date_of_birth' => '2026-03-13'])->assertUnprocessable();
    }
}
