import { Button } from "@/components/ui/button";
import { useTranslation } from "@/hooks/use-translation";
import { PaginationData } from "@/types";
import { Link } from "@inertiajs/react";

export function Pagination({ paginator, itemLabel }: {
    paginator: PaginationData<unknown>;
    itemLabel: string;
}) {
    const { t } = useTranslation();

    if (paginator.total === 0) {
        return null;
    }

    const translatedLabel = t(paginator.total === 1 ? itemLabel : `${itemLabel}s`);

    return (
        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-xs text-muted-foreground">
                {t('Showing :from–:to of :total :item', {
                    from: paginator.from ?? 0,
                    to: paginator.to ?? 0,
                    total: paginator.total,
                    item: translatedLabel,
                })}
            </p>

            {paginator.last_page > 1 && (
                <div className="flex items-center gap-2">
                    {paginator.prev_page_url ? (
                        <Button variant="outline" size="sm" asChild>
                            <Link href={paginator.prev_page_url} preserveScroll>
                                {t('Previous')}
                            </Link>
                        </Button>
                    ) : (
                        <Button variant="outline" size="sm" disabled>
                            {t('Previous')}
                        </Button>
                    )}

                    <span className="text-xs text-muted-foreground tabular-nums">
                        {t('Page :current of :last', {
                            current: paginator.current_page,
                            last: paginator.last_page,
                        })}
                    </span>

                    {paginator.next_page_url ? (
                        <Button variant="outline" size="sm" asChild>
                            <Link href={paginator.next_page_url} preserveScroll>
                                {t('Next')}
                            </Link>
                        </Button>
                    ) : (
                        <Button variant="outline" size="sm" disabled>
                            {t('Next')}
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}
