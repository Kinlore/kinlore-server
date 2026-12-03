<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Middleware\EnsureWebSessionCurrent;
use App\Http\Requests\Web\WebLoginRequest;
use App\Services\FamilyService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

/**
 * Browser sign-in for the read-only web timeline (session cookie, `web` guard).
 */
class WebAuthController extends Controller
{
    public function show(): View
    {
        return view('login', ['instanceName' => config('app.name')]);
    }

    public function login(WebLoginRequest $request): RedirectResponse
    {
        $data = $request->validated();

        if (! Auth::guard('web')->attempt(['email' => $data['email'], 'password' => $data['password']], (bool) ($data['remember'] ?? false))) {
            // One text for an unknown email and a wrong password
            throw ValidationException::withMessages(['email' => __('web.login.failed')]);
        }

        $request->session()->regenerate();
        $request->session()->put(EnsureWebSessionCurrent::SESSION_KEY, $request->user()->web_session_version);

        return redirect()->intended('/timeline');
    }

    public function logout(Request $request): RedirectResponse
    {
        // This browser only, as a sign-out in the app ends only that phone's token. logout() would also
        // change the remember token and so end "Keep me signed in" in the member's other browsers.
        Auth::guard('web')->logoutCurrentDevice();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/login');
    }

    public function timeline(Request $request, FamilyService $family): View
    {
        return view('timeline', ['familyName' => $family->name()]);
    }
}
