import { usePage } from '@inertiajs/react';
import type { Organisation } from '@/types';

export default function AppLogo() {
    const page = usePage();
    const organisation = page.props.organisation as Organisation | null | undefined;
    const appName = typeof page.props.name === 'string' ? page.props.name : 'Laravel';
    const organisationName = organisation?.name?.trim() || appName;
    const logoUrl =
        organisation?.logo_url?.trim() ||
        (typeof organisation?.logo === 'string' ? organisation.logo.trim() : '');

    return (
        <>
            {logoUrl && (
                <div className="flex aspect-square size-8 items-center justify-center overflow-hidden rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
                    <img
                        src={logoUrl}
                        alt={organisationName}
                        className="h-full w-full object-contain"
                    />
                </div>
            )}
            <div className="ml-1 grid flex-1 text-left text-sm">
                <span className="mb-0.5 truncate leading-tight font-semibold">
                    {organisationName}
                </span>
            </div>
        </>
    );
}
