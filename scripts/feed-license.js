/* global hexo */
'use strict';

// hexo-generator-feed 4 sets a fixed copyright notice, independent of Icarus.
hexo.extend.filter.register('after_generate', async function () {
    const route = this.route.get('atom.xml');
    if (!route) return;
    const chunks = [];
    for await (const chunk of route) chunks.push(chunk);
    const xml = Buffer.concat(chunks).toString('utf8');
    this.route.set('atom.xml', xml.replace(/<rights>[^<]*<\/rights>/,
        '<rights>CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/</rights>'));
});
