<?php

namespace App\Http\Middleware;

use App\Services\BackOfficeService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * In-memory cache of loaded JSON translation dictionaries per locale.
     *
     * @var array<string, array<string, string>>
     */
    private static array $translationCache = [];

    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $locale = app()->getLocale();

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'locale' => $locale,
            'available_locales' => config('app.available_locales', ['en' => 'English']),
            'translations' => fn () => $this->loadTranslations($locale),
            'auth' => [
                'user' => $request->user(),
            ],
            'organisation' => fn () => $this->resolveOrganisation($request),
            'is_custom_domain' => isCustomDomainHost($request->getHost()),
            'app_domain' => config('app.domain'),
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }

    /**
     * Resolve organisation branding from the session, or establish it from
     * the authenticated user's organisation association.
     *
     * @return array<string, mixed>|null
     */
    private function resolveOrganisation(Request $request): ?array
    {
        $organisation = organisationOrNull();

        if (is_array($organisation) && isset($organisation['id'])) {
            return $organisation;
        }

        $user = $request->user();
        $organisationId = is_object($user) ? (int) ($user->organisation_id ?? 0) : 0;

        if ($organisationId <= 0) {
            return null;
        }

        $organisation = (new BackOfficeService())->getOrganisationDataById($organisationId);

        if (! is_array($organisation) || ! isset($organisation['id'])) {
            return null;
        }

        $request->session()->put('__saas', [
            'organisation' => $organisation,
            'refresh_at' => time() + 3600,
        ]);

        return $organisation;
    }

    /**
     * Load JSON translations for the given locale, falling back to English.
     *
     * @return array<string, string>
     */
    private function loadTranslations(string $locale): array
    {
        if (isset(self::$translationCache[$locale]) && ! app()->runningUnitTests()) {
            return self::$translationCache[$locale];
        }

        $fallbackLocale = (string) config('app.fallback_locale', 'en');
        $translations = $this->readJsonTranslations($fallbackLocale);

        if ($locale !== $fallbackLocale) {
            $translations = array_merge($translations, $this->readJsonTranslations($locale));
        }

        self::$translationCache[$locale] = $translations;

        return $translations;
    }

    /**
     * @return array<string, string>
     */
    private function readJsonTranslations(string $locale): array
    {
        $path = lang_path("{$locale}.json");

        if (! File::exists($path)) {
            return [];
        }

        $decoded = json_decode((string) File::get($path), true);

        return is_array($decoded) ? $decoded : [];
    }
}
