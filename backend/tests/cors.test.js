const { test } = require('node:test');
const assert = require('node:assert/strict');
const { isAllowedOrigin } = require('../config/cors');

test('only approved local and configured origins are accepted', () => {
    const env = { ...process.env };
    try {
        process.env.NODE_ENV = 'development';
        process.env.CORS_ALLOWED_ORIGINS = 'https://www.muftmadad.com,https://app.muftmadad.com';
        for (const origin of ['http://localhost:3000', 'http://localhost:5173', 'https://www.muftmadad.com', 'https://app.muftmadad.com']) {
            assert.equal(isAllowedOrigin(origin), true);
        }
        assert.equal(isAllowedOrigin('http://localhost:3001'), false);
        assert.equal(isAllowedOrigin('http://127.0.0.1:3000'), false);
        assert.equal(isAllowedOrigin('https://localhost.example.com'), false);
        assert.equal(isAllowedOrigin('null'), false);
        process.env.NODE_ENV = 'production';
        assert.equal(isAllowedOrigin('http://localhost:3000'), true);
        assert.equal(isAllowedOrigin('https://www.muftmadad.com'), true);
        assert.equal(isAllowedOrigin(undefined), true);
    } finally {
        process.env = env;
    }
});
