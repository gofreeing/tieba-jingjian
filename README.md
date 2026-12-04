# 改 贴吧页面精简

一个用于百度贴吧的油猴脚本，主要是把页面上的广告和杂乱模块去掉，并且**不登录也能看完整帖子**。

改自 [BackRunner](https://greasyfork.org/zh-CN/scripts/23687) 的同名脚本，针对贴吧新版页面做了适配。

## 它能做什么

- **免登录看帖**：不登录也能看到全部楼层和楼中楼回复（新版页面原本会在评论区盖一层"登录后查看全部评论内容"的遮罩）
- **去广告**：信息流里的广告卡片、贴子列表里插的推广位、贴内广告
- **页面精简**：旧版页面的会员卡、热议榜、推荐吧、卡包、下载 APP 引导等一堆模块
- **倒序看帖**：旧版页面标题栏加一个"倒序查看"按钮
- **链接清理**：自动去掉 `red_tag`、`traceid` 这类跟踪参数，`dq.tieba.com` / `jump.bdimg.com` 统一跳回主站
- 静默运行，不会弹窗打扰

## 安装

### 电脑（Chrome / Edge / Firefox）

1. 先装油猴扩展：[Tampermonkey](https://www.tampermonkey.net/)
2. 点下面的链接安装脚本：

   https://raw.githubusercontent.com/gofreeing/tieba-jingjian/main/tieba-jingjian.user.js

   也可以下载 `tieba-jingjian.user.js` 后拖进浏览器窗口。
3. 装完后打开贴吧，右上角（或右下角）会多出一个"脚本设置"按钮。

### iPad / iPhone（Safari）

Safari 本身不能跑油猴脚本，需要先装一个扩展：

- [Stay for Safari](https://apps.apple.com/app/stay-for-safari/id1591620171)（推荐，支持油猴脚本）
- 或者开源的 [Userscripts](https://apps.apple.com/app/userscripts/id1463298887)

装好扩展后，用它的"从 URL 安装"填入上面的链接，或者把 `.user.js` 文件导入进去。之后在「设置 → Safari → 扩展」里允许扩展在此网站运行。

> iPad 上脚本面板在**右下角**，点一下展开；电脑上是右上角，鼠标移上去展开。

## 使用

面板里的开关点一下、按"提交设置"、页面自动刷新后生效。

常用的就两个：

- **免登录看帖**：默认开。关掉之后会恢复贴吧的登录限制
- **重定向**：默认开，用来清理链接里的跟踪参数

其他开关只对贴吧旧版页面有效，新版页面下不会显示。

## 常见问题

**iPad 上打开要等很久 / 反复刷新才生效？**

2.9.1 起已经处理。原因是移动端扩展加载外部依赖（jQuery）很慢，旧版脚本要等它到位才装免登录补丁，经常错过贴吧的登录态请求。现在：

- 免登录补丁和样式在页面 body 出现时就装好，不等 jQuery
- **脚本不再使用 `@require`**。油猴类管理器会先把 require 的资源下载完再执行脚本，移动网络慢时会把注入整体拖后几秒，这正是"等待时间不固定"的元凶。现在 jQuery 由脚本自己异步加载，三个 CDN 并行竞速，只影响设置面板
- 万一还是装晚了，也会用样式隐藏"登录后查看全部评论内容"的遮罩，内容照常能看

如果仍然需要刷新一次才生效，多半是扩展本身注入太晚，可以在 Stay 的设置里确认该脚本没有被限制。

## 已知情况

- 免登录只解决"看"，发帖、点赞、关注、收藏这些还是需要真的登录
- 开免登录后，右侧"登录贴吧"二维码卡不会出现，这是伪装登录态的正常结果
- 新版页面每次改前端都可能让补丁失效，如果哪天突然又看到"登录后查看全部评论内容"，就是失效了，提 Issue 即可

## 兼容性

- 桌面：Tampermonkey / Violentmonkey，Chrome、Edge、Firefox 均可
- 移动端：iPadOS / iOS 15+ 的 Safari + Stay 或 Userscripts
- 脚本固定 `@run-at document-start`，不需要手动改加载时机

## 许可

MIT。原始脚本版权归 [BackRunner](https://greasyfork.org/zh-CN/scripts/23687) 所有，本仓库只是在其基础上做了新版页面适配与清理。
