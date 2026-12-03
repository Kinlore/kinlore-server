<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Enums\ExportStatus;
use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Jobs\BuildExportJob;
use App\Models\Export;
use App\Support\FamilyTime;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Library export (docs/reference/api.md section 8). index and store are admin only (routes),
 * download is a signed URL handed out by index.
 */
class ExportController extends Controller
{
    public function index(): JsonResponse
    {
        return ApiResponse::success(
            Export::orderByDesc('created_at')->orderByDesc('id')->get()->map->toArray()->values()
        );
    }

    public function store(Request $request): JsonResponse
    {
        // shortcut: a worker that died leaves its export stuck; after 6 hours it counts as failed. Add a heartbeat if exports ever take longer.
        Export::whereIn('status', [ExportStatus::Pending, ExportStatus::Processing])
            ->where('updated_at', '<', now()->subHours(6))
            ->update(['status' => ExportStatus::Failed, 'error' => 'The export did not finish in time. Is the queue worker running?']);

        if (Export::whereIn('status', [ExportStatus::Pending, ExportStatus::Processing])->exists()) {
            return ApiResponse::error('An export is already running', 409);
        }

        $export = Export::create(['user_id' => $request->user()->id, 'status' => ExportStatus::Pending]);

        BuildExportJob::dispatch($export->id);

        return ApiResponse::success($export->fresh()->toArray(), 'Export started', 202);
    }

    public function download(Export $export): Response
    {
        // Only admins create exports; a family owner who lost the download permission cannot use old links.
        if ($export->user && ! $export->user->hasPermission('download')) {
            return ApiResponse::error('You do not have permission to download.', 403);
        }

        $path = $export->fullPath();

        if ($export->status !== ExportStatus::Ready || ! $path || ! is_file($path)) {
            return ApiResponse::error('Export not found', 404);
        }

        return response()->download($path, 'kinlore-export-'.FamilyTime::local($export->created_at)->format('Y-m-d').'.zip', [
            'Content-Type' => 'application/zip',
        ]);
    }
}
