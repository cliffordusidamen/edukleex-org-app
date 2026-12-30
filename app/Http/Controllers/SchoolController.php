<?php

namespace App\Http\Controllers;

use App\Models\BillingPeriod;
use App\Models\Country;
use App\Models\School;
use App\Models\Subscription;
use App\Services\BackOfficeService;
use App\Services\SaasService;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;

class SchoolController extends Controller
{

    public function index()
    {
        $schools = School::with('country')->get()->append(['logo_url']);
        $countries = Country::getCountriesList();

        return inertia('schools/index', compact('schools', 'countries'));
    }

    public function show(Request $request, School $school, string $tab = 'overview')
    {
        if ($school->organisation_id != session('__saas.organisation.id')) {
            abort(404);
        }

        $allowedTabs = ['overview', 'employees', 'subscriptions'];
        if (!in_array($tab, $allowedTabs, true)) {
            abort(404);
        }

        $school->load(['country', 'currentSubscription'])->append(['logo_url']);

        $data = [
            'school' => $school,
            'tab' => $tab,
        ];

        if ($tab === 'overview' || $tab === 'subscriptions') {
            $today = now()->toDateString();
            $currentTermExternalId = $school->current_term_external_id;

            $billingPeriodsQuery = fn () => $school->billingPeriods()
                ->with(['coveredSeats'])
                ->withCount([
                    'seatAllocations as covered_allocations_count' => fn ($query) => $query->where('status', 'covered'),
                    'seatAllocations as uncovered_allocations_count' => fn ($query) => $query->where('status', 'uncovered'),
                ]);

            if ($tab === 'subscriptions') {
                $billingPeriods = $billingPeriodsQuery()
                    ->orderByDesc('term_end_date')
                    ->orderByDesc('id')
                    ->limit(20)
                    ->get();

                $currentPeriod = ($currentTermExternalId !== null
                    ? $billingPeriods->first(fn (BillingPeriod $period) => $period->external_term_id === $currentTermExternalId)
                    : null)
                    ?? $billingPeriods->first(
                        fn (BillingPeriod $period) => $period->term_start_date->toDateString() <= $today
                            && $period->term_end_date->toDateString() >= $today,
                    )
                    ?? $billingPeriods->first();

                $data['billingPeriods'] = $billingPeriods
                    ->map(fn (BillingPeriod $period) => $this->formatBillingPeriod($period))
                    ->values();
            } else {
                $currentPeriod = ($currentTermExternalId !== null
                    ? $billingPeriodsQuery()->where('external_term_id', $currentTermExternalId)->first()
                    : null)
                    ?? $billingPeriodsQuery()
                        ->whereDate('term_start_date', '<=', $today)
                        ->whereDate('term_end_date', '>=', $today)
                        ->orderByDesc('term_end_date')
                        ->orderByDesc('id')
                        ->first()
                    ?? $billingPeriodsQuery()
                        ->orderByDesc('term_end_date')
                        ->orderByDesc('id')
                        ->first();
            }

            $data['statusSummary'] = [
                'current_session_external_id' => $school->current_session_external_id,
                'current_session_name' => $school->current_session_name,
                'current_term_external_id' => $school->current_term_external_id,
                'current_term_name' => $school->current_term_name,
                'current_term_start_date' => $school->current_term_start_date?->format('Y-m-d'),
                'current_term_end_date' => $school->current_term_end_date?->format('Y-m-d'),
                'current_enrolment_count' => $school->current_enrolment_count,
                'saas_term_state_synced_at' => $school->saas_term_state_synced_at?->toIso8601String(),
                'subscription' => $this->formatSubscription($school->currentSubscription),
                'billing_period' => $currentPeriod ? $this->formatBillingPeriod($currentPeriod) : null,
                'coverage' => $this->resolveCoverage($currentPeriod, $school->current_enrolment_count),
            ];
        }

        if ($tab === 'employees') {
            $employees = $this->saasService->getEmployees($school, $request->query('page', 1));

            $data['employees'] = $employees;
        }

        return inertia('schools/show', $data);
    }

    /**
     * @return array<string, mixed>|null
     */
    private function formatSubscription(?Subscription $subscription): ?array
    {
        if (! $subscription) {
            return null;
        }

        return [
            'id' => $subscription->id,
            'status' => $subscription->status,
            'plan_code' => $subscription->plan_code_snapshot,
            'plan_name' => $subscription->plan_name_snapshot,
            'currency' => $subscription->currency,
            'daily_rate_minor' => $subscription->daily_rate_minor,
            'trial_start' => $subscription->trial_start?->format('Y-m-d'),
            'trial_end' => $subscription->trial_end?->format('Y-m-d'),
            'valid_from' => $subscription->valid_from?->format('Y-m-d'),
            'valid_to' => $subscription->valid_to?->format('Y-m-d'),
            'grace_ends_at' => $subscription->grace_ends_at?->format('Y-m-d'),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formatBillingPeriod(BillingPeriod $period): array
    {
        $coverage = $this->resolveCoverage($period, null);

        return [
            'id' => $period->id,
            'external_term_id' => $period->external_term_id,
            'external_session_id' => $period->external_session_id,
            'term_start_date' => $period->term_start_date->format('Y-m-d'),
            'term_end_date' => $period->term_end_date->format('Y-m-d'),
            'billable_days' => $period->billable_days,
            'daily_rate_minor' => $period->daily_rate_minor,
            'seat_price_minor' => $period->seat_price_minor,
            'currency' => $period->currency,
            'status' => $period->status,
            'enrolment_count' => $coverage['total_students'],
            'covered_students' => $coverage['covered_students'],
            'uncovered_students' => $coverage['uncovered_students'],
            'seat_capacity' => $coverage['seat_capacity'],
            'calculated_at' => $coverage['calculated_at'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function resolveCoverage(?BillingPeriod $period, ?int $schoolEnrolmentCount): array
    {
        $coveredSeats = $period?->coveredSeats;
        $coveredAllocations = (int) ($period?->covered_allocations_count ?? 0);
        $uncoveredAllocations = (int) ($period?->uncovered_allocations_count ?? 0);
        $hasAllocations = ($coveredAllocations + $uncoveredAllocations) > 0;

        $totalStudents = $schoolEnrolmentCount
            ?? $coveredSeats?->enrolment_count
            ?? $period?->enrolment_count
            ?? ($hasAllocations ? $coveredAllocations + $uncoveredAllocations : null);

        $seatCapacity = $coveredSeats?->covered_count;

        if ($totalStudents !== null && $seatCapacity !== null) {
            $coveredStudents = min($totalStudents, $seatCapacity);
            $uncoveredStudents = max(0, $totalStudents - $seatCapacity);
            $source = 'covered_seats';
        } elseif ($hasAllocations) {
            $coveredStudents = $coveredAllocations;
            $uncoveredStudents = $uncoveredAllocations;
            $source = 'allocations';
        } elseif ($totalStudents !== null) {
            $coveredStudents = 0;
            $uncoveredStudents = $totalStudents;
            $source = 'school_enrolment';
        } else {
            $coveredStudents = null;
            $uncoveredStudents = null;
            $source = 'none';
        }

        $unusedSeats = ($seatCapacity !== null && $totalStudents !== null)
            ? max(0, $seatCapacity - $totalStudents)
            : null;

        return [
            'total_students' => $totalStudents,
            'covered_students' => $coveredStudents,
            'uncovered_students' => $uncoveredStudents,
            'seat_capacity' => $seatCapacity,
            'unused_seats' => $unusedSeats,
            'payment_total_minor' => $coveredSeats?->payment_total_minor,
            'next_seat_credit_minor' => $coveredSeats?->next_seat_credit_minor,
            'currency' => $period?->currency,
            'calculated_at' => $coveredSeats?->calculated_at?->toIso8601String(),
            'source' => $source,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function schoolRules(bool $creating): array
    {
        $rules = [
            'name' => ['required', 'string', 'min:3', 'max:100'],
            'slogan' => ['sometimes', 'nullable', 'string', 'max:150'],
            'country_id' => ['required', 'integer', 'exists:countries,id'],
            'custom_domain' => ['sometimes', 'nullable', 'string', 'max:150'],
            'primary_color' => ['sometimes', 'nullable', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'foreground_color' => ['sometimes', 'nullable', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'has_multiple_programmes' => ['sometimes', 'boolean'],
            'logo' => ['sometimes', 'nullable', 'image', 'max:2048', 'mimes:jpg,jpeg,png,wmp'],
        ];

        if ($creating) {
            $rules['default_subdomain'] = ['required', 'string', 'max:25'];
        }

        return $rules;
    }

    public function store(Request $request)
    {
        $validated = $request->validate($this->schoolRules(true));

        try {
            /** @var ?UploadedFile */
            $logo = $request->file('logo');

            $resp = $this->backOfficeService->createSchool(
                collect($validated)->except('logo')->all(),
                $logo
            );

            if (isset($resp['errors'])) {
                return redirect()
                    ->route('schools.index')
                    ->withErrors($resp['errors']);
            }
            
        } catch (\Exception $e) {
            report($e);

            return redirect()
                ->route('schools.index')
                ->withErrors(['message' => 'Failed to create school. Please try again.']);
        }

        return redirect()->route('schools.index');
    }

    public function update(Request $request, School $school)
    {
        if (empty($school->id) || $school->organisation_id != session('__saas.organisation.id')) {
            abort(404);
        }

        $validated = $request->validate($this->schoolRules(false));

        try {
            /** @var ?UploadedFile */
            $logo = $request->file('logo');

            $resp = $this->backOfficeService->updateSchool(
                $school->id,
                collect($validated)->except('logo')->all(),
                $logo
            );

            if (isset($resp['errors'])) {
                return redirect()
                    ->route('schools.index')
                    ->withErrors($resp['errors']);
            }
            
        } catch (\Exception $e) {
            report($e);

            return redirect()
                ->route('schools.index')
                ->withErrors(['message' => 'Failed to update school. Please try again.']);
        }

        return redirect()->route('schools.index');
    }

    public function storeEmployee(Request $request, School $school)
    {
        try {
            if (empty($school->id) || $school->organisation_id != session('__saas.organisation.id')) {
                return redirect()
                    ->route('schools.show.employees', ['school' => $school->id])
                    ->withErrors(['message' => 'School not found.']);
            }

            $resp = $this->saasService->saveEmployee($school, $request->except(['_token', '_method']));

            // Any non-array / empty response means the employee was NOT saved.
            // (SaasService normalises all HTTP failures to an `errors` key,
            // but guard here as well so a silent null can never flash success.)
            if (!is_array($resp) || $resp === [] || isset($resp['errors']) || isset($resp['error']) || ($resp['success'] ?? null) === false) {
                // Log::warning('storeEmployee failed', [
                //     'school_id' => $school->id,
                //     'response' => $resp,
                // ]);

                $errors = is_array($resp) ? ($resp['errors'] ?? null) : null;

                if (is_string($errors)) {
                    $errors = ['message' => $errors];
                }

                if (!is_array($errors) || $errors === []) {
                    $fallback = is_array($resp) ? ($resp['message'] ?? $resp['error'] ?? null) : null;
                    $fallback = is_string($fallback) ? $fallback : json_encode($fallback);
                    $errors = ['message' => $fallback !== '' && $fallback !== 'null'
                        ? $fallback
                        : 'Failed to create employee. The employee was not saved.'];
                }

                // Flatten to strings and guarantee a `message` key carrying the
                // actual SaaS error, so the frontend can display it directly.
                $errors = collect($errors)->mapWithKeys(function ($value, $key) {
                    if (is_array($value)) {
                        $value = implode(' ', array_map(fn ($v) => is_string($v) ? $v : json_encode($v), $value));
                    } elseif (!is_string($value)) {
                        $value = json_encode($value);
                    }

                    // Numeric keys (e.g. ['Base URL not set']) carry the actual
                    // error but have no field name — expose them as `message`.
                    if (is_int($key)) {
                        $key = 'message';
                    }

                    return [$key => $value];
                })->all();

                if (empty($errors['message'])) {
                    $errors['message'] = implode(' ', array_values($errors));
                }

                if (is_array($resp) && isset($resp['status'])) {
                    $errors['message'] .= ' (status: ' . $resp['status'] . ')';
                }

                return redirect()
                    ->route('schools.show.employees', ['school' => $school->id])
                    ->withErrors($errors)
                    ->withInput();
            }
        } catch (\Throwable $e) {
            report($e);

            return redirect()
                ->route('schools.show.employees', ['school' => $school->id])
                ->withErrors(['message' => 'Failed to create employee. Please try again.'])
                ->withInput();
        }

        return redirect()
            ->route('schools.show.employees', ['school' => $school->id])
            ->with('success', 'Employee added successfully.');
    }
}
