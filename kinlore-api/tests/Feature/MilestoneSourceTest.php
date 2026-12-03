<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Milestone;
use Database\Seeders\MilestoneSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * One milestone source for the server, the web and the app (plan D14, task 1.13, test T1.12).
 */
class MilestoneSourceTest extends TestCase
{
    use RefreshDatabase;

    /** @return list<string> */
    private function ids(): array
    {
        $data = json_decode((string) file_get_contents(resource_path('milestones/milestones.json')), true, flags: JSON_THROW_ON_ERROR);

        return array_merge(...array_map(fn (array $stage): array => array_column($stage['milestones'], 'id'), $data['storyMilestones']));
    }

    public function test_every_milestone_has_one_image_and_every_image_a_milestone(): void
    {
        $ids = $this->ids();
        $images = array_map(fn (string $file): string => basename($file, '.png'), glob(resource_path('milestones/images/*.png')));
        sort($ids);
        sort($images);

        $this->assertCount(83, $ids);
        $this->assertSame($ids, $images);
        $this->assertFileDoesNotExist(database_path('seeders/milestones.json'));
    }

    public function test_seeder_fills_all_milestones_from_the_shared_file(): void
    {
        $this->seed(MilestoneSeeder::class);

        $this->assertSame(83, Milestone::count());
        $this->assertEqualsCanonicalizing($this->ids(), Milestone::pluck('id')->all());
    }
}
