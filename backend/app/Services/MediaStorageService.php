<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class MediaStorageService
{
    public static function diskName(): string
    {
        return (string) config('filesystems.media_disk', 'public');
    }

    /**
     * Compress (max width 1200px) and store an uploaded photo on the configured media disk.
     * Compresses from the local temp upload before writing so remote disks (S3/Supabase) work cleanly.
     */
    public static function storePhoto(UploadedFile $file, string $subdir): string
    {
        $disk = self::diskName();
        $directory = "photos/{$subdir}";
        $compressedContents = self::compressImageBytes($file);

        if ($compressedContents !== null) {
            $path = $file->hashName($directory);
            Storage::disk($disk)->put($path, $compressedContents);

            return $path;
        }

        return $file->store($directory, $disk);
    }

    public static function delete(?string $path): void
    {
        if (!$path) {
            return;
        }

        Storage::disk(self::diskName())->delete($path);
    }

    public static function url(?string $path): ?string
    {
        if (!$path) {
            return null;
        }

        return Storage::disk(self::diskName())->url($path);
    }

    private static function compressImageBytes(UploadedFile $file): ?string
    {
        $realPath = $file->getRealPath();
        if (!$realPath || !is_file($realPath)) {
            return null;
        }

        try {
            $image = null;

            if (class_exists(\Intervention\Image\ImageManager::class)) {
                $image = \Intervention\Image\ImageManager::gd()->read($realPath);
            } elseif (class_exists(\Intervention\Image\Laravel\Facades\Image::class)) {
                $image = \Intervention\Image\Laravel\Facades\Image::read($realPath);
            }

            if ($image === null) {
                return null;
            }

            if ($image->width() > 1200) {
                $image->scale(width: 1200);
            }

            $extension = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: 'jpg');

            return $image->encodeUsingFileExtension($extension)->toString();
        } catch (\Throwable $e) {
            Log::warning('Image compression failed: ' . $e->getMessage());

            return null;
        }
    }
}
