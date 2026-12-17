'use strict';

const { readdirSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { parseDocument, DomUtils } = require('htmlparser2');

const publicDir = path.resolve(__dirname, '../public');
const files = readdirSync(publicDir, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => path.relative(publicDir, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'));
const outputs = new Set(files);
const documents = new Map();
const ids = new Map();
for (const file of files.filter(file => file.endsWith('.html'))) {
    const document = parseDocument(readFileSync(path.join(publicDir, file), 'utf8'));
    documents.set(file, document);
    const anchors = new Set();
    for (const node of DomUtils.findAll(node => node.attribs.id || (node.name === 'a' && node.attribs.name), document.children)) {
        if (node.attribs.id) anchors.add(node.attribs.id);
        if (node.name === 'a' && node.attribs.name) anchors.add(node.attribs.name);
    }
    ids.set(file, anchors);
}
const homepage = documents.get('index.html');
const siteUrl = new URL(DomUtils.findOne(node => node.attribs.property === 'og:url', homepage.children).attribs.content);
const brokenLinks = new Map();
function report(reference, file, reason) {
    const key = reference + ' [' + reason + ']';
    const pages = brokenLinks.get(key) ?? new Set();
    pages.add(file);
    brokenLinks.set(key, pages);
}

for (const [file, document] of documents) {
    const pagePath = file.replace(/(^|\/)index\.html$/, '$1');
    const pageUrl = new URL(pagePath.split('/').map(encodeURIComponent).join('/'), siteUrl);
    const elements = DomUtils.findAll(
        node => ['href', 'src', 'poster'].some(attribute => node.attribs[attribute]),
        document.children
    );
    for (const element of elements) {
        const parentClasses = element.parent?.attribs?.class?.split(/\s+/) ?? [];
        // Icarus renders invisible previous/next placeholders at pagination boundaries.
        if (element.name === 'a' && parentClasses.includes('is-invisible')
            && (parentClasses.includes('pagination-previous') || parentClasses.includes('pagination-next'))) continue;

        for (const attribute of ['href', 'src', 'poster']) {
            const reference = element.attribs[attribute]?.trim();
            if (!reference) continue;
            let url, target, fragment;
            try {
                url = new URL(reference, pageUrl);
                if (!['http:', 'https:'].includes(url.protocol) || url.host !== siteUrl.host) continue;
                target = decodeURIComponent(url.pathname).slice(1);
                fragment = decodeURIComponent(url.hash.slice(1));
            } catch {
                report(reference, file, 'invalid URL');
                continue;
            }
            const resolved = outputs.has(target) ? target : path.posix.join(target, 'index.html');
            if (!outputs.has(resolved)) {
                report(reference, file, 'missing file');
                continue;
            }
            // Browser text fragments and non-HTML resources do not use page IDs.
            if (attribute === 'href' && fragment && ids.has(resolved)) {
                const anchor = fragment.split(':~:')[0];
                if (anchor && !ids.get(resolved).has(anchor) && anchor.toLowerCase() !== 'top') {
                    report(reference, file, 'missing anchor');
                }
            }
        }
    }
}
for (const [reference, pages] of brokenLinks) {
    console.error(reference + ' → ' + [...pages][0] + ' (' + pages.size + ' page(s))');
}
if (brokenLinks.size) {
    process.exitCode = 1;
} else {
    console.log('Internal URLs and HTML anchors resolve in public/.');
}
