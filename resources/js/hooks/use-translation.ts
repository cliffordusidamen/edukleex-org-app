import { router, usePage } from '@inertiajs/react';
import { useCallback } from 'react';
import {
    formatDate as formatIsoDate,
    formatMinorAmount as formatMinorCurrency,
} from '@/lib/utils';

export type Replacements = Record<string, string | number>;

const DEFAULT_LOCALES: Record<string, string> = { en: 'English' };
const EMPTY_TRANSLATIONS: Record<string, string> = {};

export function useTranslation() {
    const { props } = usePage();
    const locale = (props.locale as string) || 'en';
    const availableLocales =
        (props.available_locales as Record<string, string> | undefined) ??
        DEFAULT_LOCALES;
    const translations =
        (props.translations as Record<string, string> | undefined) ??
        EMPTY_TRANSLATIONS;

    const t = useCallback(
        (key: string, replacements?: Replacements): string => {
            let text = translations[key] ?? key;

            if (replacements) {
                for (const [placeholder, value] of Object.entries(replacements)) {
                    text = text.replaceAll(`:${placeholder}`, String(value));
                }
            }

            return text;
        },
        [translations],
    );

    const setLocale = useCallback(
        (nextLocale: string) => {
            if (nextLocale === locale || !availableLocales[nextLocale]) {
                return;
            }

            router.post(
                '/locale',
                { locale: nextLocale },
                {
                    preserveScroll: true,
                    preserveState: true,
                    onSuccess: () => {
                        if (typeof document !== 'undefined') {
                            document.documentElement.lang = nextLocale;
                        }
                    },
                },
            );
        },
        [locale, availableLocales],
    );

    const formatDate = useCallback(
        (dateString: string, format: string = 'yyyy-MM-dd HH:mm:ss'): string =>
            formatIsoDate(dateString, format, locale),
        [locale],
    );

    const formatMinorAmount = useCallback(
        (amountMinor: number | null | undefined, currency: string | null | undefined): string =>
            formatMinorCurrency(amountMinor, currency, locale),
        [locale],
    );

    const formatNumber = useCallback(
        (value: number | null | undefined): string => {
            if (value === null || value === undefined) {
                return '—';
            }

            return new Intl.NumberFormat(locale).format(value);
        },
        [locale],
    );

    return {
        t,
        locale,
        availableLocales,
        setLocale,
        formatDate,
        formatMinorAmount,
        formatNumber,
    };
}
