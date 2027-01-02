<?php

use App\Http\Middleware\DomainCheckMiddleware;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Inertia\Testing\AssertableInertia as Assert;

test('default locale is english and shared via inertia', function () {
    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->get('/login')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('locale', 'en')
            ->has('available_locales', 4)
            ->where('available_locales.en', 'English')
            ->where('available_locales.fr', 'Français')
            ->where('available_locales.es', 'Español')
            ->where('available_locales.pt', 'Português')
            ->where('translations.Dashboard', 'Dashboard')
            ->where('translations.Log in', 'Log in')
        );
});

test('user can switch locale to french, spanish, and portuguese', function (string $locale, string $expectedDashboard) {
    $response = $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->from('/login')
        ->post(route('locale.update'), ['locale' => $locale]);

    $response
        ->assertRedirect('/login')
        ->assertSessionHas('locale', $locale)
        ->assertPlainCookie('locale', $locale);

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withUnencryptedCookie('locale', $locale)
        ->get('/login')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('locale', $locale)
            ->where('translations.Dashboard', $expectedDashboard)
        );
})->with([
    'french' => ['fr', 'Tableau de bord'],
    'spanish' => ['es', 'Panel'],
    'portuguese' => ['pt', 'Painel'],
]);

test('switching to an unsupported locale fails validation', function () {
    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->from('/login')
        ->post(route('locale.update'), ['locale' => 'de'])
        ->assertRedirect('/login')
        ->assertSessionHasErrors('locale');
});

test('unsupported locale cookie falls back to english', function () {
    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withUnencryptedCookie('locale', 'de')
        ->get('/login')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('locale', 'en')
            ->where('translations.Dashboard', 'Dashboard')
        );
});

test('validation errors are translated for supported locales', function (string $locale, string $expectedFragment) {
    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withUnencryptedCookie('locale', $locale)
        ->from('/login')
        ->post(route('locale.update'), ['locale' => 'invalid'])
        ->assertRedirect('/login')
        ->assertSessionHasErrors('locale');

    $errors = session('errors');
    expect($errors->first('locale'))->toContain($expectedFragment);
})->with([
    'french' => ['fr', 'invalide'],
    'spanish' => ['es', 'no es válido'],
    'portuguese' => ['pt', 'inválido'],
]);

test('flash messages are translated for supported locales', function (string $locale, string $expectedMessage) {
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

    $userId = DB::table('organisation_users')->insertGetId([
        'organisation_id' => 1,
        'first_name' => 'Ada',
        'last_name' => 'Lovelace',
        'email' => 'ada@acme.test',
        'password' => bcrypt('password'),
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $user = User::query()->forOrganisation(1)->findOrFail($userId);

    session(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']]);

    Http::fake([
        '*/api/org-app/users/*/update-status' => Http::response(['message' => 'User updated'], 200),
    ]);

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withUnencryptedCookie('locale', $locale)
        ->actingAs($user)
        ->post(route('users.update-status', $user), ['is_active' => false])
        ->assertRedirect(route('users.index'))
        ->assertInertiaFlash('type', 'success')
        ->assertInertiaFlash('message', $expectedMessage);
})->with([
    'english' => ['en', 'User deactivated successfully.'],
    'french' => ['fr', 'Utilisateur désactivé avec succès.'],
    'spanish' => ['es', 'Usuario desactivado correctamente.'],
    'portuguese' => ['pt', 'Utilizador desativado com sucesso.'],
]);

test('all supported locale translation files have identical keys and placeholders', function () {
    $locales = ['en', 'fr', 'es', 'pt'];
    $en = json_decode((string) file_get_contents(lang_path('en.json')), true);

    expect($en)->toBeArray()->not->toBeEmpty();

    $enKeys = array_keys($en);
    sort($enKeys);

    foreach ($locales as $locale) {
        $data = json_decode((string) file_get_contents(lang_path("{$locale}.json")), true);

        expect($data)->toBeArray();

        $keys = array_keys($data);
        sort($keys);

        expect($keys)->toBe($enKeys);

        foreach ($data as $key => $value) {
            preg_match_all('/:[a-zA-Z_]+/', $key, $keyMatches);
            preg_match_all('/:[a-zA-Z_]+/', $value, $valueMatches);
            $expectedPlaceholders = $keyMatches[0];
            $actualPlaceholders = $valueMatches[0];
            sort($expectedPlaceholders);
            sort($actualPlaceholders);

            expect($actualPlaceholders)->toBe($expectedPlaceholders);
        }
    }
});
