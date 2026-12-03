@extends('layouts.page')

@section('title', __('web.login.title'))

@section('content')
    <h1>{{ __('web.login.heading', ['name' => $instanceName]) }}</h1>
    <p>{{ __('web.login.intro') }}</p>

    @error('email')
        <div class="alert" role="alert">
            <p id="email-error">{{ $message }}</p>
        </div>
    @enderror

    <form method="post" action="{{ url('/login') }}" novalidate>
        @csrf
        <label for="email">{{ __('web.login.email') }}</label>
        <input id="email" name="email" type="email" autocomplete="username" required value="{{ old('email') }}"
            @error('email') aria-invalid="true" aria-describedby="email-error" @enderror>
        <label for="password">{{ __('web.login.password') }}</label>
        <input id="password" name="password" type="password" autocomplete="current-password" required
            @error('password') aria-invalid="true" aria-describedby="password-error" @enderror>
        @error('password')<p class="error" id="password-error">{{ $message }}</p>@enderror
        <label class="check"><input name="remember" type="checkbox" value="1" @checked(old('remember'))> {{ __('web.login.remember') }}</label>
        <button type="submit">{{ __('web.login.submit') }}</button>
    </form>
@endsection
