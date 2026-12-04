/** Dev servers: pl 4200, en 4201, ru 4202, de 4203, zh 4204. */
const DEFAULT_ORIGINS = [4200, 4201, 4202, 4203, 4204].map((port) => `http://localhost:${port}`);

export function parseOrigins(value) {
  const origins = (value ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return origins.length ? origins : DEFAULT_ORIGINS;
}

export function loadConfig(env = process.env) {
  return {
    port: Number(env.PORT) || 3000,
    allowedOrigins: parseOrigins(env.CORS_ORIGINS),
    mongoUri: env.MONGODB_URI ?? '',
    mongoDbName: env.MONGODB_DB || 'apartamenty',
    admin: {
      password: env.ADMIN_PASSWORD ?? '',
      tokenSecret: env.ADMIN_TOKEN_SECRET ?? '',
    },
    notifications: {
      email: {
        host: env.SMTP_HOST ?? '',
        port: Number(env.SMTP_PORT) || 587,
        user: env.SMTP_USER ?? '',
        pass: env.SMTP_PASS ?? '',
        from: env.SMTP_FROM || env.SMTP_USER || '',
        to: env.NOTIFY_EMAIL ?? '',
      },
      whatsapp: {
        phone: env.CALLMEBOT_PHONE ?? '',
        apiKey: env.CALLMEBOT_APIKEY ?? '',
      },
      adminUrl: env.ADMIN_URL ?? '',
    },
    mail: {
      clientId: env.ZOHO_MAIL_CLIENT_ID ?? '',
      clientSecret: env.ZOHO_MAIL_CLIENT_SECRET ?? '',
      refreshToken: env.ZOHO_MAIL_REFRESH_TOKEN ?? '',
      fromAddress: env.ZOHO_MAIL_FROM || 'info@thaipartments.com',
      fromName: env.ZOHO_MAIL_FROM_NAME || 'Apartments Thailand',
      accountsUrl: env.ZOHO_MAIL_ACCOUNTS_URL || 'https://accounts.zoho.eu',
      apiUrl: env.ZOHO_MAIL_API_URL || 'https://mail.zoho.eu',
    },
  };
}
