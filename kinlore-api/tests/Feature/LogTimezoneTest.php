<?php

declare(strict_types=1);

namespace Tests\Feature;

use Illuminate\Support\Facades\Log;
use Monolog\Handler\TestHandler;
use Tests\TestCase;

/**
 * Log lines carry the family zone (FamilyTime), not UTC.
 */
class LogTimezoneTest extends TestCase
{
    public function test_log_lines_use_the_family_zone(): void
    {
        config(['app.family_timezone' => 'Asia/Tokyo', 'logging.channels.single.path' => storage_path('logs/tz-test.log')]);
        $logger = Log::channel('single');
        $handler = new TestHandler;
        $logger->getLogger()->pushHandler($handler);

        $logger->warning('time check');

        $this->assertSame('Asia/Tokyo', $handler->getRecords()[0]->datetime->getTimezone()->getName());
        @unlink(storage_path('logs/tz-test.log'));
    }
}
