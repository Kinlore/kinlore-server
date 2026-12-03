<?php

declare(strict_types=1);

namespace App\Logging;

use App\Support\FamilyTime;
use DateTimeZone;
use Illuminate\Log\Logger;

/**
 * Log lines carry the time of the family zone (the host's zone), so they match the clock of the person who reads them.
 * The daily file also changes at the family's midnight. Used as `tap` on the log channels in config/logging.php.
 */
class UseFamilyTimezone
{
    public function __invoke(Logger $logger): void
    {
        $monolog = $logger->getLogger();
        if ($monolog instanceof \Monolog\Logger) {
            $monolog->setTimezone(new DateTimeZone(FamilyTime::zone()));
        }
    }
}
