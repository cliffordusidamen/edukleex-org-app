import { Head, Link, router } from '@inertiajs/react';
import {
    AlertTriangle,
    Ban,
    CheckCircle2,
    Eye,
    FileText,
    Search,
    X,
} from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
} from '@/components/ui/card';
import {
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { cn, formatMinorAmount } from '@/lib/utils';
import type { Invoice, InvoiceSummary, PaginationData } from '@/types';
import {
    InvoiceStatusBadge,
    formatInvoiceDate,
    formatInvoiceKind,
    formatInvoiceNumber,
    formatInvoicePeriod,
} from './invoice-status-badge';

type Filters = {
    search: string;
    school_id: string;
    status: string;
};

type SchoolOption = {
    id: number;
    name: string;
};

const BASE_STATUS_OPTIONS = [
    { value: 'issued', label: 'Issued' },
    { value: 'overdue', label: 'Overdue' },
    { value: 'paid', label: 'Paid' },
    { value: 'void', label: 'Voided' },
];

export default function InvoicesIndex({
    invoices,
    summary,
    schools,
    availableStatuses,
    filters,
}: {
    invoices: PaginationData<Invoice>;
    summary: InvoiceSummary;
    schools: SchoolOption[];
    availableStatuses: string[];
    filters: Filters;
}) {
    const [search, setSearch] = useState(filters.search);

    const hasActiveFilters = Boolean(filters.search || filters.school_id || filters.status);

    const statusOptions = [
        ...BASE_STATUS_OPTIONS,
        ...availableStatuses
            .filter(
                (status) =>
                    !BASE_STATUS_OPTIONS.some((option) => option.value === status) &&
                    status !== 'voided',
            )
            .map((status) => ({
                value: status,
                label: formatInvoiceKind(status),
            })),
    ];

    const applyFilters = (next: Partial<Filters>) => {
        const merged: Filters = {
            search: next.search !== undefined ? next.search : filters.search,
            school_id: next.school_id !== undefined ? next.school_id : filters.school_id,
            status: next.status !== undefined ? next.status : filters.status,
        };

        const params: Record<string, string> = {};

        if (merged.search.trim()) {
            params.search = merged.search.trim();
        }

        if (merged.school_id) {
            params.school_id = merged.school_id;
        }

        if (merged.status) {
            params.status = merged.status;
        }

        router.get('/invoices', params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleSearchSubmit = (event: FormEvent) => {
        event.preventDefault();
        applyFilters({ search });
    };

    const clearFilters = () => {
        setSearch('');
        router.get('/invoices', {}, { preserveState: false, replace: true });
    };

    return (
        <>
            <Head title="Invoices" />

            <div className="space-y-6 px-5 py-4">
                <div className="flex flex-col gap-1">
                    <h1 className="text-xl font-semibold tracking-tight">Invoices</h1>
                    <p className="text-sm text-muted-foreground">
                        View issued invoices across your organisation&apos;s schools.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="gap-2 py-5">
                        <CardHeader className="px-5">
                            <CardDescription className="flex items-center gap-1.5 text-xs">
                                <FileText className="h-3.5 w-3.5" />
                                Total Issued
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="px-5">
                            <p className="text-2xl font-semibold tabular-nums">
                                {new Intl.NumberFormat().format(summary.total_count)}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {new Intl.NumberFormat().format(summary.active_count)} active
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="gap-2 py-5">
                        <CardHeader className="px-5">
                            <CardDescription className="flex items-center gap-1.5 text-xs">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Total Invoiced
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="px-5">
                            {summary.totals_by_currency.length > 0 ? (
                                <div className="space-y-1">
                                    {summary.totals_by_currency.map((entry) => (
                                        <p
                                            key={entry.currency}
                                            className={cn(
                                                'font-semibold tabular-nums',
                                                summary.totals_by_currency.length === 1
                                                    ? 'text-2xl'
                                                    : 'text-base',
                                            )}
                                        >
                                            {formatMinorAmount(entry.amount_minor, entry.currency)}
                                        </p>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-2xl font-semibold tabular-nums">—</p>
                            )}
                            <p className="mt-1 text-xs text-muted-foreground">
                                Excluding voided invoices
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="gap-2 py-5">
                        <CardHeader className="px-5">
                            <CardDescription className="flex items-center gap-1.5 text-xs">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                Overdue
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="px-5">
                            <p
                                className={cn(
                                    'text-2xl font-semibold tabular-nums',
                                    summary.overdue_count > 0 && 'text-red-700 dark:text-red-400',
                                )}
                            >
                                {new Intl.NumberFormat().format(summary.overdue_count)}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Past due date
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="gap-2 py-5">
                        <CardHeader className="px-5">
                            <CardDescription className="flex items-center gap-1.5 text-xs">
                                <Ban className="h-3.5 w-3.5" />
                                Voided
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="px-5">
                            <p className="text-2xl font-semibold tabular-nums">
                                {new Intl.NumberFormat().format(summary.void_count)}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Cancelled after issue
                            </p>
                        </CardContent>
                    </Card>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <form
                        onSubmit={handleSearchSubmit}
                        className="flex w-full max-w-md items-center gap-2"
                    >
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search invoice #, school, or term..."
                                className="pl-8"
                            />
                        </div>
                        <Button type="submit" variant="outline" size="default">
                            Search
                        </Button>
                    </form>

                    <div className="flex flex-wrap items-center gap-2">
                        {schools.length > 0 && (
                            <select
                                aria-label="Filter by school"
                                value={filters.school_id}
                                onChange={(event) =>
                                    applyFilters({ school_id: event.target.value })
                                }
                                className="h-9 rounded-md border border-input bg-background px-3 text-sm shadow-xs focus:ring-2 focus:ring-ring focus:outline-none"
                            >
                                <option value="">All schools</option>
                                {schools.map((school) => (
                                    <option key={school.id} value={String(school.id)}>
                                        {school.name}
                                    </option>
                                ))}
                            </select>
                        )}

                        <select
                            aria-label="Filter by status"
                            value={filters.status}
                            onChange={(event) =>
                                applyFilters({ status: event.target.value })
                            }
                            className="h-9 rounded-md border border-input bg-background px-3 text-sm shadow-xs focus:ring-2 focus:ring-ring focus:outline-none"
                        >
                            <option value="">All statuses</option>
                            {statusOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>

                        {hasActiveFilters && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={clearFilters}
                            >
                                <X className="h-4 w-4" />
                                Clear
                            </Button>
                        )}
                    </div>
                </div>

                {invoices.data.length > 0 ? (
                    <div className="space-y-4">
                        <Card className="overflow-hidden p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="px-4">Invoice #</TableHead>
                                        <TableHead className="px-4">School</TableHead>
                                        <TableHead className="px-4">Period</TableHead>
                                        <TableHead className="px-4">Type</TableHead>
                                        <TableHead className="px-4">Issued</TableHead>
                                        <TableHead className="px-4">Due Date</TableHead>
                                        <TableHead className="px-4 text-center">Status</TableHead>
                                        <TableHead className="px-4 text-right">Amount</TableHead>
                                        <TableHead className="px-4 text-right">Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {invoices.data.map((invoice) => {
                                        const period = formatInvoicePeriod(invoice);

                                        return (
                                            <TableRow key={invoice.id}>
                                                <TableCell className="px-4 font-medium">
                                                    <Link
                                                        href={`/invoices/${invoice.id}`}
                                                        className="text-blue-600 hover:underline dark:text-blue-400"
                                                    >
                                                        {formatInvoiceNumber(invoice)}
                                                    </Link>
                                                </TableCell>
                                                <TableCell className="px-4">
                                                    {invoice.school ? (
                                                        <div>
                                                            <div className="font-medium">
                                                                {invoice.school.name}
                                                            </div>
                                                            {invoice.school.default_subdomain && (
                                                                <div className="text-xs text-muted-foreground">
                                                                    {invoice.school.default_subdomain}
                                                                </div>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        '—'
                                                    )}
                                                </TableCell>
                                                <TableCell className="px-4">
                                                    <div>{period.primary}</div>
                                                    {period.secondary && (
                                                        <div className="text-xs text-muted-foreground">
                                                            {period.secondary}
                                                        </div>
                                                    )}
                                                </TableCell>
                                                <TableCell className="px-4">
                                                    {formatInvoiceKind(invoice.kind)}
                                                </TableCell>
                                                <TableCell className="px-4">
                                                    {formatInvoiceDate(invoice.issued_at)}
                                                </TableCell>
                                                <TableCell
                                                    className={cn(
                                                        'px-4',
                                                        invoice.is_overdue &&
                                                            'font-medium text-red-700 dark:text-red-400',
                                                    )}
                                                >
                                                    {formatInvoiceDate(invoice.due_at)}
                                                </TableCell>
                                                <TableCell className="px-4 text-center">
                                                    <InvoiceStatusBadge invoice={invoice} />
                                                </TableCell>
                                                <TableCell
                                                    className={cn(
                                                        'px-4 text-right font-medium tabular-nums',
                                                        invoice.is_voided &&
                                                            'text-muted-foreground line-through',
                                                    )}
                                                >
                                                    {formatMinorAmount(
                                                        invoice.amount_minor,
                                                        invoice.currency,
                                                    )}
                                                </TableCell>
                                                <TableCell className="px-4 text-right">
                                                    <Button variant="outline" size="sm" asChild>
                                                        <Link href={`/invoices/${invoice.id}`}>
                                                            <Eye className="h-3.5 w-3.5" />
                                                            View
                                                        </Link>
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </Card>

                        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                            <p className="text-xs text-muted-foreground">
                                Showing {invoices.from ?? 0}–{invoices.to ?? 0} of {invoices.total}{' '}
                                invoice{invoices.total === 1 ? '' : 's'}
                            </p>

                            {invoices.last_page > 1 && (
                                <div className="flex items-center gap-2">
                                    {invoices.prev_page_url ? (
                                        <Button variant="outline" size="sm" asChild>
                                            <Link href={invoices.prev_page_url} preserveScroll>
                                                Previous
                                            </Link>
                                        </Button>
                                    ) : (
                                        <Button variant="outline" size="sm" disabled>
                                            Previous
                                        </Button>
                                    )}

                                    <span className="text-xs text-muted-foreground tabular-nums">
                                        Page {invoices.current_page} of {invoices.last_page}
                                    </span>

                                    {invoices.next_page_url ? (
                                        <Button variant="outline" size="sm" asChild>
                                            <Link href={invoices.next_page_url} preserveScroll>
                                                Next
                                            </Link>
                                        </Button>
                                    ) : (
                                        <Button variant="outline" size="sm" disabled>
                                            Next
                                        </Button>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <Card className="border-dashed">
                        <Empty>
                            <EmptyHeader>
                                <EmptyMedia variant="icon">
                                    <FileText className="h-6 w-6" />
                                </EmptyMedia>
                                <EmptyTitle>
                                    {hasActiveFilters
                                        ? 'No matching invoices'
                                        : 'No issued invoices yet'}
                                </EmptyTitle>
                                <EmptyDescription>
                                    {hasActiveFilters
                                        ? 'Try adjusting your search or filter criteria.'
                                        : 'Issued invoices for your schools will appear here once they are published from billing.'}
                                </EmptyDescription>
                            </EmptyHeader>
                            {hasActiveFilters && (
                                <EmptyContent>
                                    <Button variant="outline" onClick={clearFilters}>
                                        Clear filters
                                    </Button>
                                </EmptyContent>
                            )}
                        </Empty>
                    </Card>
                )}
            </div>
        </>
    );
}

InvoicesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Invoices',
            href: '/invoices',
        },
    ],
};
