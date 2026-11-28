# AGENTS.md — H5 小游戏合集

> 全局协作、安全与 Swarm 规范已由 `~/.gemini/config/rules/` 统一注入，本文件仅定义本项目泳道与验收命令以节省上下文额度。

## 1. Swarm 泳道划分（仅 ≥2 条独立泳道时启用 `/swarm`）
- `@systems`: `src/systems/**`, `src/config/**`
- `@world`: `src/world/**`
- `@ui`: `src/ui/**`
- `@cyber-runner`: `h5-cyber-runner/**`
- *共享文件（`package.json`, `index.html`, `public/**`）禁止多 Worker 并发修改，由 Coordinator 指定单人处理。*

## 2. 验证命令与防卡顿规范（保留浏览器验收但降低负载）
- **日常逻辑/数值/小改**：仅运行 `npm run build` 验证编译，**不启动浏览器**。
- **里程碑/UI 视觉交差**：启动 `npm run dev` 后通过浏览器单次快检（只查控制台报错 + 1~2 张关键帧截图，不做长时间挂机/高频连拍）；验收完毕后**立即终止 dev server 进程**释放 CPU/GPU。
- **可选轻量测试模式**：可在游戏入口支持 `?lowperf=1` 或检测 `navigator.webdriver`，在自动化验收时降低粒子/阴影负载（不影响正常玩家游玩）。

## 3. 成本控制
- 修改 ≤2 个文件或单游戏小修直接单兵完成，不启动 `/swarm`；编辑可能重叠时使用独立 worktree（`workspace: "share"`）。
