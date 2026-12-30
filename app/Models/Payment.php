<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Payment extends Model
{
    public const STATUS_PENDING = 'pending';

    public const STATUS_CONFIRMED = 'confirmed';

    public const STATUS_REJECTED = 'rejected';

    public const STATUS_FAILED = 'failed';

    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'amount_minor' => 'integer',
            'recorded_at' => 'datetime',
            'confirmed_at' => 'datetime',
        ];
    }

    public function charge(): BelongsTo
    {
        return $this->belongsTo(Charge::class);
    }

    public function billingPeriod(): BelongsTo
    {
        return $this->belongsTo(BillingPeriod::class);
    }

    public function isPending(): bool
    {
        return strtolower((string) $this->status) === self::STATUS_PENDING;
    }

    public function canBeDeleted(): bool
    {
        return strtolower((string) $this->status) !== self::STATUS_CONFIRMED;
    }

    public function getEvidenceUrlAttribute(): ?string
    {
        if (! $this->evidence_path) {
            return null;
        }

        $url = str_replace(['http://', 'https://'], '', (string) config('services.backoffice.url'));
        $protocol = isProduction() ? 'https://' : 'http://';

        return $protocol.$url.'/storage/'.ltrim($this->evidence_path, '/');
    }
}
