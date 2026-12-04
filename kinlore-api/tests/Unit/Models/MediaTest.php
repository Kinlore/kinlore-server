<?php

declare(strict_types=1);

namespace Tests\Unit\Models;

use App\Models\Media;
use PHPUnit\Framework\TestCase;

class MediaTest extends TestCase
{
    public function test_format_bytes(): void
    {
        $this->assertSame(' bytes', Media::formatBytes(null));
        $this->assertSame('0 bytes', Media::formatBytes(0));
        $this->assertSame('1023 bytes', Media::formatBytes(1023));
        $this->assertSame('1.00 KB', Media::formatBytes(1024));
        $this->assertSame('1.00 MB', Media::formatBytes(1048576));
        $this->assertSame('1.00 GB', Media::formatBytes(1073741824));
    }
}
