<?php

use App\Http\Middleware\DomainCheckMiddleware;
use App\Models\BillingPeriod;
use App\Models\Charge;
use App\Models\Payment;
use App\Models\School;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Http\Client\Request as HttpClientRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Schema::create('countries', function (Blueprint $table) {
        $table->increments('id');
        $table->string('name');
    });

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

    Schema::create('schools', function (Blueprint $table) {
        $table->id();
        $table->unsignedBigInteger('organisation_id');
        $table->string('name');
        $table->string('slogan')->nullable();
        $table->unsignedInteger('country_id')->nullable();
        $table->string('db_name')->nullable()->unique();
        $table->string('default_subdomain')->unique();
        $table->string('custom_domain')->nullable()->unique();
        $table->string('logo', 2048)->nullable();
        $table->string('primary_color', 20)->default('#225dbf');
        $table->string('foreground_color', 20)->default('#ffffff');
        $table->boolean('has_multiple_programmes')->default(false);
        $table->string('preferred_locale', 10)->default('en');
        $table->string('current_session_external_id')->nullable();
        $table->string('current_session_name')->nullable();
        $table->string('current_term_external_id')->nullable();
        $table->string('current_term_name')->nullable();
        $table->date('current_term_start_date')->nullable();
        $table->date('current_term_end_date')->nullable();
        $table->unsignedInteger('current_enrolment_count')->nullable();
        $table->timestamp('saas_term_state_synced_at')->nullable();
        $table->timestamps();
    });

    Schema::create('subscriptions', function (Blueprint $table) {
        $table->id();
        $table->foreignId('school_id')->constrained()->cascadeOnDelete();
        $table->unsignedBigInteger('plan_id');
        $table->unsignedBigInteger('plan_price_id')->nullable();
        $table->string('plan_code_snapshot');
        $table->string('plan_name_snapshot');
        $table->unsignedBigInteger('daily_rate_minor');
        $table->string('currency', 3);
        $table->string('status');
        $table->date('trial_start')->nullable();
        $table->date('trial_end')->nullable();
        $table->date('valid_from')->nullable();
        $table->date('valid_to')->nullable();
        $table->date('grace_ends_at')->nullable();
        $table->unsignedInteger('entitlement_version')->default(1);
        $table->timestamps();
    });

    Schema::create('billing_periods', function (Blueprint $table) {
        $table->id();
        $table->foreignId('school_id')->constrained()->cascadeOnDelete();
        $table->foreignId('subscription_id')->nullable()->constrained()->nullOnDelete();
        $table->unsignedBigInteger('plan_price_id')->nullable();
        $table->string('external_term_id');
        $table->string('external_session_id')->nullable();
        $table->date('term_start_date');
        $table->date('term_end_date');
        $table->unsignedSmallInteger('billable_days');
        $table->unsignedBigInteger('daily_rate_minor')->nullable();
        $table->unsignedBigInteger('period_price_minor')->nullable();
        $table->string('billing_type')->default('daily');
        $table->unsignedBigInteger('seat_price_minor');
        $table->string('currency', 3);
        $table->string('status')->default('open');
        $table->unsignedInteger('enrolment_count')->nullable();
        $table->timestamps();
    });

    Schema::create('charges', function (Blueprint $table) {
        $table->id();
        $table->foreignId('billing_period_id')->constrained()->cascadeOnDelete();
        $table->string('kind');
        $table->unsignedBigInteger('amount_minor');
        $table->string('currency', 3);
        $table->string('status')->default('draft');
        $table->json('calculation_snapshot')->nullable();
        $table->timestamp('issued_at')->nullable();
        $table->string('invoice_number', 64)->nullable()->unique();
        $table->date('due_at')->nullable();
        $table->unsignedBigInteger('issued_by')->nullable();
        $table->timestamp('voided_at')->nullable();
        $table->unsignedBigInteger('voided_by')->nullable();
        $table->string('void_reason')->nullable();
        $table->timestamps();
    });

    Schema::create('payments', function (Blueprint $table) {
        $table->id();
        $table->foreignId('billing_period_id')->constrained()->cascadeOnDelete();
        $table->foreignId('charge_id')->nullable()->constrained('charges')->nullOnDelete();
        $table->unsignedBigInteger('amount_minor');
        $table->string('currency', 3);
        $table->string('method');
        $table->string('reference')->nullable();
        $table->string('status')->default('pending');
        $table->string('evidence_path')->nullable();
        $table->string('evidence_original_name')->nullable();
        $table->string('notes')->nullable();
        $table->unsignedBigInteger('recorded_by')->nullable();
        $table->timestamp('recorded_at')->nullable();
        $table->unsignedBigInteger('confirmed_by')->nullable();
        $table->timestamp('confirmed_at')->nullable();
        $table->timestamps();
    });

    DB::table('countries')->insert(['id' => 1, 'name' => 'Nigeria']);

    session(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']]);

    $this->userId = DB::table('organisation_users')->insertGetId([
        'organisation_id' => 1,
        'first_name' => 'Ada',
        'last_name' => 'Lovelace',
        'email' => 'ada@acme.test',
        'password' => bcrypt('password'),
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $this->user = User::query()->findOrFail($this->userId);

    $this->schoolId = DB::table('schools')->insertGetId([
        'organisation_id' => 1,
        'name' => 'Greenfield Academy',
        'country_id' => 1,
        'default_subdomain' => 'greenfield.educliks.com',
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $this->secondSchoolId = DB::table('schools')->insertGetId([
        'organisation_id' => 1,
        'name' => 'Oakridge High',
        'country_id' => 1,
        'default_subdomain' => 'oakridge.educliks.com',
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $this->otherOrgSchoolId = DB::table('schools')->insertGetId([
        'organisation_id' => 999,
        'name' => 'Other Org School',
        'country_id' => 1,
        'default_subdomain' => 'other.educliks.com',
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $this->period = BillingPeriod::create([
        'school_id' => $this->schoolId,
        'external_term_id' => 'term-1',
        'external_session_id' => 'sess-1',
        'term_start_date' => '2026-09-14',
        'term_end_date' => '2026-12-18',
        'billable_days' => 96,
        'daily_rate_minor' => 1000,
        'seat_price_minor' => 96000,
        'currency' => 'NGN',
        'status' => 'open',
        'enrolment_count' => 10,
    ]);

    $this->secondPeriod = BillingPeriod::create([
        'school_id' => $this->secondSchoolId,
        'external_term_id' => 'term-2',
        'term_start_date' => '2026-09-14',
        'term_end_date' => '2026-12-18',
        'billable_days' => 96,
        'daily_rate_minor' => 500,
        'seat_price_minor' => 48000,
        'currency' => 'USD',
        'status' => 'open',
        'enrolment_count' => 5,
    ]);

    $this->otherOrgPeriod = BillingPeriod::create([
        'school_id' => $this->otherOrgSchoolId,
        'external_term_id' => 'term-other',
        'term_start_date' => '2026-09-14',
        'term_end_date' => '2026-12-18',
        'billable_days' => 96,
        'daily_rate_minor' => 500,
        'seat_price_minor' => 48000,
        'currency' => 'NGN',
        'status' => 'open',
        'enrolment_count' => 4,
    ]);
});

test('guests are redirected from invoices pages', function () {
    $invoice = Charge::create([
        'billing_period_id' => $this->period->id,
        'kind' => 'initial',
        'amount_minor' => 192000,
        'currency' => 'NGN',
        'status' => 'issued',
        'invoice_number' => 'INV-2026-0001',
        'issued_at' => now(),
    ]);

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->get(route('invoices.index'))
        ->assertRedirect(route('login'));

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->get(route('invoices.show', $invoice))
        ->assertRedirect(route('login'));
});

test('index lists only issued invoices for the current organisation and computes summary accurately', function () {
    // Draft (must be excluded)
    Charge::create([
        'billing_period_id' => $this->period->id,
        'kind' => 'initial',
        'amount_minor' => 100000,
        'currency' => 'NGN',
        'status' => 'draft',
    ]);

    // Issued overdue NGN
    Charge::create([
        'billing_period_id' => $this->period->id,
        'kind' => 'initial',
        'amount_minor' => 192000,
        'currency' => 'NGN',
        'status' => 'issued',
        'invoice_number' => 'INV-2026-0001',
        'issued_at' => now()->subDays(20),
        'due_at' => now()->subDays(5)->toDateString(),
        'calculation_snapshot' => [
            'session_name' => '2026/2027',
            'term_name' => 'First Term',
        ],
    ]);

    // Voided NGN (included in list & void count, excluded from totals_by_currency and overdue)
    Charge::create([
        'billing_period_id' => $this->period->id,
        'kind' => 'delta',
        'amount_minor' => 50000,
        'currency' => 'NGN',
        'status' => 'void',
        'invoice_number' => 'INV-2026-0002',
        'issued_at' => now()->subDays(10),
        'due_at' => now()->subDays(2)->toDateString(),
        'voided_at' => now()->subDay(),
        'void_reason' => 'Duplicate charge',
    ]);

    // Issued USD (second school)
    Charge::create([
        'billing_period_id' => $this->secondPeriod->id,
        'kind' => 'initial',
        'amount_minor' => 240000,
        'currency' => 'USD',
        'status' => 'issued',
        'invoice_number' => 'INV-2026-0003',
        'issued_at' => now()->subDay(),
        'due_at' => now()->addDays(14)->toDateString(),
    ]);

    // Other organisation's issued invoice (must be excluded)
    Charge::create([
        'billing_period_id' => $this->otherOrgPeriod->id,
        'kind' => 'initial',
        'amount_minor' => 999999,
        'currency' => 'NGN',
        'status' => 'issued',
        'invoice_number' => 'INV-OTHER-0001',
        'issued_at' => now(),
    ]);

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user)
        ->get(route('invoices.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('invoices/index')
            ->has('invoices.data', 3)
            ->where('invoices.data.0.invoice_number', 'INV-2026-0003')
            ->where('invoices.data.1.invoice_number', 'INV-2026-0002')
            ->where('invoices.data.1.is_voided', true)
            ->where('invoices.data.2.invoice_number', 'INV-2026-0001')
            ->where('invoices.data.2.is_overdue', true)
            ->where('invoices.data.2.period_label.term_name', 'First Term')
            ->where('summary.total_count', 3)
            ->where('summary.active_count', 2)
            ->where('summary.overdue_count', 1)
            ->where('summary.void_count', 1)
            ->where('summary.totals_by_currency', [
                ['currency' => 'NGN', 'amount_minor' => 192000],
                ['currency' => 'USD', 'amount_minor' => 240000],
            ])
            ->has('schools', 2)
        );
});

test('index supports search, school, and status filters', function () {
    Charge::create([
        'billing_period_id' => $this->period->id,
        'kind' => 'initial',
        'amount_minor' => 192000,
        'currency' => 'NGN',
        'status' => 'issued',
        'invoice_number' => 'INV-GREEN-001',
        'issued_at' => now()->subDays(10),
        'due_at' => now()->subDays(2)->toDateString(),
    ]);

    Charge::create([
        'billing_period_id' => $this->secondPeriod->id,
        'kind' => 'initial',
        'amount_minor' => 240000,
        'currency' => 'USD',
        'status' => 'paid',
        'invoice_number' => 'INV-OAK-002',
        'issued_at' => now()->subDays(5),
        'due_at' => now()->addDays(10)->toDateString(),
    ]);

    Charge::create([
        'billing_period_id' => $this->secondPeriod->id,
        'kind' => 'delta',
        'amount_minor' => 50000,
        'currency' => 'USD',
        'status' => 'voided',
        'invoice_number' => 'INV-OAK-003',
        'issued_at' => now()->subDays(2),
        'voided_at' => now()->subDay(),
    ]);

    $request = $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user);

    // Search by invoice number
    $request->get(route('invoices.index', ['search' => 'green']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('invoices.data', 1)
            ->where('invoices.data.0.invoice_number', 'INV-GREEN-001')
        );

    // Filter by school_id
    $request->get(route('invoices.index', ['school_id' => $this->secondSchoolId]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('invoices.data', 2)
        );

    // Filter by overdue status
    $request->get(route('invoices.index', ['status' => 'overdue']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('invoices.data', 1)
            ->where('invoices.data.0.invoice_number', 'INV-GREEN-001')
        );

    // Filter by void status (matches both void and voided)
    $request->get(route('invoices.index', ['status' => 'void']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('invoices.data', 1)
            ->where('invoices.data.0.invoice_number', 'INV-OAK-003')
        );

    // Filter by paid status
    $request->get(route('invoices.index', ['status' => 'paid']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('invoices.data', 1)
            ->where('invoices.data.0.invoice_number', 'INV-OAK-002')
        );
});

test('show displays issued invoice details with calculation snapshot', function () {
    $invoice = Charge::create([
        'billing_period_id' => $this->period->id,
        'kind' => 'initial',
        'amount_minor' => 172800,
        'currency' => 'NGN',
        'status' => 'issued',
        'invoice_number' => 'INV-2026-0042',
        'issued_at' => now()->subDay(),
        'due_at' => now()->addDays(14)->toDateString(),
        'calculation_snapshot' => [
            'external_term_id' => 'term-1',
            'session_name' => '2026/2027',
            'term_name' => 'First Term',
            'enrolment_count' => 2,
            'total_enrolment_count' => 2,
            'previously_billed_enrolment_count' => 0,
            'billable_days' => 96,
            'billing_type' => 'daily',
            'daily_rate_minor' => 1000,
            'period_price_minor' => null,
            'seat_price_minor' => 96000,
            'gross_amount_minor' => 192000,
            'discount_id' => 3,
            'discount_code' => 'EARLY10',
            'discount_type' => 'percentage',
            'discount_percentage_basis_points' => 1000,
            'discount_amount_minor' => 19200,
            'net_amount_minor' => 172800,
            'payment_instructions' => "Success Bank\n2221112223\nCompany Name",
        ],
    ]);

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user)
        ->get(route('invoices.show', $invoice))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('invoices/show')
            ->where('invoice.invoice_number', 'INV-2026-0042')
            ->where('invoice.amount_minor', 172800)
            ->where('invoice.school.name', 'Greenfield Academy')
            ->where('invoice.calculation_snapshot.discount_code', 'EARLY10')
            ->where('invoice.calculation_snapshot.discount_amount_minor', 19200)
            ->where('invoice.calculation_snapshot.gross_amount_minor', 192000)
            ->where('invoice.calculation_snapshot.net_amount_minor', 172800)
            ->where('invoice.calculation_snapshot.payment_instructions', "Success Bank\n2221112223\nCompany Name")
        );
});

test('show normalizes blank or missing payment instructions to null', function () {
    $blankInstructionsInvoice = Charge::create([
        'billing_period_id' => $this->period->id,
        'kind' => 'initial',
        'amount_minor' => 192000,
        'currency' => 'NGN',
        'status' => 'issued',
        'invoice_number' => 'INV-2026-0043',
        'issued_at' => now()->subDay(),
        'calculation_snapshot' => [
            'net_amount_minor' => 192000,
            'payment_instructions' => '   ',
        ],
    ]);

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user)
        ->get(route('invoices.show', $blankInstructionsInvoice))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('invoice.calculation_snapshot.payment_instructions', null)
        );
});

test('show displays voided invoice with void metadata', function () {
    $invoice = Charge::create([
        'billing_period_id' => $this->period->id,
        'kind' => 'initial',
        'amount_minor' => 192000,
        'currency' => 'NGN',
        'status' => 'void',
        'invoice_number' => 'INV-2026-0099',
        'issued_at' => now()->subDays(5),
        'voided_at' => now()->subDay(),
        'void_reason' => 'Re-issued with corrected student count',
    ]);

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user)
        ->get(route('invoices.show', $invoice))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('invoice.is_voided', true)
            ->where('invoice.void_reason', 'Re-issued with corrected student count')
            ->where('invoice.calculation_snapshot', null)
        );
});

test('show returns 404 for draft charges and other organisation invoices', function () {
    $draft = Charge::create([
        'billing_period_id' => $this->period->id,
        'kind' => 'initial',
        'amount_minor' => 192000,
        'currency' => 'NGN',
        'status' => 'draft',
    ]);

    $otherOrgInvoice = Charge::create([
        'billing_period_id' => $this->otherOrgPeriod->id,
        'kind' => 'initial',
        'amount_minor' => 192000,
        'currency' => 'NGN',
        'status' => 'issued',
        'invoice_number' => 'INV-OTHER-0099',
        'issued_at' => now(),
    ]);

    $request = $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user);

    $request->get(route('invoices.show', $draft))->assertNotFound();
    $request->get(route('invoices.show', $otherOrgInvoice))->assertNotFound();
});

test('index renders cleanly when no issued invoices exist', function () {
    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user)
        ->get(route('invoices.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('invoices/index')
            ->has('invoices.data', 0)
            ->where('summary.total_count', 0)
            ->where('summary.totals_by_currency', [])
        );
});

test('show loads payments and payment summary for an issued invoice', function () {
    $invoice = Charge::create([
        'billing_period_id' => $this->period->id,
        'kind' => 'initial',
        'amount_minor' => 192000,
        'currency' => 'NGN',
        'status' => 'issued',
        'invoice_number' => 'INV-2026-0100',
        'issued_at' => now()->subDays(5),
    ]);

    Payment::create([
        'billing_period_id' => $this->period->id,
        'charge_id' => $invoice->id,
        'amount_minor' => 100000,
        'currency' => 'NGN',
        'method' => 'bank_transfer',
        'reference' => 'TXN-CONF-1',
        'status' => 'confirmed',
        'evidence_path' => 'payment-evidence/1/confirmed.png',
        'evidence_original_name' => 'confirmed.png',
        'recorded_at' => now()->subDays(3),
        'confirmed_at' => now()->subDays(2),
    ]);

    Payment::create([
        'billing_period_id' => $this->period->id,
        'charge_id' => $invoice->id,
        'amount_minor' => 50000,
        'currency' => 'NGN',
        'method' => 'bank_transfer',
        'reference' => 'TXN-PEND-2',
        'notes' => 'Second partial transfer',
        'status' => 'pending',
        'evidence_path' => 'payment-evidence/1/pending.jpg',
        'evidence_original_name' => 'pending.jpg',
        'recorded_at' => now()->subHour(),
    ]);

    Payment::create([
        'billing_period_id' => $this->period->id,
        'charge_id' => $invoice->id,
        'amount_minor' => 25000,
        'currency' => 'NGN',
        'method' => 'bank_transfer',
        'reference' => 'TXN-REJ-3',
        'status' => 'rejected',
        'recorded_at' => now()->subDays(2),
    ]);

    Payment::create([
        'billing_period_id' => $this->period->id,
        'charge_id' => $invoice->id,
        'amount_minor' => 15000,
        'currency' => 'NGN',
        'method' => 'card',
        'reference' => 'TXN-FAIL-4',
        'status' => 'failed',
        'recorded_at' => now()->subMinutes(30),
    ]);

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user)
        ->get(route('invoices.show', $invoice))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('invoice.can_submit_payment', true)
            ->where('invoice.payment_summary.confirmed_minor', 100000)
            ->where('invoice.payment_summary.pending_minor', 50000)
            ->where('invoice.payment_summary.remaining_minor', 92000)
            ->has('invoice.payments', 4)
            ->where('invoice.payments.0.reference', 'TXN-FAIL-4')
            ->where('invoice.payments.0.status', 'failed')
            ->where('invoice.payments.0.can_delete', true)
            ->where('invoice.payments.1.reference', 'TXN-PEND-2')
            ->where('invoice.payments.1.status', 'pending')
            ->where('invoice.payments.1.can_delete', true)
            ->where('invoice.payments.1.evidence_original_name', 'pending.jpg')
            ->where('invoice.payments.2.reference', 'TXN-REJ-3')
            ->where('invoice.payments.2.status', 'rejected')
            ->where('invoice.payments.2.can_delete', true)
            ->where('invoice.payments.3.reference', 'TXN-CONF-1')
            ->where('invoice.payments.3.status', 'confirmed')
            ->where('invoice.payments.3.can_delete', false)
        );
});

test('storePayment submits multipart payment evidence to back office and converts amount to minor units', function () {
    Http::fake([
        '*/api/org-app/invoices/*/payments' => Http::response([
            'message' => 'Payment evidence recorded. It will be reviewed and confirmed by the back office.',
            'data' => [
                'id' => 12,
                'charge_id' => 1,
                'amount_minor' => 1999,
                'currency' => 'NGN',
                'method' => 'bank_transfer',
                'reference' => 'TXN-ORG-1',
                'status' => 'pending',
            ],
        ], 201),
    ]);

    $invoice = Charge::create([
        'billing_period_id' => $this->period->id,
        'kind' => 'initial',
        'amount_minor' => 192000,
        'currency' => 'NGN',
        'status' => 'issued',
        'invoice_number' => 'INV-2026-0101',
        'issued_at' => now()->subDay(),
    ]);

    $file = UploadedFile::fake()->image('transfer-receipt.jpg');

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user)
        ->post(route('invoices.payments.store', $invoice), [
            'amount' => '19.99',
            'method' => 'bank_transfer',
            'reference' => 'TXN-ORG-1',
            'notes' => 'Paid from executive app',
            'evidence' => $file,
        ])
        ->assertRedirect(route('invoices.show', $invoice))
        ->assertSessionHas('success', 'Payment evidence recorded. It will be reviewed and confirmed by the back office.');

    Http::assertSent(function (HttpClientRequest $request) use ($invoice) {
        $body = $request->body();

        return str_contains($request->url(), "/api/org-app/invoices/{$invoice->id}/payments")
            && $request->hasHeader('x-website')
            && str_contains($body, 'name="amount_minor"')
            && str_contains($body, '1999')
            && str_contains($body, 'name="method"')
            && str_contains($body, 'bank_transfer')
            && str_contains($body, 'name="reference"')
            && str_contains($body, 'TXN-ORG-1')
            && str_contains($body, 'name="notes"')
            && str_contains($body, 'Paid from executive app')
            && str_contains($body, 'filename="transfer-receipt.jpg"');
    });
});

test('storePayment validates fields and blocks invalid uploads', function () {
    Http::fake();

    $invoice = Charge::create([
        'billing_period_id' => $this->period->id,
        'kind' => 'initial',
        'amount_minor' => 192000,
        'currency' => 'NGN',
        'status' => 'issued',
        'invoice_number' => 'INV-2026-0102',
        'issued_at' => now()->subDay(),
    ]);

    $pdf = UploadedFile::fake()->create('receipt.pdf', 100, 'application/pdf');

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user)
        ->from(route('invoices.show', $invoice))
        ->post(route('invoices.payments.store', $invoice), [
            'amount' => '0',
            'evidence' => $pdf,
        ])
        ->assertRedirect(route('invoices.show', $invoice))
        ->assertSessionHasErrors(['amount', 'evidence']);

    Http::assertNothingSent();
});

test('storePayment surfaces back office validation errors and maps amount_minor to amount', function () {
    Http::fake([
        '*/api/org-app/invoices/*/payments' => Http::response([
            'message' => 'The given data was invalid.',
            'errors' => [
                'amount_minor' => ['The amount minor field must be at least 1.'],
            ],
        ], 422),
    ]);

    $invoice = Charge::create([
        'billing_period_id' => $this->period->id,
        'kind' => 'initial',
        'amount_minor' => 192000,
        'currency' => 'NGN',
        'status' => 'issued',
        'invoice_number' => 'INV-2026-0103',
        'issued_at' => now()->subDay(),
    ]);

    $file = UploadedFile::fake()->image('receipt.png');

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user)
        ->post(route('invoices.payments.store', $invoice), [
            'amount' => '50.00',
            'evidence' => $file,
        ])
        ->assertRedirect(route('invoices.show', $invoice))
        ->assertSessionHasErrors(['amount' => 'The amount minor field must be at least 1.']);
});

test('storePayment rejects voided, draft, and other organisation invoices', function () {
    Http::fake();

    $voided = Charge::create([
        'billing_period_id' => $this->period->id,
        'kind' => 'initial',
        'amount_minor' => 192000,
        'currency' => 'NGN',
        'status' => 'void',
        'invoice_number' => 'INV-2026-0104',
        'issued_at' => now()->subDays(2),
        'voided_at' => now()->subDay(),
    ]);

    $draft = Charge::create([
        'billing_period_id' => $this->period->id,
        'kind' => 'initial',
        'amount_minor' => 192000,
        'currency' => 'NGN',
        'status' => 'draft',
    ]);

    $otherOrgInvoice = Charge::create([
        'billing_period_id' => $this->otherOrgPeriod->id,
        'kind' => 'initial',
        'amount_minor' => 192000,
        'currency' => 'NGN',
        'status' => 'issued',
        'invoice_number' => 'INV-OTHER-0105',
        'issued_at' => now()->subDay(),
    ]);

    $file = UploadedFile::fake()->image('receipt.png');
    $request = $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user);

    $request->post(route('invoices.payments.store', $voided), [
        'amount' => '100.00',
        'evidence' => $file,
    ])
        ->assertRedirect(route('invoices.show', $voided))
        ->assertSessionHasErrors(['message']);

    $request->post(route('invoices.payments.store', $draft), [
        'amount' => '100.00',
        'evidence' => $file,
    ])->assertNotFound();

    $request->post(route('invoices.payments.store', $otherOrgInvoice), [
        'amount' => '100.00',
        'evidence' => $file,
    ])->assertNotFound();

    Http::assertNothingSent();
});

test('destroyPayment deletes pending payment via back office API', function () {
    Http::fake([
        '*/api/org-app/invoices/*/payments/*' => Http::response([
            'message' => 'Payment details deleted successfully.',
            'data' => [
                'id' => 1,
                'charge_id' => 1,
                'status' => 'deleted',
            ],
        ], 200),
    ]);

    $invoice = Charge::create([
        'billing_period_id' => $this->period->id,
        'kind' => 'initial',
        'amount_minor' => 192000,
        'currency' => 'NGN',
        'status' => 'issued',
        'invoice_number' => 'INV-2026-0110',
        'issued_at' => now()->subDay(),
    ]);

    $payment = Payment::create([
        'billing_period_id' => $this->period->id,
        'charge_id' => $invoice->id,
        'amount_minor' => 50000,
        'currency' => 'NGN',
        'method' => 'bank_transfer',
        'status' => 'pending',
        'evidence_path' => 'payment-evidence/1/pending.jpg',
        'recorded_at' => now(),
    ]);

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user)
        ->delete(route('invoices.payments.destroy', [$invoice, $payment]))
        ->assertRedirect(route('invoices.show', $invoice))
        ->assertSessionHas('success', 'Payment details deleted successfully.');

    Http::assertSent(function (HttpClientRequest $request) use ($invoice, $payment) {
        return $request->method() === 'DELETE'
            && str_contains($request->url(), "/api/org-app/invoices/{$invoice->id}/payments/{$payment->id}")
            && $request->hasHeader('x-website');
    });
});

test('destroyPayment deletes rejected and failed payments via back office API', function (string $status) {
    Http::fake([
        '*/api/org-app/invoices/*/payments/*' => Http::response([
            'message' => 'Payment details deleted successfully.',
            'data' => [
                'id' => 1,
                'charge_id' => 1,
                'status' => 'deleted',
            ],
        ], 200),
    ]);

    $invoice = Charge::create([
        'billing_period_id' => $this->period->id,
        'kind' => 'initial',
        'amount_minor' => 192000,
        'currency' => 'NGN',
        'status' => 'issued',
        'invoice_number' => "INV-2026-{$status}",
        'issued_at' => now()->subDay(),
    ]);

    $payment = Payment::create([
        'billing_period_id' => $this->period->id,
        'charge_id' => $invoice->id,
        'amount_minor' => 25000,
        'currency' => 'NGN',
        'method' => 'bank_transfer',
        'status' => $status,
        'recorded_at' => now(),
    ]);

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user)
        ->delete(route('invoices.payments.destroy', [$invoice, $payment]))
        ->assertRedirect(route('invoices.show', $invoice))
        ->assertSessionHas('success', 'Payment details deleted successfully.');

    Http::assertSent(function (HttpClientRequest $request) use ($invoice, $payment) {
        return $request->method() === 'DELETE'
            && str_contains($request->url(), "/api/org-app/invoices/{$invoice->id}/payments/{$payment->id}");
    });
})->with(['rejected', 'failed']);

test('destroyPayment blocks confirmed, mismatched, draft, and other org payments', function () {
    Http::fake();

    $invoice = Charge::create([
        'billing_period_id' => $this->period->id,
        'kind' => 'initial',
        'amount_minor' => 192000,
        'currency' => 'NGN',
        'status' => 'issued',
        'invoice_number' => 'INV-2026-0111',
        'issued_at' => now()->subDay(),
    ]);

    $otherInvoice = Charge::create([
        'billing_period_id' => $this->secondPeriod->id,
        'kind' => 'initial',
        'amount_minor' => 100000,
        'currency' => 'USD',
        'status' => 'issued',
        'invoice_number' => 'INV-2026-0112',
        'issued_at' => now()->subDay(),
    ]);

    $otherOrgInvoice = Charge::create([
        'billing_period_id' => $this->otherOrgPeriod->id,
        'kind' => 'initial',
        'amount_minor' => 100000,
        'currency' => 'NGN',
        'status' => 'issued',
        'invoice_number' => 'INV-OTHER-0113',
        'issued_at' => now()->subDay(),
    ]);

    $confirmed = Payment::create([
        'billing_period_id' => $this->period->id,
        'charge_id' => $invoice->id,
        'amount_minor' => 50000,
        'currency' => 'NGN',
        'method' => 'bank_transfer',
        'status' => 'confirmed',
    ]);

    $mismatched = Payment::create([
        'billing_period_id' => $this->secondPeriod->id,
        'charge_id' => $otherInvoice->id,
        'amount_minor' => 25000,
        'currency' => 'USD',
        'method' => 'bank_transfer',
        'status' => 'pending',
    ]);

    $otherOrgPayment = Payment::create([
        'billing_period_id' => $this->otherOrgPeriod->id,
        'charge_id' => $otherOrgInvoice->id,
        'amount_minor' => 25000,
        'currency' => 'NGN',
        'method' => 'bank_transfer',
        'status' => 'pending',
    ]);

    $request = $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user);

    $request->delete(route('invoices.payments.destroy', [$invoice, $confirmed]))
        ->assertRedirect(route('invoices.show', $invoice))
        ->assertSessionHasErrors(['message' => 'Confirmed payments cannot be deleted.']);

    $request->delete(route('invoices.payments.destroy', [$invoice, $mismatched]))
        ->assertNotFound();

    $request->delete(route('invoices.payments.destroy', [$otherOrgInvoice, $otherOrgPayment]))
        ->assertNotFound();

    Http::assertNothingSent();
});

test('destroyPayment surfaces back office 422 error message', function () {
    Http::fake([
        '*/api/org-app/invoices/*/payments/*' => Http::response([
            'message' => 'Only pending payments can be deleted.',
        ], 422),
    ]);

    $invoice = Charge::create([
        'billing_period_id' => $this->period->id,
        'kind' => 'initial',
        'amount_minor' => 192000,
        'currency' => 'NGN',
        'status' => 'issued',
        'invoice_number' => 'INV-2026-0114',
        'issued_at' => now()->subDay(),
    ]);

    $payment = Payment::create([
        'billing_period_id' => $this->period->id,
        'charge_id' => $invoice->id,
        'amount_minor' => 50000,
        'currency' => 'NGN',
        'method' => 'bank_transfer',
        'status' => 'pending',
    ]);

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user)
        ->delete(route('invoices.payments.destroy', [$invoice, $payment]))
        ->assertRedirect(route('invoices.show', $invoice))
        ->assertSessionHasErrors(['message' => 'Only pending payments can be deleted.']);
});
