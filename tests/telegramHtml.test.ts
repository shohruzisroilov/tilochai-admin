import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { convertQuillHtmlToTelegramHtml } from '../src/lib/telegramHtml.js';

interface MockNode {
  nodeType: number;
  textContent?: string;
  tagName?: string;
  childNodes: MockNode[];
  getAttribute(name: string): string | null;
}

function decodeEntities(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&');
}

function parseAttributes(attrStr: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z0-9-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m: RegExpExecArray | null;
  while ((m = attrRegex.exec(attrStr)) !== null) {
    attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? '';
  }
  return attrs;
}

function createElementNode(tagName: string, attrs: Record<string, string> = {}): MockNode {
  return {
    nodeType: 1,
    tagName: tagName.toUpperCase(),
    childNodes: [],
    getAttribute(name: string) {
      return attrs[name.toLowerCase()] ?? null;
    },
  };
}

function parseHtmlToBody(html: string): MockNode {
  const body = createElementNode('body');
  const stack: MockNode[] = [body];
  const tokenRegex = /(<\/?[a-zA-Z0-9]+(?:\s+[^>]*)?>)|([^<]+)/g;
  const voidTags = new Set(['br', 'img', 'hr', 'input']);
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(html)) !== null) {
    const [, tagToken, textToken] = match;
    const current = stack[stack.length - 1];

    if (textToken !== undefined) {
      current.childNodes.push({
        nodeType: 3,
        textContent: decodeEntities(textToken),
        childNodes: [],
        getAttribute: () => null,
      });
      continue;
    }

    if (tagToken.startsWith('</')) {
      const closeTag = tagToken.slice(2, -1).trim().toLowerCase();
      for (let i = stack.length - 1; i >= 1; i--) {
        if (stack[i].tagName?.toLowerCase() === closeTag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }

    const openMatch = tagToken.match(/^<([a-zA-Z0-9]+)([\s\S]*?)(\/?)>$/);
    if (!openMatch) continue;
    const tag = openMatch[1].toLowerCase();
    const attrs = parseAttributes(openMatch[2] || '');
    const selfClosing = Boolean(openMatch[3]) || voidTags.has(tag);
    const el = createElementNode(tag, attrs);
    current.childNodes.push(el);
    if (!selfClosing) {
      stack.push(el);
    }
  }

  return body;
}

describe('convertQuillHtmlToTelegramHtml', () => {
  const originalDOMParser = globalThis.DOMParser;

  beforeEach(() => {
    (globalThis as any).DOMParser = class {
      parseFromString(html: string) {
        return { body: parseHtmlToBody(html) };
      }
    };
  });

  afterEach(() => {
    if (originalDOMParser === undefined) {
      delete (globalThis as any).DOMParser;
    } else {
      globalThis.DOMParser = originalDOMParser;
    }
  });

  it('returns empty string for empty Quill placeholders', () => {
    assert.equal(convertQuillHtmlToTelegramHtml(''), '');
    assert.equal(convertQuillHtmlToTelegramHtml('<p><br></p>'), '');
    assert.equal(convertQuillHtmlToTelegramHtml('<p></p>'), '');
  });

  it('replaces non-breaking spaces and separates paragraphs cleanly', () => {
    const html = '<p>Salom&nbsp;dunyo</p><p>Ikkinchi\u00A0xat</p>';
    assert.equal(convertQuillHtmlToTelegramHtml(html), 'Salom dunyo\n\nIkkinchi xat');
  });

  it('moves outer spaces outside formatting tags', () => {
    const html = '<p>Salom<strong> dunyo </strong>va<em> do\'st </em>!</p>';
    assert.equal(
      convertQuillHtmlToTelegramHtml(html),
      "Salom <b>dunyo</b> va <i>do'st</i> !"
    );
  });

  it('escapes HTML entities and allows only http/https/tg links', () => {
    const html =
      '<p>1 &lt; 2 &amp; 3 &gt; 0</p>' +
      '<p><a href="https://t.me/tiloch?a=1&b=2">Kanal</a> va ' +
      '<a href="javascript:alert(1)">Xavfli</a></p>';
    assert.equal(
      convertQuillHtmlToTelegramHtml(html),
      '1 &lt; 2 &amp; 3 &gt; 0\n\n<a href="https://t.me/tiloch?a=1&amp;b=2">Kanal</a> va Xavfli'
    );
  });

  it('supports Quill v1 ordered lists and Quill v2 bullet lists inside ol', () => {
    const ordered = '<ol><li>Bir</li><li>Ikki</li></ol>';
    assert.equal(convertQuillHtmlToTelegramHtml(ordered), '1. Bir\n2. Ikki');

    const bullets = '<ol><li data-list="bullet">Olma</li><li data-list="bullet">Anor</li></ol>';
    assert.equal(convertQuillHtmlToTelegramHtml(bullets), '• Olma\n• Anor');
  });

  it('supports blockquote, pre, and caps blank lines at two newlines', () => {
    const html = '<blockquote>Muhim xabar</blockquote><p><br></p><p><br></p><pre>code()</pre>';
    assert.equal(
      convertQuillHtmlToTelegramHtml(html),
      '<blockquote>Muhim xabar</blockquote>\n\n<pre>code()</pre>'
    );
  });
});
