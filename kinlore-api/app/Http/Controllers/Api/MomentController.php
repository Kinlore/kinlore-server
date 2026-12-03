<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Enums\MomentType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\CheckMomentFileStatusRequest;
use App\Http\Requests\Api\DestroyMomentRequest;
use App\Http\Requests\Api\IndexMomentRequest;
use App\Http\Requests\Api\ServeMomentFileRequest;
use App\Http\Requests\Api\ServeMomentHlsFileRequest;
use App\Http\Requests\Api\ShowMomentRequest;
use App\Http\Requests\Api\StoreMomentRequest;
use App\Http\Requests\Api\UpdateMomentRequest;
use App\Http\Requests\Api\UploadedMomentIdentifiersRequest;
use App\Http\Responses\ApiResponse;
use App\Models\Kid;
use App\Models\Moment;
use App\Services\MomentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\HeaderUtils;
use Symfony\Component\HttpFoundation\Response;

/**
 * Unified controller for all moment types (photo, video, story, milestone, growth).
 */
class MomentController extends Controller
{
    public function __construct(
        private readonly MomentService $momentService,
    ) {}

    public function index(IndexMomentRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $moments = $this->momentService->getMomentsForUser($request->user(), $validated);

        return ApiResponse::success(
            $moments->items(),
            meta: [
                'current_page' => $moments->currentPage(),
                'last_page' => $moments->lastPage(),
                'per_page' => $moments->perPage(),
                'total' => $moments->total(),
            ]
        );
    }

    /**
     * Create a moment (unified endpoint for all types).
     *
     * Accepts:
     * - photo/video: multipart form with file upload
     * - story: JSON with title, text
     * - milestone: JSON with milestone data
     */
    public function store(StoreMomentRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $kid = Kid::findOrFail($validated['kid_id']);

        try {
            $result = $this->momentService->create(
                $request->user(),
                $kid,
                $validated,
                $request->file('file')
            );

            $response = [
                'moment' => $this->momentService->getMoment($result['moment'], $request->user()),
            ];

            // Include media data for photo/video types
            if (isset($result['media'])) {
                $response['media'] = $result['media']->fresh()->toArray();
            }

            // A file sent again gets the moment it made the first time, with 200
            return ApiResponse::success(
                $response,
                $this->getSuccessMessage($result['moment']->moment_type),
                $result['moment']->wasRecentlyCreated ? 201 : 200
            );

        } catch (\InvalidArgumentException $e) {
            return ApiResponse::error($e->getMessage(), 422);
        } catch (\Exception $e) {
            Log::error('Moment creation failed: '.$e->getMessage());

            return ApiResponse::error(
                'Failed to create moment',
                500,
                [],
                ['error' => config('app.debug') ? $e->getMessage() : 'Internal server error']
            );
        }
    }

    public function show(ShowMomentRequest $request, Moment $moment): JsonResponse
    {
        return ApiResponse::success($this->momentService->getMoment($moment, $request->user()));
    }

    public function update(UpdateMomentRequest $request, Moment $moment): JsonResponse
    {
        $validated = $request->validated();

        try {
            $moment = $this->momentService->updateMoment($moment, $validated);

            return ApiResponse::success($this->momentService->getMoment($moment, $request->user()), 'Moment updated successfully');
        } catch (\Exception $e) {
            Log::error('Moment update failed: '.$e->getMessage());

            return ApiResponse::error('Failed to update moment', 500);
        }
    }

    public function destroy(DestroyMomentRequest $request, Moment $moment): JsonResponse
    {
        try {
            $this->momentService->deleteMoment($moment);

            return ApiResponse::success(message: 'Moment deleted successfully');
        } catch (\Exception $e) {
            Log::error('Moment deletion failed: '.$e->getMessage());

            return ApiResponse::error('Failed to delete moment', 500);
        }
    }

    /**
     * Serve file through authenticated proxy.
     */
    public function serveFile(ServeMomentFileRequest $request, Moment $moment, string $type): Response
    {
        try {
            $file = $this->momentService->serveFile($moment, $type);
        } catch (\InvalidArgumentException $e) {
            return ApiResponse::error($e->getMessage(), 400);
        } catch (\RuntimeException $e) {
            return ApiResponse::error($e->getMessage(), 404);
        }

        $headers = [
            'Content-Type' => $file['mime_type'],
            'Content-Length' => $file['size'],
            'Cache-Control' => 'private, max-age=3600',
        ];

        if (! isset($file['open'])) {
            return response($file['content'], 200, $headers);
        }

        return $this->originalResponse($request, $moment, $file, $headers);
    }

    /**
     * The original file as a stream. A download can resume: one byte range per request (docs/reference/api.md section 6).
     *
     * @param  array{open: \Closure(int, ?int): mixed, size: int, mime_type: string}  $file
     * @param  array<string, mixed>  $headers
     */
    private function originalResponse(ServeMomentFileRequest $request, Moment $moment, array $file, array $headers): Response
    {
        $size = $file['size'];
        $etag = sprintf('"%s-%d-%d"', $moment->id, $size, $moment->updated_at?->getTimestamp() ?? 0);
        $lastModified = ($moment->updated_at ?? now())->toRfc7231String();
        $headers += ['Accept-Ranges' => 'bytes', 'ETag' => $etag, 'Last-Modified' => $lastModified];

        if ($request->boolean('download')) {
            // No path parts: "../x.jpg" becomes "x.jpg"
            $name = Str::afterLast(str_replace('\\', '/', (string) $moment->original_filename), '/');
            $name = in_array($name, ['', '.', '..'], true) ? 'original' : $name;
            $fallback = preg_replace('/[^\x20-\x7E]|[%\/\\\\"]/', '_', Str::ascii($name)) ?: 'original';
            $headers['Content-Disposition'] = HeaderUtils::makeDisposition(HeaderUtils::DISPOSITION_ATTACHMENT, $name, $fallback);
        }

        $range = self::byteRange($request, $size, $etag, $lastModified);
        if ($range === false) {
            return ApiResponse::error('Range not satisfiable', 416)->header('Content-Range', "bytes */{$size}");
        }

        [$start, $end] = $range ?? [0, $size - 1];
        $length = $end - $start + 1;
        $status = $range === null ? 200 : 206;
        $headers['Content-Length'] = $length;
        if ($range !== null) {
            $headers['Content-Range'] = "bytes {$start}-{$end}/{$size}";
        }

        if ($request->isMethod('HEAD')) {
            return response('', $status, $headers);
        }

        $stream = $range === null ? ($file['open'])() : ($file['open'])($start, $end);
        if (! is_resource($stream)) {
            return ApiResponse::error('File not found', 404);
        }

        return response()->stream(function () use ($stream, $length): void {
            try {
                $output = fopen('php://output', 'wb');
                stream_copy_to_stream($stream, $output, $length);
                fclose($output);
            } finally {
                // Also when the phone drops the connection in the middle of a download
                fclose($stream);
            }
        }, $status, $headers);
    }

    /**
     * The byte range a request asks for: [start, end], null for the whole file, or false when it starts past the end.
     * Only one range of the form a-b, a- or -n. Several ranges, a bad header or an old If-Range give the whole file.
     *
     * @return array{int, int}|false|null
     */
    private static function byteRange(Request $request, int $size, string $etag, string $lastModified): array|false|null
    {
        $ifRange = $request->header('If-Range');
        if (! preg_match('/^bytes=(\d*)-(\d*)$/', trim((string) $request->header('Range')), $m)
            || $m[1].$m[2] === ''
            || ($ifRange !== null && $ifRange !== $etag && $ifRange !== $lastModified)) {
            return null;
        }

        if ($m[1] === '') {
            // The last n bytes
            $suffix = (int) $m[2];

            return $suffix === 0 || $size === 0 ? false : [max(0, $size - $suffix), $size - 1];
        }

        $start = (int) $m[1];
        if ($m[2] !== '' && (int) $m[2] < $start) {
            return null; // not a valid range: ignore it
        }

        return $start >= $size ? false : [$start, $m[2] === '' ? $size - 1 : min((int) $m[2], $size - 1)];
    }

    /**
     * Signed HLS URL for the video player, valid for 6 hours.
     */
    public function playback(ShowMomentRequest $request, Moment $moment): JsonResponse
    {
        if (! $moment->isVideo()) {
            return ApiResponse::error('This moment is not a video', 404);
        }

        if (empty($moment->getRawOriginal('hls_url'))) {
            return ApiResponse::error('The video is not ready yet', 409);
        }

        return ApiResponse::success($this->momentService->playback($moment));
    }

    /**
     * Serve HLS master playlist (signed URL, no auth header).
     * iOS/Android video players cannot inject auth headers.
     */
    public function serveHlsPublic(Request $request, Moment $moment): Response
    {
        try {
            $file = $this->momentService->serveSignedHls($moment, null, (int) $request->query('expires'));

            return $this->hlsResponse($file);
        } catch (\RuntimeException $e) {
            return ApiResponse::error($e->getMessage(), 404);
        }
    }

    /**
     * Serve HLS variant playlists and .ts segments (signed URL, no auth header).
     */
    public function serveHlsFile(ServeMomentHlsFileRequest $request, Moment $moment, string $filename): Response
    {
        try {
            $file = $this->momentService->serveSignedHls($moment, $request->validated('filename'), (int) $request->query('expires'));

            return $this->hlsResponse($file);
        } catch (\RuntimeException $e) {
            Log::warning('HLS file not found', [
                'moment_id' => $moment->id,
                'filename' => $filename,
                'error' => $e->getMessage(),
            ]);

            return ApiResponse::error('File not found', 404);
        }
    }

    /** @param array<string, mixed> $file */
    private function hlsResponse(array $file): Response
    {
        return response($file['content'], 200, [
            'Content-Type' => $file['mime_type'],
            'Content-Length' => $file['size'],
            'Cache-Control' => 'private, max-age=3600',
            'Access-Control-Allow-Origin' => '*',
        ]);
    }

    /**
     * Diagnostic endpoint to check file status.
     */
    public function checkFileStatus(CheckMomentFileStatusRequest $request, Moment $moment): JsonResponse
    {
        return ApiResponse::success($this->momentService->checkFileStatus($moment));
    }

    /**
     * Get uploaded identifiers for duplicate detection.
     */
    public function uploadedIdentifiers(UploadedMomentIdentifiersRequest $request, Kid $kid): JsonResponse
    {
        $identifiers = $this->momentService->getUploadedIdentifiers($kid);

        return ApiResponse::success($identifiers);
    }

    private function getSuccessMessage(?MomentType $type): string
    {
        return match ($type) {
            MomentType::Photo => 'Photo uploaded successfully',
            MomentType::Video => 'Video uploaded, processing started',
            MomentType::Story => 'Story created successfully',
            MomentType::Milestone => 'Milestone created successfully',
            MomentType::Growth => 'Growth measurement created successfully',
            default => 'Moment created successfully',
        };
    }
}
