const { json, env, createSessionCookie } = require('./_utils');
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  try {
    const body = JSON.parse(event.body || '{}');
    const expected = env('ADMIN_PASSWORD');
    if (!body.password || body.password !== expected) return json(401, { error: 'Wrong password' });
    return json(200, { ok: true }, { 'Set-Cookie': createSessionCookie() });
  } catch (e) { return json(500, { error: e.message }); }
};
