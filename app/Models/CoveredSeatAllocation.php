<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CoveredSeatAllocation extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'enrolment_created_at' => 'datetime',
            'seat_ordinal' => 'integer',
        ];
    }

    public function billingPeriod(): BelongsTo
    {
        return $this->belongsTo(BillingPeriod::class);
    }
}
