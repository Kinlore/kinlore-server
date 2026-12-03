<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use App\Services\AuthService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * KINLORE_WEB_TIMELINE turns the web timeline on (default) or off (web timeline plan, D19).
 */
class WebTimelineSettingTest extends TestCase
{
    use RefreshDatabase;

    private const WEB_PATHS = ['/login', '/timeline', '/web/api/v1/kids', '/web/api/v1/moments', '/web/api/v1/auth/me'];

    public function test_the_web_timeline_is_on_by_default(): void
    {
        $this->assertTrue(config('app.web_timeline'));
        $this->get('/login')->assertOk();
    }

    public function test_off_every_web_timeline_address_answers_404_with_or_without_a_session(): void
    {
        config(['app.web_timeline' => false]);
        $user = User::factory()->admin()->create();

        foreach (self::WEB_PATHS as $path) {
            $this->get($path)->assertNotFound();
        }
        $this->post('/login', ['email' => $user->email, 'password' => 'password'])->assertNotFound();
        $this->post('/logout')->assertNotFound();

        $this->actingAs($user, 'web');
        foreach (self::WEB_PATHS as $path) {
            $this->get($path)->assertNotFound();
        }
    }

    public function test_off_the_app_api_and_the_home_page_keep_working(): void
    {
        config(['app.web_timeline' => false]);
        $user = User::factory()->admin()->create();

        $this->get('/')->assertOk()->assertDontSee('/login');
        Sanctum::actingAs($user);
        $this->getJson('/api/v1/kids')->assertOk();
    }

    public function test_off_setup_ends_on_the_home_page_without_a_web_session(): void
    {
        config(['app.web_timeline' => false, 'app.setup_token' => null]);
        app(AuthService::class)->forgetSetupToken();

        $this->post('/setup', [
            'setup_token' => app(AuthService::class)->setupToken(),
            'first_name' => 'Owner',
            'last_name' => 'Example',
            'email' => 'owner@example.test',
            'password' => 'correct horse 42',
            'password_confirmation' => 'correct horse 42',
        ])->assertRedirect('/');

        $this->assertDatabaseCount('users', 1);
        $this->assertGuest('web');
        app(AuthService::class)->forgetSetupToken();
    }
}
