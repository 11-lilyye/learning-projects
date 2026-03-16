/**
 * Daily News Hub - Bilingual frontend (中英) + 收藏夹
 */
const API_BASE = '';
const FAVORITES_KEY = 'newsHub_favorites';

let lang = 'zh';
let categories = [];
let allData = null;
let viewMode = 'news'; // 'news' | 'favorites'

function getFavorites() {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setFavorites(list) {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(list));
  updateFavoritesButton();
}

function addFavorite(item, categoryName) {
  const list = getFavorites();
  if (list.some((f) => f.link === item.link)) return;
  list.unshift({
    title: item.title,
    link: item.link,
    pubDate: item.pubDate,
    source: item.source,
    content: item.content || '',
    categoryId: item.categoryId || '',
    categoryName: categoryName || {},
    addedAt: new Date().toISOString(),
  });
  setFavorites(list);
}

function removeFavorite(link) {
  setFavorites(getFavorites().filter((f) => f.link !== link));
}

function isFavorited(link) {
  return getFavorites().some((f) => f.link === link);
}

function isToday(dateStr) {
  if (!dateStr) return false;
  try {
    const d = new Date(dateStr);
    const today = new Date();
    return d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() === today.getDate();
  } catch {
    return false;
  }
}

function updateFavoritesButton() {
  const btn = document.getElementById('favoritesToggle');
  if (!btn) return;
  const n = getFavorites().length;
  const label = lang === 'zh' ? '收藏夹' : 'Favorites';
  btn.textContent = n > 0 ? `${label} (${n})` : label;
}

const t = (el) => {
  if (!el) return;
  const key = el.getAttribute(`data-${lang}`);
  if (key != null) el.textContent = key;
};

function setLanguage(newLang) {
  lang = newLang;
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-zh][data-en]').forEach(t);
  const toggle = document.getElementById('langToggle');
  if (toggle) toggle.textContent = lang === 'zh' ? 'EN' : '中文';
  updateFavoritesButton();
  renderCategories();
  if (viewMode === 'favorites') renderFavorites();
  else renderContent();
}

function renderCategories() {
  const nav = document.getElementById('categoryNav');
  if (!nav || !categories.length) return;
  const firstId = allData?.categories?.[0]?.categoryId;
  nav.innerHTML = categories
    .map(
      (c) =>
        `<button type="button" data-id="${c.id}" class="${c.id === firstId ? 'active' : ''}">${c.name[lang] || c.name.en}</button>`
    )
    .join('');
  nav.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      nav.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const id = btn.getAttribute('data-id');
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
}

function findItemByLink(link) {
  if (!allData?.categories) return null;
  for (const cat of allData.categories) {
    const item = (cat.items || []).find((i) => i.link === link);
    if (item) return { item, categoryName: cat.name || {} };
  }
  return null;
}

function renderContent() {
  const wrap = document.getElementById('categoryList');
  const loading = document.getElementById('loading');
  const content = document.getElementById('content');
  const err = document.getElementById('error');
  const favoritesView = document.getElementById('favoritesView');
  loading.hidden = true;
  err.hidden = true;
  content.hidden = false;
  if (viewMode === 'favorites') {
    if (wrap) wrap.hidden = true;
    if (favoritesView) favoritesView.hidden = false;
    renderFavorites();
    return;
  }
  if (favoritesView) favoritesView.hidden = true;
  if (wrap) wrap.hidden = false;
  if (!allData?.categories?.length) {
    if (wrap) wrap.innerHTML = '';
    return;
  }
  wrap.innerHTML = allData.categories
    .map(
      (cat) => {
        const catName = cat.name || {};
        return `
      <div class="category-block" id="${cat.categoryId}">
        <h2>${cat.name?.[lang] || cat.name?.en || cat.categoryId}</h2>
        <ul class="news-list">
          ${(cat.items || [])
            .map((item) => {
              const notToday = !isToday(item.pubDate);
              const saved = isFavorited(item.link);
              const favLabel = saved
                ? (lang === 'zh' ? '已收藏' : 'Saved')
                : (lang === 'zh' ? '收藏' : 'Save');
              const favBtn =
                notToday
                  ? `<button type="button" class="btn-fav ${saved ? 'is-saved' : ''}" data-link="${escapeHtml(item.link)}" title="${favLabel}">${favLabel}</button>`
                  : '';
              return `
            <li class="news-item">
              <div class="news-item-wrap">
                <a href="${encodeURI(item.link)}" target="_blank" rel="noopener noreferrer">
                  <span class="item-title">${escapeHtml(item.title || '')}</span>
                  <div class="item-meta">
                    <span>${escapeHtml(item.source || '')}</span>
                    ${item.pubDate ? `<span>${formatDate(item.pubDate)}</span>` : ''}
                  </div>
                  ${item.content ? `<div class="item-snippet">${escapeHtml(item.content)}</div>` : ''}
                </a>
                ${favBtn}
              </div>
            </li>
          `;
            })
            .join('')}
        </ul>
      </div>
    `;
      }
    )
    .join('');
}

function escapeHtml(s) {
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}

function renderFavorites() {
  const listEl = document.getElementById('favoritesList');
  const emptyEl = document.getElementById('favoritesEmpty');
  const titleEl = document.getElementById('favoritesTitle');
  if (!listEl) return;
  const list = getFavorites();
  if (titleEl) titleEl.textContent = lang === 'zh' ? '收藏夹' : 'Favorites';
  if (emptyEl) emptyEl.hidden = list.length > 0;
  listEl.innerHTML = list
    .map(
      (f) => `
    <li class="news-item">
      <div class="news-item-wrap">
        <a href="${encodeURI(f.link)}" target="_blank" rel="noopener noreferrer">
          <span class="item-title">${escapeHtml(f.title || '')}</span>
          <div class="item-meta">
            <span>${escapeHtml(f.source || '')}</span>
            ${f.pubDate ? `<span>${formatDate(f.pubDate)}</span>` : ''}
            ${f.categoryName ? `<span>${escapeHtml((f.categoryName[lang] || f.categoryName.en) || '')}</span>` : ''}
          </div>
          ${f.content ? `<div class="item-snippet">${escapeHtml(f.content)}</div>` : ''}
        </a>
        <button type="button" class="btn-remove-fav" data-link="${escapeHtml(f.link)}" title="${lang === 'zh' ? '移除' : 'Remove'}">${lang === 'zh' ? '移除' : 'Remove'}</button>
      </div>
    </li>
  `
    )
    .join('');
}

async function getErrorMessage(err) {
  const isFile = window.location.protocol === 'file:';
  if (isFile) {
    return lang === 'zh'
      ? '请在本机终端运行 <code>npm start</code>，然后在浏览器打开 <strong>http://localhost:3333</strong>'
      : 'Run <code>npm start</code> in terminal, then open <strong>http://localhost:3333</strong> in browser.';
  }
  try {
    const res = await fetch(`${API_BASE}/api/health`, { method: 'GET' });
    if (res.ok) {
      return lang === 'zh'
        ? '资讯拉取失败（部分源可能暂时不可用），请点击「刷新」重试。'
        : 'News fetch failed (some sources may be unavailable). Click Refresh to retry.';
    }
  } catch (_) {}
  return lang === 'zh'
    ? '服务未启动。请在项目目录打开终端，执行 <code>npm start</code>，然后访问 <strong>http://localhost:3333</strong>'
    : 'Server not running. In project folder run <code>npm start</code>, then open <strong>http://localhost:3333</strong>.';
}

async function loadCategories() {
  try {
    const res = await fetch(`${API_BASE}/api/categories`);
    if (!res.ok) throw new Error('Categories failed');
    categories = await res.json();
    return categories;
  } catch (e) {
    console.error(e);
    return [];
  }
}

async function loadNews() {
  const loading = document.getElementById('loading');
  const content = document.getElementById('content');
  const err = document.getElementById('error');
  loading.hidden = false;
  content.hidden = true;
  err.hidden = true;
  const btn = document.getElementById('refreshBtn');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch(`${API_BASE}/api/news`);
    if (!res.ok) throw new Error('News failed');
    allData = await res.json();
    document.getElementById('updatedAt').textContent =
      (lang === 'zh' ? '更新于 ' : 'Updated ') +
      new Date(allData.updatedAt || Date.now()).toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-US');
    const hint = document.getElementById('errorHint');
    if (hint) hint.hidden = true;
    renderCategories();
    renderContent();
  } catch (e) {
    console.error(e);
    loading.hidden = true;
    content.hidden = true;
    err.hidden = false;
    document.querySelectorAll('#error [data-zh]').forEach(t);
    const hint = document.getElementById('errorHint');
    if (hint) {
      hint.hidden = false;
      hint.innerHTML = await getErrorMessage(e);
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

function handleContentClick(e) {
  const favBtn = e.target.closest('.btn-fav');
  const removeBtn = e.target.closest('.btn-remove-fav');
  if (favBtn) {
    e.preventDefault();
    const link = favBtn.getAttribute('data-link');
    const found = findItemByLink(link);
    if (found) {
      if (isFavorited(link)) removeFavorite(link);
      else addFavorite(found.item, found.categoryName);
      if (viewMode === 'news') renderContent();
      if (viewMode === 'favorites') renderFavorites();
    }
    return;
  }
  if (removeBtn) {
    e.preventDefault();
    removeFavorite(removeBtn.getAttribute('data-link'));
    renderFavorites();
  }
}

function showFavoritesView() {
  viewMode = 'favorites';
  document.getElementById('categoryNav')?.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
  document.getElementById('favoritesToggle')?.classList.add('active');
  const favView = document.getElementById('favoritesView');
  const list = document.getElementById('categoryList');
  if (favView) favView.hidden = false;
  if (list) list.hidden = true;
  renderFavorites();
}

function showNewsView() {
  viewMode = 'news';
  renderCategories();
  renderContent();
}

function init() {
  const langToggle = document.getElementById('langToggle');
  const refreshBtn = document.getElementById('refreshBtn');
  const favoritesToggle = document.getElementById('favoritesToggle');
  if (langToggle) {
    langToggle.textContent = lang === 'zh' ? 'EN' : '中文';
    langToggle.addEventListener('click', () => {
      lang = lang === 'zh' ? 'en' : 'zh';
      setLanguage(lang);
    });
  }
  if (refreshBtn) refreshBtn.addEventListener('click', () => loadNews());
  if (favoritesToggle) {
    updateFavoritesButton();
    favoritesToggle.addEventListener('click', () => {
      if (viewMode === 'favorites') {
        viewMode = 'news';
        favoritesToggle.classList.remove('active');
        const favView = document.getElementById('favoritesView');
        const list = document.getElementById('categoryList');
        if (favView) favView.hidden = true;
        if (list) list.hidden = false;
        renderContent();
      } else {
        favoritesToggle.classList.add('active');
        showFavoritesView();
      }
    });
  }
  document.getElementById('content')?.addEventListener('click', handleContentClick);
  setLanguage(lang);
  loadCategories().then(() => loadNews());
}

init();
