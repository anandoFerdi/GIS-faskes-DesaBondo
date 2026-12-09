<?php

namespace App\Http\Requests;

use App\Rules\WithinBondoBounds;
use Illuminate\Foundation\Http\FormRequest;

class UpdateFacilityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $facilityId = $this->route('id');

        return [
            'name'             => 'sometimes|required|string|max:150',
            'category_id'      => 'sometimes|required|integer|exists:facility_categories,id',
            'description'      => 'sometimes|required|string',
            'services'         => 'nullable|array',
            'services.*'       => 'string',
            'address'          => 'sometimes|required|string',
            'latitude'         => ['sometimes', 'required', 'numeric', new WithinBondoBounds('latitude')],
            'longitude'        => ['sometimes', 'required', 'numeric', new WithinBondoBounds('longitude')],
            'operating_hours'  => 'sometimes|required|string|max:150',
            'is_open_24_hours' => 'sometimes|boolean',
            'phone'            => 'nullable|string|max:20',
            'photo'            => 'nullable|image|mimes:jpg,jpeg,png,webp|max:5120',
            'is_active'        => 'sometimes|boolean',
            'slug'             => 'sometimes|string|max:160|unique:health_facilities,slug,' . $facilityId,
        ];
    }

    public function messages(): array
    {
        return [
            'name.max'            => 'Nama fasilitas tidak boleh lebih dari 150 karakter.',
            'category_id.exists'  => 'Kategori yang dipilih tidak valid.',
            'latitude.numeric'    => 'Koordinat latitude harus berupa angka.',
            'longitude.numeric'   => 'Koordinat longitude harus berupa angka.',
            'photo.image'         => 'File yang diunggah harus berupa gambar.',
            'photo.mimes'         => 'Format foto harus jpg, jpeg, png, atau webp.',
            'photo.max'           => 'Ukuran foto tidak boleh lebih dari 5MB.',
        ];
    }
}
