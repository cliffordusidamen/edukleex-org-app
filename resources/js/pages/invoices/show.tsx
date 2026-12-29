import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    Ban,
    CalendarDays,
    ExternalLink,
    Landmark,
    Printer,
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { cn, formatDate, formatMinorAmount } from '@/lib/utils';
import type { Invoice, Organisation } from '@/types';
import {
    InvoiceStatusBadge,
    formatInvoiceDate,
    formatInvoiceKind,
    formatInvoiceNumber,
    formatInvoicePeriod,
} from './invoice-status-badge';

function formatBasisPoints(basisPoints: number): string {
    const percentage = basisPoints / 100;

    return Number.isInteger(percentage)
        ? `${percentage}%`
        : `${percentage.toFixed(2).replace(/\.?0+$/, '')}%`;
}

export default function InvoiceShow({ invoice }: { invoice: Invoice }) {
    const organisation = usePage().props.organisation as Organisation | undefined;
    const invoiceNumber = formatInvoiceNumber(invoice);
    const periodLabel = formatInvoicePeriod(invoice);
    const snapshot = invoice.calculation_snapshot ?? null;
    const billingPeriod = invoice.billing_period;

    const billingType = snapshot?.billing_type ?? billingPeriod?.billing_type ?? 'daily';
    const quantity = snapshot?.enrolment_count ?? null;
    const unitPriceMinor = snapshot?.seat_price_minor ?? billingPeriod?.seat_price_minor ?? null;
    const billableDays = snapshot?.billable_days ?? billingPeriod?.billable_days ?? null;
    const dailyRateMinor = snapshot?.daily_rate_minor ?? billingPeriod?.daily_rate_minor ?? null;
    const periodPriceMinor =
        snapshot?.period_price_minor ?? billingPeriod?.period_price_minor ?? null;

    const grossAmountMinor = snapshot?.gross_amount_minor ?? invoice.amount_minor;
    const discountAmountMinor = snapshot?.discount_amount_minor ?? 0;
    const netAmountMinor = snapshot?.net_amount_minor ?? invoice.amount_minor;
    const hasDiscount = discountAmountMinor > 0;
    const paymentInstructions = snapshot?.payment_instructions?.trim() || null;

    const lineItemTitle =
        invoice.kind.toLowerCase() === 'delta'
            ? 'Additional student seat charge'
            : `${formatInvoiceKind(invoice.kind)} subscription charge`;

    const periodDates =
        billingPeriod?.term_start_date && billingPeriod?.term_end_date
            ? `${formatInvoiceDate(billingPeriod.term_start_date)} – ${formatInvoiceDate(billingPeriod.term_end_date)}`
            : null;

    return (
        <>
            <Head title={`Invoice ${invoiceNumber}`} />

            <div className="mx-auto w-full max-w-4xl space-y-6 px-5 py-4 print:max-w-none print:p-0">
                <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                    <Link
                        href="/invoices"
                        className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Invoices
                    </Link>

                    <div className="flex items-center gap-2">
                        {invoice.school && (
                            <Button variant="outline" size="sm" asChild>
                                <Link href={`/schools/${invoice.school.id}/show/subscriptions`}>
                                    School Subscriptions
                                    <ExternalLink className="h-3.5 w-3.5" />
                                </Link>
                            </Button>
                        )}
                        <Button
                            type="button"
                            size="sm"
                            onClick={() => window.print()}
                        >
                            <Printer className="h-4 w-4" />
                            Print
                        </Button>
                    </div>
                </div>

                {invoice.is_voided && (
                    <Alert className="border-neutral-300 bg-neutral-50 text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100">
                        <Ban className="h-4 w-4" />
                        <AlertTitle>This invoice has been voided</AlertTitle>
                        <AlertDescription>
                            {invoice.voided_at
                                ? `Voided on ${formatDate(invoice.voided_at, 'LLL d, yyyy HH:mm')}. `
                                : ''}
                            {invoice.void_reason || 'No reason was provided.'}
                        </AlertDescription>
                    </Alert>
                )}

                {!invoice.is_voided && invoice.is_overdue && (
                    <Alert variant="destructive" className="print:hidden">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Invoice past due</AlertTitle>
                        <AlertDescription>
                            This invoice was due on {formatInvoiceDate(invoice.due_at)}.
                        </AlertDescription>
                    </Alert>
                )}

                <Card className="gap-0 overflow-hidden py-0 print:rounded-none print:border-0 print:shadow-none">
                    <CardContent className="space-y-8 p-6 sm:p-8">
                        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
                            <div className="space-y-3">
                                <div className="flex items-center gap-3">
                                    {organisation?.logo_url && (
                                        <img
                                            src={organisation.logo_url}
                                            alt=""
                                            className="h-10 w-10 rounded border bg-white object-contain"
                                        />
                                    )}
                                    <div>
                                        <p className="text-lg font-semibold">
                                            {organisation?.name ?? 'Organisation'}
                                        </p>
                                        {organisation?.primary_email && (
                                            <p className="text-xs text-muted-foreground">
                                                {organisation.primary_email}
                                            </p>
                                        )}
                                    </div>
                                </div>
                                {organisation?.primary_phone && (
                                    <p className="text-xs text-muted-foreground">
                                        {organisation.primary_phone}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-2 sm:text-right">
                                <div className="flex items-center gap-2.5 sm:justify-end">
                                    <h1 className="text-2xl font-bold tracking-tight uppercase">
                                        Invoice
                                    </h1>
                                    <InvoiceStatusBadge invoice={invoice} />
                                </div>
                                <p className="font-mono text-sm font-medium text-muted-foreground">
                                    {invoiceNumber}
                                </p>
                            </div>
                        </div>

                        <Separator />

                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                            <div className="space-y-1">
                                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                    Billed For
                                </p>
                                {invoice.school ? (
                                    <>
                                        <p className="text-sm font-semibold">
                                            {invoice.school.name}
                                        </p>
                                        {invoice.school.default_subdomain && (
                                            <p className="text-xs text-muted-foreground">
                                                {invoice.school.default_subdomain}
                                            </p>
                                        )}
                                        {invoice.school.country_name && (
                                            <p className="text-xs text-muted-foreground">
                                                {invoice.school.country_name}
                                            </p>
                                        )}
                                    </>
                                ) : (
                                    <p className="text-sm text-muted-foreground">—</p>
                                )}
                            </div>

                            <div className="space-y-1">
                                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                    Billing Period
                                </p>
                                <p className="text-sm font-semibold">{periodLabel.primary}</p>
                                {periodLabel.secondary && (
                                    <p className="text-xs text-muted-foreground">
                                        {periodLabel.secondary}
                                    </p>
                                )}
                                {periodDates && periodDates !== periodLabel.secondary && (
                                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <CalendarDays className="h-3 w-3" />
                                        {periodDates}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-2 sm:text-right">
                                <div>
                                    <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                        Issued Date
                                    </p>
                                    <p className="text-sm font-medium">
                                        {formatInvoiceDate(invoice.issued_at)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                        Due Date
                                    </p>
                                    <p
                                        className={cn(
                                            'text-sm font-medium',
                                            invoice.is_overdue &&
                                                'text-red-700 dark:text-red-400',
                                        )}
                                    >
                                        {formatInvoiceDate(invoice.due_at)}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="overflow-hidden rounded-lg border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="px-4">Description</TableHead>
                                        <TableHead className="px-4 text-right">Students</TableHead>
                                        <TableHead className="px-4 text-right">Unit Price</TableHead>
                                        <TableHead className="px-4 text-right">Amount</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    <TableRow>
                                        <TableCell className="px-4 py-4 whitespace-normal">
                                            <p className="font-medium">{lineItemTitle}</p>
                                            <div className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                                                {billingType === 'daily' &&
                                                    billableDays !== null &&
                                                    dailyRateMinor !== null && (
                                                        <p>
                                                            {billableDays} billable day
                                                            {billableDays === 1 ? '' : 's'} ×{' '}
                                                            {formatMinorAmount(
                                                                dailyRateMinor,
                                                                invoice.currency,
                                                            )}{' '}
                                                            / student / day
                                                        </p>
                                                    )}
                                                {billingType !== 'daily' &&
                                                    periodPriceMinor !== null && (
                                                        <p>
                                                            Fixed period rate:{' '}
                                                            {formatMinorAmount(
                                                                periodPriceMinor,
                                                                invoice.currency,
                                                            )}{' '}
                                                            / student
                                                        </p>
                                                    )}
                                                {snapshot?.previously_billed_enrolment_count !==
                                                    null &&
                                                    snapshot?.previously_billed_enrolment_count !==
                                                        undefined &&
                                                    snapshot.previously_billed_enrolment_count >
                                                        0 && (
                                                        <p>
                                                            Total enrolled:{' '}
                                                            {new Intl.NumberFormat().format(
                                                                snapshot.total_enrolment_count ?? 0,
                                                            )}{' '}
                                                            (
                                                            {new Intl.NumberFormat().format(
                                                                snapshot.previously_billed_enrolment_count,
                                                            )}{' '}
                                                            previously billed)
                                                        </p>
                                                    )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="px-4 py-4 text-right align-top tabular-nums">
                                            {quantity !== null
                                                ? new Intl.NumberFormat().format(quantity)
                                                : '—'}
                                        </TableCell>
                                        <TableCell className="px-4 py-4 text-right align-top tabular-nums">
                                            {unitPriceMinor !== null
                                                ? formatMinorAmount(
                                                      unitPriceMinor,
                                                      invoice.currency,
                                                  )
                                                : '—'}
                                        </TableCell>
                                        <TableCell className="px-4 py-4 text-right align-top font-medium tabular-nums">
                                            {formatMinorAmount(grossAmountMinor, invoice.currency)}
                                        </TableCell>
                                    </TableRow>
                                </TableBody>
                            </Table>
                        </div>

                        <div className="flex justify-end">
                            <div className="w-full max-w-xs space-y-2.5 text-sm">
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">Subtotal</span>
                                    <span className="font-medium tabular-nums">
                                        {formatMinorAmount(grossAmountMinor, invoice.currency)}
                                    </span>
                                </div>

                                {hasDiscount && (
                                    <div className="flex items-center justify-between text-green-700 dark:text-green-400">
                                        <span>
                                            Discount
                                            {snapshot?.discount_code
                                                ? ` (${snapshot.discount_code}`
                                                : ''}
                                            {snapshot?.discount_percentage_basis_points
                                                ? `${snapshot.discount_code ? ' · ' : ' ('}${formatBasisPoints(snapshot.discount_percentage_basis_points)}`
                                                : ''}
                                            {snapshot?.discount_code ||
                                            snapshot?.discount_percentage_basis_points
                                                ? ')'
                                                : ''}
                                        </span>
                                        <span className="font-medium tabular-nums">
                                            −
                                            {formatMinorAmount(
                                                discountAmountMinor,
                                                invoice.currency,
                                            )}
                                        </span>
                                    </div>
                                )}

                                <Separator />

                                <div className="flex items-center justify-between text-base font-semibold">
                                    <span>Total</span>
                                    <span
                                        className={cn(
                                            'tabular-nums',
                                            invoice.is_voided &&
                                                'text-muted-foreground line-through',
                                        )}
                                    >
                                        {formatMinorAmount(netAmountMinor, invoice.currency)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {paymentInstructions && (
                            <div className="rounded-lg border bg-neutral-50/70 p-4 dark:bg-neutral-900/40 print:bg-transparent">
                                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                    <Landmark className="h-3.5 w-3.5" />
                                    Payment Instructions
                                </p>
                                <p className="text-sm whitespace-pre-line text-foreground">
                                    {paymentInstructions}
                                </p>
                            </div>
                        )}

                        <Separator />

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                            <span>Currency: {invoice.currency}</span>
                            <span>Invoice Type: {formatInvoiceKind(invoice.kind)}</span>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

InvoiceShow.layout = {
    breadcrumbs: [
        {
            title: 'Invoices',
            href: '/invoices',
        },
        {
            title: 'Invoice Details',
            href: '#',
        },
    ],
};
