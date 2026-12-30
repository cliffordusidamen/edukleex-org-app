<?php

use App\Models\School;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

beforeEach(function () {
    Schema::create('countries', function (Blueprint $table) {
        $table->increments('id');
        $table->string('name');
    });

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

    Schema::create('schools', function (Blueprint $table) {
        $table->id();
        $table->unsignedBigInteger('organisation_id');
        $table->string('name');
        $table->string('default_subdomain')->unique();
        $table->timestamps();
    });

    DB::table('countries')->insert(['id' => 1, 'name' => 'Nigeria']);

    DB::table('schools')->insert([
        ['organisation_id' => 1, 'name' => 'Org1 School', 'default_subdomain' => 'org1.test', 'created_at' => now(), 'updated_at' => now()],
        ['organisation_id' => 2, 'name' => 'Org2 School', 'default_subdomain' => 'org2.test', 'created_at' => now(), 'updated_at' => now()],
    ]);

    DB::table('organisation_users')->insert([
        ['organisation_id' => 1, 'first_name' => 'A', 'last_name' => 'B', 'email' => 'a@x.test', 'password' => bcrypt('password'), 'is_active' => true, 'created_at' => now(), 'updated_at' => now()],
        ['organisation_id' => 2, 'first_name' => 'C', 'last_name' => 'D', 'email' => 'c@x.test', 'password' => bcrypt('password'), 'is_active' => true, 'created_at' => now(), 'updated_at' => now()],
    ]);
});

test('without session, queries are not filtered by organisation', function () {
    expect(School::query()->count())->toBe(2);
    expect(User::query()->count())->toBe(2);
});

test('with session organisation, queries are filtered', function () {
    session(['__saas.organisation' => ['id' => 1, 'name' => 'Org1']]);

    expect(School::query()->count())->toBe(1);
    expect(User::query()->count())->toBe(1);
});

test('forOrganisation bypasses the session filter', function () {
    session(['__saas.organisation' => ['id' => 1, 'name' => 'Org1']]);

    expect(School::forOrganisation(2)->count())->toBe(1);
    expect(User::forOrganisation(2)->count())->toBe(1);
});