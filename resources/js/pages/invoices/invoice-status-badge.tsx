import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/hooks/use-translation';
import { formatDate } from '@/lib/utils';
import type { Invoice } from '@/types';

type TranslateFn = (key: string, replacements?: Record<string, string | number>) => string;

export function formatInvoiceNumber(invoice: Pick<Invoice, 'id' | 'invoice_number'>): string {
    return invoice.invoice_number || `INV-${invoice.id}`;
}

export function formatInvoiceDate(
    date: string | null | undefined,
    locale?: string,
): string {
    if (!date) {
        return '—';
    }

    return formatDate(date, 'LLL d, yyyy', locale);
}

export function formatInvoiceKind(kind: string, t?: TranslateFn): string {
    if (!kind) {
        return t ? t('Charge') : 'Charge';
    }

    const normalized = kind.toLowerCase();
    const labelMap: Record<string, string> = {
        charge: 'Charge',
        bank_transfer: 'Bank Transfer',
        card: 'Card',
        cash: 'Cash',
        cheque: 'Cheque',
        issued: 'Issued',
        paid: 'Paid',
        partially_paid: 'Partially Paid',
        partial: 'Partially Paid',
        overdue: 'Overdue',
        void: 'Voided',
        voided: 'Voided',
        confirmed: 'Confirmed',
        rejected: 'Rejected',
        failed: 'Failed',
        pending: 'Pending Review',
    };

    if (t && labelMap[normalized]) {
        return t(labelMap[normalized]);
    }

    return kind
        .replace(/[_-]+/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function formatInvoicePeriod(
    invoice: Invoice,
    t?: TranslateFn,
    locale?: string,
): { primary: string; secondary: string | null } {
    const termName = invoice.period_label.term_name;
    const sessionName = invoice.period_label.session_name;
    const period = invoice.billing_period;

    if (termName && sessionName) {
        return {
            primary: termName,
            secondary: sessionName,
        };
    }

    if (termName || sessionName) {
        return {
            primary: (termName ?? sessionName) as string,
            secondary:
                period?.term_start_date && period?.term_end_date
                    ? `${formatInvoiceDate(period.term_start_date, locale)} – ${formatInvoiceDate(period.term_end_date, locale)}`
                    : null,
        };
    }

    if (period) {
        return {
            primary: t
                ? t('Term :id', { id: period.external_term_id })
                : `Term ${period.external_term_id}`,
            secondary:
                period.term_start_date && period.term_end_date
                    ? `${formatInvoiceDate(period.term_start_date, locale)} – ${formatInvoiceDate(period.term_end_date, locale)}`
                    : null,
        };
    }

    return {
        primary: '—',
        secondary: null,
    };
}

export function InvoiceStatusBadge({
    invoice,
}: {
    invoice: Pick<Invoice, 'status' | 'is_voided' | 'is_overdue'>;
}) {
    const { t } = useTranslation();

    if (invoice.is_voided) {
        return <Badge variant="secondary">{t('Voided')}</Badge>;
    }

    const normalized = invoice.status.toLowerCase();

    if (normalized === 'paid') {
        return <Badge variant="success">{t('Paid')}</Badge>;
    }

    if (normalized === 'partially_paid' || normalized === 'partial') {
        return <Badge variant="warning">{t('Partially Paid')}</Badge>;
    }

    if (invoice.is_overdue) {
        return <Badge variant="danger">{t('Overdue')}</Badge>;
    }

    if (normalized === 'issued') {
        return <Badge variant="info">{t('Issued')}</Badge>;
    }

    return (
        <Badge variant="secondary">
            {formatInvoiceKind(normalized, t)}
        </Badge>
    );
}
