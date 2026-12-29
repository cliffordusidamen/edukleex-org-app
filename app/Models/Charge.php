<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Charge extends Model
{
    public const STATUS_DRAFT = 'draft';

    public const STATUS_ISSUED = 'issued';

    public const STATUS_PAID = 'paid';

    public const STATUS_VOID = 'void';

    public const STATUS_VOIDED = 'voided';

    public const VOID_STATUSES = [
        self::STATUS_VOID,
        self::STATUS_VOIDED,
    ];

    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'amount_minor' => 'integer',
            'calculation_snapshot' => 'array',
            'issued_at' => 'datetime',
            'due_at' => 'date',
            'voided_at' => 'datetime',
        ];
    }

    public function billingPeriod(): BelongsTo
    {
        return $this->belongsTo(BillingPeriod::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class, 'charge_id');
    }

    public function canSubmitPaymentEvidence(): bool
    {
        return ! $this->isVoided()
            && strtolower((string) $this->status) === self::STATUS_ISSUED
            && $this->issued_at !== null;
    }

    public function scopeIssued(Builder $query): Builder
    {
        return $query
            ->whereNotNull('issued_at')
            ->where('status', '!=', self::STATUS_DRAFT);
    }

    public function scopeForCurrentOrganisation(Builder $query): Builder
    {
        return $query->whereHas('billingPeriod.school');
    }

    public function isVoided(): bool
    {
        return $this->voided_at !== null || in_array(strtolower((string) $this->status), self::VOID_STATUSES, true);
    }

    public function isOverdue(): bool
    {
        if ($this->isVoided() || strtolower((string) $this->status) === self::STATUS_PAID || $this->due_at === null) {
            return false;
        }

        return $this->due_at->toDateString() < now()->toDateString();
    }
}
