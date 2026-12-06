# HALOFLUX · 本机用量

给 Windows 上的 Wallpaper Engine 做的 HALOFLUX 衍生版。Codex、Google Antigravity 和 Claude Code 的用量会驱动光环，面板显示 Token、缓存、最近调用和用量热力图。项目通过 TokenUsageInsights 读取本机会话，启动采集器后可以在后台更新。

## 安装

1. 在 Steam 安装并启动 Wallpaper Engine。
2. 从 [Releases](https://github.com/PersonalAccount223/haloflux-local-usage/releases) 下载 Windows x64 ZIP，完整解压。
3. 双击 `Install.cmd`，在 Wallpaper Engine 的「已安装」中选 **HALOFLUX · 本机用量**。

压缩包内附 Node.js 和 TokenUsageInsights。无需安装 CC Switch。重启电脑后可重新运行安装脚本，或双击已安装项目中的 `Start Collector.cmd`。其他安装方式见 [安装说明](安装说明.txt)。

## 数据和计时

- Codex 的耗时和速率根据本地日志时间戳估算，显示为 `≈`。
- Antigravity 的计时来自原生会话数据库。Claude Code 可显示用量、缓存和调用活动，其计时字段显示 `—`。
- 采集器只同步 Codex、Antigravity 和 Claude Code 的用量，不建立会话全文索引。更新后的采集器会清除旧版壁纸缓存中的搜索索引。壁纸统计接口只监听 `127.0.0.1`，本地缓存位于 `%LOCALAPPDATA%\HALOFLUX-NativeUsage`。

已在 Windows 上验证安装目录生成、两种客户端的用量与计时读取，以及 Wallpaper Engine 中的本地运行。

## 从源码打包

在 Windows 上准备 Git、Rust 和对应的 C 编译器。先运行 `./build-collector.ps1`，从固定版本的 TokenUsageInsights 源码构建仅用量采集器，再运行 `./build-windows.ps1` 生成 `dist/HALOFLUX-Wallpaper-Windows-x64.zip`。

## 署名与许可

- 光环动画原作 [HALOFLUX by Ryder191（RYDER CODE / Ms MAIKEBAIs CAT）](https://github.com/Ryder191/haloflux)。
- 壁纸基于 [HALOFLUX · Magpie Edition by spake404](https://github.com/spake404/haloflux) 修改。
- 会话用量采集使用 [TokenUsageInsights](https://github.com/doggy8088/TokenUsageInsights)，计时字段与日志事件的解析参考 [CC Switch](https://github.com/farion1231/cc-switch)。
- 配乐 `Synthwave 421k`，作者 The Cynic Project，CC0。

壁纸沿用原作的 [PolyForm Noncommercial 1.0.0 许可证](LICENSE)，仅限非商业使用。分享时请保留原作者署名和链接。压缩包内的 Node.js 与 TokenUsageInsights 附各自的许可证。
