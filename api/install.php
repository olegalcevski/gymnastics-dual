<?php
require_once __DIR__ . '/_bootstrap.php';
require_auth();
$pdo = db();
$root = dirname(__DIR__);
$schema = file_get_contents($root . '/database/schema.sql');
$pdo->exec($schema);
$types = ['settings','news','events','results','documents','people','gallery','partners','social','pages'];
$imported = [];
foreach ($types as $type) {
  $path = $root . '/content/' . $type . '.json';
  if (!file_exists($path)) continue;
  $data = json_decode(file_get_contents($path), true);
  if ($type === 'settings' && is_array($data)) {
    $stmt = $pdo->prepare('INSERT INTO site_settings (id, data) VALUES (1, ?) ON DUPLICATE KEY UPDATE data = VALUES(data)');
    $stmt->execute([json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT)]);
    $imported[$type] = 1;
  } elseif (is_array($data)) {
    $count = 0;
    foreach ($data as $item) {
      if (!is_array($item)) continue;
      $item = normalize_item($item, $type);
      $stmt = $pdo->prepare('INSERT INTO content_items (id, type, title, slug, status, featured, data) VALUES (?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE title=VALUES(title), slug=VALUES(slug), status=VALUES(status), featured=VALUES(featured), data=VALUES(data)');
      $stmt->execute([$item['id'], $type, item_title($item), $item['slug'] ?? null, $item['status'] ?? 'published', !empty($item['featured']) ? 1 : 0, json_encode($item, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT)]);
      $count++;
    }
    $imported[$type] = $count;
  }
}
json_response(['ok' => true, 'imported' => $imported, 'message' => 'Installer/import completed. Delete or block api/install.php after setup if you want extra safety.']);
