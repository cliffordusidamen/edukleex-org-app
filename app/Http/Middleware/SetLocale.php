<?php

namespace App\Http\Middleware;

use Carbon\Carbon;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetLocale
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $availableLocales = array_keys(config('app.available_locales', ['en' => 'English']));
        $defaultLocale = config('app.locale', 'en');

        $cookieLocale = $request->cookie('locale');
        $sessionLocale = $request->hasSession() ? $request->session()->get('locale') : null;

        $locale = match (true) {
            is_string($cookieLocale) && in_array($cookieLocale, $availableLocales, true) => $cookieLocale,
            is_string($sessionLocale) && in_array($sessionLocale, $availableLocales, true) => $sessionLocale,
            default => $defaultLocale,
        };

        if (! in_array($locale, $availableLocales, true)) {
            $locale = 'en';
        }

        app()->setLocale($locale);
        Carbon::setLocale($locale);

        if ($request->hasSession() && $request->session()->get('locale') !== $locale) {
            $request->session()->put('locale', $locale);
        }

        return $next($request);
    }
}
