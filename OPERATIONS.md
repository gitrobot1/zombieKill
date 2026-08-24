# 平台运营代码说明

已实现代码接口和网页模拟，不代表已完成微信/抖音审核要求。

## 首次启动流程

1. 适龄提示：当前占位为建议 12 岁以上。
2. 隐私说明：说明本地存储内容，不强制获取头像、手机号和通讯录。
3. 接受状态进入存档，后续不重复弹出。

正式上线前必须替换：

- 真实适龄分级和文案。
- 通过 `VITE_PRIVACY_POLICY_URL` 配置 HTTPS 正式隐私政策 URL，并核对主体信息。
- 用户协议。

## 平台接口

`Platform` 已提供：

- `share(title, query)`
- `login()`
- `openCustomerService()`
- `checkForUpdate()`
- `reportError(error, context)`

Web 端使用弹窗/模拟 code；微信和抖音调用宿主可选能力，不支持时安全返回失败。

小游戏端会把宿主的全局错误和未处理 Promise 拒绝转发给 `Platform.reportError`。日志管理器没有 `error` 方法时会依次降级到 `warn`、`log`、`info` 或 `debug`，错误上报本身不会抛出。

## 构建配置

- 日常包可不设置生产环境变量；校验输出会明确标记 `AppID`、激励广告 ID 或隐私政策 URL 为占位配置。
- 正式包必须分别设置 `VITE_WX_AD_REWARD_ID`、`VITE_TT_AD_REWARD_ID`，并设置 HTTPS `VITE_PRIVACY_POLICY_URL`。
- `npm run release:check` 会重新构建微信和抖音包，并确认当前产物嵌入了这两个配置。
- 小游戏未配置广告位或宿主没有广告工厂时会按失败处理，不发放奖励；Web 开发模式仍使用模拟成功。

## 设置页入口

- 分享最高关
- 平台登录
- 联系客服
- 检查更新
- 本地埋点数量与清空
- 重看教学

## 仍未完成

- 正式平台登录换服务端会话。
- 云存档。
- 正式分享图。
- 正式用户协议。
- 正式客服配置。
- 真机验证。
- 上架备案与审核材料。
