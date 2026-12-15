# 钱去哪了 · 喵记账 (iPhone 离线 PWA)

森系暖阳清新绿小猫风格的零依赖个人记账 PWA，100% 本地运行与离线缓存，支持在 iPhone Safari 一键「添加到主屏幕」像原生 App 一样使用。

## 特性

- **零外部依赖 · 纯离线运行**：无任何 CDN 脚本或外部字体，配合 `sw.js` Service Worker 离线缓存所有页面、样式、脚本与小猫素材，断网也能顺畅记账。
- **iPhone 主屏幕原生体验**：完整 `manifest.webmanifest`、180×180 `apple-touch-icon`、192×192 / 512×512 PNG 桌面图标、安全区适配与浅色/深色主题自动跟随。
- **粘贴速记 & iPhone 敲背面识图记账**：一键读取剪贴板中的微信/支付宝支付截图 OCR 文字、银行扣款短信或口语一句话（如「瑞幸拿铁 18.5 微信」），自动过滤状态栏/余额干扰并填好金额、商户、分类与支付渠道。
- **微信 / 支付宝原始账单智能导入**：
  - 微信支付 `.csv` / `.xlsx`（原生 `DecompressionStream` 解析，无需第三方库）
  - 支付宝 `.csv`（自动识别并解码 GB18030，防中文乱码）
  - 自动过滤不计收支/内部资金流转、交易关闭及单号去重
  - 智能关键词归类 + 自动学习自定义商户分类规则
- **数据完全掌握在本地**：账单保存在浏览器 `localStorage`，支持导出 UTF-8 CSV（Excel 可直接打开）与 JSON 备份恢复。

## 在 iPhone 安装到主屏幕

1. 用 iPhone **Safari** 打开 GitHub Pages 网址：`https://chongxiangwang825-lgtm.github.io/qianqunale-cat-pwa/`
2. 点击底部工具栏（或地址栏左侧三条横线页面菜单）里的 **分享** 按钮
3. 向上滑动并选择 **添加到主屏幕**，开启 **作为网页 App 打开**，点击 **添加** 即可获得阳光小猫桌面图标与全屏离线体验。

## 在安卓手机安装原生 APK

1. 直接下载最新签名安装包：[qianqunale-cat-v1.0.0.apk](https://github.com/chongxiangwang825-lgtm/qianqunale-cat-pwa/releases/latest/download/qianqunale-cat-v1.0.0.apk)（或在 [Releases 页面](https://github.com/chongxiangwang825-lgtm/qianqunale-cat-pwa/releases) 下载）
2. 下载完成后在系统「文件管理 / 下载」中点击安装（如提示「允许安装未知来源应用」，允许即可）
3. 安卓原生版额外提供：
   - **零网络权限 · 100% 纯本地离线**（体积约 706 KB，支持 Android 7.0–16）
   - **原生剪贴板直读 & 系统分享直达记账**（在短信/账单里点「分享 → 钱去哪了」直接识别填表）
   - **CSV / JSON 备份直存手机「下载/钱去哪了」目录**
   - **可选「支付通知栏自动记账」**（在「预算」页最下方开启「通知使用权」，微信/支付宝/银行 App 弹出收付款通知时自动本地解析记账）

## 项目结构

```text
├── index.html                  # 主页面（含 iOS PWA 元标签）
├── styles.css                  # 零依赖森系清新绿主题与响应式样式
├── app.js                      # 记账核心逻辑 + 微信/支付宝账单解析 + SW 注册
├── manifest.webmanifest        # PWA 应用清单
├── sw.js                       # 离线缓存 Service Worker
├── assets/
│   ├── kitty-avatar.webp       # 阳光雏菊小猫头像
│   └── kitty-cover.webp        # 阳光草地小猫封面图
└── icons/
    ├── apple-touch-icon-180.png
    ├── icon-192.png
    └── icon-512.png
```
