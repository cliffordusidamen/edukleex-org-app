<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CoveredSeat extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'covered_count' => 'integer',
            'next_seat_credit_minor' => 'integer',
            'calculated_at' => 'datetime',
            'payment_total_minor' => 'integer',
            'enrolment_count' => 'integer',
        ];
    }

    public function billingPeriod(): BelongsTo
    {
        return $this->belongsTo(BillingPeriod::class);
    }
}
