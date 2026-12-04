import nodemailer from 'nodemailer';

const WHATSAPP_TIMEOUT_MS = 10_000;

/**
 * Sends a short alert about every new inquiry. Channels without configuration are skipped;
 * delivery failures are logged and never fail the inquiry request itself.
 */
export function createNotifier({ email, whatsapp, adminUrl }, { logger = console } = {}) {
  const channels = [];

  if (email.host && email.to) {
    const transport = nodemailer.createTransport({
      host: email.host,
      port: email.port,
      secure: email.port === 465,
      auth: email.user ? { user: email.user, pass: email.pass } : undefined,
    });
    channels.push({
      name: 'email',
      send: (inquiry) =>
        transport.sendMail({
          from: email.from,
          to: email.to,
          replyTo: inquiry.email,
          subject: subjectFor(inquiry),
          text: describe(inquiry, adminUrl),
        }),
    });
  }

  if (whatsapp.phone && whatsapp.apiKey) {
    channels.push({
      name: 'whatsapp',
      send: async (inquiry) => {
        const url = new URL('https://api.callmebot.com/whatsapp.php');
        url.search = new URLSearchParams({
          phone: whatsapp.phone,
          apikey: whatsapp.apiKey,
          text: `${subjectFor(inquiry)}\n${describe(inquiry, adminUrl)}`,
        }).toString();
        const res = await fetch(url, { signal: AbortSignal.timeout(WHATSAPP_TIMEOUT_MS) });
        if (!res.ok) throw new Error(`CallMeBot HTTP ${res.status}`);
      },
    });
  }

  return {
    channels: channels.map((channel) => channel.name),
    notifyInquiry(inquiry) {
      return Promise.allSettled(
        channels.map((channel) =>
          channel.send(inquiry).catch((err) => {
            logger.error(`[powiadomienie:${channel.name}] nie wysłano`, err.message);
            throw err;
          }),
        ),
      );
    },
  };
}

const BEDROOM_LABELS = {
  any: 'dowolny',
  1: '1 bedroom',
  2: '2 bedroom',
  3: '3 bedroom',
  4: '4 bedroom',
  penthouse: 'Penthouse',
};

const INTEREST_LABELS = {
  info: 'prośba o informacje',
  viewing: 'oglądanie na miejscu',
  'video-call': 'prezentacja online (wideo)',
};

function subjectFor(inquiry) {
  return inquiry.type === 'offer'
    ? `Nowe zapytanie o ofertę: ${inquiry.apartmentSlug}`
    : 'Nowa wiadomość z formularza kontaktowego';
}

function describe(inquiry, adminUrl) {
  const lines = [
    `Od: ${inquiry.name} <${inquiry.email}>`,
    inquiry.phone && `Telefon: ${inquiry.phone}`,
    inquiry.country && `Kraj: ${inquiry.country}`,
    `Język strony: ${inquiry.locale}`,
    inquiry.type === 'offer' && `Interesuje go: ${INTEREST_LABELS[inquiry.interest]}`,
    inquiry.bedrooms && `Rodzaj apartamentu: ${BEDROOM_LABELS[inquiry.bedrooms]}`,
    inquiry.priceLimit && `Limit ceny: ${inquiry.priceLimit} USD`,
    inquiry.preferredDate && `Preferowany termin: ${inquiry.preferredDate}`,
    inquiry.message && `\n${inquiry.message}`,
    adminUrl && `\nPanel: ${adminUrl}`,
  ];
  return lines.filter(Boolean).join('\n');
}
