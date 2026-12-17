/* global hexo */
'use strict';

const redirects = require('../tools/legacy-taxonomy.json');

hexo.extend.generator.register('legacy-taxonomy', function () {
    const escape = value => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    return Object.entries(redirects).map(([from, to]) => {
        const url = this.config.root + to.split('/').map(encodeURIComponent).join('/');
        const href = escape(url);
        return {
            path: from + 'index.html',
            data: '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'
                + '<meta http-equiv="refresh" content="0; url=' + href + '">'
                + '<link rel="canonical" href="' + href + '"><title>页面已迁移</title></head>'
                + '<body><p>页面已迁移至 <a href="' + href + '">新地址</a>。</p></body></html>'
        };
    });
});
