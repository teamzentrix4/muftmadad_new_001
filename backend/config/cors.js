const developmentOrigins = new Set([
    'http://localhost:3000',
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
    return developmentOrigins.has(origin) || productionOrigins.has(origin) || configuredOrigins().includes(origin);
}

const corsOptions = {
    origin(origin, callback) {
        if (isAllowedOrigin(origin)) return callback(null, true);
        return callback(new Error('Origin is not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    credentials: true,
    optionsSuccessStatus: 204,
};

module.exports = { corsOptions, isAllowedOrigin };
