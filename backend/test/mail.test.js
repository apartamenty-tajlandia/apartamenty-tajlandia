import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { sanitizeMailHtml } from '../src/mail/html.js';
import { createMailbox } from '../src/mail/mailbox.js';
import { createMailRepository } from '../src/mail/repository.js';
import { ADMIN_PASSWORD, startTestServer } from './helpers.js';

describe('mail archive', () => {
  let api;

  before(async () => {
    api = await startTestServer();
  });

  after(() => api.stop());

  it('strips scripts from a stored copy', () => {
    const html = sanitizeMailHtml('<p>Cześć</p><script>alert(1)</script><a href="javascript:alert(1)">x</a>');
    assert.match(html, /<p>Cześć<\/p>/);
    assert.doesNotMatch(html, /script|javascript/i);
  });

  it('keeps one copy per Zoho message and stores mail sent from the panel', async () => {
    const repository = createMailRepository(api.db);
    const zoho = fakeZoho();
    const mailbox = createMailbox({ zoho, repository });

    const first = await mailbox.sync();
    assert.equal(first.imported, 1);
    assert.equal(first.bodies, 1);
    await mailbox.sync();

    const list = await mailbox.list({ folderType: 'Inbox', page: 1, limit: 20 });
    assert.equal(list.total, 1);
    const stored = await mailbox.get(list.items[0].id);
    assert.equal(stored.subject, 'Cześć');
    assert.match(stored.text, /Dzień dobry/);
    assert.doesNotMatch(stored.html, /script/);

    await mailbox.send({ to: 'klient@example.com', cc: '', subject: 'Oferta', text: 'Wysyłam ofertę.' });
    const sent = await mailbox.list({ folderType: 'Sent', page: 1, limit: 20 });
    assert.equal(sent.total, 1);
    assert.equal(sent.items[0].to, 'klient@example.com');
    assert.equal(await api.db.collection('mail_messages').countDocuments({}), 2);
  });

  it('stores a template file and attaches that copy when sending', async () => {
    const login = await api.request('/api/admin/login', {
      method: 'POST',
      body: { password: ADMIN_PASSWORD },
    });
    const { token } = await login.json();
    const pdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n');
    const created = await api.request(
      '/api/admin/mail/templates?name=Oferta&fileName=oferta.pdf',
      { method: 'POST', raw: pdf, contentType: 'application/pdf', token },
    );
    assert.equal(created.status, 201);
    const template = await created.json();
    const listed = await api.request('/api/admin/mail/templates', { token });
    const templates = await listed.json();
    assert.equal(templates.length, 1);
    assert.equal(templates[0].name, 'Oferta');
    assert.equal(templates[0].data, undefined);

    const repository = createMailRepository(api.db);
    const zoho = fakeZoho();
    const mailbox = createMailbox({ zoho, repository });
    await mailbox.send({
      to: 'klient@example.com',
      cc: '',
      subject: 'Oferta',
      text: 'W załączniku.',
      templateIds: [template.id],
    });
    assert.equal(zoho.uploads.length, 1);
    assert.equal(zoho.uploads[0].fileName, 'oferta.pdf');
    assert.equal(zoho.sent[0].attachments[0].attachmentName, 'oferta.pdf');
    const sent = await mailbox.list({ folderType: 'Sent', page: 1, limit: 20 });
    const copy = sent.items.find((item) => item.subject === 'Oferta' && item.hasAttachment);
    assert.ok(copy);

    const rejected = await api.request('/api/admin/mail/templates?name=Zle&fileName=zle.txt', {
      method: 'POST',
      raw: Buffer.from('to nie jest pdf'),
      contentType: 'text/plain',
      token,
    });
    assert.equal(rejected.status, 400);
  });

  it('locks the archive behind the admin login and reports a missing mailbox', async () => {
    assert.equal((await api.request('/api/admin/mail/messages')).status, 401);
    const login = await api.request('/api/admin/login', {
      method: 'POST',
      body: { password: ADMIN_PASSWORD },
    });
    const { token } = await login.json();
    const sync = await api.request('/api/admin/mail/sync', { method: 'POST', token });
    assert.equal(sync.status, 503);
    assert.equal((await sync.json()).error, 'mail_disabled');
    assert.equal((await api.request('/api/admin/mail/messages', { token })).status, 200);
  });
});

function fakeZoho() {
  return {
    enabled: true,
    fromAddress: 'info@thaipartments.com',
    uploads: [],
    sent: [],
    async uploadAttachment(fileName, bytes) {
      this.uploads.push({ fileName, size: bytes.length });
      return { storeName: 'store', attachmentPath: '/file', attachmentName: fileName };
    },
    async send(message) {
      this.sent.push(message);
      return { zohoMessageId: `sent-${this.sent.length}` };
    },
    async mailboxId() {
      return 'acc';
    },
    async folders() {
      return [{ folderId: 'in', folderName: 'Inbox', folderType: 'Inbox' }];
    },
    async list(_account, _folder, start) {
      if (start > 1) return [];
      return [
        {
          zohoMessageId: 'm1',
          zohoFolderId: 'in',
          from: 'klient@example.com',
          to: 'info@thaipartments.com',
          cc: '',
          subject: 'Cześć',
          snippet: 'Dzień dobry',
          unread: true,
          hasAttachment: false,
          occurredAt: new Date('2026-12-04T09:00:00Z'),
        },
      ];
    },
    async content() {
      return { html: '<p>Dzień dobry</p><script>x</script>' };
    },
  };
}
