import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    Ban,
    CalendarDays,
    ExternalLink,
    ImageIcon,
    Landmark,
    Printer,
    Trash2,
    Upload,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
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
import type { Invoice, InvoicePayment, Organisation } from '@/types';
import {
    InvoiceStatusBadge,
    formatInvoiceDate,
    formatInvoiceKind,
    formatInvoiceNumber,
    formatInvoicePeriod,
} from './invoice-status-badge';
import PaymentEvidenceDialog from './payment-evidence-dialog';

function PaymentStatusBadge({ status }: { status: string }) {
    const normalized = status.toLowerCase();

    if (normalized === 'confirmed') {
        return <Badge variant="success">Confirmed</Badge>;
    }

    if (normalized === 'rejected') {
        return <Badge variant="danger">Rejected</Badge>;
    }

    if (normalized === 'failed') {
        return <Badge variant="danger">Failed</Badge>;
    }

    if (normalized === 'pending') {
        return <Badge variant="warning">Pending Review</Badge>;
    }

    return <Badge variant="secondary">{formatInvoiceKind(normalized)}</Badge>;
}

function formatBasisPoints(basisPoints: number): string {
    const percentage = basisPoints / 100;

    return Number.isInteger(percentage)
        ? `${percentage}%`
        : `${percentage.toFixed(2).replace(/\.?0+$/, '')}%`;
}

export default function InvoiceShow({ invoice }: { invoice: Invoice }) {
    const organisation = usePage().props.organisation as Organisation | undefined;
    const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
    const [paymentToDelete, setPaymentToDelete] = useState<InvoicePayment | null>(null);
    const [deletingPayment, setDeletingPayment] = useState(false);

    const handleDeletePayment = () => {
        if (!paymentToDelete) {
            return;
        }

        setDeletingPayment(true);
        router.delete(`/invoices/${invoice.id}/payments/${paymentToDelete.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Payment details deleted successfully.');
                setPaymentToDelete(null);
            },
            onError: (errors) => {
                const message =
                    (errors as Record<string, string>)?.message ||
                    Object.values(errors ?? {}).find(
                        (value) => typeof value === 'string' && value.trim() !== '',
                    ) ||
                    'Failed to delete payment details. Please try again.';
                toast.error(message);
            },
            onFinish: () => {
                setDeletingPayment(false);
            },
        });
    };

    const invoiceNumber = formatInvoiceNumber(invoice);
    const periodLabel = formatInvoicePeriod(invoice);
    const snapshot = invoice.calculation_snapshot ?? null;
    const billingPeriod = invoice.billing_period;
    const payments: InvoicePayment[] = invoice.payments ?? [];
    const paymentSummary = invoice.payment_summary;
    const canSubmitPayment = Boolean(invoice.can_submit_payment);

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

                    <div className="flex flex-wrap items-center gap-2">
                        {invoice.school && (
                            <Button variant="outline" size="sm" asChild>
                                <Link href={`/schools/${invoice.school.id}/show/subscriptions`}>
                                    School Subscriptions
                                    <ExternalLink className="h-3.5 w-3.5" />
                                </Link>
                            </Button>
                        )}
                        {canSubmitPayment && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setPaymentDialogOpen(true)}
                            >
                                <Upload className="h-4 w-4" />
                                Submit Payment Evidence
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

                <Card className="gap-0 overflow-hidden py-0 print:hidden">
                    <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4 border-b py-5">
                        <div className="space-y-1">
                            <CardTitle className="text-base">Payment Evidence &amp; History</CardTitle>
                            <CardDescription>
                                Submitted payments remain pending until reviewed and confirmed by
                                the back office.
                            </CardDescription>
                        </div>

                        {canSubmitPayment && (
                            <Button
                                type="button"
                                size="sm"
                                onClick={() => setPaymentDialogOpen(true)}
                            >
                                <Upload className="h-4 w-4" />
                                Add Payment Evidence
                            </Button>
                        )}
                    </CardHeader>

                    {payments.length > 0 && paymentSummary && (
                        <div className="grid grid-cols-1 divide-y border-b sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                            <div className="px-6 py-4">
                                <p className="text-xs text-muted-foreground">Confirmed Payments</p>
                                <p className="mt-1 text-base font-semibold text-green-700 tabular-nums dark:text-green-400">
                                    {formatMinorAmount(
                                        paymentSummary.confirmed_minor,
                                        invoice.currency,
                                    )}
                                </p>
                            </div>
                            <div className="px-6 py-4">
                                <p className="text-xs text-muted-foreground">Pending Review</p>
                                <p className="mt-1 text-base font-semibold text-yellow-700 tabular-nums dark:text-yellow-400">
                                    {formatMinorAmount(
                                        paymentSummary.pending_minor,
                                        invoice.currency,
                                    )}
                                </p>
                            </div>
                            <div className="px-6 py-4">
                                <p className="text-xs text-muted-foreground">Remaining Balance</p>
                                <p className="mt-1 text-base font-semibold tabular-nums">
                                    {formatMinorAmount(
                                        paymentSummary.remaining_minor,
                                        invoice.currency,
                                    )}
                                </p>
                            </div>
                        </div>
                    )}

                    {payments.length > 0 ? (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="px-4">Recorded</TableHead>
                                    <TableHead className="px-4">Method</TableHead>
                                    <TableHead className="px-4">Reference</TableHead>
                                    <TableHead className="px-4">Evidence</TableHead>
                                    <TableHead className="px-4 text-center">Status</TableHead>
                                    <TableHead className="px-4 text-right">Amount</TableHead>
                                    <TableHead className="px-4 text-right">Action</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {payments.map((payment) => (
                                    <TableRow key={payment.id}>
                                        <TableCell className="px-4">
                                            <div>
                                                {payment.recorded_at
                                                    ? formatDate(
                                                          payment.recorded_at,
                                                          'LLL d, yyyy HH:mm',
                                                      )
                                                    : '—'}
                                            </div>
                                            {payment.confirmed_at && (
                                                <div className="text-xs text-muted-foreground">
                                                    Confirmed{' '}
                                                    {formatDate(
                                                        payment.confirmed_at,
                                                        'LLL d, yyyy',
                                                    )}
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell className="px-4">
                                            {formatInvoiceKind(payment.method)}
                                        </TableCell>
                                        <TableCell className="px-4 whitespace-normal">
                                            <div>{payment.reference || '—'}</div>
                                            {payment.notes && (
                                                <div className="mt-0.5 text-xs text-muted-foreground">
                                                    {payment.notes}
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell className="px-4">
                                            {payment.evidence_url ? (
                                                <a
                                                    href={payment.evidence_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex max-w-[200px] items-center gap-1.5 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                                                >
                                                    <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                                                    <span className="truncate">
                                                        {payment.evidence_original_name ||
                                                            'View Evidence'}
                                                    </span>
                                                </a>
                                            ) : (
                                                <span className="text-xs text-muted-foreground">
                                                    —
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell className="px-4 text-center">
                                            <PaymentStatusBadge status={payment.status} />
                                        </TableCell>
                                        <TableCell className="px-4 text-right font-medium tabular-nums">
                                            {formatMinorAmount(
                                                payment.amount_minor,
                                                payment.currency,
                                            )}
                                        </TableCell>
                                        <TableCell className="px-4 text-right">
                                            {payment.can_delete ? (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setPaymentToDelete(payment)}
                                                    className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/30"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    Delete
                                                </Button>
                                            ) : (
                                                <span className="text-xs text-muted-foreground">
                                                    —
                                                </span>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center text-muted-foreground">
                            <Upload className="h-6 w-6 opacity-60" />
                            <p className="text-sm font-medium text-foreground">
                                No payment evidence submitted yet
                            </p>
                            <p className="max-w-sm text-xs">
                                {canSubmitPayment
                                    ? 'Upload a receipt or bank transfer screenshot so the back office can review and confirm your payment.'
                                    : 'Payment evidence can only be added to issued invoices.'}
                            </p>
                        </div>
                    )}
                </Card>

                {canSubmitPayment && (
                    <PaymentEvidenceDialog
                        invoice={invoice}
                        open={paymentDialogOpen}
                        onOpenChange={setPaymentDialogOpen}
                    />
                )}

                <Dialog
                    open={paymentToDelete !== null}
                    onOpenChange={(open) => {
                        if (!open && !deletingPayment) {
                            setPaymentToDelete(null);
                        }
                    }}
                >
                    <DialogContent className="max-w-md">
                        <DialogHeader>
                            <DialogTitle>Delete payment?</DialogTitle>
                            <DialogDescription>
                                {paymentToDelete ? (
                                    <>
                                        This will permanently delete this{' '}
                                        {paymentToDelete.status.toLowerCase()} payment of{' '}
                                        <span className="font-medium text-foreground tabular-nums">
                                            {formatMinorAmount(
                                                paymentToDelete.amount_minor,
                                                paymentToDelete.currency,
                                            )}
                                        </span>{' '}
                                        and remove its uploaded evidence image. To submit a
                                        corrected payment, upload a new entry afterward.
                                    </>
                                ) : null}
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setPaymentToDelete(null)}
                                disabled={deletingPayment}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                onClick={handleDeletePayment}
                                disabled={deletingPayment}
                            >
                                <Trash2 className="h-4 w-4" />
                                {deletingPayment ? 'Deleting...' : 'Delete Payment'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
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
