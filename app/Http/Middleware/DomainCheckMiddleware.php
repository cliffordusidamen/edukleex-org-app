<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use App\Services\BackOfficeService;

class DomainCheckMiddleware
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $isCentral = isCentralHost($request->getHost());
        $request->attributes->set('is_central_domain', $isCentral);

        if ($isCentral) {
            return $this->handleCentralDomain($request, $next);
        }

        $hasOrganisation = $request->session()->has('__saas.organisation');
        $refreshAt = (int) $request->session()->get('__saas.refresh_at', 0);

        if (!$hasOrganisation || time() >= $refreshAt) {
            $this->_refreshSessionData($request);
        }

        if (!$request->session()->has('__saas.organisation')) {
            abort(404, __('Not found - ER_DOMAIN_NOT_FOUND'));
        }

        $request->attributes->set('organisation', $request->session()->get('__saas.organisation'));

        return $next($request);
    }

    /**
     * The central domain has no organisation before login. Small organisations
     * stay here, and the organisation is set in the session from the user's
     * data after login. Refresh it by organisation id when it expires.
     */
    private function handleCentralDomain(Request $request, Closure $next): Response
    {
        $hasOrganisation = $request->session()->has('__saas.organisation');
        $refreshAt = (int) $request->session()->get('__saas.refresh_at', 0);

        if ($hasOrganisation && time() >= $refreshAt) {
            $this->_refreshSessionDataById($request);
        }

        if ($request->session()->has('__saas.organisation')) {
            $request->attributes->set('organisation', $request->session()->get('__saas.organisation'));
        }

        return $next($request);
    }

    private function _refreshSessionData(Request $request): array|null
    {
        $organisation = (new BackOfficeService())->getOrganisationData(
            app()->environment('local') ? (config('services.backoffice.dev_domain') ?: $request->getHost()) : $request->getHost()
        );

        if (empty($organisation)) {
            return null;
        }

        $request->session()->put('__saas', [
            'organisation' => $organisation,
            'refresh_at' => time() + 3600,
        ]);

        return $organisation;
    }

    private function _refreshSessionDataById(Request $request): array|null
    {
        $organisationId = (int) $request->session()->get('__saas.organisation.id');

        if ($organisationId <= 0) {
            return null;
        }

        $organisation = (new BackOfficeService())->getOrganisationDataById($organisationId);

        if (empty($organisation)) {
            return null;
        }

        $request->session()->put('__saas', [
            'organisation' => $organisation,
            'refresh_at' => time() + 3600,
        ]);

        return $organisation;
    }
}
