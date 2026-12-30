<?php

namespace App\Http\Controllers;

use App\Models\Charge;
use App\Models\School;
use App\Models\Subscription;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        $schoolsStats = [
            'total' => School::query()->count(),
            'with_active_subscription' => School::query()
                ->whereHas('subscriptions', fn ($query) => $query->where('status', Subscription::STATUS_ACTIVE))
                ->count(),
            'without_current_session' => School::query()
                ->where(function ($query) {
                    $query->whereNull('current_session_external_id')
                        ->orWhereNull('current_term_external_id');
                })
                ->count(),
        ];

        $studentsStats = [
            'active' => (int) School::query()->sum('current_enrolment_count'),
        ];

        $today = now()->toDateString();

        $unpaidCharges = Charge::query()
            ->issued()
            ->forCurrentOrganisation()
            ->whereNull('voided_at')
            ->whereNotIn('status', Charge::VOID_STATUSES)
            ->where('status', '!=', Charge::STATUS_PAID);

        $invoicesStats = [
            'not_fully_paid' => (clone $unpaidCharges)->count(),
            'overdue' => (clone $unpaidCharges)
                ->whereNotNull('due_at')
                ->whereDate('due_at', '<', $today)
                ->count(),
        ];

        return Inertia::render('dashboard', [
            'schoolsStats' => $schoolsStats,
            'studentsStats' => $studentsStats,
            'invoicesStats' => $invoicesStats,
        ]);
    }
}