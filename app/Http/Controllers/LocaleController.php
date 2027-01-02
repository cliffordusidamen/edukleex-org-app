<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Validation\Rule;

class LocaleController extends Controller
{
    public function update(Request $request): RedirectResponse
    {
        $availableLocales = array_keys(config('app.available_locales', ['en' => 'English']));

        $validated = $request->validate([
            'locale' => ['required', 'string', Rule::in($availableLocales)],
        ]);

        $locale = $validated['locale'];

        $request->session()->put('locale', $locale);
        app()->setLocale($locale);
        Carbon::setLocale($locale);

        Cookie::queue(
            cookie(
                name: 'locale',
                value: $locale,
                minutes: 60 * 24 * 365,
                path: '/',
                sameSite: 'lax',
                httpOnly: false,
            ),
        );

        return back();
    }
}
