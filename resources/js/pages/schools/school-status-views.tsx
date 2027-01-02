import {
    AlertCircle,
    ArrowRight,
    CalendarDays,
    CheckCircle2,
    Clock,
    CreditCard,
    GraduationCap,
    Info,
    ShieldAlert,
    Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { useTranslation } from '@/hooks/use-translation';
import type {
    BillingPeriodSummary,
    SchoolStatusSummary,
    StudentCoverageSummary,
    SubscriptionStatus,
} from '@/types';

const SUBSCRIPTION_STATUS_CONFIG: Record<
    SubscriptionStatus,
    { label: string; variant: 'success' | 'info' | 'warning' | 'danger' | 'secondary' }
> = {
    active: { label: 'Active', variant: 'success' },
    trial: { label: 'Trial', variant: 'info' },
    past_due: { label: 'Past Due', variant: 'warning' },
    suspended: { label: 'Suspended', variant: 'danger' },
    cancelled: { label: 'Cancelled', variant: 'secondary' },
};

function formatPeriodStatus(status: string): {
    label: string;
    variant: 'success' | 'info' | 'warning' | 'secondary';
} {
    const normalized = status.toLowerCase();

    if (normalized === 'open') {
        return { label: 'Open', variant: 'info' };
    }

    if (normalized === 'closed') {
        return { label: 'Closed', variant: 'success' };
    }

    if (normalized === 'settled') {
        return { label: 'Settled', variant: 'success' };
    }

    return { label: status.charAt(0).toUpperCase() + status.slice(1), variant: 'secondary' };
}

function SubscriptionBadge({ status }: { status: SubscriptionStatus }) {
    const { t } = useTranslation();
    const config = SUBSCRIPTION_STATUS_CONFIG[status] ?? {
        label: status,
        variant: 'secondary' as const,
    };

    return <Badge variant={config.variant}>{t(config.label)}</Badge>;
}

function coveragePercentage(coverage: StudentCoverageSummary): number | null {
    if (
        coverage.total_students === null ||
        coverage.covered_students === null ||
        coverage.total_students <= 0
    ) {
        return null;
    }

    return Math.min(100, Math.round((coverage.covered_students / coverage.total_students) * 100));
}

function CoverageSummaryCard({
    coverage,
    onViewSubscriptions,
    detailed = false,
}: {
    coverage: StudentCoverageSummary;
    onViewSubscriptions?: () => void;
    detailed?: boolean;
}) {
    const { t, formatDate, formatMinorAmount, formatNumber } = useTranslation();
    const pct = coveragePercentage(coverage);
    const hasUncovered = (coverage.uncovered_students ?? 0) > 0;
    const hasUnusedSeats = (coverage.unused_seats ?? 0) > 0;

    return (
        <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
                <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        {t('Student Subscription Coverage')}
                    </CardTitle>
                    <CardDescription>
                        {coverage.source === 'covered_seats' && coverage.calculated_at
                            ? t('Calculated :date', {
                                  date: formatDate(coverage.calculated_at, 'LLL d, yyyy HH:mm'),
                              })
                            : coverage.source === 'allocations'
                              ? t('Based on seat allocation records')
                              : coverage.source === 'school_enrolment'
                                ? t('No billing seat calculation recorded for the current period yet')
                                : t('No enrolment or seat coverage data available yet')}
                    </CardDescription>
                </div>

                {onViewSubscriptions && (
                    <button
                        type="button"
                        onClick={onViewSubscriptions}
                        className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400"
                    >
                        {t('View details')}
                        <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                )}
            </CardHeader>

            <CardContent className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-lg border p-4">
                        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                            <GraduationCap className="h-3.5 w-3.5" />
                            {t('Total Enrolled')}
                        </div>
                        <div className="mt-2 text-2xl font-semibold tabular-nums">
                            {formatNumber(coverage.total_students)}
                        </div>
                    </div>

                    <div className="rounded-lg border border-green-200/80 bg-green-50/50 p-4 dark:border-green-900/60 dark:bg-green-950/20">
                        <div className="flex items-center gap-2 text-xs font-medium text-green-700 dark:text-green-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {t('Students Covered')}
                        </div>
                        <div className="mt-2 text-2xl font-semibold text-green-800 tabular-nums dark:text-green-300">
                            {formatNumber(coverage.covered_students)}
                        </div>
                    </div>

                    <div
                        className={
                            hasUncovered
                                ? 'rounded-lg border border-red-200/80 bg-red-50/50 p-4 dark:border-red-900/60 dark:bg-red-950/20'
                                : 'rounded-lg border p-4'
                        }
                    >
                        <div
                            className={
                                hasUncovered
                                    ? 'flex items-center gap-2 text-xs font-medium text-red-700 dark:text-red-400'
                                    : 'flex items-center gap-2 text-xs font-medium text-muted-foreground'
                            }
                        >
                            <ShieldAlert className="h-3.5 w-3.5" />
                            {t('Students Not Covered')}
                        </div>
                        <div
                            className={
                                hasUncovered
                                    ? 'mt-2 text-2xl font-semibold text-red-800 tabular-nums dark:text-red-300'
                                    : 'mt-2 text-2xl font-semibold tabular-nums'
                            }
                        >
                            {formatNumber(coverage.uncovered_students)}
                        </div>
                    </div>
                </div>

                {pct !== null && (
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>{t('Coverage rate')}</span>
                            <span className="font-medium text-foreground tabular-nums">
                                {t(':pct% covered', { pct })}
                            </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                            <div
                                className={
                                    pct === 100
                                        ? 'h-full rounded-full bg-green-600 transition-all'
                                        : 'h-full rounded-full bg-blue-600 transition-all'
                                }
                                style={{ width: `${pct}%` }}
                            />
                        </div>
                    </div>
                )}

                {detailed && (
                    <div className="grid grid-cols-1 gap-4 border-t pt-4 sm:grid-cols-3">
                        <div>
                            <p className="text-xs text-muted-foreground">{t('Paid Seat Capacity')}</p>
                            <p className="mt-1 text-sm font-medium tabular-nums">
                                {formatNumber(coverage.seat_capacity)}
                                {hasUnusedSeats && (
                                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                                        {t('(:count unused)', {
                                            count: formatNumber(coverage.unused_seats),
                                        })}
                                    </span>
                                )}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs text-muted-foreground">{t('Confirmed Payments')}</p>
                            <p className="mt-1 text-sm font-medium tabular-nums">
                                {formatMinorAmount(coverage.payment_total_minor, coverage.currency)}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs text-muted-foreground">{t('Next Seat Credit')}</p>
                            <p className="mt-1 text-sm font-medium tabular-nums">
                                {formatMinorAmount(coverage.next_seat_credit_minor, coverage.currency)}
                            </p>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

export function SchoolOverviewPanel({
    summary,
    onViewSubscriptions,
}: {
    summary: SchoolStatusSummary;
    onViewSubscriptions: () => void;
}) {
    const { t, formatDate, formatMinorAmount, formatNumber } = useTranslation();
    const formatShortDate = (date: string | null | undefined) =>
        date ? formatDate(date, 'LLL d, yyyy') : '—';

    const subscription = summary.subscription;
    const billingPeriod = summary.billing_period;

    const termStartDate =
        summary.current_term_start_date ?? billingPeriod?.term_start_date ?? null;
    const termEndDate =
        summary.current_term_end_date ?? billingPeriod?.term_end_date ?? null;

    return (
        <div className="space-y-6 px-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card className="gap-2 py-5">
                    <CardHeader className="px-5">
                        <CardDescription className="flex items-center gap-1.5 text-xs">
                            <CalendarDays className="h-3.5 w-3.5" />
                            {t('Current Session')}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="px-5">
                        <p className="text-xl font-semibold">
                            {summary.current_session_name ?? t('Not synced')}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {summary.saas_term_state_synced_at
                                ? t('Synced :date', {
                                      date: formatDate(summary.saas_term_state_synced_at, 'LLL d, yyyy'),
                                  })
                                : t('Awaiting SaaS sync')}
                        </p>
                    </CardContent>
                </Card>

                <Card className="gap-2 py-5">
                    <CardHeader className="px-5">
                        <CardDescription className="flex items-center gap-1.5 text-xs">
                            <Clock className="h-3.5 w-3.5" />
                            {t('Current Term')}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="px-5">
                        <p className="text-xl font-semibold">
                            {summary.current_term_name ?? t('Not synced')}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {termStartDate && termEndDate
                                ? `${formatShortDate(termStartDate)} – ${formatShortDate(termEndDate)}`
                                : termStartDate
                                  ? t('Starts :date', { date: formatShortDate(termStartDate) })
                                  : t('No term dates recorded')}
                        </p>
                    </CardContent>
                </Card>

                <Card className="gap-2 py-5">
                    <CardHeader className="px-5">
                        <CardDescription className="flex items-center gap-1.5 text-xs">
                            <GraduationCap className="h-3.5 w-3.5" />
                            {t('Enrolment')}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="px-5">
                        <p className="text-xl font-semibold tabular-nums">
                            {formatNumber(summary.coverage.total_students)}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {summary.current_enrolment_count !== null
                                ? t('From school record')
                                : summary.coverage.total_students !== null
                                  ? t('From billing period census')
                                  : t('Awaiting SaaS sync')}
                        </p>
                    </CardContent>
                </Card>

                <Card className="gap-2 py-5">
                    <CardHeader className="px-5">
                        <CardDescription className="flex items-center gap-1.5 text-xs">
                            <CreditCard className="h-3.5 w-3.5" />
                            {t('Subscription')}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="px-5">
                        <div className="flex flex-wrap items-center gap-2">
                            <p className="text-xl font-semibold">
                                {subscription ? subscription.plan_name : t('No Plan')}
                            </p>
                            {subscription && <SubscriptionBadge status={subscription.status} />}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {subscription?.valid_to
                                ? t('Valid until :date', { date: formatShortDate(subscription.valid_to) })
                                : subscription?.trial_end
                                  ? t('Trial ends :date', { date: formatShortDate(subscription.trial_end) })
                                  : subscription
                                    ? t('Rate: :amount / student / day', {
                                          amount: formatMinorAmount(
                                              subscription.daily_rate_minor,
                                              subscription.currency,
                                          ),
                                      })
                                    : t('No active subscription assigned')}
                        </p>
                    </CardContent>
                </Card>
            </div>

            <CoverageSummaryCard
                coverage={summary.coverage}
                onViewSubscriptions={onViewSubscriptions}
            />

            {summary.current_session_name === null &&
                summary.current_term_name === null &&
                summary.current_enrolment_count === null && (
                    <div className="flex items-start gap-2.5 rounded-lg border border-dashed px-4 py-3 text-xs text-muted-foreground">
                        <Info className="mt-0.5 h-4 w-4 shrink-0" />
                        <p>
                            {t(
                                'Current session, term, and enrolment counts on the school record are empty. They will populate automatically once syncing from the SaaS application is enabled.',
                            )}
                        </p>
                    </div>
                )}
        </div>
    );
}

export function SchoolSubscriptionsPanel({
    summary,
    billingPeriods,
}: {
    summary: SchoolStatusSummary;
    billingPeriods: BillingPeriodSummary[];
}) {
    const { t, formatDate, formatMinorAmount, formatNumber } = useTranslation();
    const formatShortDate = (date: string | null | undefined) =>
        date ? formatDate(date, 'LLL d, yyyy') : '—';

    const subscription = summary.subscription;
    const currentPeriod = summary.billing_period;

    return (
        <div className="space-y-6 px-4">
            <Card>
                <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
                    <div className="space-y-1">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <CreditCard className="h-4 w-4 text-muted-foreground" />
                            {t('Current Subscription Plan')}
                        </CardTitle>
                        <CardDescription>
                            {subscription
                                ? t('Plan code: :code', { code: subscription.plan_code })
                                : t('No active subscription is currently assigned to this school.')}
                        </CardDescription>
                    </div>
                    {subscription && <SubscriptionBadge status={subscription.status} />}
                </CardHeader>

                <CardContent>
                    {subscription ? (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                                <p className="text-xs text-muted-foreground">{t('Plan')}</p>
                                <p className="mt-1 text-sm font-semibold">
                                    {subscription.plan_name}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-muted-foreground">{t('Daily Rate / Student')}</p>
                                <p className="mt-1 text-sm font-semibold tabular-nums">
                                    {formatMinorAmount(
                                        subscription.daily_rate_minor,
                                        subscription.currency,
                                    )}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-muted-foreground">{t('Validity Period')}</p>
                                <p className="mt-1 text-sm font-medium">
                                    {subscription.valid_from || subscription.valid_to
                                        ? `${formatShortDate(subscription.valid_from)} – ${formatShortDate(subscription.valid_to)}`
                                        : '—'}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-muted-foreground">
                                    {t(subscription.grace_ends_at ? 'Grace Period Ends' : 'Trial Period')}
                                </p>
                                <p className="mt-1 text-sm font-medium">
                                    {subscription.grace_ends_at
                                        ? formatShortDate(subscription.grace_ends_at)
                                        : subscription.trial_start || subscription.trial_end
                                          ? `${formatShortDate(subscription.trial_start)} – ${formatShortDate(subscription.trial_end)}`
                                          : '—'}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2 rounded-lg border border-dashed px-4 py-6 text-sm text-muted-foreground">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            <span>
                                {t(
                                    'Assign a subscription plan from the Back Office to activate coverage tracking.',
                                )}
                            </span>
                        </div>
                    )}
                </CardContent>
            </Card>

            <CoverageSummaryCard coverage={summary.coverage} detailed />

            <Card className="gap-0 overflow-hidden py-0">
                <CardHeader className="border-b py-5">
                    <CardTitle className="text-base">{t('Billing Periods')}</CardTitle>
                    <CardDescription>
                        {currentPeriod
                            ? t('Current period: :start – :end', {
                                  start: formatShortDate(currentPeriod.term_start_date),
                                  end: formatShortDate(currentPeriod.term_end_date),
                              })
                            : t('Term billing snapshots and seat coverage history')}
                    </CardDescription>
                </CardHeader>

                {billingPeriods.length > 0 ? (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t('Term ID')}</TableHead>
                                <TableHead>{t('Period Dates')}</TableHead>
                                <TableHead className="text-right">{t('Days')}</TableHead>
                                <TableHead className="text-right">{t('Seat Price')}</TableHead>
                                <TableHead className="text-right">{t('Enrolled')}</TableHead>
                                <TableHead className="text-right">{t('Covered')}</TableHead>
                                <TableHead className="text-right">{t('Not Covered')}</TableHead>
                                <TableHead className="text-center">{t('Status')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {billingPeriods.map((period) => {
                                const statusConfig = formatPeriodStatus(period.status);
                                const uncovered = period.uncovered_students ?? 0;

                                return (
                                    <TableRow key={period.id}>
                                        <TableCell className="font-medium">
                                            <div>{period.external_term_id}</div>
                                            {period.external_session_id && (
                                                <div className="text-xs font-normal text-muted-foreground">
                                                    {t('Session :id', { id: period.external_session_id })}
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {formatShortDate(period.term_start_date)} –{' '}
                                            {formatShortDate(period.term_end_date)}
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {period.billable_days}
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {formatMinorAmount(
                                                period.seat_price_minor,
                                                period.currency,
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {formatNumber(period.enrolment_count)}
                                        </TableCell>
                                        <TableCell className="text-right text-green-700 tabular-nums dark:text-green-400">
                                            {formatNumber(period.covered_students)}
                                        </TableCell>
                                        <TableCell
                                            className={
                                                uncovered > 0
                                                    ? 'text-right font-medium text-red-700 tabular-nums dark:text-red-400'
                                                    : 'text-right tabular-nums'
                                            }
                                        >
                                            {formatNumber(period.uncovered_students)}
                                        </TableCell>
                                        <TableCell className="text-center">
                                            <Badge variant={statusConfig.variant}>
                                                {t(statusConfig.label)}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                ) : (
                    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-muted-foreground">
                        <CalendarDays className="h-6 w-6 opacity-60" />
                        <p className="text-sm font-medium">{t('No billing periods recorded yet')}</p>
                    </div>
                )}
            </Card>
        </div>
    );
}
