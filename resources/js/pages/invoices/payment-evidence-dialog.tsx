import { useForm } from '@inertiajs/react';
import { ImageIcon, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useTranslation } from '@/hooks/use-translation';
import type { Invoice } from '@/types';
import { formatInvoiceNumber } from './invoice-status-badge';

const PAYMENT_METHODS = [
    { value: 'bank_transfer', label: 'Bank Transfer' },
    { value: 'card', label: 'Card' },
    { value: 'cash', label: 'Cash' },
    { value: 'cheque', label: 'Cheque' },
];

function minorToMajorInput(amountMinor: number): string {
    return (amountMinor / 100).toFixed(2);
}

export default function PaymentEvidenceDialog({
    invoice,
    open,
    onOpenChange,
}: {
    invoice: Invoice;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const { t, formatMinorAmount } = useTranslation();
    const defaultAmountMinor =
        invoice.payment_summary && invoice.payment_summary.remaining_minor > 0
            ? invoice.payment_summary.remaining_minor
            : invoice.amount_minor;

    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm<{
        amount: string;
        method: string;
        reference: string;
        notes: string;
        evidence: File | null;
    }>({
        amount: minorToMajorInput(defaultAmountMinor),
        method: 'bank_transfer',
        reference: '',
        notes: '',
        evidence: null,
    });

    useEffect(() => {
        if (open) {
            setData('amount', minorToMajorInput(defaultAmountMinor));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, defaultAmountMinor]);

    useEffect(() => {
        if (!data.evidence) {
            setPreviewUrl(null);

            return;
        }

        const url = URL.createObjectURL(data.evidence);
        setPreviewUrl(url);

        return () => URL.revokeObjectURL(url);
    }, [data.evidence]);

    const generalError = (errors as unknown as Record<string, string | undefined>).message;

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0] ?? null;
        setData('evidence', file);
    };

    const handleClose = (nextOpen: boolean) => {
        if (!nextOpen) {
            clearErrors();
        }

        onOpenChange(nextOpen);
    };

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();

        post(`/invoices/${invoice.id}/payments`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                toast.success(
                    t(
                        'Payment evidence submitted. It will be reviewed and confirmed by the back office.',
                    ),
                );
                reset();
                setData('amount', minorToMajorInput(defaultAmountMinor));
                setPreviewUrl(null);
                onOpenChange(false);
            },
            onError: (formErrors) => {
                const firstMessage =
                    (formErrors as Record<string, string>)?.message ||
                    Object.values(formErrors ?? {}).find(
                        (value) => typeof value === 'string' && value.trim() !== '',
                    ) ||
                    t('Failed to submit payment evidence. Please check the form and try again.');

                toast.error(firstMessage);
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>{t('Submit Payment Evidence')}</DialogTitle>
                    <DialogDescription>
                        {t(
                            'Upload proof of payment for invoice :number (:amount). Payments remain pending until reviewed and confirmed by the back office.',
                            {
                                number: formatInvoiceNumber(invoice),
                                amount: formatMinorAmount(invoice.amount_minor, invoice.currency),
                            },
                        )}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {generalError && (
                        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
                            {generalError}
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="payment-amount">
                                {t('Amount Paid (:currency)', { currency: invoice.currency })}
                            </Label>
                            <Input
                                id="payment-amount"
                                type="number"
                                step="0.01"
                                min="0.01"
                                value={data.amount}
                                onChange={(event) => setData('amount', event.target.value)}
                                required
                            />
                            <InputError message={errors.amount} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="payment-method">{t('Payment Method')}</Label>
                            <select
                                id="payment-method"
                                value={data.method}
                                onChange={(event) => setData('method', event.target.value)}
                                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs focus:ring-2 focus:ring-ring focus:outline-none"
                            >
                                {PAYMENT_METHODS.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {t(option.label)}
                                    </option>
                                ))}
                            </select>
                            <InputError message={errors.method} />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="payment-reference">
                            {t('Transaction Reference')}{' '}
                            <span className="text-muted-foreground">({t('Optional')})</span>
                        </Label>
                        <Input
                            id="payment-reference"
                            type="text"
                            maxLength={255}
                            placeholder={t('e.g. TXN-2026-123456')}
                            value={data.reference}
                            onChange={(event) => setData('reference', event.target.value)}
                        />
                        <InputError message={errors.reference} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="payment-evidence">
                            {t('Evidence Image')} <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="payment-evidence"
                            type="file"
                            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                            onChange={handleFileChange}
                            required
                        />
                        <p className="text-xs text-muted-foreground">
                            {t('Accepted formats: JPG, JPEG, PNG, or WEBP (max 5 MB).')}
                        </p>
                        <InputError message={errors.evidence} />

                        {data.evidence && (
                            <div className="mt-2 flex items-center gap-3 rounded-lg border bg-muted/40 p-2.5">
                                {previewUrl ? (
                                    <img
                                        src={previewUrl}
                                        alt={t('Payment evidence preview')}
                                        className="h-12 w-12 rounded border bg-white object-cover"
                                    />
                                ) : (
                                    <div className="flex h-12 w-12 items-center justify-center rounded border bg-background">
                                        <ImageIcon className="h-5 w-5 text-muted-foreground" />
                                    </div>
                                )}
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-medium">
                                        {data.evidence.name}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {(data.evidence.size / 1024).toFixed(1)} KB
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="payment-notes">
                            {t('Notes')}{' '}
                            <span className="text-muted-foreground">({t('Optional')})</span>
                        </Label>
                        <Textarea
                            id="payment-notes"
                            rows={3}
                            maxLength={1000}
                            placeholder={t('Add any extra details for the reviewing team...')}
                            value={data.notes}
                            onChange={(event) => setData('notes', event.target.value)}
                        />
                        <InputError message={errors.notes} />
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => handleClose(false)}
                            disabled={processing}
                        >
                            {t('Cancel')}
                        </Button>
                        <Button type="submit" disabled={processing}>
                            <Upload className="h-4 w-4" />
                            {t(processing ? 'Submitting...' : 'Submit Evidence')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
