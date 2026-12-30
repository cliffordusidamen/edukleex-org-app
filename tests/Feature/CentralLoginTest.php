<?php

use Illuminate\Database\Schema\Blueprint;
use Illuminate\Http\Client\Request as HttpClientRequest;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;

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
        $table->text('two_factor_secret')->nullable();
        $table->text('two_factor_recovery_codes')->nullable();
        $table->timestamp('two_factor_confirmed_at')->nullable();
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

test('small organisation logs in on the central domain and stays there', function () {
    Http::fake([
        '*/api/org-app/org-info*' => Http::response([
            'id' => 7,
            'name' => 'Acme Education',
            'custom_domain' => null,
        ]),
    ]);

    $response = $this->post('http://app.test/login', [
        'email' => 'ada@acme.test',
        'password' => 'password',
    ]);

    $response->assertRedirect('/dashboard');
    $this->assertAuthenticated();
    $this->assertSame(7, session('__saas.organisation.id'));

    Http::assertSent(fn (HttpClientRequest $request) => str_contains($request->url(), 'organisation_id=7'));
});

test('organisation with a custom domain is redirected there with a handoff token', function () {
    Http::fake([
        '*/api/org-app/org-info*' => Http::response([
            'id' => 7,
            'name' => 'Ministry of Education',
            'custom_domain' => 'portal.ministry.test',
        ]),
    ]);

    $response = $this->post('http://app.test/login', [
        'email' => 'ada@acme.test',
        'password' => 'password',
    ]);

    $location = $response->headers->get('Location');
    expect($location)->toStartWith('http://portal.ministry.test/auth/handoff?token=');
    $this->assertAuthenticated();
});

test('handoff token completes login on the custom domain', function () {
    Http::fake(function (HttpClientRequest $request) {
        $host = $request->header('x-website')[0] ?? '';

        return Http::response([
            'id' => 7,
            'name' => 'Ministry of Education',
            'custom_domain' => 'portal.ministry.test',
            'host' => $host,
        ]);
    });

    $loginResponse = $this->post('http://app.test/login', [
        'email' => 'ada@acme.test',
        'password' => 'password',
    ]);

    $location = $loginResponse->headers->get('Location');
    parse_str(parse_url($location, PHP_URL_QUERY), $query);

    $this->post('http://app.test/logout');
    $this->assertGuest();

    $handoffResponse = $this->get('http://portal.ministry.test/auth/handoff?token='.urlencode($query['token']));

    $handoffResponse->assertRedirect('/dashboard');
    $this->assertAuthenticated();
    $this->assertSame(7, session('__saas.organisation.id'));
});

test('handoff token is single-use', function () {
    Http::fake([
        '*' => Http::response([
            'id' => 7,
            'name' => 'Ministry of Education',
            'custom_domain' => 'portal.ministry.test',
        ]),
    ]);

    $loginResponse = $this->post('http://app.test/login', [
        'email' => 'ada@acme.test',
        'password' => 'password',
    ]);

    $location = $loginResponse->headers->get('Location');
    parse_str(parse_url($location, PHP_URL_QUERY), $query);

    $this->get('http://portal.ministry.test/auth/handoff?token='.urlencode($query['token']))
        ->assertRedirect('/dashboard');

    $this->post('http://portal.ministry.test/logout');
    $this->assertGuest();

    $this->get('http://portal.ministry.test/auth/handoff?token='.urlencode($query['token']))
        ->assertRedirect('/login');
    $this->assertGuest();
});
