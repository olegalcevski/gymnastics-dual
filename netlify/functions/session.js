const { json, isAuthenticated } = require('./_utils');
exports.handler = async (event) => json(200, { authenticated: isAuthenticated(event) });
