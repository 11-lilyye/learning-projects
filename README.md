# 每日资讯 | Daily News Hub

中英双语的每日资讯聚合站，覆盖：**心理学、神经科学、计算机科学、社会事实、Web3、全球经济、全球局势**。

## 功能

- **7 大分类**：心理学、神经科学、计算机科学、社会事实、Web3、全球经济、全球局势
- **中英切换**：界面与分类名称支持中文 / English 一键切换
- **RSS 聚合**：从 ScienceDaily、TechCrunch、CoinDesk、BBC、NYT 等源拉取最新资讯
- **每日更新**：每次打开或点击「刷新」都会拉取最新内容

## 运行方式

```bash
# 安装依赖
npm install

# 启动服务（默认 http://localhost:3333）
npm start
```

开发时可用 `npm run dev` 开启监听重启。

## 项目结构

```
├── server.js       # Express 后端，拉取 RSS 并暴露 API
├── public/
│   ├── index.html  # 首页
│   ├── styles.css  # 样式
│   └── app.js      # 前端逻辑与中英切换
├── package.json
└── README.md
```

## API

- `GET /api/categories` — 分类列表（含中英文名称）
- `GET /api/news` — 所有分类最新资讯（每类前几条）
- `GET /api/news/:category` — 指定分类资讯，如 `/api/news/psychology`

## 添加资讯源

在 `server.js` 的 `FEEDS` 里为对应分类的 `urls` 数组增加 RSS 地址即可。支持中文资讯源，加入后即可在该分类下展示。

## 技术栈

- Node.js + Express
- rss-parser（解析 RSS）
- 原生 HTML/CSS/JS（无框架）
