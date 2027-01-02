import { Head, router, useForm } from "@inertiajs/react";
import { index, show } from "@/routes/schools";
import { BillingPeriodSummary, Person, School, SchoolStatusSummary } from "@/types";
import { ArrowLeft, CreditCard, LayoutGrid, Users, Plus, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/hooks/use-translation";
import { MouseEvent, useState } from "react";
import { SchoolOverviewPanel, SchoolSubscriptionsPanel } from "./school-status-views";
import { 
    Dialog, 
    DialogContent, 
    DialogDescription, 
    DialogFooter, 
    DialogHeader, 
    DialogTitle, 
    DialogTrigger 
} from "@/components/ui/dialog";
import PhoneInput from 'react-phone-number-input';
import { toast } from "sonner";
import 'react-phone-number-input/style.css';

type TabKey = 'overview' | 'employees' | 'subscriptions';

interface Employee {
    id: number;
    employee_id: string;
    designation: string;
    is_active: number|boolean;
    is_admin: number|boolean;
    created_at: string;
    updated_at: string;
    person: Person;

}

interface PaginatedEmployees {
    data: Employee[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}

export default function SchoolShow({
    school,
    tab,
    employees,
    statusSummary,
    billingPeriods = [],
}: {
    school: School;
    tab: TabKey;
    employees?: PaginatedEmployees;
    statusSummary?: SchoolStatusSummary;
    billingPeriods?: BillingPeriodSummary[];
}) {
    const { t, formatDate } = useTranslation();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const group = show(school);

    const { data, setData, post, processing, errors, reset } = useForm({
        title: 'Mr.',
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        employee_id: '',
        designation: '',
        is_admin: false,
        autogenerate_password: false,
        password: '',
    });

    const tabs = [
        { key: 'overview',
            label: t('Overview'),
            icon: LayoutGrid,
            href: (event: MouseEvent<HTMLAnchorElement>) => {
                event.preventDefault();
                router.visit(show(school).url);
            },
        },
        {
            key: 'employees',
            label: t('Employees'),
            icon: Users,
            href: (event: MouseEvent<HTMLAnchorElement>) => {
                event.preventDefault();
                router.visit(show(school).url + '/employees');
            },
        },
        {
            key: 'subscriptions',
            label: t('Subscriptions'),
            icon: CreditCard,
            href: (event: MouseEvent<HTMLAnchorElement>) => {
                event.preventDefault();
                router.visit(show(school).url + '/subscriptions');
            },
        },
    ] as const;

    const currentTabLabel = tabs.find((item) => item.key === tab)?.label ?? tab;

    // `message` is a server-side (non-field) error flashed via withErrors,
    // so it isn't part of the useForm field types.
    const generalError = (errors as unknown as Record<string, string | string[] | undefined>).message;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(`/schools/${school.id}/employees/store`, {
            onSuccess: () => {
                toast.success(t('Employee created successfully'));
                setIsModalOpen(false);
                reset();
            },
            onError: (formErrors) => {
                // Surface the actual backend error (validation or SaaS failure),
                // not a generic fallback.
                const values = Object.values(formErrors ?? {});
                const first = values.find((v) => typeof v === 'string' && v.trim() !== '');
                const message =
                    (formErrors as Record<string, string>)?.message ||
                    (typeof first === 'string' ? first : null) ||
                    t('Failed to create employee. Please check the form and try again.');
                toast.error(message);
            },
        });
    };

    return (
        <>
            <Head title={`${school.name} · ${currentTabLabel}`} />

            <button
                type="button"
                onClick={(event: MouseEvent<HTMLButtonElement>) => {
                    event.preventDefault();
                    router.visit(index().url);
                }}
                className="m-4 mb-8 inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-900"
            >
                <ArrowLeft size={16} />
                {t('Back to Schools')}
            </button>

            <div className="flex items-center gap-3 m-4">
                {!!school?.logo_url?.length && (
                    <img src={school?.logo_url} alt='' className='h-12 w-12 bg-white border rounded' />
                )}
                <div>
                    <h1 className="text-xl font-semibold">{school.name}</h1>
                    <p className="text-sm text-neutral-500">
                        {school?.country?.name}{school?.default_subdomain && ` · ${school.default_subdomain}`}
                    </p>
                </div>
            </div>

            <div className="mt-6 flex items-center gap-1 border-b">
                {tabs.map(({ key, label, icon: Icon, href }) => (
                    <a
                        key={key}
                        href='#'
                        onClick={href}
                        className={cn(
                            'inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors',
                            tab === key
                                ? 'border-blue-600 text-blue-600'
                                : 'border-transparent text-neutral-500 hover:border-neutral-300 hover:text-neutral-900',
                        )}
                    >
                        <Icon size={16} />
                        {label}
                    </a>
                ))}
            </div>

            <div className="mt-8">
                {tab === 'overview' && statusSummary && (
                    <SchoolOverviewPanel
                        summary={statusSummary}
                        onViewSubscriptions={() => router.visit(show(school).url + '/subscriptions')}
                    />
                )}

                {tab === 'employees' && (
                    <div className="px-4">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-semibold">{t('Employees')}</h2>
                            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                                <DialogTrigger asChild>
                                    <button 
                                        className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded hover:bg-blue-700 transition-colors"
                                    >
                                        <Plus size={14} />
                                        {t('Add Employee')}
                                    </button>
                                </DialogTrigger>
                                <DialogContent className="max-w-md">
                                    <DialogHeader>
                                        <DialogTitle>{t('Add Employee')}</DialogTitle>
                                        <DialogDescription>
                                            {t('Add a new employee to this school.')}
                                        </DialogDescription>
                                    </DialogHeader>
                                    <form onSubmit={handleSubmit} className="space-y-4 py-4">
                                        {generalError && (
                                            <p className="text-xs font-medium rounded border border-red-200 bg-red-50 px-2 py-1.5 text-red-600">
                                                {Array.isArray(generalError)
                                                    ? generalError.join(' ')
                                                    : generalError}
                                            </p>
                                        )}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div className="flex flex-col gap-1">
                                                <label className="text-xs font-medium text-neutral-600">{t('Title')}</label>
                                                <select 
                                                    value={data.title} 
                                                    onChange={e => setData('title', e.target.value)}
                                                    className={cn(
                                                        "text-sm border rounded px-2 py-1.5 focus:outline-blue-500",
                                                        errors.title && "border-red-500"
                                                    )}
                                                >
                                                    <option value="Mr.">{t('Mr.')}</option>
                                                    <option value="Mrs.">{t('Mrs.')}</option>
                                                    <option value="Ms.">{t('Ms.')}</option>
                                                    <option value="Dr.">{t('Dr.')}</option>
                                                </select>
                                                {errors.title && <span className="text-[10px] text-red-500">{errors.title}</span>}
                                            </div>
                                            <div className="flex flex-col gap-1">
                                                <label className="text-xs font-medium text-neutral-600">{t('First Name')}</label>
                                                <input 
                                                    type="text" 
                                                    value={data.first_name} 
                                                    onChange={e => setData('first_name', e.target.value)}
                                                    className={cn(
                                                        "text-sm border rounded px-2 py-1.5 focus:outline-blue-500",
                                                        errors.first_name && "border-red-500"
                                                    )}
                                                    required
                                                />
                                                {errors.first_name && <span className="text-[10px] text-red-500">{errors.first_name}</span>}
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div className="flex flex-col gap-1">
                                                <label className="text-xs font-medium text-neutral-600">{t('Last Name')}</label>
                                                <input 
                                                    type="text" 
                                                    value={data.last_name} 
                                                    onChange={e => setData('last_name', e.target.value)}
                                                    className={cn(
                                                        "text-sm border rounded px-2 py-1.5 focus:outline-blue-500",
                                                        errors.last_name && "border-red-500"
                                                    )}
                                                    required
                                                />
                                                {errors.last_name && <span className="text-[10px] text-red-500">{errors.last_name}</span>}
                                            </div>
                                            <div className="flex flex-col gap-1">
                                                <label className="text-xs font-medium text-neutral-600">{t('Email')}</label>
                                                <input 
                                                    type="email" 
                                                    value={data.email} 
                                                    onChange={e => setData('email', e.target.value)}
                                                    className={cn(
                                                        "text-sm border rounded px-2 py-1.5 focus:outline-blue-500",
                                                        errors.email && "border-red-500"
                                                    )}
                                                    required
                                                />
                                                {errors.email && <span className="text-[10px] text-red-500">{errors.email}</span>}
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div className="flex flex-col gap-1">
                                                <label className="text-xs font-medium text-neutral-600">{t('Phone Number')}</label>
                                                <div className={cn(
                                                    "text-sm border rounded px-2 py-1.5 focus-within:ring-1 focus-within:ring-blue-500",
                                                    errors.phone && "border-red-500"
                                                )}>
                                                    <PhoneInput
                                                        international
                                                        defaultCountry="US"
                                                        value={data.phone}
                                                        onChange={value => setData('phone', value || '')}
                                                        className="flex gap-2"
                                                    />
                                                </div>
                                                {errors.phone && <span className="text-[10px] text-red-500">{errors.phone}</span>}
                                            </div>
                                            <div className="flex flex-col gap-1">
                                                <label className="text-xs font-medium text-neutral-600">{t('Employee ID')}</label>
                                                <input 
                                                    type="text" 
                                                    value={data.employee_id} 
                                                    onChange={e => setData('employee_id', e.target.value)}
                                                    className={cn(
                                                        "text-sm border rounded px-2 py-1.5 focus:outline-blue-500",
                                                        errors.employee_id && "border-red-500"
                                                    )}
                                                />
                                                {errors.employee_id && <span className="text-[10px] text-red-500">{errors.employee_id}</span>}
                                            </div>
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <label className="text-xs font-medium text-neutral-600">{t('Designation')}</label>
                                            <input 
                                                type="text" 
                                                value={data.designation} 
                                                onChange={e => setData('designation', e.target.value)}
                                                    className={cn(
                                                        "text-sm border rounded px-2 py-1.5 focus:outline-blue-500",
                                                        errors.designation && "border-red-500"
                                                    )}
                                                />
                                                {errors.designation && <span className="text-[10px] text-red-500">{errors.designation}</span>}
                                        </div>
                                        <div className="flex flex-col gap-2 py-2">
                                            <div className="flex items-center gap-2">
                                                <input 
                                                    type="checkbox" 
                                                    id="autogenerate_password"
                                                    checked={data.autogenerate_password} 
                                                    onChange={e => setData('autogenerate_password', e.target.checked)}
                                                    className="rounded text-blue-600 focus:ring-blue-500"
                                                />
                                                <label htmlFor="autogenerate_password" className="text-xs font-medium text-neutral-600 cursor-pointer">
                                                    {t('Autogenerate password')}
                                                </label>
                                            </div>
                                            {!data.autogenerate_password && (
                                                <div className="flex flex-col gap-1">
                                                    <label className="text-xs font-medium text-neutral-600">{t('Password')}</label>
                                                    <div className="relative">
                                                        <input 
                                                            type={showPassword ? 'text' : 'password'} 
                                                            value={data.password} 
                                                            onChange={e => setData('password', e.target.value)}
                                                            className={cn(
                                                                "text-sm border rounded px-2 py-1.5 pr-10 w-full focus:outline-blue-500",
                                                                errors.password && "border-red-500"
                                                            )}
                                                            required={!data.autogenerate_password}
                                                        />
                                                        <button 
                                                            type="button"
                                                            onClick={() => setShowPassword(!showPassword)}
                                                            className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                                                        >
                                                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex items-start gap-2 py-2">
                                            <input 
                                                type="checkbox" 
                                                id="is_admin"
                                                checked={data.is_admin} 
                                                onChange={e => setData('is_admin', e.target.checked)}
                                                className="mt-1 rounded text-blue-600 focus:ring-blue-500"
                                            />
                                            <label htmlFor="is_admin" className="cursor-pointer">
                                                <span className="text-xs font-medium text-neutral-600 block">{t('Set as admin')}</span>
                                                <span className="text-[10px] text-neutral-500">{t('As administrator, this person will have full control in the system')}</span>
                                            </label>
                                        </div>

                                        <DialogFooter>
                                            <button 
                                                type="button" 
                                                onClick={() => setIsModalOpen(false)}
                                                className="px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-100 rounded transition-colors"
                                            >
                                                {t('Cancel')}
                                            </button>
                                            <button 
                                                type="submit" 
                                                disabled={processing}
                                                className="px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded hover:bg-blue-700 disabled:opacity-50 transition-colors"
                                            >
                                                {t(processing ? 'Creating...' : 'Create Employee')}
                                            </button>
                                        </DialogFooter>
                                    </form>
                                </DialogContent>
                            </Dialog>
                        </div>

                        {employees && employees.data.length > 0 ? (
                            <div className="flex flex-col gap-4">
                                <div className="overflow-x-auto rounded-lg border">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-neutral-50 text-neutral-500">
                                            <tr>
                                                <th className="px-4 py-2 font-medium">{t('Employee ID')}</th>
                                                <th className="px-4 py-2 font-medium">{t('Name')}</th>
                                                <th className="px-4 py-2 font-medium">{t('Email')}</th>
                                                <th className="px-4 py-2 font-medium">{t('Role')}</th>
                                                <th className="px-4 py-2 font-medium">{t('Status')}</th>
                                                <th className="px-4 py-2 font-medium">{t('Added')}</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {employees.data.map((employee) => (
                                                <tr key={employee.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800">
                                                    <td className="px-4 py-2">{employee.employee_id}</td>
                                                    <td className="px-4 py-2">{`${employee.person.title ? t(employee.person.title) : ''} ${employee.person.first_name} ${employee.person.last_name}`}</td>
                                                    <td className="px-4 py-2">{employee.person.email}</td>
                                                    <td className="px-4 py-2">
                                                        <div className="flex items-center gap-1.5" title={employee.is_admin ? t('ADMIN') : ''}>
                                                            {!!employee.is_admin && <ShieldCheck size={14} className="text-blue-600" />}
                                                            {employee.designation}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-2">
                                                        <span
                                                            className={cn(
                                                                "px-2 py-0.5 rounded-full text-xs font-medium",
                                                                employee.is_active ? "bg-green-100 text-green-700" : "bg-neutral-100 text-neutral-700"
                                                            )}
                                                        >
                                                            {t(employee.is_active ? 'ACTIVE' : 'INACTIVE')}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-2">{formatDate(employee.created_at)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                
                                <div className="flex items-center justify-between mt-4">
                                    <p className="text-xs text-neutral-500">
                                        {t('Showing :count of :total employees', {
                                            count: employees.data.length,
                                            total: employees.total,
                                        })}
                                    </p>
                                    <div className="flex gap-2">
                                        {employees.current_page > 1 && (
                                            <a 
                                                href={`?page=${employees.current_page - 1}`}
                                                className="px-3 py-1 text-xs font-medium border rounded hover:bg-neutral-50"
                                            >
                                                {t('Previous')}
                                            </a>
                                        )}
                                        {employees.current_page < employees.last_page && (
                                            <a 
                                                href={`?page=${employees.current_page + 1}`}
                                                className="px-3 py-1 text-xs font-medium border rounded hover:bg-neutral-50"
                                            >
                                                {t('Next')}
                                            </a>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="mt-8 flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-16 text-center">
                                <Users size={28} className="text-neutral-400" />
                                <p className="text-lg font-medium">{t('No employees found')}</p>
                            </div>
                        )}
                    </div>
                )}

                {tab === 'subscriptions' && statusSummary && (
                    <SchoolSubscriptionsPanel
                        summary={statusSummary}
                        billingPeriods={billingPeriods}
                    />
                )}
            </div>
        </>
    );
}
