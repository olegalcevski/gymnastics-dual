const { json, requireAuth, safeFileName, getGitHubFile, putGitHubFileBase64, env } = require('./_utils');
exports.handler = async (event) => {
  try {
    if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
    const auth = requireAuth(event); if (auth) return auth;
    const body = JSON.parse(event.body || '{}');
    if (!body.dataUrl || !body.filename) return json(400, { error: 'Missing file' });
    const match = String(body.dataUrl).match(/^data:([^;]+);base64,(.+)$/);
    if (!match) return json(400, { error: 'Invalid file data' });
    const allowed = ['image/jpeg','image/png','image/webp','image/gif','application/pdf'];
    if (!allowed.includes(match[1])) return json(400, { error: 'File type not allowed' });
    const bytes = Buffer.from(match[2], 'base64');
    if (bytes.length > 5 * 1024 * 1024) return json(400, { error: 'Max upload is 5MB' });
    const filename = safeFileName(body.filename);
    const path = `assets/uploads/${filename}`;
    const current = await getGitHubFile(path);
    await putGitHubFileBase64(path, match[2], `Upload ${filename}`, current.sha);
    const url = `https://raw.githubusercontent.com/${env('GITHUB_OWNER')}/${env('GITHUB_REPO')}/${env('GITHUB_BRANCH', false) || 'main'}/${path}`;
    return json(200, { url, path });
  } catch (e) { return json(500, { error: e.message }); }
};
