# 绿叶 Leaf — 兰空图床 Lsky Pro+ 主题

清新绿叶风格的 [Lsky Pro+](https://lsky.pro) 前台主题。基于官方默认主题（Vue 3 + Naive UI + Tailwind CSS，2.5.2）重新设计，保留默认主题的全部功能页面（上传、相册、分享、套餐、工单、令牌、AI 等），只改外观与首页。

同一份代码有两种用法：

- **作为主题安装**到兰空的 `themes/leaf`，和后端同域运行；
- **前后端分离部署**到 Cloudflare Pages / Vercel 等静态托管，后端只提供接口。

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fcold-sword%2Flsky-leaf&project-name=lsky-leaf&repository-name=lsky-leaf&env=VITE_APP_API_URL&envDescription=%E5%85%B0%E7%A9%BA%E5%90%8E%E7%AB%AF%E6%8E%A5%E5%8F%A3%E5%9C%B0%E5%9D%80%EF%BC%8C%E4%BE%8B%E5%A6%82%20https%3A%2F%2Fimg.example.com%2Fapi%2Fv2&envLink=https%3A%2F%2Fgithub.com%2Fcold-sword%2Flsky-leaf%23%E7%8E%AF%E5%A2%83%E5%8F%98%E9%87%8F)
[![Deploy to Cloudflare Pages](https://img.shields.io/badge/Deploy%20to-Cloudflare%20Pages-F38020?logo=cloudflare&logoColor=white)](#cloudflare-pages)

![首页](theme/screenshot.png)

<table>
  <tr>
    <td><img src="docs/login-dark.png" alt="暗色登录页"></td>
    <td width="28%"><img src="docs/mobile.png" alt="手机端"></td>
  </tr>
</table>

演示：<https://lsky.css.sd>

## 特性

- 绿色主色调，亮色 / 暗色模式，适配手机
- 动态叶子标识：一片带叶柄、略微弯曲的自然叶子（不追求标准对称；叶面一侧略亮，主脉随叶身弯曲，几条细侧脉），白色叶脉画法与背景飘叶一致，颜色更饱满、带柔光以突出主角，不带外框，放在首页大标题 / 页面标题 / 侧栏品牌前；叶子绕叶柄随风摆动、轻轻翻面，悬停时风变大；电脑与手机一致
- 首页滚动场景：主角叶子像真实落叶一样左右飘荡、翻面（侧面收窄再展开）、摆锤式轻摆后落到标语上方，静止时仍随风轻晃
- 悬浮液态玻璃顶栏：品牌与每个功能键都是独立胶囊，毛玻璃 + 曲面反光，悬停浮起、镜面高光跟随鼠标
- 首页标题：渐变缓慢流动、定时扫光；鼠标悬停时随鼠标 3D 倾斜并出现跟随亮光
- 全站悬浮玻璃：卡片、按钮、数据条、FAQ、引导区、标签、登录卡片均为半透明毛玻璃，透出背后模糊的叶子；悬停浮起，阴影像被鼠标照亮一样朝反方向偏移，表面高光跟随鼠标
- 手机端首屏精简：不显示上传面板，只保留「立刻上传」按钮
- 后台页面（仪表盘、图片、相册、分享、订单、工单、令牌、设置等）统一风格：绿色光晕网格背景、悬浮玻璃侧栏（胶囊菜单按屏幕高度自适应缩放、任何尺寸都完整显示、绿色选中滑块随切换滑动、容量小卡片）、玻璃卡片 / 弹窗 / 下拉菜单 / 输入框、悬浮玻璃工具栏，统计图标统一为绿色系
- 上传队列：右侧悬浮玻璃面板（手机端为底部圆角面板），队列卡片带缩略图环形进度、状态标签与彩色状态条，成功后一键复制链接 / 嵌入代码；关闭后右下角悬浮胶囊显示总进度
- 404 页、自定义页面（关于我们等）、分享页（含密码验证与「分享不存在或已失效」提示）同样为绿叶玻璃风格；文字提示气泡为深绿底白字
- 首屏加载界面直接写在 index.html：主程序下载期间立即显示绿叶描边、环绕小叶与加载条；就绪后中间的叶子沿弧线飞回叶子标识（电脑端首页为大标题前），首屏内容随之依次浮现
- 首屏 → 第二屏过场（电脑与手机均支持），以标题前的叶子为主角：滚动时叶子脱离标题飞到屏幕中央并放大，周围叶子绕它卷成漩涡，闪光后迎面迸发，主角叶子随风飘荡、翻面缩小落到第二屏标题上方；往回滚倒放
- 首页：上传面板（点击 / 粘贴 / 拖拽）、数据统计、核心能力、应用场景、FAQ、上传引导
- 绿叶动态背景：叶子跟随鼠标飘动、被鼠标拨开；滚动页面时在各区块间变换阵型（环绕 → 随风 → 飘落 → 退到两侧 → 螺旋汇聚），滚得越快叶子翻飞越厉害；经过正文时自动变淡，不影响阅读；尊重系统「减少动态效果」，后台可关闭或调节密度
- 首页四个模块均可配置左右广告位（图片或 HTML）
- 页脚显示自定义页面、友情链接与备案号；登录 / 注册页左右分栏，可设背景图
- 首页模块未填写时显示内置默认文案，装好即可用
- 设置字段与 XTheme 同名（features / scenarios / faq / friend_links / ads）：分离部署时如果后端仍启用 XTheme，可直接读取它的设置

## 要求

- Lsky Pro+ **2.5.x**（付费版，主题功能从 2.3.0 开始提供）
- 自行构建需要 Node.js **22.13+**

---

## 方式一：作为主题安装

1. 下载 [Releases](https://github.com/cold-sword/lsky-leaf/releases) 中的 `leaf.zip`（或自行 `npm run build:theme`，产物在 `release/leaf`）。
2. 二选一：
   - 解压到程序根目录的 `themes/` 下，目录名必须是 `leaf`（Docker 安装放到映射出来的 `themes` 目录）；
   - 后台「主题管理」→「导入主题」上传 zip。2.5.1 起导入默认关闭，需在 `.env` 设置 `APP_THEME_IMPORT_ENABLED=true`，导入后建议改回 `false`。
3. 「主题管理」中选择「绿叶 Leaf」，填写设置并保存。

| 设置分组 | 内容 |
| --- | --- |
| 基础设置 | 标题、副标题、图标、Logo HTML、关键字、描述、首页横幅标题 / 描述、公告、登录方式 |
| 首页模块 | 核心能力、应用场景（Font Awesome 图标 + 标题 + 描述）、FAQ |
| 友情链接 | 页脚链接 |
| 广告设置 | 数据统计 / 核心能力 / 应用场景 / FAQ 模块的左右广告位 |
| 动态效果 | 绿叶动态背景开关、叶子密度 |
| 背景设置 | 首页、授权页背景图 |
| 高级设置 | 自定义 CSS / JavaScript |

## 方式二：前后端分离部署

前端是纯静态文件，部署到任意静态托管即可；图片上传、登录、后台、接口和图片外链仍由兰空后端提供。

> 分离部署时，首页内容读取的是后端**当前启用主题**的设置（`/api/v2/configs` 的 `data.site`）。
> 建议先按方式一把 Leaf 安装到后端并启用，这样后台就有 Leaf 的设置页；不安装也能用，此时显示内置默认文案或沿用当前主题（如 XTheme）的同名字段。

### 环境变量

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `VITE_APP_API_URL` | 是 | 后端接口地址：兰空站点地址 + `/api/v2`，例如 `https://img.example.com/api/v2` |
| `VITE_APP_TITLE` | 否 | 浏览器标题 / SEO 标题（页面内站点名称以后台为准） |
| `VITE_APP_DESCRIPTION` | 否 | SEO 描述 |
| `VITE_APP_KEYWORDS` | 否 | SEO 关键字 |
| `VITE_APP_ICON_URL` | 否 | 网站图标，默认 `/assets/favicon.svg` |
| `NODE_VERSION` | Cloudflare 需要 | 填 `22` |

### Cloudflare Pages

1. Fork 本仓库。
2. Cloudflare 控制台 →「Workers 和 Pages」→「创建」→「Pages」→「连接到 Git」，选择 fork 的仓库。
3. 构建设置：
   - 框架预设：`None`（或 Vite）
   - 构建命令：`npm run build`
   - 构建输出目录：`dist`
4. 「环境变量」添加 `VITE_APP_API_URL`、`NODE_VERSION=22`（以及可选的标题、描述）。
5. 保存并部署。完成后在「自定义域」绑定域名，按提示在 DNS 添加 CNAME 指向 `<项目名>.pages.dev`。

前端路由回退由 Pages 自动处理（没有 404.html 时所有路径返回 index.html）；`public/_headers` 已为 `/assets/*` 设置长缓存。之后每次推送到 `main` 都会自动重新部署。

### Vercel

点击上方 **Deploy with Vercel** 按钮，按提示填写 `VITE_APP_API_URL` 即可。也可以导入 fork 后的仓库：`vercel.json` 已配置构建命令、输出目录 `dist`、前端路由回退与缓存头。部署后在项目「Domains」绑定自定义域名。

### 其他静态托管 / Nginx

```bash
npm ci
VITE_APP_API_URL=https://img.example.com/api/v2 npm run build   # 产物在 dist/
```

Nginx 需要把前端路由回退到 index.html：

```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

### 后端需要做的设置

1. 后台「系统设置」→「常规设置」→「前端地址」填前端域名（如 `https://lsky.example.com`），分享链接和第三方登录完成后的跳转会用到它。
2. 第三方登录：GitHub / QQ 授权后直接回到前端，需要在 GitHub OAuth App、QQ 互联里把回调地址的域名换成前端域名；通用 OAuth2 / OIDC 的回调仍是后端 `https://后端域名/api/v2/oauth/callback`。
3. 跨域：后端默认允许所有来源，一般无需配置。
4. 可选：「系统设置」→「控制中心」关闭「是否启用站点」，后端域名的前台返回 404，接口、后台与图片外链不受影响。

### 后端反向代理 / CDN 建议

后端前面有 Nginx（或 OpenResty / 1Panel）和 CDN 时：

```nginx
# 真实 IP：取 X-Forwarded-For 最右侧地址（最近一层 CDN 看到的客户端 IP），不绑定某家 CDN
set_real_ip_from 0.0.0.0/0;
set_real_ip_from ::/0;
real_ip_header X-Forwarded-For;
real_ip_recursive off;

proxy_http_version 1.1;
proxy_set_header Host              $host;
proxy_set_header X-Real-IP         $remote_addr;
proxy_set_header X-Forwarded-For   $remote_addr;
proxy_set_header X-Forwarded-Proto https;
proxy_set_header Upgrade           $http_upgrade;
proxy_set_header Connection        $http_connection;
proxy_request_buffering off;

# 用户图片与缩略图文件名唯一、内容不变：浏览器 7 天、CDN 30 天
location ~* ^/(uploads|storage/thumbnails)/ {
    proxy_pass http://127.0.0.1:8000;
    proxy_hide_header Cache-Control;
    add_header Cache-Control "public, max-age=604800, s-maxage=2592000";
}

# 其余请求（接口 / 后台）原样转发，缓存头由程序决定
location / {
    proxy_pass http://127.0.0.1:8000;
}
```

注意：

- 不要写 `location ^~ /`，`^~` 会让上面的正则 location 全部失效。
- 未启用「云处理」时不需要 X-Sendfile；启用后才需要按[官方文档](https://lsky.pro/docs/guide/process)配置 `/i` internal location，且 Nginx 必须能读到云处理缓存目录（Docker 部署要挂载同一目录）。
- CDN 侧：对 `/uploads/`、`/storage/thumbnails/` 设置「遵循源站缓存头」；未启用云处理时可让缓存键忽略查询参数，防止加随机参数绕过缓存。图片删除后如需立即失效，请在 CDN 清除对应 URL。

---

## 开发

```bash
npm ci
cp .env.production .env.development.local   # 修改 VITE_APP_API_URL 指向你的后端
npm run dev
npm run build          # 前后端分离产物 → dist/
npm run build:theme    # 可安装主题 → release/leaf/
```

### 跟随官方版本升级

`upstream` 分支只放官方原版 `web` 目录，`main` 是主题分支：

```bash
git checkout upstream
# 用新版安装包的 web/ 目录覆盖（保留 .git），删除 node_modules、dist
git add -A && git commit -m "upstream: Lsky Pro+ x.y.z"
git checkout main && git merge upstream   # 解决冲突后推送，Pages / Vercel 自动构建
```

官方安装包的 `web/package.json` 缺少 `mitt` 依赖，本仓库已补上；合并新版时注意保留。

## 许可

主题改动部分由 cold-sword 维护。所基于的官方默认主题版权归 Spark Studio（火花工作室）所有，本主题仅供已购买 Lsky Pro+ 的用户使用。
