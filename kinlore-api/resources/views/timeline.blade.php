<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    @include('partials.favicon')
    <title>{{ __('web.timeline.title', ['name' => $familyName]) }}</title>
    <script>
        window.__KINLORE__ = {{ Js::from([
            'csrfToken' => csrf_token(),
            'familyName' => $familyName,
            'locale' => 'en',
            'time' => ['mode' => 'server', 'zone' => \App\Support\FamilyTime::zone()],
            'apiBase' => '/web/api/v1',
            'logoutUrl' => '/logout',
            'loginUrl' => '/login',
        ]) }};
    </script>
    @vite(['resources/web/main.tsx'])
</head>
<body>
<noscript>{{ __('web.timeline.noscript') }}</noscript>
<div id="app"></div>
</body>
</html>
