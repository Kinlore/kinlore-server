<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * The Kinlore icon on every web page (web timeline plan, D17 and test T1.13).
 */
class FaviconTest extends TestCase
{
    use RefreshDatabase;

    private const TAGS = [
        '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
        '<link rel="icon" href="/favicon.ico" sizes="32x32">',
        '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
    ];

    public function test_icon_files_exist_and_are_not_empty(): void
    {
        // The web server serves public/ directly, so the files are checked on disk
        foreach (['favicon.svg', 'favicon.ico', 'apple-touch-icon.png'] as $file) {
            $this->assertGreaterThan(0, filesize(public_path($file)), $file);
        }
    }

    public function test_every_page_has_the_icon_tags(): void
    {
        $this->withoutVite();
        $pages = [$this->get('/setup'), $this->get('/invite/unknown-token')];

        $user = User::factory()->admin()->create();
        $pages[] = $this->get('/');
        $pages[] = $this->get('/login');
        $pages[] = $this->actingAs($user, 'web')->get('/timeline');

        foreach ($pages as $page) {
            foreach (self::TAGS as $tag) {
                $page->assertSee($tag, false);
            }
        }
    }
}
