<?php

declare(strict_types=1);

namespace App\Support;

use Carbon\Carbon;
use Carbon\CarbonInterface;
use DateTimeZone;

/**
 * The family time zone: the zone of the host that runs the server.
 * The database keeps every timestamp in UTC (config app.timezone). This zone decides the family's calendar day:
 * "today", ages, look-back, the date filters and the dates in exports and logs.
 * config('app.family_timezone') holds it; detect() finds it once, when the configuration loads.
 */
final class FamilyTime
{
    /** The family zone, e.g. 'Europe/Brussels'. */
    public static function zone(): string
    {
        return (string) (config('app.family_timezone') ?: 'UTC');
    }

    /** Today's calendar day of the family, as midnight UTC: the same form as the date columns (date_of_birth). */
    public static function today(): Carbon
    {
        return Carbon::parse(Carbon::now(self::zone())->toDateString(), 'UTC');
    }

    /** The instant in the family zone. */
    public static function local(CarbonInterface $instant): Carbon
    {
        return Carbon::instance($instant)->setTimezone(self::zone());
    }

    /** The start of a family calendar day ('Y-m-d'), in UTC: the form of the stored timestamps. */
    public static function startOfDayUtc(string $day): Carbon
    {
        return Carbon::parse($day, self::zone())->startOfDay()->utc();
    }

    /**
     * The zone of the host, in this order:
     * 1. TZ, when it names a zone (any system; the only way on Windows, which has no zone file to mount).
     * 2. /etc/host-localtime: docker-compose.yml mounts the host's /etc/localtime there (Linux and macOS).
     *    Not over /etc/localtime: in the image that is a link, so Docker would write over the link's target.
     *    The zone is the zoneinfo file with the same bytes, else the first zone with the same rule for today and later.
     * 3. /etc/localtime as a link to .../zoneinfo/<zone> (a host install on Linux or macOS).
     * 4. /etc/timezone (Debian and Ubuntu write the zone name there).
     * 5. /etc/localtime as a plain file, matched as in 2.
     * 6. UTC.
     */
    public static function detect(
        ?string $tz = null,
        string $hostLocaltime = '/etc/host-localtime',
        string $localtime = '/etc/localtime',
        string $timezoneFile = '/etc/timezone',
        string $zoneinfo = '/usr/share/zoneinfo',
    ): string {
        $tz ??= getenv('TZ') ?: null;
        if (self::valid($tz)) {
            return $tz;
        }

        $mounted = self::matchPath($hostLocaltime, $zoneinfo);
        if ($mounted !== null) {
            return $mounted;
        }

        if (is_link($localtime) && preg_match('#zoneinfo/(.+)$#', (string) readlink($localtime), $m) && self::valid($m[1])) {
            return $m[1];
        }

        $name = is_readable($timezoneFile) ? trim((string) file_get_contents($timezoneFile)) : '';
        if (self::valid($name)) {
            return $name;
        }

        return self::matchPath($localtime, $zoneinfo) ?? 'UTC';
    }

    /** The zone of a TZif file, or null when it is missing, a folder (Docker made it) or not a zone file. */
    private static function matchPath(string $path, string $zoneinfo): ?string
    {
        if (! is_file($path) || ! is_readable($path)) {
            return null;
        }
        $bytes = (string) file_get_contents($path);

        return str_starts_with($bytes, 'TZif') ? self::matchFile($bytes, $zoneinfo) : null;
    }

    private static function matchFile(string $bytes, string $zoneinfo): ?string
    {
        $rule = self::footer($bytes);
        $sameRule = null;
        foreach (DateTimeZone::listIdentifiers() as $zone) {
            $candidate = @file_get_contents("{$zoneinfo}/{$zone}");
            if ($candidate === false) {
                continue;
            }
            if ($candidate === $bytes) {
                return $zone;
            }
            // The host and the image can have different tzdata versions: then no file has the same bytes.
            if ($sameRule === null && $rule !== null && self::footer($candidate) === $rule) {
                $sameRule = $zone;
            }
        }

        return $sameRule;
    }

    /** The POSIX TZ rule at the end of a TZif version 2+ file, e.g. "CET-1CEST,M3.5.0,M10.5.0/3". */
    private static function footer(string $bytes): ?string
    {
        if (! str_starts_with($bytes, 'TZif') || ! preg_match('/\n([^\n]+)\n$/', $bytes, $m)) {
            return null;
        }

        return $m[1];
    }

    private static function valid(?string $zone): bool
    {
        return $zone !== null && $zone !== '' && in_array($zone, DateTimeZone::listIdentifiers(), true);
    }
}
