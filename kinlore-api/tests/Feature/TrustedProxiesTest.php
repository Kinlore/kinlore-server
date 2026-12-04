<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Providers\AppServiceProvider;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class TrustedProxiesTest extends TestCase
{
    public function test_the_trusted_proxies_come_from_the_config_so_a_value_in_the_env_file_counts(): void
    {
        // An address outside the default private networks, as a host install would set it in .env
        config(['app.trusted_proxies' => '100.64.0.7']);
        (new AppServiceProvider($this->app))->boot();
        Route::get('/_scheme', fn (Request $request): string => $request->getScheme());

        $from = fn (string $address) => $this->withServerVariables(['REMOTE_ADDR' => $address])
            ->get('http://localhost/_scheme', ['X-Forwarded-Proto' => 'https']);

        $from('100.64.0.7')->assertContent('https');
        // The default list is replaced, not extended
        $from('192.168.1.10')->assertContent('http');
    }

    public function test_without_a_setting_a_proxy_on_a_private_network_is_trusted(): void
    {
        Route::get('/_scheme', fn (Request $request): string => $request->getScheme());

        $this->withServerVariables(['REMOTE_ADDR' => '172.18.0.1'])
            ->get('http://localhost/_scheme', ['X-Forwarded-Proto' => 'https'])->assertContent('https');
        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.5'])
            ->get('http://localhost/_scheme', ['X-Forwarded-Proto' => 'https'])->assertContent('http');
    }
}
