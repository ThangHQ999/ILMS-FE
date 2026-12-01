import { normalizeQuestion } from './site-faq';

const LINK = '(?:link|url|duong dan)';
const PAGE = '(?:lop|mon|chuong|bai|khai niem|trang|class|course|chapter|lesson|concept|page)';
/** "link bài …", "link tới lớp …". */
const LINK_TO_PAGE = new RegExp(`\\b${LINK} (?:(?:toi|den|cua|vao|to|for|of) )?(?:the )?${PAGE}`);
/** "cho mình link", "gửi em cái link", "give me the link". */
const ASKS_FOR_LINK = new RegExp(`\\b(?:cho|gui|dua|xin|can|lay|give|send|share)(?: (?:minh|em|toi|t|me|us|cai|the|a)){0,2} ${LINK}\\b`);
/** "What is a data link" is about the subject, not about this website. */
const DEFINITION = /\b(?:la gi|what is|what are)\b/;

/** Whether a tutor message plainly asks for a page of this website rather than for teaching. */
export function isLinkRequest(message: string): boolean {
  const text = normalizeQuestion(message);
  if (text.split(' ').length > 20 || DEFINITION.test(text)) return false;
  return LINK_TO_PAGE.test(text) || ASKS_FOR_LINK.test(text);
}
