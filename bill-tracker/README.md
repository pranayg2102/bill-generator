# Bill Tracker

Upload photos of your bills — AI reads them automatically and exports to Excel.

## Features
- **AI bill scanning** — upload a photo or PDF, Claude extracts merchant, amount, date, and category
- **Daily expense tracking** — see today, this week, and this month totals at a glance
- **History & filtering** — search, filter by category or month
- **Insights** — spending by category and monthly trend charts
- **Excel export** — download a formatted .xlsx with all bills + summary sheets
- **Works offline** — bills stored in browser localStorage

## Project structure

```
bill-tracker/
├── index.html          ← Main app
├── css/
│   └── style.css       ← All styles (light + dark mode)
├── js/
│   └── app.js          ← All logic (AI scanning, storage, export)
└── README.md
```

## Setup

### Option 1 — Open directly (no server needed)
Just open `index.html` in your browser. Everything works locally.

### Option 2 — Deploy to a web server
Copy all files to any static hosting:
- **Netlify**: drag and drop the folder at netlify.com/drop
- **GitHub Pages**: push to a repo, enable Pages in Settings
- **Vercel**: `vercel` CLI or import from GitHub
- **Any static host**: upload the files as-is

No build step, no dependencies to install.

## API Key setup

The app uses the Anthropic API to read bill photos. You need your own API key:

1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Create an account and generate an API key
3. In the app, click **"API key"** in the top-right header
4. Paste your key (starts with `sk-ant-...`) and save

Your key is stored only in your browser's localStorage — it never goes anywhere except directly to Anthropic's API when you upload a bill.

**Cost**: Each bill scan uses ~500 tokens. At Claude Sonnet pricing this is a fraction of a cent per scan.

## Manual entry

The AI scanning is optional. You can always fill in the form manually without an API key.

## Data storage

All bills are saved in your browser's `localStorage` under the key `billtracker_bills`. They persist between sessions on the same browser/device.

To back up your data: open the browser console and run:
```js
copy(localStorage.getItem('billtracker_bills'))
```
Then paste into a text file.

To restore: paste your backup JSON into:
```js
localStorage.setItem('billtracker_bills', '<your JSON here>')
```

## Excel export

The exported `.xlsx` contains:
- **Bills sheet** — every bill with date, merchant, amount, category, payment method, notes
- **Monthly Summary sheet** — total spending per month
- Total and category breakdown at the bottom of the Bills sheet
