import { Check, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

type LanguageSwitcherProps = {
    variant?: 'compact' | 'buttons';
    className?: string;
    buttonClassName?: string;
};

export function LanguageSwitcher({
    variant = 'compact',
    className,
    buttonClassName,
}: LanguageSwitcherProps) {
    const { t, locale, availableLocales, setLocale } = useTranslation();
    const entries = Object.entries(availableLocales);

    if (variant === 'buttons') {
        return (
            <div
                className={cn(
                    'inline-flex flex-wrap gap-1 rounded-lg bg-neutral-100 p-1 dark:bg-neutral-800',
                    className,
                )}
            >
                {entries.map(([code, label]) => (
                    <button
                        key={code}
                        type="button"
                        onClick={() => setLocale(code)}
                        className={cn(
                            'flex items-center rounded-md px-3.5 py-1.5 text-sm transition-colors',
                            locale === code
                                ? 'bg-white shadow-xs dark:bg-neutral-700 dark:text-neutral-100'
                                : 'text-neutral-500 hover:bg-neutral-200/60 hover:text-black dark:text-neutral-400 dark:hover:bg-neutral-700/60',
                        )}
                    >
                        {label}
                    </button>
                ))}
            </div>
        );
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={t('Select language')}
                    className={cn('gap-1.5 px-2.5 text-xs font-medium', buttonClassName)}
                >
                    <Globe className="size-4" />
                    <span className="uppercase">{locale}</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-36">
                {entries.map(([code, label]) => (
                    <DropdownMenuItem
                        key={code}
                        onClick={() => setLocale(code)}
                        className="flex cursor-pointer items-center justify-between gap-2"
                    >
                        <span>{label}</span>
                        {locale === code && <Check className="size-4 text-primary" />}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
