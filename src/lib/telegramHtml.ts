/**
 * Converts Quill-generated HTML into clean, Telegram-compatible HTML.
 *
 * Fixes:
 * - Replaces non-breaking spaces (\u00A0 and &nbsp;) with standard spaces so
 *   Telegram clients do not split or clip words awkwardly across lines.
 * - Separates paragraphs cleanly with \n\n without excessive runaway spacing.
 * - Formats lists cleanly (Quill v1 <ul>/<ol> and Quill v2 <ol><li data-list="bullet">).
 * - Supports blockquotes: <blockquote>...</blockquote>.
 * - Trims inside formatting tags: <b> text </b> ->  <b>text</b>  so formatting does not break words.
 * - Safely escapes HTML entities (&, <, >) in plain text nodes and escapes " in href attributes.
 * - Drops non-http(s)/tg href attributes to prevent unsafe link schemes.
 * - Caps multiple consecutive blank lines at 2.
 */
export function convertQuillHtmlToTelegramHtml(html: string): string {
  if (!html || html === '<p><br></p>' || html === '<p></p>') return '';

  // 1. Immediately replace all non-breaking spaces
  const cleanInput = html
    .replace(/&nbsp;/g, ' ')
    .replace(/\u00A0/g, ' ');

  const parser = new DOMParser();
  const doc = parser.parseFromString(cleanInput, 'text/html');

  function cleanText(str: string): string {
    return str
      .replace(/\u00A0/g, ' ')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function wrapTag(tag: string, content: string): string {
    if (!content || !content.trim()) return content;
    const leadingMatch = content.match(/^(\s+)/);
    const trailingMatch = content.match(/(\s+)$/);
    const leading = leadingMatch ? leadingMatch[1] : '';
    const trailing = trailingMatch ? trailingMatch[1] : '';
    const trimmed = content.trim();
    return `${leading}<${tag}>${trimmed}</${tag}>${trailing}`;
  }

  function processNode(node: Node, listIndex?: number): string {
    if (node.nodeType === 3 /* Node.TEXT_NODE */) {
      return cleanText(node.textContent || '');
    }

    if (node.nodeType !== 1 /* Node.ELEMENT_NODE */) {
      return '';
    }

    const elem = node as HTMLElement;
    const tagName = elem.tagName.toLowerCase();

    // Check for empty paragraphs with just <br>
    if (tagName === 'p') {
      const isOnlyBr =
        elem.childNodes.length === 0 ||
        (elem.childNodes.length === 1 && (elem.childNodes[0] as HTMLElement).tagName?.toLowerCase() === 'br');
      if (isOnlyBr) {
        return '\n';
      }
    }

    let innerContent = '';
    const childNodes = Array.from(elem.childNodes);

    if (tagName === 'ol') {
      let counter = 1;
      for (const child of childNodes) {
        if (child.nodeType === 1 && (child as HTMLElement).tagName.toLowerCase() === 'li') {
          const dataList = (child as HTMLElement).getAttribute('data-list');
          if (dataList === 'bullet') {
            innerContent += processNode(child);
          } else {
            innerContent += processNode(child, counter++);
          }
        } else {
          innerContent += processNode(child);
        }
      }
    } else {
      for (const child of childNodes) {
        innerContent += processNode(child);
      }
    }

    switch (tagName) {
      case 'strong':
      case 'b':
        return wrapTag('b', innerContent);
      case 'em':
      case 'i':
        return wrapTag('i', innerContent);
      case 'u':
      case 'ins':
        return wrapTag('u', innerContent);
      case 's':
      case 'strike':
      case 'del':
        return wrapTag('s', innerContent);
      case 'code':
        return wrapTag('code', innerContent);
      case 'pre':
        return `<pre>${innerContent.trim()}</pre>\n\n`;
      case 'blockquote':
        return `<blockquote>${innerContent.trim()}</blockquote>\n\n`;
      case 'a': {
        const rawHref = (elem.getAttribute('href') || '').trim();
        if (!rawHref || !/^(https?|tg):\/\//i.test(rawHref) || !innerContent.trim()) {
          return innerContent;
        }
        const href = rawHref
          .replace(/&/g, '&amp;')
          .replace(/"/g, '&quot;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        return `<a href="${href}">${innerContent.trim()}</a>`;
      }
      case 'p':
        return innerContent.trim() ? `${innerContent.trim()}\n\n` : '\n';
      case 'br':
        return '\n';
      case 'li': {
        const prefix = listIndex !== undefined ? `${listIndex}. ` : '• ';
        return `${prefix}${innerContent.trim()}\n`;
      }
      case 'ul':
      case 'ol':
        return `${innerContent.trimEnd()}\n\n`;
      case 'h1':
      case 'h2':
      case 'h3':
      case 'h4':
      case 'h5':
      case 'h6':
        return innerContent.trim() ? `<b>${innerContent.trim()}</b>\n\n` : '';
      case 'div':
        return innerContent ? `${innerContent}\n` : '';
      default:
        return innerContent;
    }
  }

  let result = '';
  for (let i = 0; i < doc.body.childNodes.length; i++) {
    result += processNode(doc.body.childNodes[i]);
  }

  return result
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
