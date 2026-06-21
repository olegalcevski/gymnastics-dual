<?php
require_once __DIR__ . '/_bootstrap.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') json_response(['error' => 'Method not allowed'], 405);
$body = read_json_body();
$password = (string)($body['password'] ?? '');
$ok = false;
if (defined('ADMIN_PASSWORD_HASH') && ADMIN_PASSWORD_HASH !== '') $ok = password_verify($password, ADMIN_PASSWORD_HASH);
else $ok = defined('ADMIN_PASSWORD') && hash_equals(ADMIN_PASSWORD, $password);
if (!$ok) json_response(['error' => 'Wrong password'], 401);
start_admin_session();
session_regenerate_id(true);
$_SESSION['fgsm_admin'] = true;
json_response(['ok' => true]);
