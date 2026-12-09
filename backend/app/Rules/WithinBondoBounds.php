<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class WithinBondoBounds implements ValidationRule
{
    public const MIN_LAT = -6.5150;
    public const MAX_LAT = -6.4430;
    public const MIN_LNG = 110.6850;
    public const MAX_LNG = 110.7450;

    public function __construct(private readonly string $axis)
    {
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (!is_numeric($value)) {
            return;
        }

        $coord = (float) $value;

        if ($this->axis === 'latitude') {
            if ($coord < self::MIN_LAT || $coord > self::MAX_LAT) {
                $fail(sprintf(
                    'Koordinat latitude berada di luar wilayah Desa Bondo (harus antara %.4f dan %.4f).',
                    self::MIN_LAT,
                    self::MAX_LAT
                ));
            }
            return;
        }

        if ($this->axis === 'longitude') {
            if ($coord < self::MIN_LNG || $coord > self::MAX_LNG) {
                $fail(sprintf(
                    'Koordinat longitude berada di luar wilayah Desa Bondo (harus antara %.4f dan %.4f).',
                    self::MIN_LNG,
                    self::MAX_LNG
                ));
            }
        }
    }
}
