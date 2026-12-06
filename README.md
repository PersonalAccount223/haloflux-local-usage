# HALOFLUX · 本机用量

一款由 AI 调用用量驱动的 Windows 动态壁纸。它保留了 HALOFLUX 的科幻光环，在 Wallpaper Engine 里用 Codex、Google Antigravity 和 Claude Code 的本地用量驱动光束、粒子和仪表盘。采集器走本地记录，无需配置 Magpie 网关，也无需打开 CC Switch。

[主要特性](#主要特性) · [安装](#安装) · [数据与隐私](#数据与隐私) · [从源码打包](#从源码打包)

## 主要特性

- **多模型拼色**。在壁纸属性里开启「模型光环染色」后，最近 5 分钟内有用量记录的模型家族会一起参加配色。单一模型时圆环使用单色，多模型时内外环和刻度沿圆周交替分成 **8 段**，接缝做短渐变，圈内粒子、流体场粒子和外射光束会从当前的模型色中取色。
- **配色统一**。GPT、Gemini、Claude 和 Grok 各有独立取色器。模型名、速率条和活跃矩阵跟随模型配色。Gemini 的环边、刻度和面板会在取色基础上提亮，外射光束直接使用取色器基色，再应用原有的发光渐变。
- **用量仪表盘**。顶部显示今日总 Token、输出、缓存读取和请求次数，下方可看最近调用、延迟与速率、模型占比和活跃矩阵。流量与延迟热力图可选 15 分钟至 6 小时，模型活跃矩阵可选 6、12 或 24 小时。
- **光环随调用变化**。新用量记录可以触发径向光束和波形尖峰，负载升高时圆环加速、镜头推近。旋转的内壁微缩屏显示模型占比、流量和最新调用，在远景和近景之间自动切换 2× / 4× 贴图。
- **壁纸属性可调**。支持中英文界面、视觉预设、转速、运镜幅度、柔光、扫描线和背景音乐。只想看光环时，可以关闭界面面板。

## 安装

适用于 Windows x64，需要 Steam 上的 Wallpaper Engine。现有的 [v0.1.0 安装包](https://github.com/PersonalAccount223/haloflux-local-usage/releases/tag/v0.1.0) 支持 Codex 和 Antigravity。Claude Code、8 段拼色和仅用量采集器已在主分支，试用这些功能请按下方步骤从源码打包。

1. 在 Steam 安装并启动 Wallpaper Engine。
2. 从 [Releases](https://github.com/PersonalAccount223/haloflux-local-usage/releases) 下载 Windows x64 ZIP，或使用从源码构建的 ZIP，完整解压。
3. 双击 `Install.cmd`，在 Wallpaper Engine 的「已安装」中选 **HALOFLUX · 本机用量**。

压缩包内附 Node.js 和采集器。重启电脑后，可从已安装项目中双击 `Start Collector.cmd` 恢复后台采集。Steam 库路径和开机自启的设置见 [安装说明](安装说明.txt)。

## 数据与隐私

| 客户端 | 用量来源 | 计时显示 |
| --- | --- | --- |
| Codex | 本地会话日志 | 根据事件时间戳估算，带 `≈` |
| Google Antigravity | 本地会话数据库 | 使用客户端记录的计时字段，有数据时显示首字延迟和输出速率 |
| Claude Code | 本地会话日志 | 显示用量、缓存和调用活动，计时字段显示 `—` |

壁纸在采集到客户端写入的用量记录后更新。画面上的待机、活跃和高峰反映近期调用活动，可能比点击发送晚几秒，具体取决于客户端何时记录用量。

主分支的采集器只把用量统计存入本机缓存，并会清理旧版壁纸缓存中的会话全文索引。统计接口只监听 `127.0.0.1`，缓存目录为 `%LOCALAPPDATA%\HALOFLUX-NativeUsage`。

## 从源码打包

在 Windows 上准备 Git、Rust 和对应的 C 编译器，然后在仓库根目录用 PowerShell 依次运行以下命令。第一步构建固定版本的 TokenUsageInsights 仅用量采集器，第二步生成 `dist/HALOFLUX-Wallpaper-Windows-x64.zip`。

```powershell
.\build-collector.ps1
.\build-windows.ps1
```

## 署名与许可

- 光环动画原作 [HALOFLUX by Ryder191（RYDER CODE / Ms MAIKEBAIs CAT）](https://github.com/Ryder191/haloflux)。
- 壁纸基于 [HALOFLUX · Magpie Edition by spake404](https://github.com/spake404/haloflux) 修改。
- 会话用量采集使用 [TokenUsageInsights](https://github.com/doggy8088/TokenUsageInsights)，计时字段与日志事件的解析参考 [CC Switch](https://github.com/farion1231/cc-switch)。
- 配乐 `Synthwave 421k`，作者 The Cynic Project，CC0。

壁纸沿用原作的 [PolyForm Noncommercial 1.0.0 许可证](LICENSE)，仅限非商业使用。分享时请保留原作者署名和链接。压缩包内的 Node.js 与 TokenUsageInsights 附各自的许可证。
