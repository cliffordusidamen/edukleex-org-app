<?php

namespace App\Http\Controllers;

use App\Models\Charge;
use App\Models\Payment;
use App\Models\School;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class InvoiceController extends Controller
{
    public function index(Request $request)
    {
        $search = trim((string) $request->query('search', ''));
        $schoolId = $request->query('school_id');
        $status = trim((string) $request->query('status', ''));

        $baseQuery = Charge::query()
            ->issued()
            ->forCurrentOrganisation();

        $summary = $this->buildSummary(clone $baseQuery);

        $availableStatuses = (clone $baseQuery)
            ->distinct()
            ->orderBy('status')
            ->pluck('status')
            ->map(fn ($value) => strtolower((string) $value) === Charge::STATUS_VOIDED ? Charge::STATUS_VOID : strtolower((string) $value))
            ->unique()
            ->values()
            ->all();

        $query = (clone $baseQuery)
            ->with(['billingPeriod.school.country']);

        if ($search !== '') {
            $pattern = '%'.mb_strtolower($search).'%';

            $query->where(function (Builder $builder) use ($pattern) {
                $builder
                    ->whereRaw('LOWER(invoice_number) LIKE ?', [$pattern])
                    ->orWhereHas('billingPeriod', function (Builder $periodQuery) use ($pattern) {
                        $periodQuery
                            ->whereRaw('LOWER(external_term_id) LIKE ?', [$pattern])
                            ->orWhereHas('school', function (Builder $schoolQuery) use ($pattern) {
                                $schoolQuery->whereRaw('LOWER(name) LIKE ?', [$pattern]);
                            });
                    });
            });
        }

        if ($schoolId !== null && $schoolId !== '' && ctype_digit((string) $schoolId)) {
            $query->whereHas('billingPeriod', function (Builder $periodQuery) use ($schoolId) {
                $periodQuery->where('school_id', (int) $schoolId);
            });
        }

        if ($status !== '') {
            $normalizedStatus = strtolower($status);
            $today = now()->toDateString();

            if ($normalizedStatus === 'overdue') {
                $query
                    ->whereNull('voided_at')
                    ->whereNotIn('status', [...Charge::VOID_STATUSES, Charge::STATUS_PAID])
                    ->whereNotNull('due_at')
                    ->whereDate('due_at', '<', $today);
            } elseif (in_array($normalizedStatus, Charge::VOID_STATUSES, true)) {
                $query->where(function (Builder $builder) {
                    $builder
                        ->whereNotNull('voided_at')
                        ->orWhereIn('status', Charge::VOID_STATUSES);
                });
            } else {
                $query->where('status', $normalizedStatus);
            }
        }

        $invoices = $query
            ->orderByDesc('issued_at')
            ->orderByDesc('id')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (Charge $charge) => $this->formatInvoice($charge));

        $schools = School::query()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (School $school) => [
                'id' => $school->id,
                'name' => $school->name,
            ])
            ->values();

        return inertia('invoices/index', [
            'invoices' => $invoices,
            'summary' => $summary,
            'schools' => $schools,
            'availableStatuses' => $availableStatuses,
            'filters' => [
                'search' => $search,
                'school_id' => $schoolId !== null && ctype_digit((string) $schoolId) ? (string) $schoolId : '',
                'status' => $status,
            ],
        ]);
    }

    public function show(Charge $invoice)
    {
        $invoice = $this->resolveIssuedInvoice($invoice, [
            'billingPeriod.school.country',
            'payments' => fn ($query) => $query
                ->orderByDesc('recorded_at')
                ->orderByDesc('id'),
        ]);

        $invoice->billingPeriod?->school?->append(['logo_url']);

        return inertia('invoices/show', [
            'invoice' => $this->formatInvoice($invoice, includeDetails: true),
        ]);
    }

    public function storePayment(Request $request, Charge $invoice)
    {
        $invoice = $this->resolveIssuedInvoice($invoice, ['billingPeriod.school']);

        if (! $invoice->canSubmitPaymentEvidence()) {
            return redirect()
                ->route('invoices.show', $invoice)
                ->withErrors(['message' => 'Payment evidence can only be submitted for issued invoices.']);
        }

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01', 'regex:/^\d+(\.\d{1,2})?$/'],
            'method' => ['nullable', 'string', 'max:100'],
            'reference' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'evidence' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ], [
            'amount.regex' => 'Enter a valid amount with up to 2 decimal places.',
            'evidence.mimes' => 'Payment evidence must be a JPG, JPEG, PNG, or WEBP image.',
            'evidence.max' => 'Payment evidence must not exceed 5 MB.',
        ]);

        $amountMinor = (int) round(((float) $validated['amount']) * 100);

        if ($amountMinor < 1) {
            return redirect()
                ->route('invoices.show', $invoice)
                ->withErrors(['amount' => 'Amount must be at least 0.01.'])
                ->withInput();
        }

        $payload = array_filter([
            'amount_minor' => $amountMinor,
            'method' => isset($validated['method']) && trim($validated['method']) !== ''
                ? trim($validated['method'])
                : 'bank_transfer',
            'reference' => isset($validated['reference']) && trim($validated['reference']) !== ''
                ? trim($validated['reference'])
                : null,
            'notes' => isset($validated['notes']) && trim($validated['notes']) !== ''
                ? trim($validated['notes'])
                : null,
        ], fn ($value) => $value !== null);

        $resp = $this->backOfficeService->storeInvoicePayment(
            $invoice->id,
            $payload,
            $request->file('evidence'),
        );

        if (! is_array($resp) || isset($resp['errors']) || ! isset($resp['data'])) {
            $errors = is_array($resp) ? ($resp['errors'] ?? null) : null;

            if (is_string($errors)) {
                $errors = ['message' => $errors];
            }

            if (! is_array($errors) || $errors === []) {
                $message = is_array($resp) && isset($resp['message']) && is_string($resp['message'])
                    ? $resp['message']
                    : 'Failed to submit payment evidence. Please try again.';
                $errors = ['message' => $message];
            } else {
                $errors = collect($errors)->mapWithKeys(function ($value, $key) {
                    if (is_array($value)) {
                        $value = implode(' ', array_map(fn ($v) => is_string($v) ? $v : json_encode($v), $value));
                    } elseif (! is_string($value)) {
                        $value = json_encode($value);
                    }

                    if ($key === 'amount_minor') {
                        $key = 'amount';
                    } elseif (is_int($key)) {
                        $key = 'message';
                    }

                    return [$key => $value];
                })->all();

                if (empty($errors['message'])) {
                    $errors['message'] = implode(' ', array_values($errors));
                }
            }

            return redirect()
                ->route('invoices.show', $invoice)
                ->withErrors($errors)
                ->withInput();
        }

        $successMessage = isset($resp['message']) && is_string($resp['message'])
            ? $resp['message']
            : 'Payment evidence recorded. It will be reviewed and confirmed by the back office.';

        flashSuccess($successMessage);

        return redirect()
            ->route('invoices.show', $invoice)
            ->with('success', $successMessage);
    }

    public function destroyPayment(Charge $invoice, Payment $payment)
    {
        $invoice = $this->resolveIssuedInvoice($invoice, ['billingPeriod.school']);

        if ((int) $payment->charge_id !== (int) $invoice->id) {
            abort(404);
        }

        if (! $payment->canBeDeleted()) {
            return redirect()
                ->route('invoices.show', $invoice)
                ->withErrors(['message' => 'Confirmed payments cannot be deleted.']);
        }

        $resp = $this->backOfficeService->deleteInvoicePayment($invoice->id, $payment->id);

        if (! is_array($resp) || isset($resp['errors']) || ! isset($resp['data'])) {
            $errors = is_array($resp) ? ($resp['errors'] ?? null) : null;

            if (is_string($errors)) {
                $errors = ['message' => $errors];
            }

            if (! is_array($errors) || $errors === []) {
                $message = is_array($resp) && isset($resp['message']) && is_string($resp['message'])
                    ? $resp['message']
                    : 'Failed to delete payment details. Please try again.';
                $errors = ['message' => $message];
            } else {
                $errors = collect($errors)->mapWithKeys(function ($value, $key) {
                    if (is_array($value)) {
                        $value = implode(' ', array_map(fn ($v) => is_string($v) ? $v : json_encode($v), $value));
                    } elseif (! is_string($value)) {
                        $value = json_encode($value);
                    }

                    if (is_int($key)) {
                        $key = 'message';
                    }

                    return [$key => $value];
                })->all();

                if (empty($errors['message'])) {
                    $errors['message'] = implode(' ', array_values($errors));
                }
            }

            return redirect()
                ->route('invoices.show', $invoice)
                ->withErrors($errors);
        }

        $successMessage = isset($resp['message']) && is_string($resp['message'])
            ? $resp['message']
            : 'Payment details deleted successfully.';

        flashSuccess($successMessage);

        return redirect()
            ->route('invoices.show', $invoice)
            ->with('success', $successMessage);
    }

    /**
     * @param  array<int|string, mixed>  $relations
     */
    private function resolveIssuedInvoice(Charge $invoice, array $relations): Charge
    {
        if ($invoice->issued_at === null || strtolower((string) $invoice->status) === Charge::STATUS_DRAFT) {
            abort(404);
        }

        $invoice->load($relations);
        $school = $invoice->billingPeriod?->school;

        if (! $school || $school->organisation_id != organisation('id')) {
            abort(404);
        }

        return $invoice;
    }

    /**
     * @return array<string, mixed>
     */
    private function buildSummary(Builder $baseQuery): array
    {
        $today = now()->toDateString();

        $totalCount = (clone $baseQuery)->count();

        $voidCount = (clone $baseQuery)
            ->where(function (Builder $builder) {
                $builder
                    ->whereNotNull('voided_at')
                    ->orWhereIn('status', Charge::VOID_STATUSES);
            })
            ->count();

        $nonVoidQuery = (clone $baseQuery)
            ->whereNull('voided_at')
            ->whereNotIn('status', Charge::VOID_STATUSES);

        $overdueCount = (clone $nonVoidQuery)
            ->where('status', '!=', Charge::STATUS_PAID)
            ->whereNotNull('due_at')
            ->whereDate('due_at', '<', $today)
            ->count();

        $totalsByCurrency = (clone $nonVoidQuery)
            ->selectRaw('currency, SUM(amount_minor) as amount_minor')
            ->groupBy('currency')
            ->orderBy('currency')
            ->get()
            ->map(fn ($row) => [
                'currency' => (string) $row->currency,
                'amount_minor' => (int) $row->amount_minor,
            ])
            ->values()
            ->all();

        return [
            'total_count' => $totalCount,
            'active_count' => $totalCount - $voidCount,
            'overdue_count' => $overdueCount,
            'void_count' => $voidCount,
            'totals_by_currency' => $totalsByCurrency,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formatInvoice(Charge $charge, bool $includeDetails = false): array
    {
        $period = $charge->billingPeriod;
        $school = $period?->school;
        $snapshot = is_array($charge->calculation_snapshot) ? $charge->calculation_snapshot : [];

        $isVoided = $charge->isVoided();
        $isOverdue = $charge->isOverdue();

        $data = [
            'id' => $charge->id,
            'invoice_number' => $charge->invoice_number,
            'kind' => (string) $charge->kind,
            'status' => strtolower((string) $charge->status),
            'is_voided' => $isVoided,
            'is_overdue' => $isOverdue,
            'amount_minor' => $charge->amount_minor,
            'currency' => (string) $charge->currency,
            'issued_at' => $charge->issued_at?->toIso8601String(),
            'due_at' => $charge->due_at?->format('Y-m-d'),
            'voided_at' => $charge->voided_at?->toIso8601String(),
            'void_reason' => $charge->void_reason,
            'school' => $school ? [
                'id' => $school->id,
                'name' => $school->name,
                'default_subdomain' => $school->default_subdomain,
                'country_name' => $school->country?->name,
                'logo_url' => $includeDetails ? $school->logo_url : null,
            ] : null,
            'billing_period' => $period ? [
                'id' => $period->id,
                'external_term_id' => $period->external_term_id,
                'external_session_id' => $period->external_session_id,
                'term_start_date' => $period->term_start_date?->format('Y-m-d'),
                'term_end_date' => $period->term_end_date?->format('Y-m-d'),
                'billable_days' => $period->billable_days,
                'billing_type' => $period->billing_type ?? 'daily',
                'daily_rate_minor' => $period->daily_rate_minor,
                'period_price_minor' => $period->period_price_minor,
                'seat_price_minor' => $period->seat_price_minor,
                'currency' => (string) $period->currency,
                'status' => (string) $period->status,
            ] : null,
            'period_label' => [
                'session_name' => isset($snapshot['session_name']) && is_string($snapshot['session_name'])
                    ? $snapshot['session_name']
                    : null,
                'term_name' => isset($snapshot['term_name']) && is_string($snapshot['term_name'])
                    ? $snapshot['term_name']
                    : null,
            ],
        ];

        if ($includeDetails) {
            $data['calculation_snapshot'] = empty($snapshot) ? null : [
                'external_term_id' => $snapshot['external_term_id'] ?? null,
                'session_name' => $snapshot['session_name'] ?? null,
                'term_name' => $snapshot['term_name'] ?? null,
                'enrolment_count' => isset($snapshot['enrolment_count']) ? (int) $snapshot['enrolment_count'] : null,
                'total_enrolment_count' => isset($snapshot['total_enrolment_count']) ? (int) $snapshot['total_enrolment_count'] : null,
                'previously_billed_enrolment_count' => isset($snapshot['previously_billed_enrolment_count']) ? (int) $snapshot['previously_billed_enrolment_count'] : null,
                'billable_days' => isset($snapshot['billable_days']) ? (int) $snapshot['billable_days'] : null,
                'billing_type' => isset($snapshot['billing_type']) ? (string) $snapshot['billing_type'] : null,
                'daily_rate_minor' => isset($snapshot['daily_rate_minor']) ? (int) $snapshot['daily_rate_minor'] : null,
                'period_price_minor' => isset($snapshot['period_price_minor']) ? (int) $snapshot['period_price_minor'] : null,
                'seat_price_minor' => isset($snapshot['seat_price_minor']) ? (int) $snapshot['seat_price_minor'] : null,
                'gross_amount_minor' => isset($snapshot['gross_amount_minor']) ? (int) $snapshot['gross_amount_minor'] : null,
                'discount_id' => $snapshot['discount_id'] ?? null,
                'discount_code' => isset($snapshot['discount_code']) ? (string) $snapshot['discount_code'] : null,
                'discount_type' => isset($snapshot['discount_type']) ? (string) $snapshot['discount_type'] : null,
                'discount_percentage_basis_points' => isset($snapshot['discount_percentage_basis_points']) ? (int) $snapshot['discount_percentage_basis_points'] : 0,
                'discount_amount_minor' => isset($snapshot['discount_amount_minor']) ? (int) $snapshot['discount_amount_minor'] : 0,
                'net_amount_minor' => isset($snapshot['net_amount_minor']) ? (int) $snapshot['net_amount_minor'] : null,
                'payment_instructions' => isset($snapshot['payment_instructions']) && is_string($snapshot['payment_instructions']) && trim($snapshot['payment_instructions']) !== ''
                    ? trim($snapshot['payment_instructions'])
                    : null,
            ];

            $payments = $charge->relationLoaded('payments')
                ? $charge->payments
                : collect();

            $confirmedMinor = (int) $payments
                ->filter(fn (Payment $payment) => strtolower((string) $payment->status) === Payment::STATUS_CONFIRMED)
                ->sum('amount_minor');

            $pendingMinor = (int) $payments
                ->filter(fn (Payment $payment) => strtolower((string) $payment->status) === Payment::STATUS_PENDING)
                ->sum('amount_minor');

            $data['can_submit_payment'] = $charge->canSubmitPaymentEvidence();
            $data['payment_summary'] = [
                'confirmed_minor' => $confirmedMinor,
                'pending_minor' => $pendingMinor,
                'remaining_minor' => max(0, $charge->amount_minor - $confirmedMinor),
            ];
            $data['payments'] = $payments
                ->map(fn (Payment $payment) => [
                    'id' => $payment->id,
                    'amount_minor' => $payment->amount_minor,
                    'currency' => (string) $payment->currency,
                    'method' => (string) $payment->method,
                    'reference' => $payment->reference,
                    'notes' => $payment->notes,
                    'status' => strtolower((string) $payment->status),
                    'can_delete' => $payment->canBeDeleted(),
                    'evidence_url' => $payment->evidence_url,
                    'evidence_original_name' => $payment->evidence_original_name,
                    'recorded_at' => $payment->recorded_at?->toIso8601String(),
                    'confirmed_at' => $payment->confirmed_at?->toIso8601String(),
                ])
                ->values()
                ->all();
        }

        return $data;
    }
}
