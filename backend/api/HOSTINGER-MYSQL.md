# Hostinger MySQL cutover

The existing SQLite database is kept as the import source. Do not remove `database/database.sqlite` until the MySQL cutover is confirmed.

1. Create a MySQL database in Hostinger and copy its host, database name, username, and password into the backend `.env`.
2. Set `DB_CONNECTION=mysql`, `DB_PORT=3306`, `SESSION_LIFETIME=43200`, `APP_ENV=production`, and `APP_DEBUG=false`.
3. Install production dependencies from `public_html` using PHP 8.5:

   ```sh
   /opt/alt/php85/usr/bin/php /usr/local/bin/composer2 install --no-dev --optimize-autoloader
   ```

4. Clear the old cached config, migrate the empty MySQL schema, then import the existing blog data:

   ```sh
   /opt/alt/php85/usr/bin/php artisan config:clear
   /opt/alt/php85/usr/bin/php artisan migrate --force
   /opt/alt/php85/usr/bin/php artisan blog:import-sqlite
   /opt/alt/php85/usr/bin/php artisan config:cache
   ```

`blog:import-sqlite` copies post, category, author and guest review rows while preserving IDs. It stops if the MySQL blog tables already contain data. Keep the SQLite file and a separate backup until the public posts and admin are confirmed against MySQL.

Staff accounts are not copied. Open `/admin` on the live site right after the migration and create the admin account with the `BLOG_ADMIN_TOKEN` value as the setup key. Set `PUBLIC_SITE_URL=https://www.jjwinn.com`. Make sure PHP allows uploads of at least 8 MB (`upload_max_filesize`, `post_max_size`). Update the deployed `.env` after upload because it is intentionally not included in deployment archives.

## Contact form email

The website's contact form sends an email through this API. Create a mailbox in Hostinger, then set these in the live `.env`:

```
CONTACT_TO=stay@jjwinn.com
MAIL_MAILER=smtp
MAIL_SCHEME=smtps
MAIL_HOST=smtp.hostinger.com
MAIL_PORT=465
MAIL_USERNAME=the full mailbox address
MAIL_PASSWORD="the mailbox password"
MAIL_FROM_ADDRESS=the same mailbox address
MAIL_FROM_NAME="JJW Inn website"
```

Run `php artisan config:clear`, or delete `bootstrap/cache/config.php`, after a change. Until this is set, the form tells guests to call or email instead.
