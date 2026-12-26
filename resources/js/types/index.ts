export type * from './auth';
export type * from './navigation';
export type * from './ui';

export type PaginationData<T> = {
    current_page: number,
    data: T[],
    first_page_url: string,
    from: number,
    last_page: number,
    last_page_url: string,
    links: Array<{
        url: string | null,
        label: string,
        page?: number | null,
        active: Boolean
    }>,
    next_page_url: string | null,
    path: string,
    per_page: number,
    prev_page_url: string | null,
    to: number,
    total: number
}

export type Organisation = {
    id: number;
    name: string;
    type: string;
    country_id?: number;
    country?: string;
    city?: string;
    primary_phone: string;
    primary_email: string;
    website?: string;
    logo?: string;
    logo_url?: string;
    description?: string;
    schools_count?: number;
    users_count?: number;
    default_subdomain: string | null;
    custom_domain: string | null;
    custom_root_domain?: string;
    created_at: string;
    updated_at: string;
};

export type Country = {
    id: number;
    name: string;
}

export const DEFAULT_SCHOOL_PRIMARY_COLOR = '#2563EB';

export const DEFAULT_SCHOOL_FOREGROUND_COLOR = '#FFFFFF';

export type School = {
    id: number;
    organisation_id: number;
    name: string;
    slogan?: string;
    logo_url?: string;
    default_subdomain: string | null;
    custom_domain: string | null;
    has_multiple_programmes: boolean;
    primary_color?: string | null;
    foreground_color?: string | null;
    current_session_external_id?: string | null;
    current_session_name?: string | null;
    current_term_external_id?: string | null;
    current_term_name?: string | null;
    current_term_start_date?: string | null;
    current_term_end_date?: string | null;
    current_enrolment_count?: number | null;
    saas_term_state_synced_at?: string | null;
    country?: Country;
    country_id?: number;
    created_at: string;
    updated_at: string;
};

export type SubscriptionStatus =
    | 'trial'
    | 'active'
    | 'past_due'
    | 'suspended'
    | 'cancelled';

export type SubscriptionSummary = {
    id: number;
    status: SubscriptionStatus;
    plan_code: string;
    plan_name: string;
    currency: string;
    daily_rate_minor: number;
    trial_start: string | null;
    trial_end: string | null;
    valid_from: string | null;
    valid_to: string | null;
    grace_ends_at: string | null;
};

export type BillingPeriodSummary = {
    id: number;
    external_term_id: string;
    external_session_id: string | null;
    term_start_date: string;
    term_end_date: string;
    billable_days: number;
    daily_rate_minor: number;
    seat_price_minor: number;
    currency: string;
    status: string;
    enrolment_count: number | null;
    covered_students: number | null;
    uncovered_students: number | null;
    seat_capacity: number | null;
    calculated_at: string | null;
};

export type StudentCoverageSummary = {
    total_students: number | null;
    covered_students: number | null;
    uncovered_students: number | null;
    seat_capacity: number | null;
    unused_seats: number | null;
    payment_total_minor: number | null;
    next_seat_credit_minor: number | null;
    currency: string | null;
    calculated_at: string | null;
    source: 'covered_seats' | 'allocations' | 'school_enrolment' | 'none';
};

export type SchoolStatusSummary = {
    current_session_external_id: string | null;
    current_session_name: string | null;
    current_term_external_id: string | null;
    current_term_name: string | null;
    current_term_start_date: string | null;
    current_term_end_date: string | null;
    current_enrolment_count: number | null;
    saas_term_state_synced_at: string | null;
    subscription: SubscriptionSummary | null;
    billing_period: BillingPeriodSummary | null;
    coverage: StudentCoverageSummary;
};

export type Person = {
    id: number;
    title: string;
    first_name: string;
    last_name: string;
    middle_name?: string|null;
    email: string;
    phone: string;
    gender: string;
    date_of_birth: string;
    created_at: string;
    updated_at: string;

}

