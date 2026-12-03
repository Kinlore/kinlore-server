<?php

declare(strict_types=1);

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\KidController;
use App\Http\Controllers\Api\LookbackController;
use App\Http\Controllers\Api\MomentController;
use App\Http\Controllers\Api\MomentInteractionController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web timeline data (prefix web/api/v1, browser session)
|--------------------------------------------------------------------------
| Read-only by construction: GET routes only, on the controllers of the mobile API.
| bootstrap/app.php adds the middleware: web, auth:web, auth.session, EnsureWebSessionCurrent, throttle:api.
*/
Route::get('/auth/me', [AuthController::class, 'me']);
Route::get('/kids', [KidController::class, 'index']);
Route::get('/moments', [MomentController::class, 'index']);
Route::get('/moments/{moment}', [MomentController::class, 'show']);
// A timeline loads many thumbnails at once, so image files skip the per-minute limit, as in the mobile API.
Route::get('/moments/{moment}/file/{type}', [MomentController::class, 'serveFile'])
    ->where('type', 'original|medium|thumbnail')
    ->withoutMiddleware('throttle:api');
Route::get('/moments/{moment}/playback', [MomentController::class, 'playback']);
Route::get('/moments/{moment}/comments', [MomentInteractionController::class, 'index']);
Route::get('/lookback', [LookbackController::class, 'index']);
