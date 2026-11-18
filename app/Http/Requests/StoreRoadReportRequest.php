<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreRoadReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'reporter_name'  => 'nullable|string|max:100',
            'reporter_phone' => 'nullable|string|max:20',
            'description'    => 'required|string',
            'severity'       => 'required|in:ringan,sedang,berat',
            'latitude'       => [
                'required',
                'numeric',
                function ($attribute, $value, $fail) {
                    if ($value < -6.5150 || $value > -6.4650) {
                        $fail('Koordinat berada di luar wilayah Desa Bondo. Latitude harus antara -6.5150 dan -6.4650.');
                    }
                },
            ],
            'longitude'      => [
                'required',
                'numeric',
                function ($attribute, $value, $fail) {
                    if ($value < 110.6850 || $value > 110.7450) {
                        $fail('Koordinat berada di luar wilayah Desa Bondo. Longitude harus antara 110.6850 dan 110.7450.');
                    }
                },
            ],
            'photo'          => 'required|image|mimes:jpg,jpeg,png,webp|max:5120',
        ];
    }

    public function messages(): array
    {
        return [
            'description.required' => 'Deskripsi kerusakan jalan wajib diisi.',
            'severity.required'    => 'Tingkat keparahan kerusakan wajib dipilih.',
            'severity.in'          => 'Tingkat keparahan harus salah satu dari: ringan, sedang, berat.',
            'latitude.required'    => 'Koordinat latitude lokasi kerusakan wajib diisi.',
            'latitude.numeric'     => 'Koordinat latitude harus berupa angka.',
            'longitude.required'   => 'Koordinat longitude lokasi kerusakan wajib diisi.',
            'longitude.numeric'    => 'Koordinat longitude harus berupa angka.',
            'photo.required'       => 'Foto bukti kerusakan jalan wajib diunggah.',
            'photo.image'          => 'File yang diunggah harus berupa gambar.',
            'photo.mimes'          => 'Format foto harus jpg, jpeg, png, atau webp.',
            'photo.max'            => 'Ukuran foto tidak boleh lebih dari 5MB.',
        ];
    }
}
