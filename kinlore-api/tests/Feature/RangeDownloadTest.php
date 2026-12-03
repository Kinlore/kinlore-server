<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Moment;
use App\Models\User;
use Aws\CommandInterface;
use Aws\Result;
use Aws\S3\S3Client;
use GuzzleHttp\Promise\Create;
use GuzzleHttp\Psr7\Utils;
use Illuminate\Filesystem\AwsS3V3Adapter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use League\Flysystem\AwsS3V3\AwsS3V3Adapter as FlysystemS3Adapter;
use League\Flysystem\Filesystem;
use Tests\TestCase;

/**
 * Resumable downloads of originals (plan D11, task 1.11, test T1.10).
 */
class RangeDownloadTest extends TestCase
{
    use RefreshDatabase;

    private string $bytes;

    /** @var list<string|null> Range headers the fake S3 storage received */
    private array $s3Ranges = [];

    protected function setUp(): void
    {
        parent::setUp();
        $this->bytes = random_bytes(1000);
    }

    public function test_ranges_on_the_local_disk(): void
    {
        $moment = Moment::factory()->create(['mime_type' => 'video/mp4']);
        Storage::disk('seaweedfs')->put($moment->getRawOriginal('photo_url'), $this->bytes);

        $this->assertRanges($moment);
    }

    public function test_ranges_on_s3_storage_ask_s3_for_the_range_only(): void
    {
        $moment = Moment::factory()->create(['mime_type' => 'video/mp4']);
        $this->fakeS3();

        $this->assertRanges($moment);
        $this->assertContains('bytes=0-99', $this->s3Ranges);
        $this->assertContains('bytes=990-999', $this->s3Ranges);
        $this->assertContains('bytes=100-999', $this->s3Ranges);
    }

    public function test_ranges_need_the_download_permission_and_work_on_the_web_urls(): void
    {
        $moment = Moment::factory()->create();
        Storage::disk('seaweedfs')->put($moment->getRawOriginal('photo_url'), $this->bytes);

        Sanctum::actingAs(User::factory()->family(['can_download' => false])->create());
        $this->get("/api/v1/moments/{$moment->id}/file/original", ['Range' => 'bytes=0-99'])->assertForbidden();

        $this->actingAs(User::factory()->family()->create(), 'web');
        $response = $this->get("/web/api/v1/moments/{$moment->id}/file/original", ['Range' => 'bytes=0-99'])->assertStatus(206);
        $this->assertSame(substr($this->bytes, 0, 100), $response->streamedContent());
    }

    public function test_head_sends_the_headers_without_the_file(): void
    {
        $moment = Moment::factory()->create();
        Storage::disk('seaweedfs')->put($moment->getRawOriginal('photo_url'), $this->bytes);
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->call('HEAD', "/api/v1/moments/{$moment->id}/file/original")->assertOk()
            ->assertHeader('Accept-Ranges', 'bytes')
            ->assertHeader('Content-Length', '1000');
        $this->call('HEAD', "/api/v1/moments/{$moment->id}/file/original", server: ['HTTP_RANGE' => 'bytes=10-19'])->assertStatus(206)
            ->assertHeader('Content-Range', 'bytes 10-19/1000')
            ->assertHeader('Content-Length', '10');
    }

    private function assertRanges(Moment $moment): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $url = "/api/v1/moments/{$moment->id}/file/original";

        $whole = $this->get($url)->assertOk()
            ->assertHeader('Accept-Ranges', 'bytes')
            ->assertHeader('Content-Length', '1000');
        $this->assertSame($this->bytes, $whole->streamedContent());
        $etag = $whole->headers->get('ETag');
        $this->assertNotEmpty($etag);
        $this->assertNotEmpty($whole->headers->get('Last-Modified'));

        $first = $this->get($url, ['Range' => 'bytes=0-99'])->assertStatus(206)
            ->assertHeader('Content-Range', 'bytes 0-99/1000')
            ->assertHeader('Content-Length', '100');
        $this->assertSame(substr($this->bytes, 0, 100), $first->streamedContent());

        $last = $this->get($url, ['Range' => 'bytes=-10'])->assertStatus(206)->assertHeader('Content-Range', 'bytes 990-999/1000');
        $this->assertSame(substr($this->bytes, -10), $last->streamedContent());

        $rest = $this->get($url, ['Range' => 'bytes=100-', 'If-Range' => $etag])->assertStatus(206)
            ->assertHeader('Content-Range', 'bytes 100-999/1000');
        $this->assertSame($this->bytes, $first->streamedContent().$rest->streamedContent(), 'the two parts make the file');

        $this->get($url, ['Range' => 'bytes=1000-'])->assertStatus(416)->assertHeader('Content-Range', 'bytes */1000');

        $old = $this->get($url, ['Range' => 'bytes=100-', 'If-Range' => '"an-old-etag"'])->assertOk();
        $this->assertSame($this->bytes, $old->streamedContent());

        $two = $this->get($url, ['Range' => 'bytes=0-9,20-29'])->assertOk();
        $this->assertSame($this->bytes, $two->streamedContent());
    }

    /** The seaweedfs disk on S3 storage, with a client that answers from $this->bytes. */
    private function fakeS3(): void
    {
        $handler = function (CommandInterface $command) {
            $this->s3Ranges[] = $command['Range'] ?? null;

            if ($command->getName() === 'HeadObject') {
                return Create::promiseFor(new Result(['ContentLength' => strlen($this->bytes)]));
            }
            $this->assertSame('GetObject', $command->getName());
            $body = $this->bytes;
            if (isset($command['Range']) && preg_match('/^bytes=(\d+)-(\d*)$/', $command['Range'], $m)) {
                $end = $m[2] === '' ? strlen($body) - 1 : (int) $m[2];
                $body = substr($body, (int) $m[1], $end - (int) $m[1] + 1);
            }

            return Create::promiseFor(new Result(['Body' => Utils::streamFor($body), 'ContentLength' => strlen($body)]));
        };

        $client = new S3Client(['region' => 'us-east-1', 'version' => 'latest', 'credentials' => false, 'handler' => $handler]);
        $adapter = new FlysystemS3Adapter($client, 'kinlore');
        Storage::set('seaweedfs', new AwsS3V3Adapter(new Filesystem($adapter), $adapter, ['bucket' => 'kinlore'], $client));
    }
}
