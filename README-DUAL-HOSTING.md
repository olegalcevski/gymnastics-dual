# Quick deployment checklist

## Netlify

1. Push this repo to GitHub.
2. Import repo in Netlify.
3. Keep build command empty.
4. Publish directory: `.`
5. Functions directory: `netlify/functions`
6. Add env vars:
   - `ADMIN_PASSWORD`
   - `SESSION_SECRET`
   - `GITHUB_TOKEN`
   - `GITHUB_OWNER=olegalcevski`
   - `GITHUB_REPO=gymnastics-dual`
   - `GITHUB_BRANCH=main`
7. Open `/admin` and login.
8. Add a news entry.
9. Refresh the public site.

## Zemi.mk

1. Run `python tools/prepare-zemi-package.py`.
2. Upload generated public_html package to cPanel.
3. Create MySQL DB and user.
4. Import `database/schema.sql` in phpMyAdmin.
5. Copy `config/config.example.php` to `config/config.php`.
6. Fill DB credentials and admin password.
7. Open `/admin`, login.
8. Open `/api/install.php` once.
9. Delete or rename `api/install.php` after import.
