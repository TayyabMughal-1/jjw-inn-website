<?php

use App\Http\Controllers\Api\AdminAuthController;
use App\Models\User;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('blog:import-sqlite {--source=}', function (): int {
    $sourcePath = $this->option('source') ?: database_path('database.sqlite');

    if (! is_file($sourcePath)) {
        $this->error("SQLite source file not found: {$sourcePath}");
        return 1;
    }

    $target = DB::connection();
    if ($target->getDriverName() !== 'mysql') {
        $this->error('Set DB_CONNECTION=mysql and configure the production database before importing.');
        return 1;
    }

    if (! Schema::hasTable('blog_posts') || ! Schema::hasTable('blog_categories')) {
        $this->error('The MySQL blog tables are missing. Run php artisan migrate --force first.');
        return 1;
    }

    try {
        $source = new \PDO('sqlite:'.$sourcePath, options: [\PDO::ATTR_ERRMODE => \PDO::ERRMODE_EXCEPTION]);
        $posts = $source->query('SELECT * FROM blog_posts ORDER BY id')->fetchAll(\PDO::FETCH_ASSOC);
        $categories = $source->query('SELECT * FROM blog_categories ORDER BY id')->fetchAll(\PDO::FETCH_ASSOC);
        // Older SQLite files do not have author profiles or reviews.
        $hasTable = fn (string $table): bool => (bool) $source->query("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = '{$table}'")->fetchColumn();
        $authors = $hasTable('blog_authors') ? $source->query('SELECT * FROM blog_authors ORDER BY id')->fetchAll(\PDO::FETCH_ASSOC) : [];
        $reviews = $hasTable('guest_reviews') ? $source->query('SELECT * FROM guest_reviews ORDER BY id')->fetchAll(\PDO::FETCH_ASSOC) : null;
    } catch (\Throwable $exception) {
        $this->error('Could not read the SQLite blog data: '.$exception->getMessage());
        return 1;
    }

    if (DB::table('blog_posts')->exists() || DB::table('blog_categories')->exists() || DB::table('blog_authors')->exists()) {
        $this->error('The MySQL blog tables are not empty. Import stopped to protect existing data.');
        return 1;
    }

    if (! $this->confirm('Copy '.count($posts).' posts and '.count($categories).' categories from SQLite into MySQL?', true)) {
        $this->comment('Import cancelled.');
        return 0;
    }

    $target->transaction(function () use ($authors, $categories, $posts, $reviews): void {
        foreach ($categories as $category) {
            DB::table('blog_categories')->insert($category);
        }

        foreach ($authors as $author) {
            DB::table('blog_authors')->insert($author);
        }

        // The migration fills this table with the homepage reviews, so the imported list replaces them.
        if ($reviews !== null) {
            DB::table('guest_reviews')->delete();
            foreach ($reviews as $review) {
                DB::table('guest_reviews')->insert($review);
            }
        }

        foreach ($posts as $post) {
            if (isset($post['tags']) && $post['tags'] !== null) {
                $decodedTags = json_decode((string) $post['tags'], true);
                $post['tags'] = json_encode(is_array($decodedTags) ? $decodedTags : []);
            }

            DB::table('blog_posts')->insert($post);
        }
    });

    $this->info('Imported '.count($posts).' posts and '.count($categories).' categories into MySQL.');

    return 0;
})->purpose('Copy the existing SQLite blog posts and categories into an empty MySQL database');

Artisan::command('admin:reset-password {email}', function (): int {
    $user = User::where('email', AdminAuthController::normalizeEmail($this->argument('email')))->first();
    if (! $user) {
        $this->error('No account uses that email.');
        return 1;
    }

    $password = (string) $this->secret('New password');
    $validator = Validator::make(['password' => $password], ['password' => ['required', 'max:200', AdminAuthController::passwordRule()]]);
    if ($validator->fails()) {
        $this->error($validator->errors()->first());
        return 1;
    }

    $user->forceFill(['password' => $password, 'is_active' => true])->save();
    $user->adminSessions()->delete();
    $this->info('Password changed. Every device was signed out.');

    return 0;
})->purpose('Set a new password for an admin panel account');
