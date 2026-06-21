<?php
declare(strict_types=1);

$configPath = __DIR__ . '/../config/config.php';
if (!file_exists($configPath)) {
  http_response_code(500);
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode(['error' => 'Missing config/config.php. Copy config/config.example.php and fill values.']);
  exit;
}
require_once $configPath;

$ALLOWED_TYPES = ['settings','news','events','results','documents','people','gallery','partners','social','pages'];

function json_response($data, int $status = 200): void {
  http_response_code($status);
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: no-store');
  echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}
function read_json_body(): array {
  $raw = file_get_contents('php://input') ?: '';
  $data = json_decode($raw, true);
  return is_array($data) ? $data : [];
}
function db(): PDO {
  static $pdo = null;
  if ($pdo instanceof PDO) return $pdo;
  $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=' . DB_CHARSET;
  $pdo = new PDO($dsn, DB_USER, DB_PASS, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
  ]);
  return $pdo;
}
function start_admin_session(): void {
  if (session_status() === PHP_SESSION_ACTIVE) return;
  $secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
  session_name(defined('SESSION_NAME') ? SESSION_NAME : 'fgsm_admin_session');
  session_set_cookie_params([
    'lifetime' => 60 * 60 * 8,
    'path' => '/',
    'secure' => $secure,
    'httponly' => true,
    'samesite' => 'Lax',
  ]);
  session_start();
}
function is_authenticated(): bool {
  start_admin_session();
  return !empty($_SESSION['fgsm_admin']) && $_SESSION['fgsm_admin'] === true;
}
function require_auth(): void {
  if (!is_authenticated()) json_response(['error' => 'Not authenticated'], 401);
}
function safe_type(?string $type): string {
  global $ALLOWED_TYPES;
  $type = $type ?: 'news';
  if (!in_array($type, $ALLOWED_TYPES, true)) json_response(['error' => 'Invalid content type'], 400);
  return $type;
}
function normalize_item(array $item, string $type): array {
  if ($type !== 'settings') {
    if (empty($item['id'])) $item['id'] = $type . '-' . time() . '-' . bin2hex(random_bytes(3));
    if (empty($item['status'])) $item['status'] = 'published';
    $item['featured'] = !empty($item['featured']);
  }
  return $item;
}
function item_title(array $item): string {
  return (string)($item['title'] ?? $item['name'] ?? $item['platform'] ?? $item['competition'] ?? $item['short_name'] ?? 'Untitled');
}
function safe_upload_name(string $name): string {
  $name = preg_replace('/[^a-zA-Z0-9._-]+/', '-', basename($name));
  $name = trim($name, '-');
  return time() . '-' . ($name ?: 'upload.bin');
}
