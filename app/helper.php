<?php

use Illuminate\Support\Facades\Session;
use Inertia\Inertia;

if (! function_exists('organisation')) {
    function organisation($key = null)
    {
        $organisation = session('__saas.organisation');

        if (!$organisation) {
            abort(403, 'No organisation selected');
        }

        if ($key) {
            return $organisation[$key] ?? null;
        }

        return $organisation;
    }
}

if (! function_exists('organisationOrNull')) {
    function organisationOrNull($key = null)
    {
        $organisation = session('__saas.organisation');

        if (!$organisation) {
            return null;
        }

        if ($key) {
            return $organisation[$key] ?? null;
        }

        return $organisation;
    }
}

if (! function_exists('centralDomain')) {
    function centralDomain(): string
    {
        $value = strtolower((string) config('app.central_domain', ''));

        if ($value === '') {
            return '';
        }

        // Accept a value with a port (for example localhost:8008); use the host only.
        return (string) (parse_url(str_contains($value, '://') ? $value : 'http://'.$value, PHP_URL_HOST) ?: $value);
    }
}

if (! function_exists('isCentralHost')) {
    function isCentralHost(?string $host = null): bool
    {
        $host = strtolower($host ?? request()->getHost());
        $host = (string) (parse_url(str_contains($host, '://') ? $host : 'http://'.$host, PHP_URL_HOST) ?: $host);
        $central = centralDomain();

        return $central !== '' && $host === $central;
    }
}

if (! function_exists('isCustomDomainHost')) {
    /**
     * True when the current host is an organisation's own custom domain.
     * Central and default subdomain hosts return false.
     */
    function isCustomDomainHost(?string $host = null): bool
    {
        $host = strtolower(trim($host ?? request()->getHost()));
        $host = (string) (parse_url(str_contains($host, '://') ? $host : 'http://'.$host, PHP_URL_HOST) ?: $host);
        $host = preg_replace('/^www\./', '', $host);

        if ($host === '' || isCentralHost($host)) {
            return false;
        }

        $domain = organisationOrNull('custom_domain');

        if (! is_string($domain) || trim($domain) === '') {
            return false;
        }

        $domain = strtolower(trim($domain));
        $domain = preg_replace('#^https?://#', '', $domain);
        $domain = explode('/', $domain)[0];
        $domain = preg_replace('/^www\./', '', trim($domain));

        return $domain !== '' && $host === $domain;
    }
}

if (!function_exists('flashMessage')) {
    /**
     * Set a flash message of a given type.
     *
     * @param string $type    Type of message: success, danger, warning, info
     * @param string $message The main message text
     * @param array  $data    Optional extra data to flash along with the message
     *
     * @return void
     */
    function flashMessage(string $type, string $message, array $data = []): void
    {
        Inertia::flash([
            'type' => $type,
            'message' => $message,
            'data' => $data,
        ]);
    }
}

if (!function_exists('flashSuccess')) {
    function flashSuccess(string $message, array $data = []): void
    {
        flashMessage('success', $message, $data);
    }
}

if (!function_exists('flashDanger')) {
    function flashDanger(string $message, array $data = []): void
    {
        flashMessage('danger', $message, $data);
    }
}

if (!function_exists('flashWarning')) {
    function flashWarning(string $message, array $data = []): void
    {
        flashMessage('warning', $message, $data);
    }
}

if (!function_exists('flashInfo')) {
    function flashInfo(string $message, array $data = []): void
    {
        flashMessage('info', $message, $data);
    }
}

if (!function_exists('isProduction')) {
    function isProduction()
    {
        return app()->environment('production');
    }
}
