# The Jonathan Jasper Wright Inn website

- `frontend/` - Next.js website, blog and admin screens (`/admin`).
- `backend/api/` - Laravel API for the blog: posts, categories, authors, guest reviews, staff accounts, index check and image uploads.
- Booking buttons open the Cloudbeds booking widget at `/booking-widget.html`.

Run both parts to use the full site. The steps below are for Windows PowerShell. Start each block from the project folder (the folder with this file).

## What you need

- PHP 8.4.1 or later. On this PC, PHP 8.4 is at `C:\xampp\php84\php.exe`. The default `php` command is 8.2, which is too old.
- Composer
- Node.js 20.9 or later

You do not need MySQL. Local data is kept in one SQLite file: `backend/api/database/database.sqlite`.

## First-time setup

Do this once. If `.env`, `.env.local` or `database.sqlite` already exists, keep it and skip the step that creates it.

### 1. Backend

Install the packages and create the settings file:

```powershell
cd backend\api
& C:\xampp\php84\php.exe C:\ProgramData\ComposerSetup\bin\composer.phar install
Copy-Item .env.example .env
& C:\xampp\php84\php.exe artisan key:generate
```

Make a random setup key:

```powershell
& C:\xampp\php84\php.exe -r 'echo bin2hex(random_bytes(32));'
```

Open `backend/api/.env` and set these values:

```
APP_URL=http://127.0.0.1:8001
FRONTEND_ORIGIN=http://localhost:3001
BLOG_ADMIN_TOKEN=paste-the-random-token-here
DB_CONNECTION=sqlite
```

In the same file, put `#` in front of `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` and `DB_PASSWORD`.

Create the database with sample posts, and make uploaded images public:

```powershell
cd backend\api
New-Item -ItemType File database\database.sqlite
& C:\xampp\php84\php.exe -d extension=pdo_sqlite artisan migrate --seed
& C:\xampp\php84\php.exe artisan storage:link
```

### 2. Frontend

```powershell
cd frontend
Copy-Item .env.local.example .env.local
npm.cmd ci
```

Open `frontend/.env.local` and set:

```
NEXT_PUBLIC_API_URL=http://127.0.0.1:8001
```

The Cloudbeds values can stay empty to run the site, but live rates and availability need them.

## Start the project every day

Open two terminals in the project folder and keep both open.

Terminal 1, backend:

```powershell
cd backend\api\public
& C:\xampp\php84\php.exe -d extension=pdo_sqlite -d curl.cainfo=C:\xampp\apache\bin\curl-ca-bundle.crt -d openssl.cafile=C:\xampp\apache\bin\curl-ca-bundle.crt -d upload_max_filesize=10M -d post_max_size=12M -S 127.0.0.1:8001 ..\vendor\laravel\framework\src\Illuminate\Foundation\resources\server.php
```

Terminal 2, frontend:

```powershell
cd frontend
npm.cmd run dev -- --port 3001
```

## Open it

| Page | URL |
| --- | --- |
| Website | http://localhost:3001 |
| Blog | http://localhost:3001/blog |
| Blog admin | http://localhost:3001/admin/blogs |
| API test | http://127.0.0.1:8001/api/v1/posts |

The first time you open the admin, it asks you to create the admin account. The setup key is the `BLOG_ADMIN_TOKEN` value from `backend/api/.env`. After that, sign in with your email and password, and create the other accounts under **Users**. Never commit or share `.env`.

Forgot the admin password? Run this from `backend/api`:

```powershell
& C:\xampp\php84\php.exe -d extension=pdo_sqlite artisan admin:reset-password you@example.com
```

## After you get new code

```powershell
cd backend\api
& C:\xampp\php84\php.exe C:\ProgramData\ComposerSetup\bin\composer.phar install
& C:\xampp\php84\php.exe -d extension=pdo_sqlite artisan migrate
```

Then restart the backend and the frontend.

## Run the backend tests

`artisan test` does not pass `-d extension=pdo_sqlite` on, so on this PC run PHPUnit directly. `OPENSSL_CONF` is needed by the test that creates a key. The tests use a temporary in-memory database, not your data.

```powershell
cd backend\api
$env:OPENSSL_CONF = 'C:\xampp\php84\extras\ssl\openssl.cnf'
& C:\xampp\php84\php.exe -d extension=pdo_sqlite vendor\bin\phpunit
```

## Stop it

Press `Ctrl+C` in each terminal.

## Common problems

- **"could not find driver"**: SQLite is off in this PHP. Keep `-d extension=pdo_sqlite` in the command. `php artisan serve` does not pass that option on, so use the backend command above.
- **Index check says the live website could not be reached**: this PHP has no certificate list, so its HTTPS requests fail. Keep `-d curl.cainfo` and `-d openssl.cafile` in the backend command. Never turn certificate checks off.
- **Composer says the PHP version is too old**: use `C:\xampp\php84\php.exe`, not plain `php`.
- **Port already in use**: another project is using it. This project uses 3001 and 8001 because 3000 and 8000 are often taken. To change a port, change it in the start command, `backend/api/.env` and `frontend/.env.local`, then restart both.
- **Admin cannot reach the API**: check that the backend is running, `FRONTEND_ORIGIN` matches the website address, and `NEXT_PUBLIC_API_URL` matches the API address.

More detail: [backend/README.md](backend/README.md) and [frontend/README.md](frontend/README.md).
