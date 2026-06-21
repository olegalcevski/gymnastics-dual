const { json, requireAuth, safeType, readContent, writeContent, normalizeItem } = require('./_utils');
exports.handler = async (event) => {
  try {
    const type = safeType(event.queryStringParameters?.type || 'news');
    const id = event.queryStringParameters?.id || null;
    if (event.httpMethod === 'GET') return json(200, await readContent(type));
    const auth = requireAuth(event); if (auth) return auth;
    const body = JSON.parse(event.body || '{}');
    if (type === 'settings') {
      if (!['POST','PUT'].includes(event.httpMethod)) return json(405, { error: 'Method not allowed for settings' });
      const item = normalizeItem(body.item || body, type);
      await writeContent(type, item, 'Update site settings');
      return json(200, item);
    }
    const data = await readContent(type);
    const items = Array.isArray(data) ? data : [];
    if (event.httpMethod === 'POST') {
      const item = normalizeItem(body.item || body, type);
      items.unshift(item);
      await writeContent(type, items, `Create ${type}: ${item.title || item.name || item.id}`);
      return json(201, item);
    }
    if (event.httpMethod === 'PUT') {
      const item = normalizeItem(body.item || body, type);
      const targetId = id || item.id;
      const idx = items.findIndex(x => x.id === targetId);
      if (idx === -1) return json(404, { error: 'Item not found' });
      items[idx] = { ...items[idx], ...item, id: targetId, updatedAt: new Date().toISOString() };
      await writeContent(type, items, `Update ${type}: ${targetId}`);
      return json(200, items[idx]);
    }
    if (event.httpMethod === 'DELETE') {
      if (!id) return json(400, { error: 'Missing id' });
      const next = items.filter(x => x.id !== id);
      await writeContent(type, next, `Delete ${type}: ${id}`);
      return json(200, { ok: true });
    }
    return json(405, { error: 'Method not allowed' });
  } catch (e) { return json(500, { error: e.message }); }
};
