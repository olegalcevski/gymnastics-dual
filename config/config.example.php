<?php
// Copy this file to config/config.php on Zemi/cPanel and fill the values.
// Keep config/config.php private. The included .htaccess denies direct access on Apache/LiteSpeed.

define('DB_HOST', 'localhost');
define('DB_NAME', 'cpaneluser_database');
define('DB_USER', 'cpaneluser_dbuser');
define('DB_PASS', 'database_password_here');
define('DB_CHARSET', 'utf8mb4');

// Use a strong password. For better security, use ADMIN_PASSWORD_HASH instead.
define('ADMIN_PASSWORD', 'change-this-admin-password');
// Optional: generate with PHP password_hash('your-password', PASSWORD_DEFAULT)
define('ADMIN_PASSWORD_HASH', '');

define('SESSION_NAME', 'fgsm_admin_session');
define('UPLOAD_DIR', __DIR__ . '/../uploads');
define('UPLOAD_URL', '/uploads');
