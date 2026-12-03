<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Middleware\EnsureWebSessionCurrent;
use App\Http\Requests\Web\SetupRequest;
use App\Models\User;
use App\Services\AuthService;
use App\Support\PublicUrl;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\View\View;

/**
 * Web pages for the owner: the home page and the first-admin setup (docs/reference/api.md section 3).
 */
class SetupController extends Controller
{
    public function __construct(
        private readonly AuthService $authService,
    ) {}

    public function home(): View|RedirectResponse
    {
        if (! User::exists()) {
            return redirect('/setup');
        }

        return view('home', $this->pageData());
    }

    public function show(): View|RedirectResponse
    {
        if (User::exists()) {
            return redirect('/');
        }

        return view('setup', $this->pageData());
    }

    public function store(SetupRequest $request): RedirectResponse
    {
        // Quick exit for a second POST; createFirstAdmin re-checks inside the lock.
        if (User::exists()) {
            return redirect('/');
        }

        $data = $request->validated();
        $user = $this->authService->createFirstAdmin([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
            'family_name' => $data['friendly_name'] ?? null,
            'setup_token' => $data['setup_token'],
        ]);

        // Without the web timeline, the home page shows the steps to connect the app.
        if (! config('app.web_timeline')) {
            return redirect('/');
        }

        // The new admin goes straight to the web timeline, signed in as on the sign-in page (WebAuthController::login).
        // The steps to connect the app stay on the home page.
        Auth::guard('web')->login($user);
        $request->session()->regenerate();
        $request->session()->put(EnsureWebSessionCurrent::SESSION_KEY, $user->web_session_version);

        return redirect('/timeline');
    }

    /**
     * @return array{instanceName: string, server: string}
     */
    private function pageData(): array
    {
        return [
            'instanceName' => config('app.name'),
            'server' => PublicUrl::base(),
        ];
    }
}
