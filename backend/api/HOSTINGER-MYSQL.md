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

`blog:import-sqlite` copies post and category rows while preserving IDs. It stops if the MySQL blog tables already contain data. Keep the SQLite file and a separate backup until the public posts and admin are confirmed against MySQL.

The admin token uses a browser-side 30-day persisted login; Laravel's general session lifetime is configured for 30 days as well. Update the deployed `.env` after upload because it is intentionally not included in deployment archives.
