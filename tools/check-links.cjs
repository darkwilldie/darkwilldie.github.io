const { readdirSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { parseDocument, DomUtils } = require('htmlparser2');

const publicDir = path.resolve(__dirname, '../public');
const files = readdirSync(publicDir, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => path.relative(publicDir, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'));
const outputs = new Set(files);
const homepage = parseDocument(readFileSync(path.join(publicDir, 'index.html'), 'utf8'));
const siteUrl = new URL(DomUtils.findOne(
    node => node.attribs.property === 'og:url',
    homepage.children
).attribs.content);
const brokenLinks = new Map();

for (const file of files.filter(file => file.endsWith('.html'))) {
    const pagePath = file.replace(/(^|\/)index\.html$/, '$1');
    const pageUrl = new URL(pagePath.split('/').map(encodeURIComponent).join('/'), siteUrl);
    const document = parseDocument(readFileSync(path.join(publicDir, file), 'utf8'));
    const elements = DomUtils.findAll(
        node => ['href', 'src', 'poster'].some(attribute => node.attribs[attribute]),
        document.children
    );

    for (const element of elements) {
        const parentClasses = element.parent?.attribs?.class?.split(/\s+/) ?? [];
        // Icarus renders invisible previous/next placeholders at pagination boundaries.
        if (element.name === 'a' && parentClasses.includes('is-invisible')
            && (parentClasses.includes('pagination-previous') || parentClasses.includes('pagination-next'))) {
            continue;
        }

        for (const attribute of ['href', 'src', 'poster']) {
            const reference = element.attribs[attribute]?.trim();
            if (!reference || reference.startsWith('#')) continue;

            const url = new URL(reference, pageUrl);
            if (!['http:', 'https:'].includes(url.protocol) || url.host !== siteUrl.host) continue;

            const target = decodeURIComponent(url.pathname).slice(1);
            if (outputs.has(target) || outputs.has(path.posix.join(target, 'index.html'))) continue;

            const pages = brokenLinks.get(reference) ?? new Set();
            pages.add(file);
            brokenLinks.set(reference, pages);
        }
    }
}

for (const [reference, pages] of brokenLinks) {
    console.error(`${reference} → ${[...pages][0]} (${pages.size} page(s))`);
}

if (brokenLinks.size) {
    process.exitCode = 1;
} else {
    console.log('Internal URLs resolve to files in public/.');
}
