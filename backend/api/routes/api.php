<?php

use App\Http\Controllers\Api\AdminAuthController;
use App\Http\Controllers\Api\AdminAuthorController;
use App\Http\Controllers\Api\AdminCategoryController;
use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\BlogPostController;
use App\Http\Controllers\Api\ContactController;
use App\Http\Controllers\Api\GuestReviewController;
use App\Http\Controllers\Api\IndexCheckController;
use App\Http\Middleware\RequireAdminRole;
use App\Http\Middleware\RequireAdminSession;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->name('api.')->group(function (): void {
    Route::get('posts', [BlogPostController::class, 'index'])->name('posts.index');
    Route::get('posts/{slug}', [BlogPostController::class, 'show'])->name('posts.show');
    Route::get('categories', [BlogPostController::class, 'categories'])->name('categories.index');
    Route::get('reviews', [GuestReviewController::class, 'index'])->name('reviews.index');
    Route::post('contact', [ContactController::class, 'store'])->middleware('throttle:contact')->name('contact.store');

    Route::prefix('admin')->name('admin.')->group(function (): void {
        Route::get('status', [AdminAuthController::class, 'status'])->name('status');
        Route::post('setup', [AdminAuthController::class, 'setup'])->middleware('throttle:admin-login')->name('setup');
        Route::post('login', [AdminAuthController::class, 'login'])->middleware('throttle:admin-login')->name('login');
    });

    // Every signed-in user: create, upload and update.
    Route::prefix('admin')->name('admin.')->middleware([RequireAdminSession::class, 'throttle:admin-api'])->group(function (): void {
        Route::get('me', [AdminAuthController::class, 'me'])->name('me');
        Route::patch('me', [AdminAuthController::class, 'updateMe'])->name('me.update');
        Route::put('me/password', [AdminAuthController::class, 'updatePassword'])->middleware('throttle:admin-password')->name('me.password');
        Route::post('me/logout-others', [AdminAuthController::class, 'logoutOthers'])->name('me.logout-others');
        Route::post('logout', [AdminAuthController::class, 'logout'])->name('logout');

        Route::get('categories', [AdminCategoryController::class, 'index'])->name('categories.index');
        Route::post('categories', [AdminCategoryController::class, 'store'])->name('categories.store');
        Route::patch('categories/{category}', [AdminCategoryController::class, 'update'])->name('categories.update');

        Route::get('posts', [BlogPostController::class, 'adminIndex'])->name('posts.index');
        Route::post('posts', [BlogPostController::class, 'store'])->name('posts.store');
        Route::get('posts/{post}', [BlogPostController::class, 'adminShow'])->name('posts.show');
        Route::patch('posts/{post}', [BlogPostController::class, 'update'])->name('posts.update');
        Route::put('posts/{post}', [BlogPostController::class, 'update']);
        Route::post('posts/{post}/index-check', [IndexCheckController::class, 'store'])->middleware('throttle:30,1')->name('posts.index-check');
        Route::post('uploads', [BlogPostController::class, 'upload'])->name('uploads.store');

        Route::get('authors', [AdminAuthorController::class, 'index'])->name('authors.index');
        Route::post('authors', [AdminAuthorController::class, 'store'])->name('authors.store');
        Route::patch('authors/{author}', [AdminAuthorController::class, 'update'])->name('authors.update');

        Route::get('reviews', [GuestReviewController::class, 'adminIndex'])->name('reviews.index');
        Route::post('reviews', [GuestReviewController::class, 'store'])->name('reviews.store');
        Route::patch('reviews/{review}', [GuestReviewController::class, 'update'])->name('reviews.update');

        // Admin role only: every delete, all user accounts, and the Google connection.
        Route::middleware(RequireAdminRole::class)->group(function (): void {
            Route::delete('posts/{post}', [BlogPostController::class, 'destroy'])->name('posts.destroy');
            Route::delete('categories/{category}', [AdminCategoryController::class, 'destroy'])->name('categories.destroy');
            Route::delete('authors/{author}', [AdminAuthorController::class, 'destroy'])->name('authors.destroy');
            Route::delete('reviews/{review}', [GuestReviewController::class, 'destroy'])->name('reviews.destroy');

            Route::get('users', [AdminUserController::class, 'index'])->name('users.index');
            Route::post('users', [AdminUserController::class, 'store'])->name('users.store');
            Route::patch('users/{user}', [AdminUserController::class, 'update'])->name('users.update');
            Route::delete('users/{user}', [AdminUserController::class, 'destroy'])->name('users.destroy');

            Route::get('google-status', [IndexCheckController::class, 'googleStatus'])->name('google-status');
        });
    });
});
