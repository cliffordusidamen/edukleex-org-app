import { Head } from '@inertiajs/react';
import type { ComponentType } from 'react';
import {
    Building2,
    CalendarClock,
    ShieldCheck,
    GraduationCap,
    FileText,
    AlertCircle,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';
import { dashboard } from '@/routes';

type SchoolsStats = {
    total: number;
    with_active_subscription: number;
    without_current_session: number;
};

type StudentsStats = {
    active: number;
};

type InvoicesStats = {
    not_fully_paid: number;
    overdue: number;
};

type StatItem = {
    label: string;
    value: number;
    icon: ComponentType<{ className?: string }>;
    accent: string;
};

export default function Dashboard({
    schoolsStats,
    studentsStats,
    invoicesStats,
}: {
    schoolsStats: SchoolsStats;
    studentsStats: StudentsStats;
    invoicesStats: InvoicesStats;
}) {
    const { t, formatNumber } = useTranslation();

    const groups: { title: string; icon: ComponentType<{ className?: string }>; items: StatItem[] }[] = [
        {
            title: t('Schools'),
            icon: Building2,
            items: [
                { label: t('Total'), value: schoolsStats.total, icon: Building2, accent: 'text-blue-600' },
                { label: t('No session/term'), value: schoolsStats.without_current_session, icon: CalendarClock, accent: 'text-amber-600' },
                { label: t('Active subscription'), value: schoolsStats.with_active_subscription, icon: ShieldCheck, accent: 'text-emerald-600' },
            ],
        },
        {
            title: t('Students'),
            icon: GraduationCap,
            items: [
                { label: t('Active'), value: studentsStats.active, icon: GraduationCap, accent: 'text-indigo-600' },
            ],
        },
        {
            title: t('Invoices'),
            icon: FileText,
            items: [
                { label: t('Not fully paid'), value: invoicesStats.not_fully_paid, icon: FileText, accent: 'text-blue-600' },
                { label: t('Overdue'), value: invoicesStats.overdue, icon: AlertCircle, accent: 'text-rose-600' },
            ],
        },
    ];

    return (
        <>
            <Head title={t('Dashboard')} />
            <div className="flex h-full flex-1 flex-col gap-6 overflow-x-auto rounded-xl p-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">{t('Dashboard')}</h1>
                    <p className="text-sm text-muted-foreground">
                        {t('Overview of your organisation.')}
                    </p>
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                    {groups.map((group) => {
                        const GroupIcon = group.icon;
                        return (
                            <Card
                                key={group.title}
                                className="overflow-hidden border-0 bg-gradient-to-br from-card to-muted/30 shadow-md"
                            >
                                <CardHeader className="flex flex-row items-center gap-3 pb-2">
                                    <div className="rounded-lg bg-primary/10 p-2">
                                        <GroupIcon className="h-5 w-5 text-primary" />
                                    </div>
                                    <CardTitle className="text-base font-semibold">{group.title}</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                        {group.items.map((item) => {
                                            const Icon = item.icon;
                                            return (
                                                <div
                                                    key={item.label}
                                                    className="rounded-lg bg-background/60 p-3 backdrop-blur"
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <Icon className={`h-4 w-4 ${item.accent}`} />
                                                        <span className="text-xs text-muted-foreground">{item.label}</span>
                                                    </div>
                                                    <div className="mt-1 text-2xl font-bold tabular-nums">{formatNumber(item.value)}</div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};