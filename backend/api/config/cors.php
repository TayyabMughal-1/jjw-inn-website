<?php

// Browsers only read public blog data from here. The admin panel reaches the API through the Next.js server.
return [
    'paths' => ['api/v1/posts', 'api/v1/posts/*', 'api/v1/categories', 'api/v1/reviews'],
    'allowed_methods' => ['GET'],
    'allowed_origins' => [env('FRONTEND_ORIGIN', 'http://localhost:3000')],
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['Accept', 'Content-Type'],
    'exposed_headers' => [],
    'max_age' => 3600,
    'supports_credentials' => false,
];
