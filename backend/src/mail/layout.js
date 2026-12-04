export const MAIL_LAYOUT_ID = 'outgoing';

export const DEFAULT_MAIL_LAYOUT = {
  brand: 'Apartments Thailand',
  logoUrl: 'https://thaipartments.com/media/kubizna-logo.png',
  footer: [
    'info@thaipartments.com',
    'https://thaipartments.com',
    '',
    'KUBIZNA CONSTRUCTION COMPANY LIMITED',
    '171 Moo 13, Ban Non Sung, Phang Khwang, Mueang Sakon Nakhon, Sakon Nakhon 47000',
  ].join('\n'),
};

/** HTML letter: the typed message, then the shared footer with the logo. */
export function composeMailHtml(text, layout) {
  const logo = /^https:\/\//i.test(layout.logoUrl)
    ? `<img src="${escapeAttr(layout.logoUrl)}" width="180" height="167" alt="KUBIZNA Construction Company Limited" style="display:block;border:0;width:180px;height:auto;background:#ffffff;border-radius:12px">`
    : '';
  return `<div style="font-family:Arial,Helvetica,sans-serif;color:#2a201a;font-size:15px;line-height:1.5">${asHtml(text)}<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:28px;border-top:1px solid #e8dccb"><tr><td style="padding:16px 12px 0 0;vertical-align:top">${logo}</td><td style="padding-top:16px;vertical-align:top"><div style="font-weight:700">${escapeHtml(layout.brand)}</div><div style="color:#76695e;font-size:13px;margin-top:4px">${asHtml(layout.footer)}</div></td></tr></table></div>`;
}

export function mailWithFooter(text, layout) {
  return `${text}\n\n${layout.brand}\n${layout.footer}`;
}

function asHtml(value) {
  return escapeHtml(value).replace(/\n/g, '<br>');
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/"/g, '&quot;');
}
