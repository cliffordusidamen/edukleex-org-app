import { usePage } from '@inertiajs/react';
import { useTranslation } from '@/hooks/use-translation';
import AuthCustomLayout from '@/layouts/auth/auth-custom-layout';
import AuthLayoutTemplate from '@/layouts/auth/auth-simple-layout';

export default function AuthLayout({
    title = '',
    description = '',
    children,
}: {
    title?: string;
    description?: string;
    children: React.ReactNode;
}) {
    const { t } = useTranslation();
    const { is_custom_domain } = usePage().props as unknown as {
        is_custom_domain?: boolean;
    };

    const translatedTitle = title ? t(title) : '';
    const translatedDescription = description ? t(description) : '';

    if (is_custom_domain) {
        return (
            <AuthCustomLayout
                title={translatedTitle}
                description={translatedDescription}
            >
                {children}
            </AuthCustomLayout>
        );
    }

    return (
        <AuthLayoutTemplate
            title={translatedTitle}
            description={translatedDescription}
        >
            {children}
        </AuthLayoutTemplate>
    );
}
