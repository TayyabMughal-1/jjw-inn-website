<?php

return [
    // One-time setup key: used only to create the first admin account.
    'token' => env('BLOG_ADMIN_TOKEN'),
    'frontend_origin' => env('FRONTEND_ORIGIN', 'http://localhost:3000'),

    // Google index check. The key file is a Google Cloud service account that was added to the Search Console property.
    'site_url' => rtrim((string) env('PUBLIC_SITE_URL', 'https://www.jjwinn.com'), '/'),
    'google_property' => env('GOOGLE_SEARCH_CONSOLE_PROPERTY', 'sc-domain:jjwinn.com'),
    'google_key_file' => env('GOOGLE_SERVICE_ACCOUNT_FILE') ?: storage_path('app/private/google-service-account.json'),
];
