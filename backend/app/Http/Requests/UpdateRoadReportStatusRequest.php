<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateRoadReportStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status'     => 'required|in:pending,verified,repaired,rejected',
            'admin_note' => 'nullable|string|max:255',
        ];
    }

    public function messages(): array
    {
        return [
            'status.required' => 'Status laporan wajib diisi.',
            'status.in'       => 'Status harus salah satu dari: pending, verified, repaired, rejected.',
            'admin_note.max'  => 'Catatan admin tidak boleh lebih dari 255 karakter.',
        ];
    }
}
