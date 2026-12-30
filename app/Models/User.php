<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

#[Fillable(['name', 'email', 'password'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
#[Table('organisation_users')]
class User extends Authenticatable implements PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    /**
     * The "booted" method of the model.
     */
    protected static function booted(): void
    {
        static::addGlobalScope('for_organisation', function (Builder $builder) {
            // On the central domain there is no organisation before login.
            // The user is then found by email, and the organisation is set
            // from the user's data after login.
            // Console commands, seeders, queue jobs and tests have no session;
            // they must pass the organisation with forOrganisation().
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

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
        ];
    }

    public function getFullNameAttribute()
    {
        return $this->first_name . ' ' . $this->last_name;
    }
}
