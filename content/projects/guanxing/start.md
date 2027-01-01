---
title: 离线打开观星，找到北极星
label: 快速上手
description: 从下载到第一颗星，走通解压、打开和搜索。试着比较「北极星」与「北极」两种结果。
icon: rocket
date: 2027-01-01
order: 11
group: 开始使用
kind: tutorial
tag: 新手入门
keywords: [下载, 离线版, ZIP, index.html, 北极星, 勾陈一, HIP 11767, 北极星官]
---

## 选一种打开方式

**第一次用，推荐下载整个目录。** 下载[观星 v1.0.0 源码 ZIP](https://github.com/AnyLemon/guanxing/archive/b320edc88a23c932097bd3aa6538d312da65f4f4.zip)，先完整解压，再进入解压后的项目文件夹，用现代浏览器打开根目录的 `index.html`。保留旁边的文件和子目录。浏览星图无需安装 Node.js。

**只想带走一个文件。** 登录 GitHub，打开 [v1.0.0 的构建记录](https://github.com/AnyLemon/guanxing/actions/runs/52922957972)，在页面下方的「Artifacts」下载 `guanxing-offline`。解压后打开 `观星-离线版.html`。构建包有保留期限，过期后仍可选上面的源码 ZIP，或到[构建列表](https://github.com/AnyLemon/guanxing/actions/workflows/check.yml)找更新的版本。

如果已经有收藏或观测笔记，换文件前请先看[旧版升级步骤](/projects/guanxing/changelog/)。

> 界面有文字但星盘空白时，先检查自己是否在压缩包内预览，或者只移动了 `index.html`。重新完整解压，再从新目录打开。

## 用同一颗星检查搜索

1. 进入「三垣星官」，在紫微垣点「从北斗看起」。
2. 按 `/` 或打开搜索，输入「北极星」，选中结果。图鉴应定位到**勾陈一**。
3. 再搜 `HIP 11767`，核对是否回到同一颗星。
4. 去掉「星」字，只搜「北极」。这一次打开的是由五颗星组成的北极星官。

星官是古人按图形和含义组织的一组星。一个熟悉的名字有时指单颗星，有时指一整组。需要精确对照时，记下详情里的 HIP 编号。

## 切到自己所在地

点「当地星空」，先把默认的北京示例换成自己的城市，再确认时区。点「换一颗」搜北极星，看方位和高度。若目标落在当地地平线以下，图上不会画出那个星点。

主图、搜索和计算可以离线使用。打开外部文献或调用设备定位时可能需要网络，手选城市也可以继续练习。

还不知道看哪颗星，可以先[按窗户朝向选星](/projects/guanxing/picks/)。已经有了目标，就去[比较七个晚上的观测时段](/projects/guanxing/tonight/)。
