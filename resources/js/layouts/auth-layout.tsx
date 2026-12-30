import { usePage } from '@inertiajs/react';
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
    const { is_custom_domain } = usePage().props as unknown as {
        is_custom_domain?: boolean;
    };

    if (is_custom_domain) {
        return (
            <AuthCustomLayout title={title} description={description}>
                {children}
            </AuthCustomLayout>
        );
    }

    return (
        <AuthLayoutTemplate title={title} description={description}>
            {children}
        </AuthLayoutTemplate>
    );
}
