/**
 * 每日资讯聚合服务 - 心理学、神经科学、计算机、社会、Web3、全球经济、全球局势
 * Daily News Hub - Bilingual (中英)
 */
import express from 'express';
import cors from 'cors';
import Parser from 'rss-parser';

const app = express();
const parser = new Parser({
  timeout: 12000,
  headers: { 'User-Agent': 'Mozilla/5.0 (compatible; NewsHub/1.0)' },
});
const PORT = process.env.PORT || 3333;

app.use(cors());
app.use(express.static('public'));

// 分类与 RSS/API 配置（可扩展中文源）
const FEEDS = {
  psychology: {
    name: { en: 'Psychology', zh: '心理学' },
    urls: [
      'https://www.sciencedaily.com/rss/mind_brain/psychology.xml',
    ],
  },
  neuroscience: {
    name: { en: 'Neuroscience', zh: '神经科学' },
    urls: [
      'https://www.sciencedaily.com/rss/mind_brain/neuroscience.xml',
    ],
  },
  computer_science: {
    name: { en: 'Computer Science', zh: '计算机科学' },
    urls: [
      'https://feeds.feedburner.com/arstechnica/index',
      'https://techcrunch.com/feed/',
      'https://news.ycombinator.com/rss',
    ],
  },
  social_facts: {
    name: { en: 'Social & Society', zh: '社会事实' },
    urls: [
      'https://www.sciencedaily.com/rss/society.xml',
      'https://phys.org/rss-feed/breaking/',
    ],
  },
  web3: {
    name: { en: 'Web3 & Crypto', zh: 'Web3' },
    urls: [
      'https://www.coindesk.com/arc/outboundfeeds/rss/',
      'https://decrypt.co/feed',
    ],
  },
  global_economy: {
    name: { en: 'Global Economy', zh: '全球经济' },
    urls: [
      'https://www.cnbc.com/id/100003114/device/rss/rss.html',
    ],
  },
  global_affairs: {
    name: { en: 'Global Affairs', zh: '全球局势' },
    urls: [
      'https://feeds.bbci.co.uk/news/world/rss.xml',
      'https://rss.nytimes.com/services/xml/rss/nyt/World.xml',
      'https://www.theguardian.com/world/rss',
    ],
  },
};

async function fetchFeed(url, categoryId) {
  try {
    const feed = await parser.parseURL(url);
    return (feed.items || []).slice(0, 8).map((item) => ({
      title: item.title || '',
      link: item.link || item.guid || '#',
      pubDate: item.pubDate || item.isoDate || '',
      content: item.contentSnippet || item.content || item.summary || '',
      source: feed.title || url,
      categoryId,
    }));
  } catch (err) {
    console.warn(`Feed failed ${url}:`, err.message);
    return [];
  }
}

async function fetchCategory(categoryId) {
  const config = FEEDS[categoryId];
  if (!config) return { name: config?.name, items: [] };
  const all = await Promise.all(
    config.urls.map((url) => fetchFeed(url, categoryId))
  );
  const items = all.flat().sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
  return { name: config.name, items: items.slice(0, 15) };
}

// 健康检查（不拉取 RSS，用于判断服务是否在线）
app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

// API: 按分类获取
app.get('/api/news/:category', async (req, res) => {
  const { category } = req.params;
  if (!FEEDS[category]) {
    return res.status(404).json({ error: 'Category not found' });
  }
  try {
    const data = await fetchCategory(category);
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// API: 所有分类
app.get('/api/categories', (req, res) => {
  res.json(
    Object.entries(FEEDS).map(([id, c]) => ({
      id,
      name: c.name,
    }))
  );
});

// API: 全部最新（每类取前几条）- 单类失败不影响其他
app.get('/api/news', async (req, res) => {
  const categories = Object.keys(FEEDS);
  const results = [];
  for (const id of categories) {
    try {
      const data = await fetchCategory(id);
      results.push({ categoryId: id, ...data, items: (data.items || []).slice(0, 5) });
    } catch (e) {
      console.warn(`Category ${id} failed:`, e.message);
      results.push({
        categoryId: id,
        name: FEEDS[id]?.name || { en: id, zh: id },
        items: [],
      });
    }
  }
  res.json({ categories: results, updatedAt: new Date().toISOString() });
});

// 首页
app.get('/', (req, res) => {
  res.sendFile(new URL('public/index.html', import.meta.url).pathname);
});

app.listen(PORT, () => {
  console.log(`Daily News Hub running at http://localhost:${PORT}`);
  console.log('API: /api/categories, /api/news, /api/news/:category');
});
