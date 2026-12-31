# Laravel blog API

The API application lives in `backend/api` and uses Laravel 13 with the project's PHP 8.5 runtime. Local development uses SQLite so there is no separate database server to set up. Blog covers are stored in Laravel's public storage disk.

## Local setup (Windows / PowerShell)

If `backend/api/vendor/autoload.php` is absent, install the locked Laravel dependencies. This PHP installation has `php_zip.dll` present but `zip` disabled in the CLI; enable `extension=zip` in `C:\xampp\php\php.ini` before running Composer.

```powershell
cd C:\Users\conne\Desktop\jjw-inn-website\backend\api
composer install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
php artisan key:generate
```

Set a long random `BLOG_ADMIN_TOKEN` value in `backend/api/.env`. For example, generate one with:

```powershell
[Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```

Put that value in `.env` as `BLOG_ADMIN_TOKEN=...`. Do not commit `.env` or expose the token in client code. Keep `APP_URL=http://127.0.0.1:8000` and `FRONTEND_ORIGIN=http://localhost:3000` for the local setup.

Then initialize the SQLite schema and sample posts and make uploaded covers public:

```powershell
php artisan migrate --seed
php artisan storage:link
php artisan serve --host=127.0.0.1 --port=8000
```

In another terminal, set the frontend API base and run Next.js:

```powershell
cd C:\Users\conne\Desktop\jjw-inn-website\frontend
Copy-Item .env.local.example .env.local
npm ci
npm run dev
```

Open `http://localhost:3000/admin/blogs`, paste the `BLOG_ADMIN_TOKEN` from the backend `.env`, and sign in. The public site is at `http://localhost:3000/blog`.

## API

- `GET /api/v1/posts` — published posts, supports `page`, `per_page`, `category`, and `search`.
- `GET /api/v1/posts/{slug}` — one published post.
- `GET /api/v1/categories` — published categories.
- `POST /api/v1/admin/login` — validates the admin token.
- `GET /api/v1/admin/posts` — admin list; supports `status`, `category`, and `search`.
- `POST /api/v1/admin/posts` — create a draft or published post.
- `GET /api/v1/admin/posts/{id}` — retrieve a post, including drafts.
- `PATCH /api/v1/admin/posts/{id}` — edit or publish a post.
- `DELETE /api/v1/admin/posts/{id}` — delete a post and its uploaded cover.
- `POST /api/v1/admin/uploads` — upload a JPG, PNG, or WebP cover (max 8 MB).

Admin endpoints other than login require `Authorization: Bearer <BLOG_ADMIN_TOKEN>`. Responses use `{ "data": ... }`; paginated responses include `meta`. Post fields include `title`, `slug`, `excerpt`, `body`/`content`, `category`, `cover_image`, `cover_image_alt`, `author`, `status`, `featured`, `tags`, computed `read_minutes`, `published_at`, and SEO metadata.
