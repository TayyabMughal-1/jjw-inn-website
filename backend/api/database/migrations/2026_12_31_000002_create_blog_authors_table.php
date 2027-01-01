<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('blog_authors', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 120)->unique();
            $table->string('job_title', 120)->nullable();
            $table->text('bio')->nullable();
            $table->string('photo', 2048)->nullable();
            $table->string('website_url', 500)->nullable();
            $table->string('instagram_url', 500)->nullable();
            $table->string('linkedin_url', 500)->nullable();
            $table->boolean('is_default')->default(false);
            $table->timestamps();
        });

        Schema::table('blog_posts', function (Blueprint $table): void {
            $table->foreignId('author_id')->nullable()->constrained('blog_authors')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('blog_posts', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('author_id');
        });
        Schema::dropIfExists('blog_authors');
    }
};
