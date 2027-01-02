import type { InertiaLinkProps } from '@inertiajs/react';
import { clsx } from 'clsx';
import type { ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { DateTime } from 'luxon';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function toUrl(url: NonNullable<InertiaLinkProps['href']>): string {
    return typeof url === 'string' ? url : url.url;
}

export function formatDate(
    dateString: string,
    format: string = 'yyyy-MM-dd HH:mm:ss',
    locale?: string,
): string {
    const dt = DateTime.fromISO(dateString);

    return (locale ? dt.setLocale(locale) : dt).toFormat(format);
}

export function formatMinorAmount(
    amountMinor: number | null | undefined,
    currency: string | null | undefined,
    locale?: string,
): string {
    if (amountMinor === null || amountMinor === undefined || !currency) {
        return '—';
    }

    try {
        return new Intl.NumberFormat(locale, {
            style: 'currency',
            currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(amountMinor / 100);
    } catch {
        return `${currency} ${(amountMinor / 100).toFixed(2)}`;
    }
}
