# 奶蛙异常区

第一款 H5 小游戏原型：横屏斜俯视、三分钟一局的搜刮与撤离。游戏以奶蛙绑定骨骼 GLB 为主角，Three.js 负责场景和角色表现，DOM/CSS 负责可读、可点的 HUD。

## 启动

```bash
npm install
npm run dev
```

桌面端使用 `WASD` 移动、`J` 或 `Enter` 开火、`E` 搜刮/长按撤离、`Space` 闪避、`Esc` 暂停。手机请横屏：左侧虚拟摇杆移动，右侧开火/闪避/交互。

## 第一版玩法

- 靠近金色物资箱搜刮；背包最多 6 件。
- 开火会自动锁定附近最近的异常体；击倒异常体会记录图鉴并掉落碎片。
- 到达青色撤离门后，按住“撤离”蓄力；成功后本局战利品入账。
- 阵亡或倒计时结束会丢失本局携带物资；已发现的异常体图鉴留在本地。
- 最高带回估值、声音偏好、图鉴发现保存在 `localStorage`。

美术制作依据和 PiliPlus 参考视频见 [`docs/ART_PIPELINE.md`](docs/ART_PIPELINE.md)。可编辑界面稿：[《奶蛙异常区｜游戏美术与 UI v1》](https://www.figma.com/design/dgLUDI7iwhm3njJKGNXVe7)。

---

# 第二款：CYBER RUNNER 2099（赛博跑酷）

独立目录：[`./h5-cyber-runner`](./h5-cyber-runner)

基于 HTML5 Canvas + Web Audio API 的高能霓虹无限跑酷小游戏，完全遵循 `game-feel`（创伤衰减震屏、打击时停、弹性形变）、`game-ui-ux`（16:9 响应式 HUD、无障碍选项、触控层）及 `audio-design` 规范。

### 启动方式
```bash
cd h5-cyber-runner
npx serve . -l 5173
# 或直接双击用浏览器打开 h5-cyber-runner/index.html
```
