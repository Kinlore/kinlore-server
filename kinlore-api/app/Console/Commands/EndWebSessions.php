<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

/**
 * Ends browser sessions of the web timeline. The app's sign-ins (Bearer tokens) stay.
 */
#[Signature('kinlore:end-web-sessions {email? : The member to sign out} {--all : Sign out every member}')]
#[Description('Sign a member, or every member, out of the web timeline in all browsers')]
class EndWebSessions extends Command
{
    public function handle(): int
    {
        $email = $this->argument('email');
        if ($this->option('all') === ($email !== null)) {
            $this->error('Give one email address, or --all.');

            return self::FAILURE;
        }

        $users = $this->option('all')
            ? User::all()
            : User::where('email', strtolower(trim((string) $email)))->get();
        if ($users->isEmpty()) {
            $this->error('No user has this email address.');

            return self::FAILURE;
        }

        foreach ($users as $user) {
            $user->web_session_version++;
            // A new remember token stops the "keep me signed in" cookies as well
            $user->setRememberToken(Str::random(60));
            $user->save();
        }

        $this->info("Web sessions ended for {$users->count()} user(s). Their app sign-ins stay.");

        return self::SUCCESS;
    }
}
