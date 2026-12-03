<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use App\Services\FamilyService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Tests\TestCase;

/**
 * Browser sign-in of the web timeline (plan tasks 1.1, 1.2, 1.6, 1.8; tests T1.3, T1.4, T1.5).
 */
class WebAuthTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'correct horse 42';

    private function member(): User
    {
        return User::factory()->family()->create(['email' => 'ann@example.test', 'password' => self::PASSWORD]);
    }

    /** A new request loads the user again from the session, as each request does on the server. */
    private function nextRequest(): void
    {
        $this->app['auth']->forgetGuards();
    }

    public function test_right_password_signs_in_and_goes_to_the_timeline(): void
    {
        $user = $this->member();

        $this->post('/login', ['email' => ' ANN@example.test ', 'password' => self::PASSWORD])->assertRedirect('/timeline');
        $this->assertAuthenticatedAs($user, 'web');

        $this->nextRequest();
        $this->get('/web/api/v1/auth/me')->assertOk()->assertJsonPath('data.email', 'ann@example.test');
        $this->get('/login')->assertRedirect('/timeline');
    }

    public function test_sign_in_goes_back_to_the_page_that_was_asked_for(): void
    {
        $this->member();

        $this->get('/timeline?m=abc')->assertRedirect('/login');
        $this->post('/login', ['email' => 'ann@example.test', 'password' => self::PASSWORD])->assertRedirect('/timeline?m=abc');
    }

    public function test_wrong_password_and_unknown_email_get_the_same_message(): void
    {
        $this->member();
        $this->get('/login')->assertOk()->assertSee('name="remember"', false);

        foreach (['ann@example.test', 'nobody@example.test'] as $email) {
            $this->from('/login')->post('/login', ['email' => $email, 'password' => 'wrong password'])->assertRedirect('/login');
            $this->assertGuest('web');
            $this->get('/login')->assertOk()
                ->assertSee(__('web.login.failed'))
                ->assertSee('value="'.$email.'"', false)
                ->assertDontSee('wrong password');
        }
    }

    public function test_the_sixth_try_in_one_minute_gets_429(): void
    {
        $this->member();

        foreach (range(1, 5) as $_) {
            $this->post('/login', ['email' => 'ann@example.test', 'password' => 'wrong'])->assertRedirect();
        }

        $this->post('/login', ['email' => 'ann@example.test', 'password' => self::PASSWORD])->assertStatus(429);
        $this->assertGuest('web');
    }

    public function test_web_and_app_sign_in_share_one_limit(): void
    {
        $this->member();

        foreach (range(1, 5) as $_) {
            $this->postJson('/api/auth/login', ['email' => 'ann@example.test', 'password' => 'wrong']);
        }

        $this->post('/login', ['email' => 'ann@example.test', 'password' => self::PASSWORD])->assertStatus(429);
    }

    public function test_sign_out_ends_the_session(): void
    {
        $this->member();
        $this->post('/login', ['email' => 'ann@example.test', 'password' => self::PASSWORD]);

        $this->post('/logout')->assertRedirect('/login');
        $this->assertGuest('web');
        $this->get('/web/api/v1/auth/me')->assertUnauthorized();
        $this->get('/timeline')->assertRedirect('/login');
    }

    public function test_sign_out_ends_this_browser_only(): void
    {
        $user = $this->member();
        $recaller = Auth::guard('web')->getRecallerName();
        $login = $this->post('/login', ['email' => 'ann@example.test', 'password' => self::PASSWORD, 'remember' => '1']);
        $token = $user->fresh()->remember_token;
        $this->assertNotEmpty($token);

        $response = $this->withCookie($recaller, $login->getCookie($recaller)->getValue())->post('/logout')->assertRedirect('/login');

        // The remember token stays, so "Keep me signed in" in the member's other browsers keeps working
        $this->assertSame($token, $user->fresh()->remember_token);
        // This browser loses its own remember cookie
        $cookie = collect($response->headers->getCookies())->first(fn ($c) => $c->getName() === $recaller);
        $this->assertNotNull($cookie);
        $this->assertTrue($cookie->isCleared());
    }

    public function test_timeline_without_session_goes_to_login_and_data_urls_answer_401_json(): void
    {
        $this->get('/timeline')->assertRedirect('/login');
        $this->get('/web/api/v1/moments')->assertUnauthorized()->assertJsonPath('success', false);
    }

    public function test_timeline_page_has_the_contract_for_the_web_code(): void
    {
        $this->withoutVite();
        config(['app.name' => 'Kinlore', 'app.family_timezone' => 'Europe/Brussels']);
        $this->member();
        app(FamilyService::class)->rename('The <b>Smiths</b> \'family\'');
        $this->post('/login', ['email' => 'ann@example.test', 'password' => self::PASSWORD]);

        $page = $this->get('/timeline')->assertOk()
            ->assertSee('<meta name="robots" content="noindex">', false)
            ->assertSee('<div id="app"></div>', false)
            ->assertDontSee('<b>Smiths</b>', false)
            ->getContent();

        $this->assertSame(1, preg_match("/window\\.__KINLORE__ = JSON\\.parse\\('(.*?)'\\);/", $page, $m));
        $contract = json_decode(json_decode('"'.$m[1].'"'), true);
        $this->assertSame([
            'csrfToken' => csrf_token(),
            'familyName' => 'The <b>Smiths</b> \'family\'',
            'locale' => 'en',
            // The family zone comes from the server (the host's zone)
            'time' => ['mode' => 'server', 'zone' => 'Europe/Brussels'],
            'apiBase' => '/web/api/v1',
            'logoutUrl' => '/logout',
            'loginUrl' => '/login',
        ], $contract);
        $this->assertNotEmpty($contract['csrfToken']);
    }

    public function test_keep_me_signed_in_sets_a_remember_cookie_for_30_days(): void
    {
        $this->member();
        $cookie = Auth::guard('web')->getRecallerName();

        $this->post('/login', ['email' => 'ann@example.test', 'password' => self::PASSWORD])->assertCookieMissing($cookie);
        $this->post('/logout');

        $response = $this->post('/login', ['email' => 'ann@example.test', 'password' => self::PASSWORD, 'remember' => '1'])->assertCookie($cookie);
        $expires = $response->getCookie($cookie, false)->getExpiresTime();
        $this->assertEqualsWithDelta(now()->addDays(30)->getTimestamp(), $expires, 60);
    }

    public function test_session_cookie_is_secure_on_https_and_stays_http_only_and_lax(): void
    {
        $this->member();
        config(['session.secure' => true]);

        $cookie = $this->post('/login', ['email' => 'ann@example.test', 'password' => self::PASSWORD])
            ->getCookie(config('session.cookie'), false);
        $this->assertTrue($cookie->isSecure());
        $this->assertTrue($cookie->isHttpOnly());
        $this->assertSame('lax', $cookie->getSameSite());
    }

    public function test_password_reset_ends_the_web_session(): void
    {
        $this->member();
        $this->post('/login', ['email' => 'ann@example.test', 'password' => self::PASSWORD]);
        $this->nextRequest();
        $this->get('/web/api/v1/auth/me')->assertOk();

        $this->artisan('kinlore:reset-password', ['email' => 'ann@example.test', '--password' => 'another password'])->assertSuccessful();

        $this->nextRequest();
        $this->get('/web/api/v1/auth/me')->assertUnauthorized();
        $this->nextRequest();
        $this->get('/timeline')->assertRedirect('/login');
    }

    public function test_removed_member_is_signed_out(): void
    {
        $user = $this->member();
        $this->post('/login', ['email' => 'ann@example.test', 'password' => self::PASSWORD]);

        $user->delete();

        $this->nextRequest();
        $this->get('/web/api/v1/kids')->assertUnauthorized();
    }

    public function test_home_page_links_to_the_web_timeline(): void
    {
        User::factory()->admin()->create();

        $this->get('/')->assertOk()->assertSee('href="'.url('/login').'"', false)->assertSee(__('web.home.timeline_link'));
    }
}
