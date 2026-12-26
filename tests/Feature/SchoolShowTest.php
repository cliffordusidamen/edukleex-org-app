<?php

use App\Http\Middleware\DomainCheckMiddleware;
use App\Models\BillingPeriod;
use App\Models\CoveredSeat;
use App\Models\CoveredSeatAllocation;
use App\Models\School;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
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
        $table->unsignedBigInteger('daily_rate_minor');
        $table->unsignedBigInteger('seat_price_minor');
        $table->string('currency', 3);
        $table->string('status')->default('open');
        $table->unsignedInteger('enrolment_count')->nullable();
        $table->timestamps();
    });

    Schema::create('covered_seats', function (Blueprint $table) {
        $table->id();
        $table->foreignId('billing_period_id')->unique()->constrained()->cascadeOnDelete();
        $table->unsignedInteger('covered_count');
        $table->unsignedBigInteger('next_seat_credit_minor');
        $table->timestamp('calculated_at');
        $table->unsignedBigInteger('payment_total_minor');
        $table->unsignedInteger('enrolment_count');
        $table->timestamps();
    });

    Schema::create('covered_seat_allocations', function (Blueprint $table) {
        $table->id();
        $table->foreignId('billing_period_id')->constrained()->cascadeOnDelete();
        $table->string('enrolment_external_id');
        $table->timestamp('enrolment_created_at');
        $table->unsignedInteger('seat_ordinal');
        $table->string('status');
        $table->unsignedBigInteger('allocated_by_payment_id')->nullable();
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
        'current_session_external_id' => '1',
        'current_session_name' => '2026/2027',
        'current_term_external_id' => 'term-1',
        'current_term_name' => 'First Term',
        'current_term_start_date' => '2026-09-14',
        'current_term_end_date' => '2026-12-18',
        'current_enrolment_count' => 120,
        'saas_term_state_synced_at' => now(),
        'created_at' => now(),
        'updated_at' => now(),
    ]);
});

test('overview tab shows current session, term, enrolment, subscription plan and student coverage', function () {
    $school = School::query()->findOrFail($this->schoolId);

    $subscription = Subscription::create([
        'school_id' => $school->id,
        'plan_id' => 10,
        'plan_code_snapshot' => 'pro',
        'plan_name_snapshot' => 'Pro Plan',
        'daily_rate_minor' => 500,
        'currency' => 'USD',
        'status' => Subscription::STATUS_ACTIVE,
        'valid_from' => now()->subMonth()->toDateString(),
        'valid_to' => now()->addMonths(2)->toDateString(),
    ]);

    $period = BillingPeriod::create([
        'school_id' => $school->id,
        'subscription_id' => $subscription->id,
        'external_term_id' => 'term-1',
        'external_session_id' => '1',
        'term_start_date' => '2026-09-14',
        'term_end_date' => '2026-12-18',
        'billable_days' => 96,
        'daily_rate_minor' => 500,
        'seat_price_minor' => 48000,
        'currency' => 'USD',
        'status' => 'open',
        'enrolment_count' => 118,
    ]);

    // A later billing period exists, but school.current_term_external_id points to term-1.
    BillingPeriod::create([
        'school_id' => $school->id,
        'subscription_id' => $subscription->id,
        'external_term_id' => 'term-2',
        'external_session_id' => '1',
        'term_start_date' => now()->subDays(1)->toDateString(),
        'term_end_date' => now()->addDays(60)->toDateString(),
        'billable_days' => 62,
        'daily_rate_minor' => 500,
        'seat_price_minor' => 31000,
        'currency' => 'USD',
        'status' => 'open',
        'enrolment_count' => 10,
    ]);

    CoveredSeat::create([
        'billing_period_id' => $period->id,
        'covered_count' => 95,
        'next_seat_credit_minor' => 1200,
        'calculated_at' => now(),
        'payment_total_minor' => 4561200,
        'enrolment_count' => 118,
    ]);

    $response = $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user)
        ->get(route('schools.show', $school));

    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('schools/show')
            ->where('tab', 'overview')
            ->where('statusSummary.current_session_external_id', '1')
            ->where('statusSummary.current_session_name', '2026/2027')
            ->where('statusSummary.current_term_external_id', 'term-1')
            ->where('statusSummary.current_term_name', 'First Term')
            ->where('statusSummary.current_term_start_date', '2026-09-14')
            ->where('statusSummary.current_term_end_date', '2026-12-18')
            ->where('statusSummary.current_enrolment_count', 120)
            ->where('statusSummary.billing_period.external_term_id', 'term-1')
            ->where('statusSummary.subscription.plan_name', 'Pro Plan')
            ->where('statusSummary.subscription.status', 'active')
            ->where('statusSummary.coverage.total_students', 120)
            ->where('statusSummary.coverage.covered_students', 95)
            ->where('statusSummary.coverage.uncovered_students', 25)
            ->where('statusSummary.coverage.seat_capacity', 95)
            ->where('statusSummary.coverage.unused_seats', 0)
            ->where('statusSummary.coverage.source', 'covered_seats')
        );
});

test('prepaid extra seats report zero uncovered students and unused seats', function () {
    $school = School::query()->findOrFail($this->schoolId);
    DB::table('schools')->where('id', $school->id)->update([
        'current_term_external_id' => 'term-2',
        'current_enrolment_count' => 80,
    ]);

    $period = BillingPeriod::create([
        'school_id' => $school->id,
        'external_term_id' => 'term-2',
        'term_start_date' => now()->subDays(5)->toDateString(),
        'term_end_date' => now()->addDays(55)->toDateString(),
        'billable_days' => 61,
        'daily_rate_minor' => 500,
        'seat_price_minor' => 30500,
        'currency' => 'USD',
        'status' => 'open',
        'enrolment_count' => 80,
    ]);

    CoveredSeat::create([
        'billing_period_id' => $period->id,
        'covered_count' => 100,
        'next_seat_credit_minor' => 0,
        'calculated_at' => now(),
        'payment_total_minor' => 3050000,
        'enrolment_count' => 80,
    ]);

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user)
        ->get(route('schools.show', $school))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('statusSummary.coverage.total_students', 80)
            ->where('statusSummary.coverage.covered_students', 80)
            ->where('statusSummary.coverage.uncovered_students', 0)
            ->where('statusSummary.coverage.seat_capacity', 100)
            ->where('statusSummary.coverage.unused_seats', 20)
        );
});

test('coverage falls back to seat allocations when covered_seats summary row is absent', function () {
    $school = School::query()->findOrFail($this->schoolId);
    DB::table('schools')->where('id', $school->id)->update([
        'current_term_external_id' => 'term-alloc',
        'current_enrolment_count' => null,
    ]);

    $period = BillingPeriod::create([
        'school_id' => $school->id,
        'external_term_id' => 'term-alloc',
        'term_start_date' => now()->subDays(2)->toDateString(),
        'term_end_date' => now()->addDays(20)->toDateString(),
        'billable_days' => 23,
        'daily_rate_minor' => 100,
        'seat_price_minor' => 2300,
        'currency' => 'USD',
        'status' => 'open',
        'enrolment_count' => null,
    ]);

    foreach ([1 => 'covered', 2 => 'covered', 3 => 'uncovered'] as $ordinal => $status) {
        CoveredSeatAllocation::create([
            'billing_period_id' => $period->id,
            'enrolment_external_id' => "enr-{$ordinal}",
            'enrolment_created_at' => now(),
            'seat_ordinal' => $ordinal,
            'status' => $status,
        ]);
    }

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user)
        ->get(route('schools.show', $school))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('statusSummary.coverage.total_students', 3)
            ->where('statusSummary.coverage.covered_students', 2)
            ->where('statusSummary.coverage.uncovered_students', 1)
            ->where('statusSummary.coverage.source', 'allocations')
        );
});

test('subscriptions tab loads billing period history ordered newest first', function () {
    $school = School::query()->findOrFail($this->schoolId);
    DB::table('schools')->where('id', $school->id)->update([
        'current_term_external_id' => 'current-term',
    ]);

    Subscription::create([
        'school_id' => $school->id,
        'plan_id' => 11,
        'plan_code_snapshot' => 'standard',
        'plan_name_snapshot' => 'Standard',
        'daily_rate_minor' => 200,
        'currency' => 'USD',
        'status' => Subscription::STATUS_TRIAL,
    ]);

    BillingPeriod::create([
        'school_id' => $school->id,
        'external_term_id' => 'old-term',
        'term_start_date' => '2026-01-01',
        'term_end_date' => '2026-03-31',
        'billable_days' => 90,
        'daily_rate_minor' => 200,
        'seat_price_minor' => 18000,
        'currency' => 'USD',
        'status' => 'closed',
        'enrolment_count' => 50,
    ]);

    BillingPeriod::create([
        'school_id' => $school->id,
        'external_term_id' => 'current-term',
        'term_start_date' => now()->subDays(10)->toDateString(),
        'term_end_date' => now()->addDays(50)->toDateString(),
        'billable_days' => 61,
        'daily_rate_minor' => 200,
        'seat_price_minor' => 12200,
        'currency' => 'USD',
        'status' => 'open',
        'enrolment_count' => 60,
    ]);

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user)
        ->get(route('schools.show.subscriptions', $school))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('tab', 'subscriptions')
            ->has('billingPeriods', 2)
            ->where('billingPeriods.0.external_term_id', 'current-term')
            ->where('billingPeriods.1.external_term_id', 'old-term')
            ->where('statusSummary.billing_period.external_term_id', 'current-term')
            ->where('statusSummary.subscription.status', 'trial')
        );
});

test('school with no subscription or academic info renders empty state cleanly', function () {
    $emptySchoolId = DB::table('schools')->insertGetId([
        'organisation_id' => 1,
        'name' => 'Fresh School',
        'country_id' => 1,
        'default_subdomain' => 'fresh.educliks.com',
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $emptySchool = School::query()->findOrFail($emptySchoolId);

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user)
        ->get(route('schools.show', $emptySchool))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('statusSummary.current_session_name', null)
            ->where('statusSummary.current_term_name', null)
            ->where('statusSummary.current_term_start_date', null)
            ->where('statusSummary.current_term_end_date', null)
            ->where('statusSummary.current_enrolment_count', null)
            ->where('statusSummary.saas_term_state_synced_at', null)
            ->where('statusSummary.subscription', null)
            ->where('statusSummary.billing_period', null)
            ->where('statusSummary.coverage.total_students', null)
            ->where('statusSummary.coverage.covered_students', null)
            ->where('statusSummary.coverage.uncovered_students', null)
            ->where('statusSummary.coverage.source', 'none')
        );
});

test('school belonging to another organisation returns 404', function () {
    $otherSchoolId = DB::table('schools')->insertGetId([
        'organisation_id' => 999,
        'name' => 'Other Org School',
        'country_id' => 1,
        'default_subdomain' => 'other.educliks.com',
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $this->withoutMiddleware(DomainCheckMiddleware::class)
        ->withSession(['__saas.organisation' => ['id' => 1, 'name' => 'Acme Education']])
        ->actingAs($this->user)
        ->get("/schools/{$otherSchoolId}/show")
        ->assertNotFound();
});
