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

激励广告位：`VITE_AD_REWARD_ID=广告位ID npm run build:wx`。未设置则仍是假广告。

## 流程

1. 选关（第 1 关教学，后面逐步解锁）
2. 开局连选 3 次装备放入背包
3. 拖动整理、R 旋转、同装合成、可拆
4. 点「开战」：人在底部，僵尸从上方来
5. 一关多波，格子 +2，再选 1 次
6. 第 2 关快跑尸，第 3 关厚血，第 4 关自爆，第 5 关关底 Boss
