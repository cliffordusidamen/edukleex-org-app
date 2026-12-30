<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class School extends Model
{
    /**
     * Default branding colors used when a school has no custom colors set.
     */
    public const DEFAULT_PRIMARY_COLOR = '#2563EB';

    public const DEFAULT_FOREGROUND_COLOR = '#FFFFFF';

    /**
     * The "booted" method of the model.
     */
    protected static function booted(): void
    {
        static::addGlobalScope('for_organisation', function (Builder $builder) {
            // The session has an organisation only in a tenant web request.
            // Console commands, seeders, queue jobs and tests have no session,
            // so they must pass the organisation with forOrganisation().
            $organisationId = session('__saas.organisation.id');

            if ($organisationId !== null) {
                $builder->where($builder->qualifyColumn('organisation_id'), $organisationId);
            }
        });
    }

    /**
     * Limit the query to one organisation.
     *
     * Use this in console commands, seeders, queue jobs and tests when
     * there is no organisation in the session.
     */
    public function scopeForOrganisation(Builder $query, int|string $organisationId): Builder
    {
        return $query->withoutGlobalScope('for_organisation')
            ->where($query->qualifyColumn('organisation_id'), $organisationId);
    }

    protected function casts(): array
    {
        return [
            'has_multiple_programmes' => 'boolean',
            'current_term_start_date' => 'date',
            'current_term_end_date' => 'date',
            'current_enrolment_count' => 'integer',
            'saas_term_state_synced_at' => 'datetime',
        ];
    }

    public function country(): BelongsTo
    {
        return $this->belongsTo(Country::class);
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }

    public function currentSubscription(): HasOne
    {
        return $this->hasOne(Subscription::class)
            ->whereIn('status', Subscription::CURRENT_STATUSES)
            ->latestOfMany();
    }

    public function billingPeriods(): HasMany
    {
        return $this->hasMany(BillingPeriod::class);
    }

    public function getLogoUrlAttribute(): ?string
    {
        if (!$this->logo) {
            return null;
        }

        $url = str_replace(['http://', 'https://'], '', (string) config('services.backoffice.url'));
        $protocol = isProduction() ? 'https://' : 'http://';

        return $protocol . $url . '/storage/' . $this->logo;
    }
}
