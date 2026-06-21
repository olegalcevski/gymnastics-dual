# Gymnastics Dual Hosting — Complete Project

This is a complete dual-hosting website/web-app product for a gymnastics organization.

It works in two real production modes:

1. **Netlify mode** — static frontend + Netlify Functions + GitHub JSON storage.
2. **Zemi.mk/cPanel mode** — static frontend + PHP API + MySQL storage.

The public design and admin UI are the same. Only the backend adapter changes.

---

## Features

Public website:

- Homepage/hero
- News
- Events
- Results
- People/team
- Gallery
- Documents
- Partners
- Social links
- Contact section
- Responsive design
- Dynamic content loading

Admin panel:

- `/admin` login
- Password-protected admin
- Add/edit/delete content
- Publish/draft toggle
- Featured toggle
- Upload images/PDFs
- Edit settings/homepage/contact/stats
- Works on Netlify and Zemi with different backends

---

## Repository structure

```txt
index.html
app-config.js
app-config.netlify.js
app-config.zemi.js
assets/
  css/styles.css
  js/app.js
  admin/admin.css
  admin/admin.js
admin/index.html
content/*.json
netlify/functions/*.js
api/*.php
config/config.example.php
database/schema.sql
tools/prepare-zemi-package.py
```

---

# 1. Netlify deployment

Netlify mode is the default. `app-config.js` already points to:

```js
API_BASE_URL: '/.netlify/functions'
API_STYLE: 'netlify'
```

## Netlify build settings

Use:

```txt
Build command: leave empty
Publish directory: .
Functions directory: netlify/functions
```

The included `netlify.toml` already contains these settings.

## Netlify environment variables

Set these in Netlify:

```env
ADMIN_PASSWORD=your-admin-password
SESSION_SECRET=a-long-random-secret
GITHUB_TOKEN=your-github-fine-grained-token
GITHUB_OWNER=olegalcevski
GITHUB_REPO=gymnastics-dual
GITHUB_BRANCH=main
```

## GitHub token permissions

Create a fine-grained GitHub Personal Access Token:

- Repository access: only this repo
- Repository permissions: **Contents → Read and write**

The token is used only inside Netlify Functions. It is not exposed to the browser.

## How Netlify admin works

```txt
/admin login
→ Netlify Function checks ADMIN_PASSWORD
→ secure httpOnly session cookie
→ admin edits content
→ Netlify Function updates content/*.json in GitHub
→ public site reads latest content via function
```

Important: `netlify.toml` includes an ignore command so admin-only content commits should not trigger a new deploy every time. Code/design changes still deploy.

---

# 2. Zemi.mk / cPanel deployment

Zemi/cPanel mode uses PHP + MySQL.

## Prepare files for Zemi

Run locally:

```bash
python tools/prepare-zemi-package.py
```

This creates:

```txt
gymnastics-dual-zemi-public_html.zip
```

Upload the contents of that ZIP to `public_html` in cPanel.

## Create MySQL database

In cPanel:

1. Open MySQL Databases.
2. Create a database.
3. Create a database user.
4. Add the user to the database with all privileges.
5. Open phpMyAdmin.
6. Import `database/schema.sql`.

## Configure PHP

On Zemi, copy:

```txt
config/config.example.php
```

to:

```txt
config/config.php
```

Fill in:

```php
define('DB_HOST', 'localhost');
define('DB_NAME', 'your_database');
define('DB_USER', 'your_user');
define('DB_PASS', 'your_password');
define('ADMIN_PASSWORD', 'your-admin-password');
```

The included `config/.htaccess` blocks public access to config files on Apache/LiteSpeed.

## Import starter content

1. Visit `/admin`.
2. Login with your configured admin password.
3. Visit `/api/install.php` once while logged in.

It imports the starter `content/*.json` files into MySQL.

After install, you can delete or rename `api/install.php` for extra safety.

## How Zemi admin works

```txt
/admin login
→ PHP checks password from config.php
→ PHP session cookie
→ admin edits content
→ PHP saves to MySQL
→ public site reads from /api/content.php
```

---

# 3. Local testing

For static frontend preview:

```bash
python -m http.server 8080
```

For Netlify Functions local testing:

```bash
npm install
npx netlify dev
```

Create a local `.env` file for Netlify testing:

```env
ADMIN_PASSWORD=test123
SESSION_SECRET=local-secret
GITHUB_TOKEN=your-token
GITHUB_OWNER=olegalcevski
GITHUB_REPO=gymnastics-dual
GITHUB_BRANCH=main
```

---

# 4. Switching modes

## Netlify mode

Use:

```bash
cp app-config.netlify.js app-config.js
```

## Zemi mode

Use:

```bash
cp app-config.zemi.js app-config.js
```

The Zemi packaging script does this automatically in the output package.

---

# 5. Security notes

- Never put `ADMIN_PASSWORD`, `GITHUB_TOKEN`, or database password in frontend JavaScript.
- Netlify secrets belong in Netlify environment variables.
- Zemi secrets belong in `config/config.php`.
- Uploads are limited to images and PDFs, max 5MB.
- Admin sessions use httpOnly cookies.
- MySQL queries use prepared statements.
- Only known content types are allowed.

---

# 6. What is different between Netlify and Zemi?

```txt
Netlify:
Frontend + Netlify Functions + GitHub JSON

Zemi:
Frontend + PHP + MySQL
```

Both are fully functional. They just use different backend adapters because Netlify does not run PHP/MySQL and cPanel does not run Netlify Functions.
