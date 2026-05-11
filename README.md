# FitFinder

An AI-powered closet manager and outfit suggester. Built from the CSUF CPSC 490/491 capstone proposal.

This is a working MVP that runs on **web and iOS** from a single React Native + Expo codebase, with a Node.js + SQLite backend.

## What's included

- **Closet management** — photograph clothing, tag with category, color, season, formality
- **Algorithmic outfit generation** — color harmony + formality matching across your closet
- **Learning loop** — like/dislike feedback updates a per-user style profile that influences future suggestions
- **Trend browser** — 8 curated aesthetics (minimalist, streetwear, cottagecore, dark academia, y2k, old money, techwear, preppy), each scored against your wardrobe
- **Purchase suggestions** — recommends pieces to fill gaps in your closet
- **Wear tracking** — log when you wore each item, see times-worn count
- **Optional AI vision** — set an OpenAI API key to auto-detect clothing details from photos; otherwise everything works with manual tagging

## Architecture

```
fitfinder/
├── backend/          Node.js + Express + SQLite + multer
└── frontend/         React Native + Expo (web + iOS + Android)
```

## Prerequisites

- **Node.js 18 or newer** — get it from https://nodejs.org
- **npm** (comes with Node)
- For iOS: the **Expo Go** app on your iPhone, OR a Mac with Xcode for the simulator
- (Optional) An OpenAI API key for the auto-tag feature

## Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
# (Optional) edit .env to add OPENAI_API_KEY
npm start
```

The backend runs on **http://localhost:3001** by default.

You should see:
```
Database initialized
FitFinder backend running on http://localhost:3001
Vision API: disabled (using manual tagging)
```

A SQLite file `backend/fitfinder.db` is created automatically on first run.

### 2. Frontend

In a new terminal:

```bash
cd frontend
npm install
npm run web    # to run in browser
# OR
npm start      # to launch Expo and run on iOS / Android via QR code
```

#### Running on web

`npm run web` opens http://localhost:8081 in your browser.

#### Running on iOS

Two options:

**Option A: Expo Go (no Mac needed)**
1. Install the **Expo Go** app from the iOS App Store
2. Run `npm start` in `frontend/`
3. Scan the QR code with your iPhone's camera
4. The app opens in Expo Go
5. **Important:** when running on a physical phone, the phone needs to reach the backend over your LAN, so set the Backend URL in the login screen (or Settings → Backend) to your computer's LAN IP, e.g. `http://192.168.1.5:3001`. To find your IP: macOS/Linux `ipconfig getifaddr en0`, Windows `ipconfig`.

**Option B: iOS Simulator (Mac only)**
1. Install Xcode from the Mac App Store
2. Run `npm run ios` in `frontend/`
3. The simulator launches and the app opens. `localhost` works fine here.

## First steps in the app

1. On the login screen, tap **Continue as demo user** (or sign up with email/password).
2. Tap **+ Add your first item** — pick a photo of a clothing item, fill in category/color/etc., and save.
3. Add several more items (at least 1 top, 1 bottom, ideally shoes too) so the engine has things to combine.
4. Go to the **Suggested** tab to see generated outfits. Like, dislike, or save them — the AI updates your style profile.
5. Browse the **Trends** tab to see how your closet matches different aesthetics.
6. Open Settings to inspect your learned style profile.

## Optional: enable AI auto-tagging

If you set `OPENAI_API_KEY` in `backend/.env` (and restart the backend), an "Auto-detect details from photo" toggle appears on the Add Item screen. When checked, FitFinder uses GPT-4o-mini vision to analyze the photo and pre-fill name, category, color, season, formality, and tags. You can still edit anything before saving.

If you don't set a key, manual tagging works fine — it's just a couple more taps per item.

## Architectural notes & deviations from the proposal

The proposal called for Swift/iOS native, Firebase, and LiteRT on-device ML. To make this runnable locally on any machine without platform-specific setup, I substituted:

| Proposal | This implementation | Why |
|----------|---------------------|-----|
| Swift / Xcode | React Native + Expo | One codebase covers both web and iOS; iOS native dev requires a Mac + Apple Developer setup |
| Firebase | Node.js + SQLite | No cloud account or quotas needed; SQLite file persists locally |
| LiteRT on-device ML | Optional OpenAI Vision (cloud) | LiteRT requires bundling a Fashion-MNIST or similar trained model; the cloud approach is more accurate and pluggable for an MVP |
| Native social-media trend scraping | Curated trend list with closet-match scoring | Real scraping is brittle and requires platform API keys; the architecture is the same — replace the static array with a scraper later |

Everything else from the proposal is implemented: JSON tagging schema, content-based filtering, feedback-driven preference vectors, purchase optimization based on outfit-value differential, color/formality compatibility, season filtering.

## API reference (for development)

- `GET /api/health` — server status
- `POST /api/auth/signup` `{ email, password, name }`
- `POST /api/auth/login` `{ email, password }`
- `POST /api/auth/demo` — creates/logs in demo user
- `GET /api/clothes?category=top&season=summer` — list items
- `POST /api/clothes` (multipart) — upload image + metadata, optional `auto_analyze=true`
- `PUT /api/clothes/:id` — update tags
- `POST /api/clothes/:id/wear` — increment worn count
- `DELETE /api/clothes/:id`
- `GET /api/outfits/generate?occasion=casual&season=summer&count=5`
- `GET /api/outfits/saved`
- `POST /api/outfits` `{ item_ids: [...], name, occasion }`
- `POST /api/outfits/feedback` `{ target_type, target_id, rating, items }`
- `GET /api/outfits/suggestions/purchases`
- `GET /api/outfits/profile` — learned style preferences
- `GET /api/trends` — trends scored against your closet
- `GET /api/trends/:id`

## Troubleshooting

**"Network request failed" on iPhone via Expo Go**
The phone can't reach `localhost`. Open Settings (gear icon top-right of Suggested tab), find Backend URL, and change `localhost` to your computer's LAN IP.

**Backend won't start, "EADDRINUSE"**
Port 3001 is in use. Either stop the other process or change `PORT` in `backend/.env`.

**"Vision API: disabled"**
That's fine — the app falls back to manual tagging and works completely.

**Web bundler is slow on first start**
Expo's first web bundle takes 30–60s. Subsequent runs are much faster.

**Image upload fails on web**
Some browsers block large blob uploads. Try a smaller image (under 5 MB) or a different browser.

## Project layout

```
fitfinder/
├── backend/
│   ├── server.js                 entry point
│   ├── db.js                     SQLite tables
│   ├── routes/
│   │   ├── auth.js               signup/login/demo
│   │   ├── clothes.js            CRUD + image upload
│   │   ├── outfits.js            generate, save, feedback
│   │   └── trends.js             curated trends + match scoring
│   ├── services/
│   │   ├── outfitEngine.js       generation algorithm + style profile
│   │   └── vision.js             optional OpenAI Vision wrapper
│   ├── middleware/auth.js        JWT
│   ├── uploads/                  user photos (created on first upload)
│   ├── package.json
│   └── .env.example
└── frontend/
    ├── app/
    │   ├── _layout.js            root navigator
    │   ├── index.js              auth-gated redirect
    │   ├── login.js
    │   ├── (tabs)/
    │   │   ├── _layout.js        tab nav
    │   │   ├── index.js          Suggested feed
    │   │   ├── closet.js         grid view
    │   │   ├── trends.js         aesthetic browser
    │   │   └── saved.js          saved outfits
    │   ├── add-item.js           upload + tag flow
    │   ├── item/[id].js          item detail / edit
    │   ├── trend/[id].js         trend detail
    │   └── settings.js           style profile + API config
    ├── src/
    │   ├── api/client.js         API wrapper, token storage
    │   ├── components/OutfitCard.js
    │   ├── AuthContext.js
    │   └── theme.js              colors, spacing, radii
    ├── package.json
    ├── app.json                  Expo config
    └── babel.config.js
```

## License

Built as a capstone project — feel free to fork and extend.
