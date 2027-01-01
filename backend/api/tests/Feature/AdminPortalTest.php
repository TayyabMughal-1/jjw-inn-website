<?php

namespace Tests\Feature;

use App\Models\AdminSession;
use App\Models\BlogAuthor;
use App\Models\BlogCategory;
use App\Models\BlogPost;
use App\Models\GuestReview;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class AdminPortalTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'correct-horse-42';

    private function user(string $role): User
    {
        $user = User::factory()->make(['password' => self::PASSWORD]);
        $user->forceFill(['role' => $role, 'is_active' => true])->save();

        return $user;
    }

    private function as(User $user): static
    {
        return $this->withToken(AdminSession::issue($user));
    }

    private function post_(array $extra = []): BlogPost
    {
        return BlogPost::create($extra + ['title' => 'Hello', 'slug' => 'hello', 'body' => '<p>Text</p>', 'category' => 'Neighborhood', 'status' => 'published', 'published_at' => now()->subDay()]);
    }

    public function test_first_admin_needs_the_setup_key_and_setup_closes_afterwards(): void
    {
        config(['blog-admin.token' => 'setup-secret']);
        $form = ['name' => 'Boss', 'email' => 'Boss@Example.com', 'password' => self::PASSWORD, 'password_confirmation' => self::PASSWORD];

        $this->getJson('/api/v1/admin/status')->assertJsonPath('data.setup_required', true);
        $this->postJson('/api/v1/admin/setup', $form + ['setup_key' => 'wrong'])->assertStatus(401);
        $token = $this->postJson('/api/v1/admin/setup', $form + ['setup_key' => 'setup-secret'])->assertCreated()->assertJsonPath('data.user.role', 'admin')->json('data.token');
        $this->postJson('/api/v1/admin/setup', ['email' => 'two@example.com', 'setup_key' => 'setup-secret'] + $form)->assertStatus(409);
        $this->getJson('/api/v1/admin/status')->assertJsonPath('data.setup_required', false);

        $this->withToken($token)->getJson('/api/v1/admin/me')->assertOk()->assertJsonPath('data.email', 'boss@example.com');
        $this->assertDatabaseMissing('admin_sessions', ['token_hash' => $token]);
    }

    public function test_the_old_shared_token_no_longer_opens_the_api(): void
    {
        config(['blog-admin.token' => 'setup-secret']);
        $this->withToken('setup-secret')->getJson('/api/v1/admin/posts')->assertStatus(401);
        $this->withToken('')->getJson('/api/v1/admin/posts/999')->assertStatus(401);
    }

    public function test_login_failures_look_the_same_and_are_rate_limited(): void
    {
        $inactive = $this->user('sales');
        $inactive->forceFill(['is_active' => false])->save();
        $wrong = $this->postJson('/api/v1/admin/login', ['email' => 'nobody@example.com', 'password' => 'x'])->assertStatus(401)->json();
        $this->assertSame($wrong, $this->postJson('/api/v1/admin/login', ['email' => $inactive->email, 'password' => self::PASSWORD])->assertStatus(401)->json());

        for ($i = 0; $i < 4; $i++) $this->postJson('/api/v1/admin/login', ['email' => 'nobody@example.com', 'password' => 'x'])->assertStatus(401);
        $this->postJson('/api/v1/admin/login', ['email' => 'nobody@example.com', 'password' => 'x'])->assertStatus(429);
    }

    public function test_wrong_passwords_from_elsewhere_do_not_lock_out_a_known_device(): void
    {
        $user = $this->user('admin');
        $login = fn (string $password, array $headers = []) => $this->postJson('/api/v1/admin/login', ['email' => $user->email, 'password' => $password], $headers);
        $device = $login(self::PASSWORD)->assertOk()->json('data.device');

        for ($i = 0; $i < 6; $i++) $login('x');
        $login(self::PASSWORD)->assertStatus(429);
        $login(self::PASSWORD, ['X-JJW-Device' => 'forged.'.str_repeat('0', 64)])->assertStatus(429);
        $login(self::PASSWORD, ['X-JJW-Device' => $device])->assertOk();

        // The known device has a limit too, and its mark does not work for another account.
        for ($i = 0; $i < 4; $i++) $login('x', ['X-JJW-Device' => $device])->assertStatus(401);
        $login('x', ['X-JJW-Device' => $device])->assertStatus(429);
        $other = $this->user('sales');
        for ($i = 0; $i < 5; $i++) $this->postJson('/api/v1/admin/login', ['email' => $other->email, 'password' => 'x'], ['X-JJW-Device' => $device])->assertStatus(401);
        $this->postJson('/api/v1/admin/login', ['email' => $other->email, 'password' => 'x'], ['X-JJW-Device' => $device])->assertStatus(429);
    }

    public function test_sessions_end_on_logout_expiry_idle_and_deactivation(): void
    {
        $user = $this->user('lead');
        $token = $this->postJson('/api/v1/admin/login', ['email' => $user->email, 'password' => self::PASSWORD])->assertOk()->json('data.token');
        $this->withToken($token)->postJson('/api/v1/admin/logout')->assertOk();
        $this->withToken($token)->getJson('/api/v1/admin/me')->assertStatus(401);

        $token = AdminSession::issue($user);
        $this->travel(8)->days();
        $this->withToken($token)->getJson('/api/v1/admin/me')->assertStatus(401);
        $this->travelBack();

        $token = AdminSession::issue($user);
        $this->as($this->user('admin'))->patchJson("/api/v1/admin/users/{$user->id}", ['name' => $user->name, 'email' => $user->email, 'role' => 'lead', 'is_active' => false])->assertOk();
        $this->withToken($token)->getJson('/api/v1/admin/me')->assertStatus(401);
    }

    public static function staffRoles(): array
    {
        return [['lead'], ['sales'], ['content_writer']];
    }

    #[DataProvider('staffRoles')]
    public function test_staff_can_create_upload_and_update_but_never_delete_or_manage_users(string $role): void
    {
        Storage::fake('public');
        $post = $this->post_();
        $author = BlogAuthor::create(['name' => 'Jane']);
        $review = GuestReview::first();
        $category = BlogCategory::create(['name' => 'Empty']);
        $this->as($this->user($role));

        $this->postJson('/api/v1/admin/posts', ['title' => 'New', 'category' => 'Neighborhood', 'status' => 'published', 'body' => '<p>x</p>'])->assertCreated();
        $this->patchJson("/api/v1/admin/posts/{$post->id}", ['title' => 'Changed', 'category' => 'Neighborhood', 'status' => 'published'])->assertOk()->assertJsonPath('data.body', '<p>Text</p>');
        $this->postJson('/api/v1/admin/uploads', ['image' => UploadedFile::fake()->image('a.jpg', 20, 20)])->assertCreated();
        $this->postJson('/api/v1/admin/authors', ['name' => 'Sam'])->assertCreated();
        $this->postJson('/api/v1/admin/reviews', ['guest_name' => 'A', 'rating' => 5, 'body' => 'Nice', 'status' => 'hidden'])->assertCreated();

        foreach (["posts/{$post->id}", "authors/{$author->id}", "reviews/{$review->id}", "categories/{$category->id}", 'users/1'] as $path) {
            $this->deleteJson("/api/v1/admin/{$path}")->assertStatus(403);
        }
        $this->getJson('/api/v1/admin/users')->assertStatus(403);
        $this->postJson('/api/v1/admin/users', ['role' => 'admin'])->assertStatus(403);
        $this->getJson('/api/v1/admin/google-status')->assertStatus(403);
        $this->patchJson('/api/v1/admin/me', ['name' => 'Me', 'role' => 'admin'])->assertOk()->assertJsonPath('data.role', $role);
        $this->assertModelExists($post);
    }

    public function test_admin_can_delete_and_manage_accounts_but_not_lock_themselves_out(): void
    {
        $admin = $this->user('admin');
        $post = $this->post_();
        $this->as($admin);

        $this->deleteJson("/api/v1/admin/posts/{$post->id}")->assertOk();
        $this->assertModelMissing($post);

        $this->postJson('/api/v1/admin/users', ['name' => 'W', 'email' => 'w@example.com', 'role' => 'content_writer', 'password' => 'short'])->assertStatus(422);
        $id = $this->postJson('/api/v1/admin/users', ['name' => 'W', 'email' => 'W@example.com', 'role' => 'content_writer', 'password' => self::PASSWORD])->assertCreated()->assertJsonMissingPath('data.password')->json('data.id');
        $this->postJson('/api/v1/admin/users', ['name' => 'X', 'email' => 'w@example.com', 'role' => 'owner', 'password' => self::PASSWORD])->assertStatus(422)->assertJsonValidationErrors(['email', 'role']);
        $this->patchJson("/api/v1/admin/users/{$admin->id}", ['name' => 'A', 'email' => $admin->email, 'role' => 'lead'])->assertStatus(409);
        $this->deleteJson("/api/v1/admin/users/{$admin->id}")->assertStatus(409);
        $this->deleteJson("/api/v1/admin/users/{$id}")->assertOk();
    }

    public function test_password_change_signs_out_other_devices(): void
    {
        $user = $this->user('sales');
        $other = AdminSession::issue($user);
        $this->as($user);
        $this->putJson('/api/v1/admin/me/password', ['current_password' => 'nope', 'password' => 'another-pass-99', 'password_confirmation' => 'another-pass-99'])->assertStatus(422);
        $this->putJson('/api/v1/admin/me/password', ['current_password' => self::PASSWORD, 'password' => 'another-pass-99', 'password_confirmation' => 'another-pass-99'])->assertOk();
        $this->getJson('/api/v1/admin/me')->assertOk();
        $this->withToken($other)->getJson('/api/v1/admin/me')->assertStatus(401);
    }

    public function test_article_html_is_cleaned_even_inside_unknown_tags(): void
    {
        $dirty = '<x-a><script>alert(1)</script><img src="/a.jpg" onerror="alert(1)"><y-b><a href="javascript:alert(1)">l</a></y-b></x-a>'
            .'<section class="blog-section blog-section--left"><figure class="blog-figure"><img src="/storage/blog-covers/a.jpg" alt="A"><figcaption>Cap</figcaption></figure><div class="blog-section-text"><p>Side</p></div></section>';
        $body = $this->as($this->user('content_writer'))->postJson('/api/v1/admin/posts', ['title' => 'T', 'category' => 'C', 'status' => 'draft', 'body' => $dirty])->assertCreated()->json('data.body');

        foreach (['<script', 'onerror', 'javascript:', 'alert'] as $bad) $this->assertStringNotContainsString($bad, $body);
        $this->assertStringContainsString('<section class="blog-section blog-section--left"><figure class="blog-figure">', $body);
        $this->assertStringContainsString('<figcaption>Cap</figcaption>', $body);
    }

    public function test_uploads_must_be_real_images(): void
    {
        Storage::fake('public');
        $this->as($this->user('lead'));
        $this->postJson('/api/v1/admin/uploads', ['image' => UploadedFile::fake()->createWithContent('shell.jpg', '<?php echo 1;')])->assertStatus(422);
        $this->postJson('/api/v1/admin/uploads', ['image' => UploadedFile::fake()->createWithContent('x.svg', '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>')])->assertStatus(422);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_author_profile_is_linked_renamed_and_kept_as_text_after_delete(): void
    {
        $this->as($this->user('admin'));
        $id = $this->postJson('/api/v1/admin/authors', ['name' => 'Jane', 'bio' => 'Host', 'is_default' => true])->assertCreated()->json('data.id');
        $this->postJson('/api/v1/admin/authors', ['name' => 'Bad', 'website_url' => 'javascript:alert(1)'])->assertStatus(422);
        $post = $this->postJson('/api/v1/admin/posts', ['title' => 'By Jane', 'category' => 'C', 'status' => 'published', 'author_id' => $id])->assertCreated()->assertJsonPath('data.author', 'Jane')->json('data');
        $this->patchJson("/api/v1/admin/authors/{$id}", ['name' => 'Jane Doe'])->assertOk()->assertJsonPath('data.posts_count', 1);
        $this->getJson("/api/v1/posts/{$post['slug']}")->assertOk()->assertJsonPath('data.author', 'Jane Doe')->assertJsonPath('data.author_profile.bio', 'Host')->assertJsonMissingPath('data.index_status');
        $this->deleteJson("/api/v1/admin/authors/{$id}")->assertOk();
        $this->getJson("/api/v1/posts/{$post['slug']}")->assertJsonPath('data.author', 'Jane Doe')->assertJsonPath('data.author_profile', null);
    }

    public function test_only_published_reviews_and_posts_are_public(): void
    {
        $this->assertCount(6, $this->getJson('/api/v1/reviews')->assertOk()->json('data'));
        GuestReview::first()->update(['status' => 'hidden']);
        $this->assertCount(5, $this->getJson('/api/v1/reviews')->json('data'));

        $this->post_(['slug' => 'draft', 'status' => 'draft']);
        $this->post_(['slug' => 'later', 'published_at' => now()->addDay()]);
        $this->getJson('/api/v1/posts')->assertJsonPath('meta.total', 0);
        $this->getJson('/api/v1/posts/draft')->assertNotFound();
        $this->getJson('/api/v1/posts/later')->assertNotFound();
    }

    private function fakeSite(string $head = ''): array
    {
        return [
            'www.jjwinn.com/robots.txt' => Http::response("User-agent: *\nAllow: /\nDisallow: /admin"),
            'www.jjwinn.com/sitemap.xml' => Http::response('<urlset><url><loc>https://www.jjwinn.com/blog/hello</loc></url></urlset>'),
            'www.jjwinn.com/blog/*' => Http::response("<html><head>{$head}<link rel=\"canonical\" href=\"https://www.jjwinn.com/blog/hello\"/></head></html>"),
        ];
    }

    public function test_index_check_without_google_reports_page_checks_only(): void
    {
        config(['blog-admin.site_url' => 'https://www.jjwinn.com', 'blog-admin.google_key_file' => '/missing.json']);
        Http::fake($this->fakeSite('<meta name="robots" content="noindex, follow"/>'));
        Http::preventStrayRequests();
        $post = $this->post_();
        $updated = $post->fresh()->updated_at;
        $this->travel(1)->hours();

        $data = $this->as($this->user('sales'))->postJson("/api/v1/admin/posts/{$post->id}/index-check")->assertOk()->assertJsonPath('data.index_status', 'unknown')->assertJsonPath('data.index_report.google_connected', false)->json('data');
        $this->assertSame([true, false, true, true, true], array_column($data['index_report']['checks'], 'ok'));
        $this->assertTrue($updated->equalTo($post->fresh()->updated_at));

        $draft = $this->post_(['slug' => 'd', 'status' => 'draft']);
        $this->postJson("/api/v1/admin/posts/{$draft->id}/index-check")->assertStatus(422);
    }

    public function test_index_check_asks_google_when_connected(): void
    {
        openssl_pkey_export(openssl_pkey_new(['private_key_bits' => 2048]), $privateKey);
        $file = tempnam(sys_get_temp_dir(), 'gsc');
        file_put_contents($file, json_encode(['client_email' => 'bot@x.iam.gserviceaccount.com', 'private_key' => $privateKey]));
        config(['blog-admin.site_url' => 'https://www.jjwinn.com', 'blog-admin.google_key_file' => $file, 'blog-admin.google_property' => 'sc-domain:jjwinn.com']);
        $verdicts = Http::sequence()
            ->push(['inspectionResult' => ['inspectionResultLink' => 'https://search.google.com/x', 'indexStatusResult' => ['verdict' => 'PASS', 'coverageState' => 'Submitted and indexed', 'lastCrawlTime' => '2026-12-30T10:00:00Z']]])
            ->push(['inspectionResult' => ['indexStatusResult' => ['verdict' => 'NEUTRAL', 'coverageState' => 'URL is unknown to Google']]])
            ->push(['error' => []], 403);
        Http::fake(['oauth2.googleapis.com/token' => Http::response(['access_token' => 'tok']), 'searchconsole.googleapis.com/*' => $verdicts] + $this->fakeSite());
        Http::preventStrayRequests();
        $url = '/api/v1/admin/posts/'.$this->post_()->id.'/index-check';
        $this->as($this->user('admin'));

        $this->postJson($url)->assertOk()->assertJsonPath('data.index_status', 'indexed')->assertJsonPath('data.index_report.google.coverage', 'Submitted and indexed');
        $this->postJson($url)->assertOk()->assertJsonPath('data.index_status', 'not_indexed');
        $this->postJson($url)->assertOk()->assertJsonPath('data.index_status', 'unknown')->assertJsonPath('data.index_report.google', null);
        Http::assertSent(fn ($request) => str_contains($request->url(), 'index:inspect') && $request['inspectionUrl'] === 'https://www.jjwinn.com/blog/hello' && $request['siteUrl'] === 'sc-domain:jjwinn.com' && $request->hasHeader('Authorization', 'Bearer tok'));
        unlink($file);
    }
}
