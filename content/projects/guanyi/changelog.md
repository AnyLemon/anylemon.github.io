---
title: 观易 v1.5.0 更新，旧卦记怎么迁移？
label: 版本与升级
description: 从 v1.2、v1.3 或 v1.4 升级前，先选合适的备份方式。换好版本后，再用一组卦名试试新功能。
icon: history
date: 2027-01-01
order: 1
group: 开始使用
kind: release
keywords: [v1.5.0, v1.4.0, v1.3.1, 更新记录, 离线状态, 升级, 旧卦记, 迁移]
---

## 先留下旧文件

打开原来读卦的页面，点月亮图标查看版本。如果过去一直用本地 HTML，先保留那份文件和原来的浏览器数据。即使文件名相同，换路径或换浏览器后也可能看不到旧卦记。

| 手里的版本 | 在旧页面先做什么 |
| --- | --- |
| v1.3.x 或 v1.4.x | 打开「我的卦记」，导出包含笔记和收藏的加密备份 |
| v1.2.x | 导出普通 JSON，重要笔记逐篇另存 Markdown。旧 JSON 只含保存时间和爻值 |
| 第一次使用 | 直接[打开离线版](/projects/guanyi/start/)，无需导入 |

## 在新版核对

从 [v1.5.0 发行页](https://github.com/AnyLemon/guanyi/releases/tag/v1.5.0) 下载 `guanyi-offline.html`。用浏览器打开后，先确认「我的卦记」里有哪些内容。

- **手里有加密文件**　点「备份与迁移」，展开加密备份，先用「只检查文件」核对日期和数量。缺少记录时再选「解密恢复」，预览后合并。
- **手里只有 JSON**　点「导入 JSON」并核对范围。若在原地址打开新版后仍能读到旧笔记和收藏，趁它们还在，立即导出一份加密备份。

回看一条熟悉的记录，核对爻值、复盘文字和收藏。遇到两份不同的笔记，先看[怎样保留两个版本](/projects/guanyi/journal/)。

## 从 v1.3.0 之后新增了什么

| 版本 | 可以试的操作 |
| --- | --- |
| [v1.5.0](https://github.com/AnyLemon/guanyi/releases/tag/v1.5.0) | [输入「乾之观」还原六爻](/projects/guanyi/by-name/)，读观卦九五和上九。还可以开启「刷新后继续」，用笔记内容搜卦记 |
| [v1.4.0](https://github.com/AnyLemon/guanyi/releases/tag/v1.4.0) | [切换三种读法，跟着导读逐步看变化](/projects/guanyi/guided/)，对照新增的 386 组举例和自省问题 |
| [v1.3.1](https://github.com/AnyLemon/guanyi/releases/tag/v1.3.1) | 先检查加密文件，对照冲突笔记。导入 JSON 前也能预览，月亮菜单里可以查看离线状态 |

「刷新后继续」默认关闭，只为当前标签页保留录入进度。要把阅读笔记带到其他设备，仍需使用[卦记与备份](/projects/guanyi/journal/)。
