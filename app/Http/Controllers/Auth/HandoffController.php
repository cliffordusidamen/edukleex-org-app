<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Services\OrganisationLoginService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class HandoffController extends Controller
{
    /**
     * Complete a login that started on the central domain. Runs on the
     * organisation's custom domain after DomainCheckMiddleware resolves it.
     */
    public function __invoke(Request $request, OrganisationLoginService $logins)
    {
        $token = (string) $request->query('token', '');
        $organisation = session('__saas.organisation');

        if ($token === '' || empty($organisation['id'])) {
            return redirect('/login');
        }

        $user = $logins->consumeHandoff($token, (int) $organisation['id']);

        if (! $user) {
            flashDanger(__('This sign-in link is invalid or has expired. Please log in again.'));

            return redirect('/login');
        }

        Auth::login($user, false);
        $request->session()->regenerate();
        $logins->putInSession($request, $organisation);

        return redirect()->intended(route('dashboard', absolute: false));
    }
}
