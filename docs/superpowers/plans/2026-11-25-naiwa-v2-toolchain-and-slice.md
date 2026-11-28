# 《奶蛙异常区》V2 工具链与首切片实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` when available. Execute in the current Antigravity collaboration session, one task at a time; do not spawn extra agents.

**Goal:** 用零费用 SVG 备选先交付可审阅的双视口 HUD 草稿，再在现有 H5 工程中完成搜刮、召波、三武器和撤离闭环的局部可玩切片。

**Architecture:** 保留当前 Vite + Three.js + JavaScript 浏览器工程和 `naiwa_rigged.glb`。SVG 负责无 MCP 额度时的可编辑矢量画稿；运行时 UI 仍由 HTML/CSS 实现，场景、弹道、敌人与空间动效由 Three.js 实现。Figma MCP 已触及 Starter 额度，本计划不再调用它；完成 Figma 导入需要先由用户在浏览器通过安全验证。

**Tech Stack:** JavaScript ES modules、Vite 7、Three.js 0.180、HTML/CSS、SVG、Blender CLI（现有 GLB 检查）、Figma 网页导入（仅在人类验证通过后）。本切片不迁移到其他游戏引擎、不升级 TypeScript、不增加新运行时依赖。

## Global Constraints

- 保持奶蛙身体 `#FFB608`、肚皮 `#F3E2C6`、虹膜 `#1BC173`、纯黑瞳孔；零眼白、无颈无尾、梨形一体。
- 继续复用 `public/assets/naiwa_rigged.glb` 与已有 `BellyLaugh`，不重做网格。
- 不再调用已达到 Starter 限额的 Figma MCP；不升级套餐、不换账号、不绕过 CAPTCHA。
- Figma 仍被浏览器验证挡住时，只保存本地 SVG 与预览证据；请用户人工完成验证后再导入。
- 不把整屏界面扁平化成位图。SVG 图形保留分组与图层 ID；导入后确认文字是否仍是文本节点，不能证明时如实标注。
- 动效先按既定语义实现；缓动曲线、震屏风格等等待用户提供动效参考网站。
- 不加广告、商店、永久养成、装备树或其他未要求系统。
- 不新增或运行自动化测试套件；按验收清单做人工运行态检查并留截图/录屏证据。

---

## 工具地图与本项目选型

### 游戏代码语言与引擎

| 方向 | 常见语言/工具 | 适合场景 | 本项目决定 |
|---|---|---|---|
| 浏览器 2D | JavaScript / TypeScript + Phaser 或 PixiJS | H5、DOM/Canvas 游戏、轻量 2D | 仅作为同平台备选；本项目已有 Three.js 2.5D 场景，不换引擎 |
| 浏览器 2.5D / 3D | JavaScript / TypeScript + Three.js | 自定义相机、轻量 WebGL 场景、网页集成 | **当前选用**；当前代码是 JavaScript，先保持既有结构 |
| Godot | GDScript、C#、C/C++ GDExtension | 独立 2D/3D 游戏、场景编辑器工作流 | 不迁移；Godot 官方文档说明 Godot 4 的 C# 项目当前不能导出 Web |
| Unity | C# | 多平台 2D/3D、成熟编辑器与生态 | 不迁移；与现有 H5 工程并行会增加维护成本 |
| Unreal | C++、Blueprint 可视化脚本 | 高规格 3D、团队化内容管线 | 不迁移；对本 H5 切片过重 |
| Defold | Lua | 轻量 2D、跨平台小体量游戏 | 作为语言/引擎备选，不接入当前工程 |

### 美术与内容制作工具

| 产物 | 常用工具 | 本项目决定 |
|---|---|---|
| UI、HUD、图标 | Figma、SVG；位图工具可用 Krita/Photoshop | 当前先用 SVG 产出零费用可审阅稿；用户通过浏览器验证后再导入 Figma |
| 像素角色/帧动画 | Aseprite | 仅供未来像素主题；当前 2.5D 角色已是 GLB |
| 2D 瓦片地图 | Tiled | 仅在未来做纯 2D 地图时使用；当前地图为 Three.js 白盒场景 |
| 3D 模型/骨骼/动作 | Blender | 仅检查 GLB 朝向、骨骼、材质和动作；优先复用现有模型 |
| 2D 骨骼动画 | Spine / DragonBones | 当前不需要；适用于拆件式 2D 角色动画 |
| 音频剪辑/混音 | Audacity / Reaper 等音频工作站 | 复用已有笑声音频；本切片不换音频工具链 |
| 屏幕内效果 | Three.js 粒子/几何 + CSS 动画 | 当前使用；不额外安装 VFX 插件 |

### 官方参考

- Three.js Manual: https://threejs.org/manual/
- Phaser 文档（JavaScript / TypeScript）: https://www.phaser.io/oss/docs/
- Godot 脚本语言与 Web 导出说明: https://docs.godotengine.org/en/stable/getting_started/step_by_step/scripting_languages.html
- Unity 脚本: https://docs.unity.com/en-us/engine/6000.6/manual/scripting
- Unreal C++ 与 Blueprints: https://dev.epicgames.com/documentation/en-us/unreal-engine/programming-with-cpp-in-unreal-engine 、https://dev.epicgames.com/documentation/en-us/unreal-engine/blueprints-visual-scripting-in-unreal-engine
- Defold Lua: https://defold.com/manuals/lua/
- Blender 动画与骨骼: https://docs.blender.org/manual/en/latest/animation/
- Aseprite 动画与 Sprite Sheet: https://aseprite.org/docs/animation/ 、https://aseprite.org/docs/sprite-sheet/
- Tiled 地图编辑器: https://doc.mapeditor.org/en/stable/
- Spine 2D 骨骼动画: https://esotericsoftware.com/spine-in-depth?lang=en

## 执行顺序

### Task 1：建立 SVG 导入验证样例

**Files:**
- Create: `art-previews/v2-hud/svg-import-probe.svg`
- Create: `art-previews/v2-hud/README.md`

- [ ] 用 SVG 原生元素创建一个小样：命名分组、矩形按钮、圆形图标和一条 `<text>` 文案；所有节点使用清楚的 `id` 与 `aria-label`。
- [ ] 通过本地浏览器预览 SVG，确认颜色、比例、中文字体回退和分组层级。
- [ ] 把 SVG 导入 Figma 的操作留到用户通过 CAPTCHA 后；导入后读取图层面板，分别记录矢量层和文字节点是否可编辑。
- [ ] 若 SVG 导入只保留路径而没有可编辑文字节点，报告限制；不要声称组件、Auto Layout 或文本编辑能力已经实现。

### Task 2：制作四张静态 HUD SVG 画板

**Files:**
- Create: `art-previews/v2-hud/desktop-default.svg`（1920 × 1080，16:9）
- Create: `art-previews/v2-hud/desktop-alert.svg`（1920 × 1080，16:9）
- Create: `art-previews/v2-hud/mobile-default.svg`（2340 × 1080，约 19.5:9）
- Create: `art-previews/v2-hud/mobile-alert.svg`（2340 × 1080，约 19.5:9）
- Modify: `art-previews/v2-hud/README.md`

- [ ] 沿用现有 Figma 画板中已盘点的 `Naiwa / Palette` 和 `Noto Sans SC` + `Inter`；不重新发明色板。
- [ ] 四稿分别展示普通搜刮与高价值箱 1/3 预警状态；预警状态保留黄色持续进度条，并显示 1 秒来袭提示。
- [ ] 顶栏放 HP/头像、计时/警戒、背包；左下摇杆；右下开火、闪身、情境互动和三把武器切换。
- [ ] 为两种尺寸画出安全区；主要战场中区无遮挡目标至少占 75%。
- [ ] 用 `<g>` 按 `top-hud`、`left-stick`、`weapon-switcher`、`action-buttons`、`loot-progress`、`alert-banner` 等功能拆层；所有文字用独立 `<text>` 元素。
- [ ] 只使用现有奶蛙素材或已有规范；无法获得干净头像时用简洁色块/轮廓占位，不生成偏离 IP 的新角色图。
- [ ] 不做动画，不预设用户尚未提供的网站风格，不把完整屏幕当一张位图嵌入。

### Task 3：导入 Figma 并保留旧稿

**Files:** Figma target `dgLUDI7iwhm3njJKGNXVe7`，页面 `V2 HUD Draft`（仅当 Figma 网页已由用户通过安全验证且可编辑时）。

- [ ] 不使用 Figma MCP，不再消耗 Starter 限额。
- [ ] 在已通过验证的 Figma 网页中打开目标文件；确认只在新页面添加设计，不改 `Page 1`。
- [ ] 拖入四张 SVG，按 Desktop/Mobile 与 Default/Alert 分区摆放并命名。
- [ ] 展开图层面板核验分组；测试单独选择一项按钮矢量、修改一段文字并撤销，记录文字是否是 Figma Text 节点。
- [ ] 若 CAPTCHA 仍挡住网页，停止在本地 SVG 交付；把需要用户手动处理的步骤说清，不绕过验证。

### Task 4：实现 V2 可玩局部路线

**Files:**
- Modify: `src/game.js`
- Modify: `src/main.js`
- Modify: `src/style.css`
- Keep: `public/assets/naiwa_rigged.glb`
- Keep: `public/assets/naiwa_belly_laugh.mp3`

- [ ] 先按当前代码结构最小改动，不把单切片扩成整张 `42 × 29` 地图，不做大规模重构。
- [ ] 把交互改成按住读条：普通箱 `2.2s`，高价值箱 `4.0s`；受击、离圈、松手或闪避即中断并重置。
- [ ] 高价值箱读至 1/3 时每箱每局仅触发一次 `1.0s` 警告和 2–3 只敌波；警告期间读条继续，重搜不重复召波。
- [ ] 每帧用持久状态重算警戒：`clamp(0.08 + elapsed/230 + kills*0.045 + openedNormalCount*0.10 + alarmTriggeredHighValueCount*0.35, 0, 1)`。
- [ ] 警戒达到 `0.65` 且开始撤离时，每局至多触发一次 2–3 只拦截波；低警戒允许直接撤离。
- [ ] 首切片提供三把直切武器并复用自动索敌输入：精准直线、近距 5 发扇形/击退、慢速穿透/终点范围硬直。开火时锁方向，飞行中不追踪单个目标。
- [ ] 将移动初值调到 `5.20`、闪身冷却初值 `1.45s`；同一条局部路线对照 V1 手感。
- [ ] 搭建一条出生点→普通箱/高价值箱→来袭波→撤离点的紧凑白盒路线；所有低矮掩体均有碰撞体积。
- [ ] 保持奶蛙 GLB、IP 色板、无眼白/无颈/无尾红线。

### Task 5：双视口人工验收与交接

**Files:**
- Create: `art-previews/v2-hud/evidence/` 截图与验收记录
- Update only if needed: `docs/ART_PIPELINE.md`

- [ ] 用浏览器检查桌面 16:9 与手机横屏两种尺寸，记录屏幕尺寸、可视区域、遮挡、溢出和点击目标。
- [ ] 人工走完：出生、移动/闪身、普通箱读条、高价箱预警与召波、三武器切换与命中、警戒阈值撤离拦截、低警戒安全撤离。
- [ ] 通过 browser/ui-verifier 与 `impeccable` / `de-slop` 检查 HUD；使用 `prove-it` 汇总截图和完整操作步骤。
- [ ] 报告 SVG 文件路径、Figma 是否成功导入、文字层真实类型、代码变更、验收证据和未完成项。
- [ ] 没有通过 Figma 安全验证时，明确把 Figma 导入标记为待办；本地 SVG 与游戏切片可以独立交付审阅。

## 交付顺序

1. 先交 SVG 导入小样与四张 HUD SVG，随附桌面/手机预览图。
2. 浏览器能安全编辑时，将 SVG 导入新建的 `V2 HUD Draft` 页面；否则保留 SVG 交付并等待人工验证。
3. 再实现局部玩法切片并按第 5 项做运行态验收。
4. 用户回来后集中评审 HUD 与玩法；收到动效参考网站后再统一动效曲线和风格。

## 核对结果

- 已从当前 `package.json` 核对工程使用 Vite 7、Three.js 0.180、JavaScript ES modules；没有 TypeScript、Unity、Godot 或其他游戏引擎依赖。
- 已从 `docs/ART_PIPELINE.md` 核对项目已经决定保留 2.5D、GLB 角色和可编辑矢量 HUD。
- Figma MCP Starter 限额已触顶；此计划不再调用 Figma MCP。
