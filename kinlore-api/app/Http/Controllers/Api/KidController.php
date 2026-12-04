<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\DestroyKidRequest;
use App\Http\Requests\Api\IndexKidRequest;
use App\Http\Requests\Api\ShowKidRequest;
use App\Http\Requests\Api\StoreKidRequest;
use App\Http\Requests\Api\UpdateKidRequest;
use App\Http\Responses\ApiResponse;
use App\Models\Kid;
use Illuminate\Http\JsonResponse;

class KidController extends Controller
{
    public function index(IndexKidRequest $request): JsonResponse
    {
        $kids = Kid::withCount('moments')
            ->orderBy('created_at', 'asc')
            ->get()
            ->map(fn (Kid $kid): array => $kid->toArray());

        return ApiResponse::success($kids);
    }

    public function store(StoreKidRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $kid = $request->user()->kids()->create([
            'name' => $validated['name'],
            'date_of_birth' => $validated['date_of_birth'] ?? null,
            'due_date' => $validated['due_date'] ?? null,
            'avatar_color' => $validated['avatar_color'] ?? null,
        ]);

        return ApiResponse::success(
            $kid->toArray(),
            'Kid created successfully',
            201
        );
    }

    public function show(ShowKidRequest $request, Kid $kid): JsonResponse
    {
        $kid->loadCount('moments');

        return ApiResponse::success($kid->toArray() + [
            'first_moment' => $kid->getFirstMoment()?->display_date?->toIso8601String(),
            'latest_moment' => $kid->getLatestMoment()?->display_date?->toIso8601String(),
        ]);
    }

    public function update(UpdateKidRequest $request, Kid $kid): JsonResponse
    {
        $kid->update($request->validated());

        return ApiResponse::success(
            $kid->fresh()->toArray(),
            'Kid updated successfully'
        );
    }

    // Soft delete
    public function destroy(DestroyKidRequest $request, Kid $kid): JsonResponse
    {
        $kid->delete();

        return ApiResponse::success(message: 'Kid deleted successfully');
    }
}
