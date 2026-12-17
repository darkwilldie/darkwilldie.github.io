---
title: icarus主题使用指南
date: 2024-10-07 12:03:28
tags:
  - hexo
categories: tools
---
<!-- toc -->

参考[icarus用户指南-主题配置](https://ppoffice.github.io/hexo-theme-icarus/Configuration/icarus%E7%94%A8%E6%88%B7%E6%8C%87%E5%8D%97-%E4%B8%BB%E9%A2%98%E9%85%8D%E7%BD%AE/)

## 本站配置

站点根目录的 `_config.yml` 中通过 `theme: icarus` 选择主题。依赖在 `package.json` 中声明为 `hexo-theme-icarus`，主题配置保存在根目录的 `_config.icarus.yml`。

## 常改的位置

- `variant` 当前为 `cyberpunk`。主题配置还设置了 `logo` 和 `head.favicon`，分别指向 `/img/logo.svg` 和 `/img/favicon.svg`。
- `navbar.menu` 配置 Home、Archives、Categories、Tags、Topics、About 和 RSS 的导航地址。外部链接可在 `navbar.links` 中设置图标和 URL。
- `article.highlight.theme` 当前使用 `tokyo-night-dark`，用于代码高亮样式。
- `search.type` 当前为 `insight`，并启用了页面索引。
- 站点配置还设置了 `skin: custom` 和 `css` 中的 `_custom.css`。调整样式时可先核对这两处设置。

修改前先确认配置属于站点还是主题。站点的链接、分页等设置在 `_config.yml`，主题导航、侧栏和小组件设置在 `_config.icarus.yml`。
