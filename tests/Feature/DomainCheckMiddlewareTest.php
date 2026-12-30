<?php

use App\Http\Middleware\DomainCheckMiddleware;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;

beforeEach(function () {
    config(['app.central_domain' => 'app.test']);
    config(['app.url' => 'http://app.test']);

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
        'organisation_id' => 7,
        'first_name' => 'Ada',
        'last_name' => 'Lovelace',
        'email' => 'ada@acme.test',
        'password' => bcrypt('password'),
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
});

test('refresh runs and updates session on central domain', function () {
    session([
        '__saas.organisation' => ['id' => 7, 'name' => 'Old Name', 'default_subdomain' => 'acme.test'],
        '__saas.refresh_at' => time() - 10,
    ]);

    Http::fake([
        '*/api/org-app/org-info*' => Http::response([
            'id' => 7,
            'name' => 'Refreshed Name',
            'custom_domain' => null,
        ]),
    ]);

    // Hit a public route that runs middleware
    $this->get('http://app.test/login');

    expect(session('__saas.organisation.name'))->toBe('Refreshed Name');
    expect(session('__saas.refresh_at'))->toBeGreaterThan(time());
});