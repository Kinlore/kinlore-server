<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Tests\TestCase;

/**
 * kinlore:end-web-sessions (plan D10, task 1.12, test T1.11).
 */
class EndWebSessionsTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'correct horse 42';

    private function member(string $email): User
    {
        return User::factory()->family()->create(['email' => $email, 'password' => self::PASSWORD]);
    }

    /** Signs in and gives the value of the "keep me signed in" cookie. */
    private function signIn(string $email): string
    {
        $cookie = Auth::guard('web')->getRecallerName();

        return $this->post('/login', ['email' => $email, 'password' => self::PASSWORD, 'remember' => '1'])
            ->assertRedirect('/timeline')
            ->getCookie($cookie)->getValue();
    }

    /** A new request loads the user again from the session, as each request does on the server. */
    private function nextRequest(): void
    {
        $this->app['auth']->forgetGuards();
    }

    /** A browser that only has the remember cookie: its session ended. */
    private function withOnlyRememberCookie(string $value): static
    {
        $this->flushSession();
        $this->nextRequest();

        return $this->withCookie(Auth::guard('web')->getRecallerName(), $value);
    }

    public function test_ends_the_web_sessions_of_one_member_only(): void
    {
        $ann = $this->member('ann@example.test');
        $this->member('bob@example.test');
        $token = $ann->createToken('phone')->plainTextToken;

        // Bob stays signed in
        $this->signIn('bob@example.test');
        $this->artisan('kinlore:end-web-sessions', ['email' => 'ann@example.test'])->assertSuccessful();
        $this->nextRequest();
        $this->get('/web/api/v1/auth/me')->assertOk()->assertJsonPath('data.email', 'bob@example.test');
        $this->post('/logout');

        // Ann's session and her remember cookie end
        $remember = $this->signIn('ann@example.test');
        $this->withOnlyRememberCookie($remember)->get('/web/api/v1/auth/me')->assertOk();
        $this->artisan('kinlore:end-web-sessions', ['email' => 'ANN@example.test'])->assertSuccessful();
        $this->nextRequest();
        $this->get('/web/api/v1/auth/me')->assertUnauthorized();
        $this->withOnlyRememberCookie($remember)->get('/web/api/v1/auth/me')->assertUnauthorized();

        // Her app token still works
        $this->nextRequest();
        $this->assertSame(1, $ann->tokens()->count());
        $this->withToken($token)->getJson('/api/auth/me')->assertOk()->assertJsonPath('data.email', 'ann@example.test');
    }

    public function test_all_ends_every_web_session(): void
    {
        $this->member('ann@example.test');
        $this->member('bob@example.test');
        $this->signIn('ann@example.test');

        $this->artisan('kinlore:end-web-sessions', ['--all' => true])->assertSuccessful();

        $this->nextRequest();
        $this->get('/web/api/v1/kids')->assertUnauthorized();
        $this->nextRequest();
        $this->get('/timeline')->assertRedirect('/login');
        $this->assertSame([1, 1], User::orderBy('email')->pluck('web_session_version')->all());
    }

    public function test_unknown_email_or_missing_argument_is_an_error(): void
    {
        $this->member('ann@example.test');

        $this->artisan('kinlore:end-web-sessions', ['email' => 'nobody@example.test'])->assertFailed();
        $this->artisan('kinlore:end-web-sessions')->assertFailed();
        $this->artisan('kinlore:end-web-sessions', ['email' => 'ann@example.test', '--all' => true])->assertFailed();
        $this->assertSame(0, User::first()->web_session_version);
    }
}
