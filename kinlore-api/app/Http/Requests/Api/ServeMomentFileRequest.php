<?php

declare(strict_types=1);

namespace App\Http\Requests\Api;

use App\Models\Moment;
use Illuminate\Foundation\Http\FormRequest;

class ServeMomentFileRequest extends FormRequest
{
    public function authorize(): bool
    {
        $moment = $this->route('moment');

        if (! $moment instanceof Moment || ! $this->user()->can('view', $moment->kid)) {
            return false;
        }

        return $this->route('type') !== 'original' || $this->user()->hasPermission('download');
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            // ?download=1: the browser saves the original under its own file name
            'download' => 'nullable|boolean',
        ];
    }
}
