import { cleanMailAddress } from './html.js';

const TOKEN_SKEW_MS = 60_000;
const REQUEST_TIMEOUT_MS = 20_000;
const UPLOAD_TIMEOUT_MS = 60_000;

export class MailError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

/**
 * Zoho Mail REST client for one mailbox. The refresh token stays on the server.
 * EU accounts use accounts.zoho.eu and mail.zoho.eu.
 */
export function createZohoMail(config, { fetchImpl = fetch, now = () => Date.now() } = {}) {
  const enabled = Boolean(config.clientId && config.clientSecret && config.refreshToken);
  let accessToken = '';
  let accessTokenUntil = 0;
  let accountId = '';

  async function token() {
    if (accessToken && now() < accessTokenUntil) return accessToken;
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: config.refreshToken,
    });
    const payload = await request(
      `${config.accountsUrl}/oauth/v2/token`,
      { method: 'POST', body },
      fetchImpl,
    );
    if (!payload.access_token) throw new MailError('mail_unavailable');
    accessToken = payload.access_token;
    accessTokenUntil = now() + (Number(payload.expires_in) || 3600) * 1000 - TOKEN_SKEW_MS;
    return accessToken;
  }

  async function api(path, { method = 'GET', json, body } = {}) {
    const payload = await request(
      `${config.apiUrl}/api${path}`,
      {
        method,
        headers: {
          Authorization: `Zoho-oauthtoken ${await token()}`,
          ...((json || body) && { 'Content-Type': 'application/json' }),
        },
        body: body ?? (json ? JSON.stringify(json) : undefined),
      },
      fetchImpl,
    );
    const code = payload?.status?.code;
    if (code && Number(code) >= 400) throw new MailError('mail_unavailable');
    return payload?.data;
  }

  return {
    enabled,
    fromAddress: config.fromAddress,

    async mailboxId() {
      if (accountId) return accountId;
      const accounts = asList(await api('/accounts'));
      const wanted = config.fromAddress.toLowerCase();
      const match =
        accounts.find((account) => addressesOf(account).includes(wanted)) ?? accounts[0];
      if (!match?.accountId) throw new MailError('mail_unavailable');
      accountId = String(match.accountId);
      return accountId;
    },

    async folders(id) {
      return asList(await api(`/accounts/${id}/folders`)).map(normalizeFolder);
    },

    async list(id, folderId, start, limit) {
      const query = new URLSearchParams({
        folderId: String(folderId),
        start: String(start),
        limit: String(limit),
      });
      return asList(await api(`/accounts/${id}/messages/view?${query}`)).map(normalizeHeader);
    },

    async content(id, folderId, messageId) {
      const data = await api(
        `/accounts/${id}/folders/${folderId}/messages/${messageId}/content`,
      );
      const html = typeof data === 'string' ? data : (data?.content ?? '');
      return { html: String(html).slice(0, 200_000) };
    },

    async uploadAttachment(fileName, bytes) {
      const id = await this.mailboxId();
      const query = new URLSearchParams({ fileName });
      const payload = await request(
        `${config.apiUrl}/api/accounts/${id}/messages/attachments?${query}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Zoho-oauthtoken ${await token()}`,
            'Content-Type': 'application/octet-stream',
          },
          body: bytes,
          signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
        },
        fetchImpl,
      );
      const uploaded = payload?.data;
      if (!uploaded?.storeName || !uploaded?.attachmentPath) throw new MailError('mail_unavailable');
      return {
        storeName: String(uploaded.storeName),
        attachmentPath: String(uploaded.attachmentPath),
        attachmentName: String(uploaded.attachmentName || fileName),
      };
    },

    async send({ to, cc, subject, text, html, attachments = [] }) {
      const id = await this.mailboxId();
      const data = await api(`/accounts/${id}/messages`, {
        method: 'POST',
        json: messageBody({ from: displayFrom(config), to, cc, subject, text, html, attachments }),
      });
      return { zohoMessageId: data?.messageId ? String(data.messageId) : '' };
    },

    async archive(messageId) {
      const id = await this.mailboxId();
      await api(`/accounts/${id}/updatemessage`, {
        method: 'PUT',
        body: messageCommand('archiveMails', messageId),
      });
    },

    async flag(messageId, flagid) {
      if (flagid !== 'important' && flagid !== 'flag_not_set') throw new MailError('mail_unavailable');
      const id = await this.mailboxId();
      await api(`/accounts/${id}/updatemessage`, {
        method: 'PUT',
        body: messageCommand('setFlag', messageId, `,"flagid":${JSON.stringify(flagid)}`),
      });
    },

    /** Moves the message to Trash. expunge stays false, so Zoho does not delete it. */
    async trash(folderId, messageId) {
      const id = await this.mailboxId();
      await api(
        `/accounts/${id}/folders/${digits(folderId)}/messages/${digits(messageId)}?expunge=false`,
        { method: 'DELETE' },
      );
    },

    async reply({ zohoMessageId, to, subject, text, html, attachments = [] }) {
      const id = await this.mailboxId();
      const data = await api(`/accounts/${id}/messages/${zohoMessageId}`, {
        method: 'POST',
        json: {
          ...messageBody({ from: displayFrom(config), to, cc: '', subject, text, html, attachments }),
          action: 'reply',
        },
      });
      return { zohoMessageId: data?.messageId ? String(data.messageId) : '' };
    },
  };
}

/** Zoho shows the mailbox name unless the address carries a display name. */
function displayFrom(config) {
  const name = String(config.fromName ?? '').replace(/[<>"]/g, '').trim();
  return name ? `${name}<${config.fromAddress}>` : config.fromAddress;
}

function messageBody({ from, to, cc, subject, text, html, attachments }) {
  return {
    fromAddress: from,
    toAddress: to,
    ...(cc && { ccAddress: cc }),
    subject,
    content: html || text,
    mailFormat: html ? 'html' : 'plaintext',
    ...(attachments.length && { attachments }),
  };
}

async function request(url, options, fetchImpl) {
  let response;
  try {
    response = await fetchImpl(url, {
      ...options,
      signal: options.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new MailError('mail_unavailable');
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new MailError('mail_unavailable');
  return payload;
}

function asList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.messages)) return data.messages;
  return [];
}

function addressesOf(account) {
  return [account.mailboxAddress, account.primaryEmailAddress, account.incomingUserName, account.accountName]
    .filter(Boolean)
    .map((value) => String(value).toLowerCase());
}

function normalizeFolder(folder) {
  return {
    folderId: String(folder.folderId),
    folderName: String(folder.folderName || folder.folderType || 'Folder'),
    folderType: String(folder.folderType || folder.folderName || 'Folder'),
  };
}

function normalizeHeader(message) {
  return {
    zohoMessageId: String(message.messageId),
    zohoFolderId: message.folderId ? String(message.folderId) : '',
    from: cleanMailAddress(message.fromAddress || message.sender || ''),
    to: cleanMailAddress(message.toAddress || ''),
    cc: cleanMailAddress(message.ccAddress || ''),
    subject: String(message.subject || ''),
    snippet: String(message.summary || message.snippet || '').slice(0, 180),
    unread: message.status === 0 || message.status === '0',
    hasAttachment: Boolean(message.hasAttachment),
    occurredAt: toDate(message.receivedTime || message.sentDateInGMT || message.sentTime),
  };
}

/** Zoho ids are 64-bit. A JSON number would round them, so the id stays digits. */
function messageCommand(mode, messageId, extra = '') {
  return `{"mode":${JSON.stringify(mode)},"messageId":[${digits(messageId)}]${extra}}`;
}

function digits(value) {
  const text = String(value ?? '');
  if (!/^[0-9]+$/.test(text)) throw new MailError('mail_not_synced');
  return text;
}

function toDate(value) {
  const millis = Number(value);
  const date = Number.isFinite(millis) && millis > 0 ? new Date(millis) : new Date(value);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}
