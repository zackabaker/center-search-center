import { dailyIssueLabel, dailyQuote, dailyQuotePath } from './daily-quote';

const escapeHtml = (value: string) => value
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;');

// Email clients commonly strip SVG, scripts, webfonts and external assets.
// Keep the mark self-contained, with the same eight figures as SceneMark.
const mark = [0, 1, 2].map(row => '<tr>' + [0, 1, 2].map(col => {
  const center = row === 1 && col === 1;
  return `<td width="10" height="10" align="center" style="color:${center ? '#b86b22' : '#193f57'};font: ${center ? 10 : 6}px/10px Arial,sans-serif;">&#9679;</td>`;
}).join('') + '</tr>').join('');

// A downloadable HTML proof with no address, subscription form, tracking,
// remote images or sender credentials. Only the framed version uses local links.
export function dailyQuoteEmail(key: string, preview = false) {
  const q = dailyQuote(key);
  const date = dailyIssueLabel(key);
  const subject = 'The daily quote · ' + date;
  const href = escapeHtml((preview ? '' : 'https://center.study') + dailyQuotePath(q));
  const font = 'Georgia, Times New Roman, serif';
  const label = 'font:13px/20px Arial, sans-serif; color:#52524d;';
  const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light"><title>${subject}</title>
<style>
body,table,td,p { -webkit-text-size-adjust:100%; }
@media only screen and (max-width:480px) {
  .sheet { padding:24px 20px 26px !important; }
  .quote { font-size:25px !important; line-height:34px !important; }
  .space { padding:26px 0 18px !important; }
}
</style></head>
<body style="margin:0;padding:0;background:#f7f6f1;color:#191918;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escapeHtml(q.text)} — ${escapeHtml(q.author)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f7f6f1"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;">
<tr><td class="sheet" align="left" style="padding:35px 40px 38px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-bottom:1px solid #193f57;">
<tr><td style="padding:0 0 16px;font:22px/28px ${font};color:#193f57;">Center Study Center</td>
<td width="30" align="right" style="padding-bottom:16px;"><table role="presentation" aria-hidden="true" cellspacing="0" cellpadding="0" border="0">${mark}</table></td></tr></table>
<p style="margin:12px 0 0;${label}"><span style="text-transform:uppercase;letter-spacing:1.2px;color:#193f57;">Daily quote</span> &nbsp;·&nbsp; ${date}</p>
<div class="space" style="padding:36px 0 24px;">
<blockquote class="quote" style="margin:0;padding:0;font:31px/42px ${font};color:#191918;">${escapeHtml(q.text)}</blockquote>
</div>
<p style="margin:0 0 5px;font:18px/25px ${font};color:#191918;">${escapeHtml(q.author)}</p>
<p style="margin:0;font:italic 16px/23px ${font};color:#52524d;">${escapeHtml(q.title)}${q.year ? ' · ' + escapeHtml(q.year) : ''}</p>
<p style="margin:26px 0 0;padding-top:10px;border-top:1px solid #dcd9cd;">
<a href="${href}" target="_top" style="display:inline-block;padding:11px 0;color:#193f57;font:600 15px/22px Arial,sans-serif;text-decoration:underline;">Read in context &#8594;</a></p>
</td></tr></table></td></tr></table></body></html>`;
  return { html, subject };
}
