<?php

declare(strict_types=1);

use App\Http\Controllers\InviteLinkController;
use App\Http\Controllers\SetupController;
use App\Http\Controllers\WebAuthController;
use App\Http\Middleware\EnsureWebSessionCurrent;
use App\Http\Middleware\EnsureWebTimelineEnabled;
use Illuminate\Support\Facades\Route;

// Owner pages: the first admin is created here in a browser, never from the app
Route::get('/', [SetupController::class, 'home']);
Route::get('/setup', [SetupController::class, 'show']);
Route::post('/setup', [SetupController::class, 'store'])->middleware('throttle:setup');

// Public page behind invitation links shared in message apps
Route::get('/invite/{token}', [InviteLinkController::class, 'show'])
    ->middleware('throttle:invite-page');

// Read-only web timeline: a browser session of the `web` guard. Its data URLs are in routes/webapp.php.
// KINLORE_WEB_TIMELINE=false turns these pages off (404).
Route::middleware(EnsureWebTimelineEnabled::class)->group(function (): void {
    Route::get('/login', [WebAuthController::class, 'show'])->middleware('guest:web');
    // Same limiter as the app's sign-in (5 per minute per IP address), so both share one counter
    Route::post('/login', [WebAuthController::class, 'login'])->middleware(['guest:web', 'throttle:login']);
    Route::post('/logout', [WebAuthController::class, 'logout']);
    Route::get('/timeline', [WebAuthController::class, 'timeline'])
        ->middleware(['auth:web', 'auth.session', EnsureWebSessionCurrent::class]);
});
