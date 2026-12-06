# HALOFLUX · 本机用量

一款由 AI 调用用量驱动的 Windows 动态壁纸。它保留了 HALOFLUX 的科幻光环，在 Wallpaper Engine 里用 Codex、Google Antigravity 和 Claude Code 的本地用量驱动光束、粒子和仪表盘。采集器走本地记录，无需配置 Magpie 网关，也无需打开 CC Switch。

[主要特性](#主要特性) · [安装](#安装) · [数据与隐私](#数据与隐私) · [从源码打包](#从源码打包)

## 主要特性

- **本机用量仪表盘**。顶部指标、光环浮窗、最近调用、单次调用详情、今日模型占比和近期输出速率都由后台采集器更新。TOKEN 流体场显示待机、活跃和高峰状态。
- **多模型拼色**。开启「模型光环染色」后，最近 5 分钟有用量记录的模型家族参与配色。多个家族出现时，内外环与刻度按 **8 段**交替着色，接缝有短渐变。圈内粒子、流体场粒子和外射光束从这些模型色中取色。模型名、速率条和活跃矩阵也使用对应的模型色。
- **可调统计区间**。流量／延迟热力图可切换 15 分钟、30 分钟、1 小时、2 小时或 6 小时，模型活跃矩阵可切换 6、12 或 24 小时。

### 光环联动

1. **转速与节拍**。近期调用频率、输出速率和光环脉冲共同影响环速和节拍。渲染器支持按错误状态触发短暂急停，当前本机采集路径主要提供用量和计时，错误状态码通常不可用。
2. **五层径向光束**。检测到新用量记录后，可按 Token 体量和输出量增强分层光束，并在波形面板上触发尖峰。
3. **内壁微缩屏**。旋转圆环上显示模型占比、近期流量和最新调用，支持中英文。近景用 4× 贴图保留小字和细线，远景用预滤波的 2× 贴图减轻摩尔纹。
4. **缓存命中率联动**。圈内编织网和脉冲亮度跟随缓存命中率。
5. **自动运镜**。空闲时平缓巡航，负载升高时推近圆环。可在壁纸属性里关闭运镜或调节推近幅度。
6. **模型取色**。Wallpaper Engine 提供 GPT、Gemini、Claude、Grok 四组 RGB 取色器，颜色用于光束、散射辉光、彗星和环边。网页演示保留 `CONSOLE` 参数面板和右上角「光环配色」，支持离线预览，网页配色保存在 `localStorage`。本机用量联动以 Windows 壁纸版为准。

### 渲染与设置

柔光通过两级低分辨率缓冲绘制，圈内粒子按颜色用 `Path2D` 合批。圆环微缩贴图分帧预热，刻度间距随半径调整以减轻远景混叠。Wallpaper Engine 属性通过 `wp.js` 增量更新，减少调节配色和显示选项时的画布重建。

壁纸属性还提供视觉预设、柔光、音乐音量、任务栏避让和面板显隐。扫描线默认关闭，可手动开启。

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
