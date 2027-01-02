import { usePage } from '@inertiajs/react';
import type { CSSProperties, PropsWithChildren } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { LanguageSwitcher } from '@/components/language-switcher';
import type { AuthLayoutProps, Organisation } from '@/types';

const DEFAULT_PRIMARY_COLOR = '#225dbf';
const DEFAULT_FOREGROUND_COLOR = '#ffffff';

const isHexColor = (value?: string | null): value is string =>
    typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);

export default function AuthCustomLayout({
    children,
}: PropsWithChildren<AuthLayoutProps>) {
    const { organisation } = usePage().props as unknown as {
        organisation?: Organisation | null;
    };

    const primaryColor = isHexColor(organisation?.primary_color)
        ? organisation.primary_color
        : DEFAULT_PRIMARY_COLOR;
    const foregroundColor = isHexColor(organisation?.foreground_color)
        ? organisation.foreground_color
        : DEFAULT_FOREGROUND_COLOR;

    // Background image. The back office will send this value later.
    const backgroundUrl = organisation?.login_background_url ?? null;

    const themeVars = {
        '--primary': primaryColor,
        '--primary-foreground': foregroundColor,
        '--ring': primaryColor,
        '--color-primary': primaryColor,
        '--color-primary-foreground': foregroundColor,
        '--color-ring': primaryColor,
    } as CSSProperties;

    return (
        <div
            className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden p-6 md:p-10"
            style={themeVars}
        >
            <div className="absolute inset-0 z-0">
                {backgroundUrl ? (
                    <img
                        src={backgroundUrl}
                        alt=""
                        className="h-full w-full object-cover"
                    />
                ) : (
                    <div
                        className="h-full w-full"
                        style={{
                            background: `linear-gradient(135deg, ${primaryColor}, color-mix(in srgb, ${primaryColor} 45%, black))`,
                        }}
                    />
                )}
            </div>
            <div className="absolute inset-0 z-0 bg-black/35" />

            <div className="absolute top-4 right-4 z-20">
                <LanguageSwitcher buttonClassName="text-white hover:bg-white/15 hover:text-white" />
            </div>

            <div className="relative z-10 w-full max-w-sm">
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col items-center gap-4 text-center">
                        <div
                            className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl bg-white shadow-lg"
                            style={{ color: primaryColor }}
                        >
                            {organisation?.logo_url ? (
                                <img
                                    src={organisation.logo_url}
                                    alt={organisation.name ?? ''}
                                    className="h-full w-full object-contain"
                                />
                            ) : (
                                <AppLogoIcon className="size-9 fill-current" />
                            )}
                        </div>

                        {organisation?.name && (
                            <h1 className="text-2xl font-semibold text-white drop-shadow">
                                {organisation.name}
                            </h1>
                        )}
                    </div>

                    <div className="rounded-xl border bg-background p-6 shadow-xl">
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}
