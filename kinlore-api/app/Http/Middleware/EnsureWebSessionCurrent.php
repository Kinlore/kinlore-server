<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Signs a browser out when kinlore:end-web-sessions ran for the user after their sign-in (plan task 1.12).
 */
class EnsureWebSessionCurrent
{
    public const string SESSION_KEY = 'web_session_version';

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user === null) {
            return $next($request);
        }

        // Missing after a sign-in with the "keep me signed in" cookie; the command changes that cookie's token too.
        if (! $request->session()->has(self::SESSION_KEY)) {
            $request->session()->put(self::SESSION_KEY, $user->web_session_version);
        }

        if ((int) $request->session()->get(self::SESSION_KEY) !== (int) $user->web_session_version) {
            Auth::guard('web')->logoutCurrentDevice();
            $request->session()->invalidate();

            throw new AuthenticationException('Unauthenticated.', ['web'], '/login');
        }

        return $next($request);
    }
}
