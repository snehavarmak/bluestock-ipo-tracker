# Bluestock: IPO and Market Tracker

A full-stack web app for tracking IPOs, logging your own trades, and following the market. Users register and log in, and each user's IPO and trade records are stored in MongoDB.

> **Not financial advice.** Bluestock is a tracking and learning tool. It does not buy or sell anything. Prices are delayed, and some data is entered by hand (see [Data sources](#data-sources)).

## Features

| Page | What it does |
|---|---|
| **Login / Register** | Account creation and sign-in with a JWT token |
| **Dashboard** | IPO counts (total, open, upcoming, listed), an IPO overview table, and a Trade Journal summary (total trades, win rate, net P&L, open trades, recent trades) |
| **IPO Listings** | Add, edit, delete, search and filter IPO records |
| **Trade Journal** | Log trades; P&L, win rate and best trade are calculated automatically |
| **FII/DII Tracker** | Daily foreign and domestic institutional buy/sell figures with a bar chart and table |
| **Market Radar** | Index cards, sector heatmap, top gainers and losers, and a watchlist with target prices |
| **Market News** | Live headlines (IPO, Markets, Economy, Stocks), search, and saved stories |
| **Tools** | IPO application and listing-gain calculator, profit and loss, SIP, and position-size calculators |
| **Help & Tools** | FAQ, troubleshooting and a glossary |
| **Profile** | Account details and sign out |

## Tech stack

- **Frontend:** HTML, CSS, vanilla JavaScript
- **Backend:** Node.js, Express
- **Database:** MongoDB Atlas (Mongoose)
- **Auth:** JSON Web Tokens
- **Data feeds:** Yahoo Finance (prices, delayed), Google News RSS (headlines)

## Project structure

```
IPO-WEB-APPLICATION/
├── backend/
│   ├── middleware/authMiddleware.js   # checks the JWT on protected routes
│   ├── models/                        # User, IPO, Trade, FiiDii
│   ├── routes/                        # auth, ipo, trades, news, fiidii, market
│   ├── server.js
│   ├── .env                           # your secrets (never commit)
│   └── .env.example                   # template for .env
├── css/styles.css
├── js/                                # auth, dashboard, dashboard-trades, ipo, profile, trades-api
├── index.html                         # login and register
├── dashboard.html
├── ipo.html
├── trade-journal.html
├── fii-dii.html
├── market-radar.html
├── news.html
├── tools.html
├── help.html
├── profile.html
└── check.html                         # connection checker (optional)
```

## Getting started

**You need:** Node.js 18 or newer, a free MongoDB Atlas cluster, and VS Code with the Live Server extension (or any static file server).

1. **Install the backend packages**
   ```bash
   cd backend
   npm install
   ```
2. **Create `backend/.env`** (copy `.env.example`) and fill in your values:
   ```
   MONGO_URI=your MongoDB Atlas connection string
   JWT_SECRET=a long random secret
   PORT=5000
   ```
3. **Allow your IP in MongoDB Atlas:** Security, then Network Access, then Add IP Address. If your IP changes often, add `0.0.0.0/0` while developing and remove it before deploying.
4. **Start the backend**
   ```bash
   node server.js
   ```
   You should see `MongoDB Connected Successfully` and `Server running at http://localhost:5000`.
5. **Open the frontend:** right-click `index.html` in VS Code and choose **Open with Live Server**, then register an account and log in. Always use the same address (`127.0.0.1:5500`), because a login saved on `localhost` is not visible on `127.0.0.1`.

## API routes

| Route | Purpose | Login needed |
|---|---|---|
| `POST /api/auth/register`, `POST /api/auth/login` | Create account, sign in | No |
| `/api/ipos` | IPO records (create, read, update, delete) | Yes |
| `GET/POST /api/trades`, `PUT/DELETE /api/trades/:id` | Your trades | Yes |
| `GET /api/news?category=IPO` | Live headlines | No |
| `GET /api/market`, `GET /api/market/quote?symbols=TCS,INFY` | Indices, sectors, stocks, watchlist prices | No |
| `GET /api/fiidii`, `POST /api/fiidii`, `DELETE /api/fiidii/:date` | FII/DII history | Writes need login |
| `GET /api/health` | Server and database status | No |

Protected routes expect the header `Authorization: Bearer <token>`. The token is saved in the browser as `bs_token`.

## Data sources

Being clear about where each number comes from:

| Data | Source | Notes |
|---|---|---|
| IPO records | Entered by the user | Take details from official offer documents; GMP is an unofficial figure |
| Trades | Entered by the user | Stored per user in MongoDB |
| Market prices, sectors, movers | Yahoo Finance (unofficial free feed) | Delayed by about 15 minutes; the page falls back to clearly labelled sample data if the feed fails |
| News headlines | Google News RSS | Headlines and links only; articles open on the publisher's site |
| FII/DII figures | **Entered by the user** from NSE's daily report | NSE blocks automated requests, so there is no automatic feed |
| Watchlist | Browser storage | Not synced between devices |

## Known limitations

- The FII/DII figures must be added by hand once per trading day.
- Yahoo Finance is an unofficial source and can change or refuse requests without notice.
- The watchlist and saved news are stored in the browser, not the database.
- The Atlas IP allow-list must include your current IP (see Getting started).
- There is no automated test suite yet. Check each page by hand (see below).

## Quick test checklist

1. Register, log in, and reach the Dashboard.
2. Add an IPO in IPO Listings; the Dashboard counts update.
3. Add a trade in Trade Journal; the Dashboard summary updates.
4. Open Market Radar; the status line should say "Live".
5. Open Market News; headlines should load.
6. Add a day in FII/DII; the chart and cards update.
7. Open `check.html` to confirm the server and login are healthy.

## Ideas for the future

- Move the watchlist and saved news into MongoDB so they follow the user across devices
- Add password reset and email verification
- Add automated tests for the API routes
- Add a paid or official market-data feed for real-time prices and automatic FII/DII
- Deploy the backend and frontend, and tighten the Atlas IP allow-list

## Screenshots

Add screenshots of the Dashboard, IPO Listings, Trade Journal and Market Radar here.

## License

MIT