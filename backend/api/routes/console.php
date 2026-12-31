<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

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
    } catch (\Throwable $exception) {
        $this->error('Could not read the SQLite blog data: '.$exception->getMessage());
        return 1;
    }

    if (DB::table('blog_posts')->exists() || DB::table('blog_categories')->exists()) {
        $this->error('The MySQL blog tables are not empty. Import stopped to protect existing data.');
        return 1;
    }

    if (! $this->confirm('Copy '.count($posts).' posts and '.count($categories).' categories from SQLite into MySQL?', true)) {
        $this->comment('Import cancelled.');
        return 0;
    }

    $target->transaction(function () use ($categories, $posts): void {
        foreach ($categories as $category) {
            DB::table('blog_categories')->insert($category);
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
