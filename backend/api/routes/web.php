<?php

use Illuminate\Support\Facades\Route;

// This address is only an API. The website is a separate Next.js app.
Route::get('/', fn () => response()->json(['message' => 'JJW Inn content API']));
