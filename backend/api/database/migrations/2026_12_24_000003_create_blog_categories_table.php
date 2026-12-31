<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('blog_categories', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 80)->unique();
            $table->timestamps();
        });

        DB::table('blog_posts')->whereNotNull('category')->select('category')->distinct()->orderBy('category')->get()->each(function (object $row): void {
            $name = trim((string) $row->category);
            if ($name !== '') {
                DB::table('blog_categories')->insertOrIgnore(['name' => $name, 'created_at' => now(), 'updated_at' => now()]);
            }
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('blog_categories');
    }
};
