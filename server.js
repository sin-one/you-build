const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;
const CACHE_TTL_MS = 15 * 60 * 1000;
const API_ENDPOINT = 'https://ydc-index.io/v1/search';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// in-memory cache: key = competitor name (lowercased), value = { data, fetchedAt }
const cache = new Map();

function isFresh(entry) {
  return Date.now() - entry.fetchedAt < CACHE_TTL_MS;
}

async function fetchCompetitor(name) {
  const apiKey = process.env.YDC_API_KEY;
  if (!apiKey) throw new Error('YDC_API_KEY environment variable is not set');

  const query = `${name} latest news product launch funding 2026`;
  const url = `${API_ENDPOINT}?query=${encodeURIComponent(query)}&num_web_results=3`;

  const res = await fetch(url, {
    headers: { 'X-API-Key': apiKey }
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`API error ${res.status}: ${body.slice(0, 200)}`);
  }

  const json = await res.json();

  // API returns { results: { news: [...], web: [...] }, metadata: {} }
  // Merge news first (more timely), then web, dedupe by url, take top 3
  const r = json.results ?? {};
  const merged = [...(r.news ?? []), ...(r.web ?? [])];
  const seen = new Set();
  const deduped = merged.filter(item => {
    if (!item.url || seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });
  const results = deduped.slice(0, 3).map(item => ({
    title: item.title ?? 'No title',
    snippet: item.description ?? item.snippet ?? '',
    source: new URL(item.url).hostname.replace(/^www\./, ''),
    url: item.url
  }));

  return { name, results };
}

// POST /api/search  body: { competitors: string[] }
app.post('/api/search', async (req, res) => {
  const { competitors = [], bust = false } = req.body;

  if (!Array.isArray(competitors) || competitors.length === 0) {
    return res.status(400).json({ error: 'Provide a non-empty competitors array' });
  }
  if (competitors.length > 5) {
    return res.status(400).json({ error: 'Maximum 5 competitors allowed' });
  }

  if (bust) cache.clear();

  const results = await Promise.allSettled(
    competitors.map(async (name) => {
      const key = name.trim().toLowerCase();
      const cached = cache.get(key);
      if (cached && isFresh(cached)) return cached;

      const data = await fetchCompetitor(name.trim());
      const entry = { ...data, fetchedAt: Date.now() };
      cache.set(key, entry);
      return entry;
    })
  );

  const payload = results.map((r, i) => {
    if (r.status === 'fulfilled') {
      return { ok: true, ...r.value };
    }
    return {
      ok: false,
      name: competitors[i],
      error: r.reason?.message ?? 'Unknown error',
      fetchedAt: Date.now()
    };
  });

  res.json(payload);
});

// DELETE /api/cache  — clear everything
app.delete('/api/cache', (_req, res) => {
  cache.clear();
  res.json({ cleared: true });
});

app.listen(PORT, () => {
  console.log(`Competitive Intelligence Dashboard → http://localhost:${PORT}`);
  if (!process.env.YDC_API_KEY) {
    console.warn('WARNING: YDC_API_KEY is not set — API calls will fail');
  }
});
