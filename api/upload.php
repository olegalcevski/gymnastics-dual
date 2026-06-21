<?php
require_once __DIR__ . '/_bootstrap.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') json_response(['error' => 'Method not allowed'], 405);
require_auth();
if (!is_dir(UPLOAD_DIR)) mkdir(UPLOAD_DIR, 0755, true);

if (!empty($_FILES['file'])) {
  $file = $_FILES['file'];
  if ($file['error'] !== UPLOAD_ERR_OK) json_response(['error' => 'Upload failed'], 400);
  if ($file['size'] > 5 * 1024 * 1024) json_response(['error' => 'Max upload is 5MB'], 400);
  $finfo = new finfo(FILEINFO_MIME_TYPE);
  $mime = $finfo->file($file['tmp_name']);
  $allowed = ['image/jpeg','image/png','image/webp','image/gif','application/pdf'];
  if (!in_array($mime, $allowed, true)) json_response(['error' => 'File type not allowed'], 400);
  $name = safe_upload_name($file['name']);
  $target = UPLOAD_DIR . '/' . $name;
  move_uploaded_file($file['tmp_name'], $target);
  json_response(['url' => UPLOAD_URL . '/' . $name, 'path' => $target]);
}

$body = read_json_body();
if (empty($body['dataUrl']) || empty($body['filename'])) json_response(['error' => 'Missing file'], 400);
if (!preg_match('/^data:([^;]+);base64,(.+)$/', $body['dataUrl'], $m)) json_response(['error' => 'Invalid file data'], 400);
$allowed = ['image/jpeg','image/png','image/webp','image/gif','application/pdf'];
if (!in_array($m[1], $allowed, true)) json_response(['error' => 'File type not allowed'], 400);
$bytes = base64_decode($m[2], true);
if ($bytes === false || strlen($bytes) > 5 * 1024 * 1024) json_response(['error' => 'Invalid or too large file'], 400);
$name = safe_upload_name($body['filename']);
file_put_contents(UPLOAD_DIR . '/' . $name, $bytes);
json_response(['url' => UPLOAD_URL . '/' . $name, 'path' => UPLOAD_DIR . '/' . $name]);
