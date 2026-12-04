import { htmlToText, sanitizeMailHtml, snippetFrom } from './html.js';
import { composeMailHtml, mailWithFooter } from './layout.js';
import { MailError } from './zoho-mail.js';

const PAGE_SIZE = 50;
const FOLDERS_PER_SYNC = 4;
const BODIES_PER_SYNC = 8;

/**
 * Pulls mail from Zoho into `mail_messages` and sends through the same mailbox.
 * One sync refreshes the inbox plus the folders waiting longest, and stores a
 * bounded number of bodies, so a single click stays under Zoho's rate limit.
 */
export function createMailbox({ zoho, repository }) {
  return {
    enabled: zoho.enabled,
    fromAddress: zoho.fromAddress,

    async sync() {
      assertEnabled(zoho);
      const accountId = await zoho.mailboxId();
      const remote = await zoho.folders(accountId);
      const stored = await repository.saveFolders(remote);
      const batch = pickFolders(stored);
      let imported = 0;
      for (const folder of batch) {
        imported += await pullFolder(zoho, repository, accountId, folder);
      }
      const pending = await repository.pendingBodies(BODIES_PER_SYNC);
      let bodies = 0;
      for (const doc of pending) {
        try {
          const content = await zoho.content(accountId, doc.zohoFolderId, doc.zohoMessageId);
          await repository.saveBody(doc.zohoMessageId, bodyFields(content.html, ''));
          bodies += 1;
        } catch (err) {
          if (!(err instanceof MailError)) throw err;
        }
      }
      return { imported, bodies, folders: remote.length };
    },

    listFolders: () => repository.listFolders(),
    list: (query) => repository.list(query),

    async place(id, action) {
      const stored = await repository.getStored(id);
      if (!stored) return null;
      if (stored.direction !== 'in') throw new MailError('mail_not_incoming');
      if (action === 'trash' && stored.folderType === 'Trash') return repository.get(id);
      if (action === 'archive' && stored.folderType === 'Archive') return repository.get(id);
      assertEnabled(zoho);
      if (!stored.zohoMessageId || !stored.zohoFolderId) throw new MailError('mail_not_synced');

      if (action === 'trash') {
        await zoho.trash(stored.zohoFolderId, stored.zohoMessageId);
        await repository.placeMessage(id, await destinationFolder(zoho, repository, 'Trash'));
      } else if (action === 'archive') {
        await zoho.archive(stored.zohoMessageId);
        await repository.placeMessage(id, await destinationFolder(zoho, repository, 'Archive'));
      } else {
        const important = action === 'important';
        await zoho.flag(stored.zohoMessageId, important ? 'important' : 'flag_not_set');
        await repository.placeMessage(id, { important });
      }
      return repository.get(id);
    },

    async get(id) {
      const message = await repository.get(id);
      if (!message || message.bodyStored || !zoho.enabled) return message;
      const stored = await repository.getStored(id);
      if (!stored?.zohoMessageId || !stored.zohoFolderId) return message;
      try {
        const accountId = await zoho.mailboxId();
        const content = await zoho.content(accountId, stored.zohoFolderId, stored.zohoMessageId);
        await repository.saveBody(stored.zohoMessageId, bodyFields(content.html, ''));
      } catch (err) {
        if (!(err instanceof MailError)) throw err;
        return message;
      }
      return repository.get(id);
    },

    layout: () => repository.layout(),
    saveLayout: (input) => repository.saveLayout(input),
    listTemplates: () => repository.listTemplates(),

    async saveTemplate(input) {
      const saved = await repository.saveTemplate(input);
      if (saved?.error) throw new MailError(saved.error);
      return saved;
    },

    async removeTemplate(id) {
      return repository.removeTemplate(id);
    },

    async send({ to, cc, subject, text, templateIds = [] }) {
      assertEnabled(zoho);
      const layout = await repository.layout();
      const attachments = await attachmentsFor(zoho, repository, templateIds);
      const sent = await zoho.send({
        to,
        cc,
        subject,
        text,
        html: composeMailHtml(text, layout),
        attachments,
      });
      await repository.insertCopy(
        outgoingCopy({
          from: zoho.fromAddress,
          to,
          cc,
          subject,
          text: mailWithFooter(text, layout),
          zohoMessageId: sent.zohoMessageId,
          attachmentNames: attachments.map((file) => file.attachmentName),
        }),
      );
      return { ok: true };
    },

    async reply(id, { text, templateIds = [] }) {
      assertEnabled(zoho);
      const stored = await repository.getStored(id);
      if (!stored) return null;
      if (!stored.zohoMessageId) throw new MailError('mail_not_synced');
      const to = replyAddress(stored);
      const subject = replySubject(stored.subject);
      const layout = await repository.layout();
      const attachments = await attachmentsFor(zoho, repository, templateIds);
      const sent = await zoho.reply({
        zohoMessageId: stored.zohoMessageId,
        to,
        subject,
        text,
        html: composeMailHtml(text, layout),
        attachments,
      });
      await repository.insertCopy(
        outgoingCopy({
          from: zoho.fromAddress,
          to,
          cc: '',
          subject,
          text: mailWithFooter(text, layout),
          zohoMessageId: sent.zohoMessageId,
          attachmentNames: attachments.map((file) => file.attachmentName),
        }),
      );
      return { ok: true };
    },
  };
}

async function pullFolder(zoho, repository, accountId, folder) {
  const fresh = await zoho.list(accountId, folder.folderId, 1, PAGE_SIZE);
  const known = await repository.knownIds(fresh.map((message) => message.zohoMessageId));
  const unseen = fresh.filter((message) => !known.has(message.zohoMessageId));
  await repository.upsertHeaders(unseen, folder);

  let backfillStart = folder.backfillStart ?? 51;
  let backfillDone = folder.backfillDone ?? false;
  if (!backfillDone) {
    const older = await zoho.list(accountId, folder.folderId, backfillStart, PAGE_SIZE);
    await repository.upsertHeaders(older, folder);
    backfillDone = older.length < PAGE_SIZE;
    backfillStart += PAGE_SIZE;
  }
  await repository.touchFolder(folder.folderId, { backfillStart, backfillDone });
  return unseen.length;
}

function pickFolders(folders) {
  const inbox = folders.find((folder) => folder.folderType === 'Inbox');
  const waiting = [...folders].sort((a, b) => timeOf(a.syncedAt) - timeOf(b.syncedAt));
  const picked = [];
  for (const folder of [inbox, ...waiting]) {
    if (!folder || picked.some((item) => item.folderId === folder.folderId)) continue;
    picked.push(folder);
    if (picked.length >= FOLDERS_PER_SYNC) break;
  }
  return picked;
}

async function attachmentsFor(zoho, repository, templateIds) {
  const ids = [...new Set(templateIds)];
  if (!ids.length) return [];
  const files = await repository.templateFiles(ids);
  if (files.length !== ids.length) throw new MailError('mail_template_missing');
  const uploaded = [];
  for (const file of files) {
    uploaded.push(await zoho.uploadAttachment(file.fileName, file.data));
  }
  return uploaded;
}

function outgoingCopy({ from, to, cc, subject, text, zohoMessageId, attachmentNames = [] }) {
  const body = bodyFields('', text);
  return {
    ...(zohoMessageId && { zohoMessageId }),
    zohoFolderId: '',
    folderType: 'Sent',
    folderName: 'Sent',
    direction: 'out',
    from,
    to,
    cc: cc ?? '',
    subject,
    ...body,
    unread: false,
    hasAttachment: attachmentNames.length > 0,
    attachmentNames,
    occurredAt: new Date(),
  };
}

function bodyFields(html, text) {
  const safeHtml = sanitizeMailHtml(html);
  const plain = text || htmlToText(safeHtml);
  return { text: plain, html: safeHtml, snippet: snippetFrom(plain) };
}

export function replyAddress(message) {
  const source = message.direction === 'out' ? message.to : message.from;
  const wrapped = /<([^<>]+)>/.exec(source);
  return (wrapped?.[1] || source || '').trim();
}

export function replySubject(subject) {
  const value = subject?.trim() || '';
  return /^re:/i.test(value) ? value : `Re: ${value}`.trim();
}

async function destinationFolder(zoho, repository, folderType) {
  try {
    const remote = await zoho.folders(await zoho.mailboxId());
    await repository.saveFolders(remote);
    const folder = remote.find((item) => item.folderType === folderType);
    return {
      folderType,
      folderName: folder?.folderName || folderType,
      ...(folder?.folderId && { zohoFolderId: folder.folderId }),
    };
  } catch (err) {
    if (!(err instanceof MailError)) throw err;
    return { folderType, folderName: folderType };
  }
}

function assertEnabled(zoho) {
  if (!zoho.enabled) throw new MailError('mail_disabled');
}

function timeOf(value) {
  const time = new Date(value ?? 0).getTime();
  return Number.isFinite(time) ? time : 0;
}
