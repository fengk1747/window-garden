# 窗下农园 · Window Garden

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/fengk1747/window-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/fengk1747/window-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

一扇窗，一小块地，四季流转的种田游戏。纯静态文件，离线可玩，桌面 Chrome 打开 `game/index.html` 即玩。

## 玩法

- **种**：在种子店选一种种子（萝卜 2 天、豌豆 3 天、草莓 4 天、向日葵 5 天），点一块空苗床播下。不同作物回报周期不同，种什么要想清楚。
- **浇**：晴天耗水、雨天补水，缺水就停长。园丁小人手里一直提着浇水壶，选中浇水工具点苗床就行。
- **等**：回车或点「结束一天」过一天。水分、肥力都跨天保留，缺水缺肥会暂停生长。
- **收**：成熟的作物点收获进收成库存，再一键出售换叶币，买更多种子。
- **订单**：每季 8 天，每季有两张订单，按订单种收有额外叶币。成熟作物可以留到下季再收。
- **堆肥**：每收获三次、每次换季都补一份堆肥，给缺肥的苗床施上。

## 操作

| 按键 | 作用 |
| --- | --- |
| 方向键 / WASD | 选苗床 |
| 空格 | 用当前工具 |
| 1–4 | 切换播种 / 浇水 / 收获 / 堆肥 |
| 回车 | 结束一天 |
| 鼠标 | 点苗床、点种子行、点按钮 |

音效是 Web Audio 合成的，不用任何音频文件；进度自动存在浏览器本地（localStorage），下次打开接着玩。

## 文件职责

| 文件 | 职责 |
| --- | --- |
| `main.ts` | 交卷入口：复制 `game/` 与 `screenshots/` 到输出目录，用 kit 的 `buildDossier` 写 `dossier.json` |
| `vendor/makefun-game.ts` | kit 原样复制的 dossier 库，不改动 |
| `game/index.html` | 页面骨架，无外部引用 |
| `game/garden-state.js` | 状态与跨天规则：水分、肥力、季节、订单、叶币 |
| `game/garden-scene.js` | 画花园：窗景、篱笆、苗床、命中哪块苗床 |
| `game/garden-art.js` | 作物四个生长阶段与园丁小人、浇水壶 |
| `game/garden-controls.js` | 交互、音效、存档、侧栏面板、截图预设 |
| `game/garden.css` | 界面样式 |
| `screenshots/` | 实机截图：封面、生长中、收获时刻、换季场面 |
