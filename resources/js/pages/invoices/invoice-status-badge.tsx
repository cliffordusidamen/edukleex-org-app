import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/utils';
import type { Invoice } from '@/types';

export function formatInvoiceNumber(invoice: Pick<Invoice, 'id' | 'invoice_number'>): string {
    return invoice.invoice_number || `INV-${invoice.id}`;
}

export function formatInvoiceDate(date: string | null | undefined): string {
    if (!date) {
        return '—';
    }

    return formatDate(date, 'LLL d, yyyy');
}

export function formatInvoiceKind(kind: string): string {
    if (!kind) {
        return 'Charge';
    }

    return kind
        .replace(/[_-]+/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function formatInvoicePeriod(invoice: Invoice): { primary: string; secondary: string | null } {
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
            secondary: period?.term_start_date && period?.term_end_date
                ? `${formatInvoiceDate(period.term_start_date)} – ${formatInvoiceDate(period.term_end_date)}`
                : null,
        };
    }

    if (period) {
        return {
            primary: `Term ${period.external_term_id}`,
            secondary: period.term_start_date && period.term_end_date
                ? `${formatInvoiceDate(period.term_start_date)} – ${formatInvoiceDate(period.term_end_date)}`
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
    if (invoice.is_voided) {
        return <Badge variant="secondary">Voided</Badge>;
    }

    const normalized = invoice.status.toLowerCase();

    if (normalized === 'paid') {
        return <Badge variant="success">Paid</Badge>;
    }

    if (normalized === 'partially_paid' || normalized === 'partial') {
        return <Badge variant="warning">Partially Paid</Badge>;
    }

    if (invoice.is_overdue) {
        return <Badge variant="danger">Overdue</Badge>;
    }

    if (normalized === 'issued') {
        return <Badge variant="info">Issued</Badge>;
    }

    return (
        <Badge variant="secondary">
            {formatInvoiceKind(normalized)}
        </Badge>
    );
}
