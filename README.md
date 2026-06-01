# Competitive Intelligence Dashboard

A Node.js + Express web app that lets you track up to 5 competitors at once. Enter company names, and it queries the You.com Search API to surface their latest news, product launches, and funding activity — displayed in a clean dark-theme card grid.

## Features

- Search up to 5 competitors simultaneously
- Top 3 results per competitor: title, snippet, source, and link
- 15-minute server-side cache (per competitor)
- **Refresh All** button to bust the cache and re-fetch
- Per-column error states if an individual API call fails
- Skeleton loading UI while fetching

## Stack

- **Backend:** Node.js, Express
- **Frontend:** Vanilla JS, HTML/CSS (no frameworks)
- **Search:** [You.com Search API](https://ydc-index.io)

## Getting started

### 1. Clone and install

```bash
git clone https://github.com/sin-one/<repo-name>.git
cd <repo-name>
npm install
```

### 2. Set your API key

Create a `.env` file (never commit this):

```
YDC_API_KEY=your_you_com_api_key_here
```

Or export it inline:

```bash
export YDC_API_KEY=your_you_com_api_key_here
```

### 3. Run

```bash
node server.js
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

## API

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/search` | `{ competitors: string[], bust?: boolean }` — fetch results, optionally bust cache |
| `DELETE` | `/api/cache` | Clear all cached results |

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `YDC_API_KEY` | Yes | You.com Search API key |
