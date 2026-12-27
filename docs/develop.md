**中文** · [English](develop.en.md)

# 运行与开发

[项目首页](../README.md)　/　[玩法](play.md)　/　[排行与弹幕](world.md)　/　[素材说明](../THIRD_PARTY_NOTICES.md)

## 从零运行

需要 Node.js 22.17 或更新的兼容版本和 npm。首次安装需要联网拉取依赖。在仓库根目录运行以下命令。

```sh
npm ci && npm start
```

打开 [本机游戏](http://127.0.0.1:8792/)，[健康检查](http://127.0.0.1:8792/healthz) 应返回 `{"ok":true}`。按 Ctrl+C 停止。修改源码后重新运行 `npm start`。本机服务只监听回环地址，无需提供线上密钥。

本机用 Wrangler 模拟 Worker 和 Durable Objects，状态保存在 `.wrangler/local`。玩家状态、弹幕、榜单都和正式站隔离。本机开发服务器不会定时执行预审，默认新发言进入待审。启动时可能看到 AI 绑定提示，单纯游玩不需要推理服务。不要向调试接口提交真实玩家资料。

## 读代码从哪里开始

| 想改什么 | 源码与职责 |
| --- | --- |
| 点击、键盘、触屏与挑战计时 | [main.ts](../src/main.ts) 处理输入、界面和倒计时，[model.ts](../src/model.ts) 处理得分、连击和配方 |
| 物理动作和角色 | [game.ts](../src/game.ts) 调度出手、落点和绘制，[role.ts](../src/role.ts) 拆分头部、镜框、衣袍和底座 |
| 表情和连招 | [glass.ts](../src/glass.ts)、[reaction.ts](../src/reaction.ts)、[expression.ts](../src/expression.ts)、[pig.ts](../src/pig.ts) |
| 音效、语言、布局 | [audio.ts](../src/audio.ts)、[i18n.ts](../src/i18n.ts)、[guide-text.ts](../src/guide-text.ts)、[style.css](../src/style.css) |
| 弹幕和榜单 | [chat.ts](../src/chat.ts)、[rank.ts](../src/rank.ts)、[rank-view.ts](../src/rank-view.ts) |
| 云端状态和预审 | [请求入口](../edge/index.ts)、[SQLite 存储](../edge/store.ts)、[榜单校验](../edge/rank.ts)、[弹幕分类](../edge/review.ts)、[输入验证](../server/validation.ts) |

## 自己画一个角色

示例木偶的[可编辑矢量图](../artwork/actor.svg)和运行时用的 WebP 文件都在 `artwork/`。只改 SVG 不会改变运行画面，需重新导出透明的 `actor.webp`。画布 1024 × 1536，镜片中心约在 (415, 570) 和 (633, 562)，鼻尖在 (520, 645) 附近。改变轮廓时同步调整分层遮罩、碰撞区域和对应测试落点。

可在仓库外准备自己的 `actor.webp` 与无人物横版 `court.webp`，通过 `LOCAL_PACK` 指向这个目录再构建。默认庭院为 1983 × 793。构建会将两张图写入 `dist/pack/`。只使用有权分发的素材，切勿把私人素材或生成的私有构建提交到 Git。

## 验证

```sh
npm run verify && npm run test:edge
```

上面的命令执行两组类型检查、单元测试、前端构建、Worker 本地打包预演、存储与定时预审模拟。测试用模拟推理服务，不会实际部署。

```sh
npx playwright install chromium webkit firefox
node tests/layout.mjs
node tests/guide.mjs
node tests/pig.mjs
node tests/reaction.mjs
node tests/restore.mjs
```

以上浏览器检查各自启动本地测试页，建议逐项执行。布局脚本覆盖 45 种尺寸和 14 种语言。浏览器触屏模拟不能代替实体手机。

用两个终端测试完整联机流程时，先停止原有开发服务器，使用全新的测试目录。本机随机凭据仅供测试使用，已存在的文件不会被覆盖。

```sh
node -e "require('node:fs').writeFileSync('.dev.vars','MOD_KEY='+require('node:crypto').randomBytes(32).toString('hex')+'\\n',{mode:0o600,flag:'wx'})"
npm start
```

在另一个终端中逐项执行。测试会向本机库写入示例弹幕和成绩。

```sh
npm run smoke
node tests/rank.mjs
node tests/combo.mjs
```

## 独立部署

[配置模板](../wrangler.jsonc) 使用独立的示例服务名，未绑定正式域名。先修改服务名、[隐私说明](../src/privacy.ts)和 [index.html](../index.html) 中的联系邮箱，填写你自己的处理方式。检查自己的 Workers、Durable Objects、Workers AI 用量及计费设置，再在自己的 Cloudflare 账户中部署。

```sh
npx wrangler login
npm run verify
npx wrangler deploy
npx wrangler secret put MOD_KEY
```

管理密钥通过命令提示输入。不要写进代码、工单、网址或浏览器脚本。管理员接口在未设置密钥时拒绝管理请求。保留 WORLD 绑定和迁移，修改服务名或对象名可能指向一个新的数据库。游戏采用同源接口，代理需要支持 WebSocket。上线后验证 HTTPS、健康检查、匿名会话、排行榜和预审流程。

### 管理弹幕

云端每 10 分钟触发一次预审，自检不通过或分类不确定时保留待审。举报和删除申请仍需站点维护者关注。管理员从受信任的服务端向自己的 `POST /api/admin` 提交 JSON，通过 Bearer 凭据鉴权。`automation` 查询最近运行，`queue` 读取待审，`reports` 读取举报。具体操作以[命令定义](../edge/index.ts)为准。请勿公开后台响应、举报内容或原始数据库。

### 持久化与回退

本机备份前先停止服务，将 `.wrangler/local` 单独复制到受保护的目录，恢复时在独立副本里先验证。云端 SQLite 数据由 Durable Objects 管理，部署前记录当前版本，涉及存储结构变动时先在隔离环境验证迁移和恢复。单纯回退应用代码不会把数据库恢复到旧时点。
