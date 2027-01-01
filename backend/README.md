# Laravel blog API

The API application lives in `backend/api` and uses Laravel 13 and needs PHP 8.3 or later. Local development uses SQLite so there is no separate database server to set up. Blog covers are stored in Laravel's public storage disk.

## Local setup

Follow the backend steps in the [main README](../README.md). They cover PHP, Composer, `.env`, the SQLite database and the start command.

Do not commit `backend/api/.env`. For the live server, see [HOSTINGER-MYSQL.md](api/HOSTINGER-MYSQL.md).

## Accounts and roles

| Role | Create, upload, update, publish | Delete | Manage users |
| --- | --- | --- | --- |
| Admin | Yes | Yes | Yes |
| Lead, Sales, Content Writer | Yes | No | No |

The API enforces these rules, not only the admin screens. `BLOG_ADMIN_TOKEN` is only a setup key: it creates the first admin account and stops working after that. Sessions last 30 days, or 7 days without use. The database holds only hashes of passwords and session tokens.

## Google index check

The check always tests the live page (it opens, no `noindex`, robots.txt, sitemap, canonical). To also ask Google for the real index status:

1. In Google Cloud, turn on the "Google Search Console API" and create a service account with a JSON key.
2. Save the key as `backend/api/storage/app/private/google-service-account.json`, or set `GOOGLE_SERVICE_ACCOUNT_FILE` to another path outside the public folder.
3. In Search Console, add the service account's email as a user of the property.
4. Set `GOOGLE_SEARCH_CONSOLE_PROPERTY` in `.env` to the exact property: `sc-domain:jjwinn.com` for a domain property, or `https://www.jjwinn.com/` for a URL-prefix property.

## Tests

Run `php artisan test` from `backend/api`.

## API

Public:

- `GET /api/v1/posts`: published posts, supports `page`, `per_page`, `category` and `search`.
- `GET /api/v1/posts/{slug}`: one published post.
- `GET /api/v1/categories`: category names.
- `GET /api/v1/reviews`: published guest reviews.

Admin, under `/api/v1/admin`:

- `GET status`, `POST setup`, `POST login`: open, with a rate limit on sign-in.
- `GET|PATCH me`, `PUT me/password`, `POST me/logout-others`, `POST logout`
- `posts`, `categories`, `authors`, `reviews`: `GET`, `POST`, `PATCH {id}`; `DELETE {id}` is for admins only.
- `POST posts/{id}/index-check`
- `POST uploads`: JPG, PNG or WebP, up to 8 MB.
- `users`, `google-status`: admins only.

These need `Authorization: Bearer <session token>`. The browser never holds that token: the Next.js route `frontend/app/api/admin/[...path]/route.js` keeps it in an HttpOnly cookie and adds it to each request. Responses use `{ "data": ... }`.
