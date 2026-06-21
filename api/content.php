<?php
require_once __DIR__ . '/_bootstrap.php';
$type = safe_type($_GET['type'] ?? 'news');
$method = $_SERVER['REQUEST_METHOD'];
$pdo = db();

if ($method === 'GET') {
  if ($type === 'settings') {
    $row = $pdo->query('SELECT data FROM site_settings WHERE id = 1')->fetch();
    json_response($row ? json_decode($row['data'], true) : new stdClass());
  }
  $stmt = $pdo->prepare('SELECT data FROM content_items WHERE type = ? ORDER BY featured DESC, COALESCE(JSON_UNQUOTE(JSON_EXTRACT(data, "$.date")), created_at) DESC, created_at DESC');
  $stmt->execute([$type]);
  $items = [];
  foreach ($stmt as $row) { $decoded = json_decode($row['data'], true); if (is_array($decoded)) $items[] = $decoded; }
  json_response($items);
}

require_auth();
$body = read_json_body();
$item = normalize_item($body['item'] ?? $body, $type);

if ($type === 'settings') {
  if (!in_array($method, ['POST','PUT'], true)) json_response(['error' => 'Method not allowed for settings'], 405);
  $data = json_encode($item, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
  $stmt = $pdo->prepare('INSERT INTO site_settings (id, data) VALUES (1, ?) ON DUPLICATE KEY UPDATE data = VALUES(data)');
  $stmt->execute([$data]);
  json_response($item);
}

if ($method === 'POST') {
  $data = json_encode($item, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
  $stmt = $pdo->prepare('INSERT INTO content_items (id, type, title, slug, status, featured, data) VALUES (?, ?, ?, ?, ?, ?, ?)');
  $stmt->execute([$item['id'], $type, item_title($item), $item['slug'] ?? null, $item['status'] ?? 'published', !empty($item['featured']) ? 1 : 0, $data]);
  json_response($item, 201);
}

if ($method === 'PUT') {
  $id = $_GET['id'] ?? ($item['id'] ?? null);
  if (!$id) json_response(['error' => 'Missing id'], 400);
  $item['id'] = $id;
  $data = json_encode($item, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
  $stmt = $pdo->prepare('UPDATE content_items SET title = ?, slug = ?, status = ?, featured = ?, data = ? WHERE id = ? AND type = ?');
  $stmt->execute([item_title($item), $item['slug'] ?? null, $item['status'] ?? 'published', !empty($item['featured']) ? 1 : 0, $data, $id, $type]);
  if ($stmt->rowCount() === 0) json_response(['error' => 'Item not found'], 404);
  json_response($item);
}

if ($method === 'DELETE') {
  $id = $_GET['id'] ?? null;
  if (!$id) json_response(['error' => 'Missing id'], 400);
  $stmt = $pdo->prepare('DELETE FROM content_items WHERE id = ? AND type = ?');
  $stmt->execute([$id, $type]);
  json_response(['ok' => true]);
}

json_response(['error' => 'Method not allowed'], 405);
