<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class BillingPeriod extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'term_start_date' => 'date',
            'term_end_date' => 'date',
            'billable_days' => 'integer',
            'daily_rate_minor' => 'integer',
            'period_price_minor' => 'integer',
            'seat_price_minor' => 'integer',
            'enrolment_count' => 'integer',
        ];
    }

    public function school(): BelongsTo
    {
        return $this->belongsTo(School::class);
    }

    public function subscription(): BelongsTo
    {
        return $this->belongsTo(Subscription::class);
    }

    public function coveredSeats(): HasOne
    {
        return $this->hasOne(CoveredSeat::class);
    }

    public function seatAllocations(): HasMany
    {
        return $this->hasMany(CoveredSeatAllocation::class);
    }

    public function charges(): HasMany
    {
        return $this->hasMany(Charge::class);
    }
}
