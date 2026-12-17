'use strict';

// Optimize only article HTML. Leave Markdown, code, math and original assets intact.
const fs = require('fs');
const path = require('path');
const optimizedDir = path.join(hexo.base_dir, 'source', 'img', 'optimized');

const { parseDocument, DomUtils } = require('htmlparser2');

function optimizeArticleImages(html) {
  if (!/<img\b/i.test(html)) return html;
  const document = parseDocument(html, { withStartIndices: true, withEndIndices: true });
  const images = DomUtils.findAll(node => node.name === 'img', document.children);
  // Work backwards so replacing a tag never shifts the next source range.
  for (const node of images.reverse()) {
    const attrs = node.attribs;
    const image = /^\/img\/gitee\/(\d+)\.(?:png|jpe?g)$/i.exec(attrs.src || '');
    if (image && image[1] !== '202409151058647') {
      const name = image[1] + '.webp';
      if (fs.existsSync(path.join(optimizedDir, name))) attrs.src = '/img/optimized/' + name;
    }
    if (!attrs.loading && attrs.fetchpriority !== 'high') attrs.loading = 'lazy';
    if (!attrs.decoding) attrs.decoding = 'async';
    html = html.slice(0, node.startIndex) + DomUtils.getOuterHTML(node, { encodeEntities: 'utf8' })
      + html.slice(node.endIndex + 1);
  }
  return html;
}

// Use complete prose paragraphs so excerpts never split HTML or math expressions.
function automaticExcerpt(html) {
  const paragraphs = [...html.matchAll(/<p(?:\s[^>]*)?>[\s\S]*?<\/p>/gi)]
    .map(match => match[0])
    .filter(paragraph => !/[\x24]|\\\(|\\\[|<\/?(?:img|code|pre|math|svg|script)\b|class=["'][^"']*(?:math|katex|mjx)/i.test(paragraph));
  if (!paragraphs.length) return '';
  const textLength = paragraph => paragraph.replace(/<[^>]*>/g, '').replace(/&(?:#\d+|#x[\da-f]+|\w+);/gi, 'x').trim().length;
  const total = html.replace(/<[^>]*>/g, '').trim().length;
  if (total <= 220) return '';
  const selected = [];
  let length = 0;
  for (const paragraph of paragraphs) {
    const size = textLength(paragraph);
    if (!size) continue;
    if (selected.length && length + size > 220) break;
    selected.push(paragraph);
    length += size;
    if (length >= 140) break;
  }
  // Very long first paragraphs are kept whole to preserve markup and inline math.
  return selected.join('\n');
}

hexo.extend.filter.register('after_post_render', function(data) {
  if (!/^_posts[\\/]/.test(data.source || '') || typeof data.content !== 'string') return;
  data.content = optimizeArticleImages(data.content);
  if (data.excerpt) {
    data.excerpt = optimizeArticleImages(data.excerpt);
    if (!/\sid=["']more["']/.test(data.content)) data.content = '<span id="more"></span>' + data.content;
    return;
  }
  const raw = data.raw || '';
  const frontMatter = /^---\s*\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(raw);
  const hasManualExcerpt = /<!--\s*more\s*-->/i.test(raw)
    || (frontMatter && /^excerpt\s*:/m.test(frontMatter[1]));
  if (!hasManualExcerpt) {
    data.excerpt = automaticExcerpt(data.content);
    // Icarus links its read-more button to this fragment.
    if (data.excerpt) data.content = '<span id="more"></span>' + data.content;
  }
}, 20);
