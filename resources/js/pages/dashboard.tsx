import { Head } from '@inertiajs/react';
import { Building2, CalendarClock, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { dashboard } from '@/routes';

type SchoolsStats = {
    total: number;
    with_active_subscription: number;
    without_current_session: number;
};

export default function Dashboard({ schoolsStats }: { schoolsStats: SchoolsStats }) {
    const cards = [
        {
            label: 'Total schools',
            value: schoolsStats.total,
            icon: Building2,
            accent: 'text-blue-600',
        },
        {
            label: 'Schools without current session/term',
            value: schoolsStats.without_current_session,
            icon: CalendarClock,
            accent: 'text-amber-600',
        },
        {
            label: 'Schools with active subscription',
            value: schoolsStats.with_active_subscription,
            icon: ShieldCheck,
            accent: 'text-emerald-600',
        },
    ];

    return (
        <>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-6 overflow-x-auto rounded-xl p-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
                    <p className="text-sm text-muted-foreground">
                        Overview of your organisation's schools.
                    </p>
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                    {cards.map((card) => {
                        const Icon = card.icon;
                        return (
                            <Card key={card.label}>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">
                                        {card.label}
                                    </CardTitle>
                                    <Icon className={`h-5 w-5 ${card.accent}`} />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-3xl font-bold">{card.value}</div>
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