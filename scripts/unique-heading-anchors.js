/* global hexo */
'use strict';

const { parseDocument } = require('htmlparser2');
const decodeAttribute = value => {
    const element = parseDocument('<i data-value="' + value + '"></i>').children[0];
    return element.attribs['data-value'];
};
const escapeAttribute = value => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// Keep the first Markdown block outside the HTML inserted by hexo-toc.
hexo.extend.filter.register('before_post_render', data => {
    data.content = data.content.replace(/^(<!-- toc -->)[ \t]*\r?\n(?=\S)/m, '$1\n\n');
    return data;
}, 5);

// hexo-toc assigns the same ID to repeated headings. Give each occurrence a
// unique ID and keep the corresponding table-of-contents link in sync.
hexo.extend.filter.register('after_post_render', function (data) {
    if (typeof data.content !== 'string') return data;
    const headingPattern = /<h([1-6])\b[^>]*>[\s\S]*?<\/h\1>/gi;
    const reserved = new Set();
    for (const heading of data.content.match(headingPattern) ?? []) {
        const span = heading.match(/<span\s+id="([^"]*)"/i);
        if (span) reserved.add(decodeAttribute(span[1]));
    }
    const used = new Set();
    const targets = new Map();
    data.content = data.content.replace(headingPattern, heading => {
        const span = heading.match(/<span\s+id="([^"]*)"/i);
        if (!span) return heading;
        const original = decodeAttribute(span[1]);
        let id = original;
        if (used.has(id)) {
            let suffix = 1;
            while (reserved.has(original + '-' + suffix) || used.has(original + '-' + suffix)) suffix++;
            id = original + '-' + suffix;
        }
        used.add(id);
        const queue = targets.get(original) ?? [];
        queue.push(id);
        targets.set(original, queue);
        if (id === original) return heading;
        const escaped = escapeAttribute(id);
        return heading
            .replace(span[0], '<span id="' + escaped + '"')
            .replace(/(<a\b[^>]*class="[^"]*\bheader-anchor\b[^"]*"[^>]*href=")[^"]*"/i, '$1#' + escaped + '"')
            .replace(/(<a\b[^>]*href=")[^"]*("[^>]*class="[^"]*\bheader-anchor\b)/i, '$1#' + escaped + '$2');
    });
    data.content = data.content.replace(/<div class="toc">[\s\S]*?<\/div>/gi, toc => {
        const offsets = new Map();
        return toc.replace(/(<a\b[^>]*href=")#([^"]*)(")/gi, (link, before, fragment, after) => {
            let original;
            try { original = decodeURIComponent(decodeAttribute(fragment)); } catch { return link; }
            // markdown-toc sees raw delimiters, while headings use rendered text.
            if (!targets.has(original)) original = original.replace(/~~/g, '').replace(/-{2,}/g, '-');
            const queue = targets.get(original);
            if (!queue) return link;
            const index = offsets.get(original) ?? 0;
            offsets.set(original, index + 1);
            return before + '#' + escapeAttribute(encodeURIComponent(queue[index] ?? original)) + after;
        });
    });
    return data;
}, 100);
