<?php

use App\Http\Controllers\Api\AdminLoginController;
use App\Http\Controllers\Api\AdminCategoryController;
use App\Http\Controllers\Api\BlogPostController;
use App\Http\Middleware\RequireBlogAdminToken;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->name('api.')->group(function (): void {
    Route::get('posts', [BlogPostController::class, 'index'])->name('posts.index');
    Route::get('posts/{slug}', [BlogPostController::class, 'show'])->name('posts.show');
    Route::get('categories', [BlogPostController::class, 'categories'])->name('categories.index');
    Route::post('admin/login', [AdminLoginController::class, 'store'])->middleware('throttle:5,1')->name('admin.login');

    Route::prefix('admin')->name('admin.')->middleware(RequireBlogAdminToken::class)->group(function (): void {
        Route::get('categories', [AdminCategoryController::class, 'index'])->name('categories.index');
        Route::post('categories', [AdminCategoryController::class, 'store'])->name('categories.store');
        Route::patch('categories/{category}', [AdminCategoryController::class, 'update'])->name('categories.update');
        Route::delete('categories/{category}', [AdminCategoryController::class, 'destroy'])->name('categories.destroy');
        Route::get('posts', [BlogPostController::class, 'adminIndex'])->name('posts.index');
        Route::post('posts', [BlogPostController::class, 'store'])->name('posts.store');
        Route::get('posts/{post}', [BlogPostController::class, 'adminShow'])->name('posts.show');
        Route::patch('posts/{post}', [BlogPostController::class, 'update'])->name('posts.update');
        Route::put('posts/{post}', [BlogPostController::class, 'update']);
        Route::delete('posts/{post}', [BlogPostController::class, 'destroy'])->name('posts.destroy');
        Route::post('uploads', [BlogPostController::class, 'upload'])->name('uploads.store');
    });
});
