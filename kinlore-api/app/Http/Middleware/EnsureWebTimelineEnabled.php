<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * KINLORE_WEB_TIMELINE=false turns the web timeline off: its pages and data URLs answer 404.
 * Checked per request, not when the routes load, because the Docker image caches the routes at build time.
 */
class EnsureWebTimelineEnabled
{
    public function handle(Request $request, Closure $next): Response
    {
        abort_unless(config('app.web_timeline'), 404);

        return $next($request);
    }
}
