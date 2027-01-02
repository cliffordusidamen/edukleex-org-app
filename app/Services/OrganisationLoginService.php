<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Str;

class OrganisationLoginService
{
    public function __construct(private BackOfficeService $backOffice) {}

    /**
     * Put the user's organisation in the session. Used on the central domain,
     * where the host does not identify the organisation.
     */
    public function establish(Request $request, User $user): ?array
    {
        if (! $user->is_active) {
            return null;
        }

        $organisation = $this->backOffice->getOrganisationDataById((int) $user->organisation_id);

        if (! $organisation) {
            return null;
        }

        $this->putInSession($request, $organisation);

        return $organisation;
    }

    public function putInSession(Request $request, array $organisation): void
    {
        $request->session()->put('__saas', [
            'organisation' => $organisation,
            'refresh_at' => time() + 3600,
        ]);

        $request->attributes->set('organisation', $organisation);
    }

    /**
     * Build the response after a successful login.
     */
    public function respondAfterLogin(Request $request, bool $twoFactor)
    {
        $wantsJson = $request->wantsJson();

        $jsonResponse = fn (array $extra = []) => response()->json(
            array_merge(['two_factor' => $twoFactor], $extra)
        );

        $user = $request->user();

        if ($user && isCentralHost($request->getHost())) {
            if (! $user->is_active) {
                // Let the active-user middleware handle deactivation.
                return $wantsJson
                    ? $jsonResponse()
                    : redirect()->intended(route('dashboard', absolute: false));
            }

            $organisation = $this->establish($request, $user);

            if (! $organisation) {
                Auth::logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();
                flashDanger(__('We could not find an organisation for your account. Please contact support.'));

                return $wantsJson
                    ? response()->json(['message' => __('Organisation not found for this account.')], 403)
                    : redirect('/login');
            }

            $handoffUrl = $this->handoffUrl($request, $user, $organisation);

            if ($handoffUrl) {
                return $wantsJson
                    ? $jsonResponse(['redirect' => $handoffUrl])
                    : redirect()->away($handoffUrl);
            }
        }

        return $wantsJson
            ? $jsonResponse()
            : redirect()->intended(route('dashboard', absolute: false));
    }

    /**
     * Build a short-lived signed handoff URL for an organisation's custom
     * domain. Returns null when the organisation has no custom domain or the
     * user is already on that domain.
     */
    public function handoffUrl(Request $request, User $user, array $organisation): ?string
    {
        $domain = $this->customDomain($organisation);

        if (! $domain || $domain === strtolower($request->getHost())) {
            return null;
        }

        $ttl = 120;
        $nonce = Str::random(40);

        Cache::put($this->nonceCacheKey($nonce), true, now()->addSeconds($ttl));

        $token = Crypt::encryptString(json_encode([
            'user_id' => $user->id,
            'organisation_id' => (int) $organisation['id'],
            'expires_at' => time() + $ttl,
            'nonce' => $nonce,
        ]));

        $scheme = $request->isSecure() ? 'https' : 'http';

        return $scheme.'://'.$domain.'/auth/handoff?token='.urlencode($token);
    }

    /**
     * Validate a handoff token on the tenant domain and return the user.
     * Tokens are short-lived and single-use.
     */
    public function consumeHandoff(string $token, int $organisationId): ?User
    {
        try {
            $payload = json_decode(Crypt::decryptString($token), true);
        } catch (\Throwable) {
            return null;
        }

        if (! is_array($payload)) {
            return null;
        }

        if (($payload['expires_at'] ?? 0) < time()) {
            return null;
        }

        if ((int) ($payload['organisation_id'] ?? 0) !== $organisationId) {
            return null;
        }

        $nonce = $payload['nonce'] ?? null;

        if (! is_string($nonce) || $nonce === '' || ! Cache::pull($this->nonceCacheKey($nonce))) {
            return null;
        }

        $userId = $payload['user_id'] ?? null;

        if (! $userId) {
            return null;
        }

        return User::query()
            ->where('organisation_id', $organisationId)
            ->where('is_active', true)
            ->find($userId);
    }

    public function customDomain(array $organisation): ?string
    {
        $domain = $organisation['custom_domain'] ?? null;

        if (! is_string($domain)) {
            return null;
        }

        $domain = strtolower(trim($domain));
        $domain = preg_replace('#^https?://#', '', $domain);
        $domain = explode('/', $domain)[0];
        $domain = trim($domain, '/');

        return $domain !== '' ? $domain : null;
    }

    private function nonceCacheKey(string $nonce): string
    {
        return 'auth.handoff.'.$nonce;
    }
}
