# 微信小游戏包

```bash
npm run build:wx
```

用[微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)导入本目录。

1. 把 `project.config.json` 里的 `appid` 换成你的小游戏 AppID（没有可先用游客）
2. 激励广告：构建前设 `VITE_AD_REWARD_ID=你的广告位ID`
3. 未设广告位时，看广告仍是约 1 秒假成功

竖屏。触摸已接到现有点击逻辑。存档走 `wx.setStorage`。
