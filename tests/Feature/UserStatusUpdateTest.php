<?php

use App\Http\Middleware\DomainCheckMiddleware;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;

beforeEach(function () {
    Schema::create('organisation_users', function (Blueprint $table) {
        $table->id();
        $table->unsignedBigInteger('organisation_id');
        $table->string('first_name');
        $table->string('last_name');
        $table->string('email')->unique();
        $table->timestamp('email_verified_at')->nullable();
        $table->string('password');
        $table->boolean('is_active')->default(true);
        $table->rememberToken();
        $table->timestamps();
    });

    $this->userId = DB::table('organisation_users')->insertGetId([
        'organisation_id' => 1,
        'first_name' => 'Ada',
        'last_name' => 'Lovelace',
        'email' => 'ada@acme.test',
        'password' => bcrypt('password'),
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $this->user = User::query()->forOrganisation(1)->findOrFail($this->userId);

    session(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']]);
});

test('updateStatus flashes success on back office success', function () {
    Http::fake([
        '*/api/org-app/users/*/update-status' => Http::response(['message' => 'User updated'], 200),
    ]);

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->actingAs($this->user)
        ->post(route('users.update-status', $this->user), ['is_active' => false])
        ->assertRedirect(route('users.index'))
        ->assertInertiaFlash('type', 'success');
});

test('updateStatus flashes danger and not success on back office errors', function () {
    Http::fake([
        '*/api/org-app/users/*/update-status' => Http::response(['errors' => ['message' => 'Failed']], 422),
    ]);

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->actingAs($this->user)
        ->post(route('users.update-status', $this->user), ['is_active' => false])
        ->assertRedirect(route('users.index'))
        ->assertInertiaFlash('type', 'danger');
});

test('updateStatus returns 404 for users of another organisation', function () {
    $otherId = DB::table('organisation_users')->insertGetId([
        'organisation_id' => 999,
        'first_name' => 'Other',
        'last_name' => 'User',
        'email' => 'other@acme.test',
        'password' => bcrypt('password'),
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $otherUser = User::forOrganisation(999)->findOrFail($otherId);

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->actingAs($this->user)
        ->post(route('users.update-status', $otherUser), ['is_active' => false])
        ->assertNotFound();
});