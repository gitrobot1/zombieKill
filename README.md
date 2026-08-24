# 末世背包（zombieKill）

纯代码 2D：对着「末世背包」那套循环——摆包 → 开战 → 尸潮 → 三选一 → 再摆。

## 运行

```bash
npm install
npm run dev
```

打开 http://localhost:5173/

## 小游戏包

```bash
npm run build:wx   # 输出 minigame-wx/game.js，用微信开发者工具打开该目录
npm run build:tt   # 输出 minigame-tt/game.js
```

激励广告位分别使用 `VITE_WX_AD_REWARD_ID` 和 `VITE_TT_AD_REWARD_ID`。小游戏未配置时奖励按失败处理，Web 仍使用模拟广告。

## 流程

1. 大厅显示第 N 关，通关自动进入下一关
2. 开局连选 3 次装备放入背包
3. 拖动整理、R 旋转、同装合成、相邻加成、朝向和拆解
4. 点「开战」：人在底部，僵尸从上方来，装备自动攻击
5. 一关多波，杀怪升级、波间扩容和三选一
6. 每 15 关 Boss，新怪与新词缀按里程碑解锁，关卡公式生成到 1000
7. 局外有金币、天赋、签到、任务、商店、图鉴、离线金和激励广告

## 质量门禁

```bash
npm run check      # TypeScript + Vitest
npm run balance    # 关键关卡数值报告
npm run build      # 门禁通过后构建 Web
npm run build:wx   # 自动先跑门禁，再构建微信小游戏
npm run build:tt   # 自动先跑门禁，再构建抖音小游戏
```

稳定性修复记录见 `STABILITY_FIXES.md`。
