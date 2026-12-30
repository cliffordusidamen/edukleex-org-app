import { Button } from "@/components/ui/button";
import { PaginationData } from "@/types";
import { Link } from "@inertiajs/react";

export function Pagination({ paginator, itemLabel }: {
    paginator: PaginationData<unknown>;
    itemLabel: string;
}) {
    if (paginator.total === 0) {
        return null;
    }

    const pluralLabel = `${itemLabel}${paginator.total === 1 ? '' : 's'}`;

    return (
        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-xs text-muted-foreground">
                Showing {paginator.from ?? 0}–{paginator.to ?? 0} of {paginator.total}{' '}
                {pluralLabel}
            </p>

            {paginator.last_page > 1 && (
                <div className="flex items-center gap-2">
                    {paginator.prev_page_url ? (
                        <Button variant="outline" size="sm" asChild>
                            <Link href={paginator.prev_page_url} preserveScroll>
                                Previous
                            </Link>
                        </Button>
                    ) : (
                        <Button variant="outline" size="sm" disabled>
                            Previous
                        </Button>
                    )}

                    <span className="text-xs text-muted-foreground tabular-nums">
                        Page {paginator.current_page} of {paginator.last_page}
                    </span>

                    {paginator.next_page_url ? (
                        <Button variant="outline" size="sm" asChild>
                            <Link href={paginator.next_page_url} preserveScroll>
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
    );
}
