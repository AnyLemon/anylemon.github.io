---
title: Windows 安装与版本升级
label: Windows 安装与升级
description: 适用于已取得家物志 v3.1.1 部署包的用户。准备运行环境、检查数据路径，再决定全新启动或升级。
date: 2026-12-27
order: 20
group: 安装与维护
icon: laptop
keywords: [Node.js, Windows, 部署, 下载, 安装包, PowerShell, npm, 预检, 服务, 迁移, HOME_DATA, 源码]
---

## 准备运行环境

本页介绍拿到安装包之后的操作。文档站只提供 [离线使用图解](/downloads/jiawuzhi-guide-v3.1.1.html)，家庭应用需要单独取得。两个版本都需要 Node.js 24，选用 24.9.0 或更新的 24.x 版本。数据库使用内置 SQLite。

| 安装包 | 解压后的准备 |
| --- | --- |
| `jiawuzhi-windows-x64-v3.1.1.zip` | 适用 Windows x64，自带运行依赖，解压到新的目录 |
| `jiawuzhi-node-v3.1.1.zip` | 在新目录执行 `npm.cmd ci --omit=dev` 安装运行依赖 |

用 PowerShell 打开包含 `package.json` 和 `server` 文件夹的目录，核对版本、系统与架构，再检查发行包。Windows x64 的第二行应显示 `win32 x64`。

```powershell
node --version
node -p "process.platform + ' ' + process.arch"
node tests/release-check.mjs
```

## 第一次在本机运行

下面的步骤只用于新家庭。保留原有数据的用户请跳到 [从旧版本升级](#从旧版本升级)。示例路径可以换成独立的非公开目录。环境变量只在当前 PowerShell 窗口生效。

```powershell
$env:HOME_DATA = 'D:\JiawuzhiData'
$env:PORT = '5185'
$env:HOME_ORIGIN = ''
$env:HOME_SETUP_KEY = ''
node server/preflight.mjs
```

预检只读取环境。如果有「异常」，先解决端口占用、版本或路径问题。首次安装没有数据库、本机使用未设置站点域名时，可能看到「留意」。

检查通过后，在同一个窗口执行启动命令。

```powershell
node server/index.mjs
```

在这台电脑上打开 `http://127.0.0.1:5185/`，创建管理员。按 [快速上手](/projects/jiawuzhi/start/#登记第一件物品) 登记一件物品并验证备份。按 `Ctrl+C` 可以停止服务。以后启动时记得指定同一个数据目录。

## 从旧版本升级

先使用旧程序创建完整备份，记录运行账号、数据目录和原有配置。停止服务，单独保留旧程序和完整数据副本。新版本要解压到全新的程序目录。

> 如果 v3.1.0 的数据目录有 `home.sqlite.prev` 或以 `.partial-` 开头的文件夹，请先保留整个目录。不要手动覆盖原库、删除残留或在原位置反复恢复。

## 在独立目录验证副本

进入新版本程序目录。把下面的 `HOME_DATA` 换成实际旧数据目录，确认其中有 `backups` 子目录。演练目标必须全新，上级目录要有足够空间和访问限制。

```powershell
$env:HOME_DATA = 'D:\JiawuzhiData'
if (-not (Test-Path -LiteralPath (Join-Path $env:HOME_DATA 'backups'))) {
  throw '未找到备份目录，请检查 HOME_DATA'
}
$trial = Join-Path (Split-Path -Parent $env:HOME_DATA) ('Jiawuzhi-Check-' + (Get-Date -Format yyyyMMddHHmmss))
node server/index.mjs --drill "$trial"
if ($LASTEXITCODE -ne 0) { throw '请保留旧程序和完整原始数据' }
$trial
```

命令将最近的完整副本导出到新目录。可另开一个终端，把 `HOME_DATA` 设为打印出的演练目录，清空 `HOME_ORIGIN` 并选用其他空闲端口。在隐私窗口检查账号、采购、附件和最近几条记录，再停止演练进程。演练目录含真实资料，请妥善保管。

## 切换版本

原库正常时，确认启动终端中的 `HOME_DATA` 指向原库，检查 `home.sqlite` 存在并运行预检，再启动新版。已有成员首次打开旧结构时，新程序先保留升级前副本，再升级至结构版本 5。

原库损坏或有恢复残留时，先核对独立恢复结果和恢复点之后的变化。确认可用后，让服务指向已经验证的独立目录。保留原始资料，便于补录和比对。

如果已有家庭却看到「创建家庭空间」，立即停止，检查数据路径。需要回退时，请用对应版本的程序和升级前数据副本。
