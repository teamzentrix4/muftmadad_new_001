const developmentOrigins = new Set([
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3002',
    'http://localhost:3003',
    'http://localhost:5173',
]);

const productionOrigins = new Set(['https://muftmadad-new-001-6eyg.vercel.app']);

function configuredOrigins() {
    // FRONTEND_URL remains supported so existing deployments keep working.
    return (process.env.CORS_ALLOWED_ORIGINS || process.env.FRONTEND_URL || '')
        .split(',')
        .map(value => value.trim().replace(/\/$/, ''))
        .filter(Boolean);
}

function isAllowedOrigin(origin) {
    // Requests without Origin are non-browser requests (health checks, server-to-server).
    if (!origin) return true;
    const allowDevelopment = process.env.NODE_ENV !== 'production' || process.env.CORS_ALLOW_DEV_ORIGINS === 'true';
    return (allowDevelopment && developmentOrigins.has(origin)) || productionOrigins.has(origin) || configuredOrigins().includes(origin);
}

const corsOptions = {
    origin(origin, callback) {
        if (isAllowedOrigin(origin)) return callback(null, true);
        return callback(Object.assign(new Error('Origin is not allowed by CORS'), { status: 403 }));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    credentials: true,
    optionsSuccessStatus: 204,
};

module.exports = { corsOptions, isAllowedOrigin };
