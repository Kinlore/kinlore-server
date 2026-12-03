<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Kid;
use App\Models\Moment;
use App\Models\MomentInteraction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * The read-only data URLs of the web timeline (plan tasks 1.3, 1.4, 1.5, 1.7; tests T1.1, T1.2, T1.6–T1.9).
 */
class WebApiReadOnlyTest extends TestCase
{
    use RefreshDatabase;

    private function signIn(User $user): void
    {
        $user->forceFill(['password' => 'correct horse 42'])->save();
        $this->post('/login', ['email' => $user->email, 'password' => 'correct horse 42'])->assertRedirect('/timeline');
    }

    public function test_every_web_api_route_is_get_or_head_only(): void
    {
        $routes = array_filter(iterator_to_array(Route::getRoutes()), fn ($route): bool => str_starts_with($route->uri(), 'web/api'));

        $this->assertNotEmpty($routes);
        foreach ($routes as $route) {
            $this->assertSame([], array_values(array_diff($route->methods(), ['GET', 'HEAD'])), $route->uri());
        }
    }

    public function test_a_browser_session_cannot_write(): void
    {
        $admin = User::factory()->admin()->create();
        $moment = Moment::factory()->create();
        $this->signIn($admin);
        // A same-origin browser request, as the web timeline sends it
        $browser = $this->withHeaders(['Referer' => url('/timeline'), 'Origin' => url('/')]);

        $browser->post('/api/v1/moments', ['kid_id' => $moment->kid_id, 'moment_type' => 'story', 'title' => 'x'])->assertUnauthorized();
        $browser->put("/api/v1/moments/{$moment->id}", ['title' => 'changed'])->assertUnauthorized();
        $browser->delete("/api/v1/moments/{$moment->id}")->assertUnauthorized();
        $browser->post("/api/v1/moments/{$moment->id}/like")->assertUnauthorized();
        $browser->post("/api/v1/moments/{$moment->id}/comments", ['content' => 'hi'])->assertUnauthorized();
        $browser->get('/api/v1/moments')->assertUnauthorized();
        $browser->post('/web/api/v1/moments', ['kid_id' => $moment->kid_id])->assertStatus(405);
        $browser->delete("/web/api/v1/moments/{$moment->id}")->assertStatus(405);

        $this->assertDatabaseHas('moments', ['id' => $moment->id, 'title' => $moment->title]);
        $this->assertDatabaseCount('moments', 1);
        $this->assertDatabaseCount('moment_interactions', 0);
    }

    public function test_kid_ids_filters_on_several_children(): void
    {
        [$a, $b, $c] = Kid::factory()->count(3)->create();
        $moments = collect([$a, $b, $c])->mapWithKeys(fn (Kid $kid) => [$kid->id => Moment::factory()->create(['kid_id' => $kid->id])->id]);
        $this->signIn(User::factory()->family()->create());
        Sanctum::actingAs(User::factory()->family()->create());

        foreach (['/web/api/v1/moments', '/api/v1/moments'] as $url) {
            $ids = fn (string $query): array => collect($this->getJson("{$url}?{$query}")->assertOk()->json('data'))->pluck('id')->sort()->values()->all();

            $this->assertSame([$moments[$a->id]], $ids("kid_ids={$a->id}"));
            $this->assertSame(collect([$moments[$a->id], $moments[$b->id]])->sort()->values()->all(), $ids("kid_ids={$a->id},{$b->id}"));
            $this->assertSame([$moments[$c->id]], $ids("kid_id={$c->id}"));
            $this->getJson("{$url}?kid_ids={$a->id},".Str::uuid())->assertStatus(422);
            $this->getJson("{$url}?kid_ids=not-a-uuid")->assertStatus(422);
        }
    }

    public function test_original_needs_download_permission_and_download_names_the_file(): void
    {
        $moment = Moment::factory()->create(['original_filename' => 'Été à la plage.jpg']);
        Storage::disk('seaweedfs')->put($moment->getRawOriginal('photo_url'), 'jpeg-bytes');
        $url = "/web/api/v1/moments/{$moment->id}/file/original";

        $this->signIn(User::factory()->family(['can_download' => false])->create());
        $this->get($url)->assertForbidden();
        $this->get($url.'?download=1')->assertForbidden();
        $this->get("/web/api/v1/moments/{$moment->id}/file/thumbnail")->assertNotFound(); // allowed, no thumbnail stored
        $this->post('/logout');

        $this->signIn(User::factory()->family()->create());
        $this->assertNull($this->get($url)->assertOk()->headers->get('Content-Disposition'));
        $this->get($url.'?download=1')->assertOk()
            ->assertHeader('Content-Disposition', "attachment; filename=\"Ete a la plage.jpg\"; filename*=utf-8''%C3%89t%C3%A9%20%C3%A0%20la%20plage.jpg");

        $moment->update(['original_filename' => '../../etc/x"y.jpg']);
        $this->get($url.'?download=1')->assertOk()
            ->assertHeader('Content-Disposition', "attachment; filename=x_y.jpg; filename*=utf-8''x%22y.jpg");
        $moment->update(['original_filename' => '😀']);
        $this->get($url.'?download=1')->assertOk()->assertHeader('Content-Disposition', "attachment; filename=original; filename*=utf-8''%F0%9F%98%80");
        $this->get($url.'?download=nope')->assertStatus(422);
    }

    public function test_web_urls_answer_the_same_json_as_the_mobile_api(): void
    {
        $user = User::factory()->family()->create();
        $kid = Kid::factory()->create();
        $moment = Moment::factory()->create(['kid_id' => $kid->id, 'exif_date' => '2025-11-21 09:00:00']);
        MomentInteraction::create(['moment_id' => $moment->id, 'user_id' => $user->id, 'type' => 'comment', 'content' => 'Lovely']);
        MomentInteraction::create(['moment_id' => $moment->id, 'user_id' => $user->id, 'type' => 'like']);

        $this->signIn($user);
        Sanctum::actingAs($user);

        foreach (['/auth/me', '/v1/kids', '/v1/moments', "/v1/moments/{$moment->id}", '/v1/lookback?date=2026-11-21', "/v1/moments/{$moment->id}/comments"] as $path) {
            $api = $this->getJson('/api'.$path)->assertOk()->json();
            $web = $this->getJson('/web/api'.(str_starts_with($path, '/v1') ? $path : '/v1'.$path))->assertOk()->json();
            // Free disk space can change between the two calls
            unset($api['data']['storage_bytes_available'], $web['data']['storage_bytes_available']);
            $this->assertSame($api, $web, $path);
        }
    }

    public function test_csp_allows_workers_from_self_and_blob(): void
    {
        $this->get('/login')->assertOk();
        $this->assertStringContainsString("worker-src 'self' blob:", $this->get('/login')->headers->get('Content-Security-Policy'));
    }
}
