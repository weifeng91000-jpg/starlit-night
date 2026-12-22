# 绯色后宫 · 星夜契约　｜　星蚀版 3.0 · Godot 4.6.2

[在线试玩](https://weifeng91000-jpg.github.io/starlit-night/) · [临时评审台](https://weifeng91000-jpg.github.io/starlit-night/?review=1)

星蚀版合入了 Gemini 原版的卡下对话和精简指令栏。GitHub Pages 只从 `main` 发布一个版本。游戏为单人网页 RPG，没有账号、付费或金币消耗。

## 协作开发

Gemini 和 Codex 共用 `dev`。每次开工先执行 `git fetch origin`，用最新的 `origin/dev` 创建独立功能分支。已有工作先保留，合入最新 `origin/dev` 后继续。提交前运行 `npm test`，涉及 Godot 规则时再运行 `npm run test:godot` 并更新 Web 导出。发起以 `dev` 为目标的 PR，集成验收后从 `dev` 向 `main` 提 PR。两个分支的 PR 都校验试玩包，只有 `main` 发布。

换域名后，浏览器不会自动带入旧站进度。请先在原站通过「游戏设置 → 本地存档」导出存档，再在新站预览并确认导入。详见[存档说明](存档说明.md)。

## 试玩

- 在此目录执行 `npm run dev` 或 `python3 -m http.server 9040 --bind 127.0.0.1`。预构建的目录版不需要先安装依赖。[从初契开始](http://127.0.0.1:9040/) 或 [打开临时评审台](http://127.0.0.1:9040/?review=1)。
- 也可用桌面浏览器打开本地构建生成的 `绯色后宫-星夜契约-星蚀版.html`。单文件约 144 MiB，资源内嵌。目录版适合手机和低内存设备。建议使用支持 WebGL 2 和 DecompressionStream 的浏览器。
- 评审台复制当前进度。进入后右上角星形按钮可以切换场景，刷新可恢复正式进度。普通大厅的「游戏设置 → 星港试演」另有经典远征与邀约场景。
- 旧版与星蚀版使用不同存档键。跨端口不会自动带入进度。老版 JSON 不含单独存放的讨伐数据。要完整带入，请按[迁移说明](存档说明.md)先在原地址读取。

## 新版玩法

选初始伙伴完成单人首战，领奖后进入二十人契约池。主线共四章十二关，逐步开放三人阵容、首领和深渊挑战。按弱点编队，普攻挂印，换元素用攻击战技或奥义引爆。护盾打空可打断蓄力。战斗中点敌方切换目标，技能旁会显示减伤、削盾、引爆或破盾。数字键 1、2、3 对应普攻、战技和奥义，A 切换自动。

二十人契约池的基础概率为 UR 6%、SSR 32%、SR 62%。第十抽保底 SSR 及以上，第二十抽保底 UR。保底按连续未获得次数计算。确定稀有度后，有未收录同级伙伴时，75% 从未收录中均匀抽取，25% 从同级全体中均匀抽取。概率弹窗可展开查看下一抽每个人的概率。免费试抽复制当前保底，结束后丢弃整组变化。经典八人远征仍有独立的概率设置和保底。

大厅四人原画可点选并放大。眨眼分为闭合、短暂停留、回睁三个阶段。原画和独立 3D 试衣间分别保留。开发时可用[眨眼校对页](tests/eyelids.html)对照眼位，用[引擎联调页](tests/godot.html)检查实际 WebAssembly 调用。

参阅[评审试玩指南](评审试玩指南.md)、[工程与验收](Godot接入与验证.md)、[角色与收集手册](角色与收集手册.md)、[经典战役设计](战役设计.md)、[对手与难度验证](对手与难度验证.md)和[衣料复查](衣料复查.md)。

## 经典远征及邀约

远征里选牌先预览，点「出牌」确认，或将牌往上拖到战场。点伤害数字查看算式。按数字键选牌，C 对照，B 切换强化，回车出牌。在普通远征可按 Q 和伙伴做两选一判断。主线用空格推进，遇到选择会停下。可在设置里调整声音、舒缓模式和快速揭晓。

## 技术选型与接入

| 层次 | 源文件 | 责任 |
| --- | --- | --- |
| 星夜讨伐 | `godot/crusade_combat.gd`、`godot/constellation.gd`、`crusade.js` | Godot 执行战斗、配队、养成、抽卡和掉落决策。网页管理数据表、战斗对象、动画和交互 |
| 原画与布局 | `blink.js`、`eclipse.css`、`eclipse-core.css` | 眼睑曲线、图集、横竖屏布局 |
| 战斗内核 | `engine/expedition.js`、`catalog.js`、`strategy.js`、`round.ts`、`energy.ts` | 洗牌、候选招式推演、卡表、配队与存档回放。提供引擎尚未就绪时的兼容结算 |
| 战斗流程 | `engine/director.ts`、`runtime.ts`、`frontier.js` | 按 Godot 的回合阶段提交指令、落盘和演出。页面负责可触控的手牌、键盘、战报及编队 |
| Godot 统一入口 | `godot/game_rules.gd` | 将八类玩法命令分配给无副作用的 GDScript 规则 |
| 回合与试炼 | `godot/combat.gd`、`turns.gd`、`trials.gd` | 出牌、换牌、让局、元素克制、增益、双灯判胜、武器试炼及剧情战伤害 |
| 收集与互动 | `godot/journey.gd`、`summoning.gd`、`romance.gd`、`wardrobe.gd` | 奖励、保底、剧情分支、衣装和触点反馈 |
| Godot 场景 | `godot/starport.tscn`、`starport.gd`、`effects.gd`、`duel.gd` | 战场、八种武器、镜像对手、图鉴动作、命中和收尾 |
| 网页接入 | `engine/arena.ts`、`cameo.ts`、`flourish.ts` | 场景尺寸、纹理、回调、头像与绝技特写 |
| 玩法扩展 | `engine/harbor.ts`、`rival.ts`、`relay.ts`、`draft.ts` | 双灯、牌会、巡夜、争牌各自管理局内规则与进度，复用卡表和结算 |
| 阅读与收集 | `story.js`、`tryst.js`、`afterhours.js`、`summon.js`、`engine/homeward.ts` | 分支、私笺、夜游、召唤与归航战果 |
| 角色画面 | `portrait.js`、`touch.js`、`studio.js`、`stage/` | WebGL 立绘，Three.js 独立试衣间。模型、武器和布景按需载入 |
| 进度 | `engine/archive.js`、`main.js` | 保存、校验、隔离试演、导入和备份。奖励先结算，动画失败可继续 |
| 组装 | `index.html`、`build.mjs`、`assets/` | 网页目录和单文件共享同一份脚本、样式与资源。单文件首次取用素材时才创建 Blob |

**开发验证**　以下命令复用已导出的 Godot Web 文件。修改 GDScript 后使用 `npm run build:full`。　需要 Node.js 22.15 或更高版本和 npm。依赖与许可证随源码登记。安装依赖会用到 npm 缓存或软件源。游戏运行时无需外网。

```sh
npm ci
npm test
npm run build
```

测试会先做严格类型检查并编译战斗模块。构建还会打包角色模块，在源码父目录生成 `绯色后宫-星夜契约-星蚀版.html`。要另存版本，编译完后执行 `node build.mjs ../星夜契约-星蚀版-候选.html`。`campaign.js`、`archive.js`、`runtime.js`、`arena.js`、`character.js` 是生成文件，改动请回到原始模块。

**换素材**　替换角色图时同时检查 `tryst.js` 的取景、`gestures.js` 的眼睑和触点，以及 `engine/cardface.ts` 的卡面中心。四张整幅头像缓存可用 cwebp 与 `node build-thumbs.mjs` 重建。短片为 H.264 和 AAC，换片时保持六个 MP4 文件名和各自剧情入口。附带的重绘脚本另需 FFmpeg 和 `@napi-rs/canvas`，普通构建不依赖它们。美术组可从另附的 Blender 工程与美术索引查找原创道具和场景。

## 本版边界

三个邀约角色均为成年虚构角色，剧情以文字和画面演出，未录制真人配音。大厅动作受单张原画的可见范围限制。试衣间依赖 WebGL 2 和浏览器的 gzip 流解压支持，少数斜侧角度仍有衣料交叠。请在实际目标设备上复核。桌面浏览器模拟的手机视口不能代替真机性能和多指测试。

这是本机内部评审包。3D 试衣间包含取自本地 Milltina 合集并改造的网格、服装或动作数据。另附的原创 Blender 源包只收录独立制作的作品。尚未核清第三方模型、服装、动作、贴图及原始立绘在成人向游戏、商业发行和网页内嵌分发中的许可。对外提供前请逐项核实授权或换用内容部定版资产。横版临时原画的范围和制作记录见 [横版场景说明](横版场景说明.md)。

