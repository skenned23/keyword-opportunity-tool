# Keyword Opportunity Tool

A small self-hosted tool to find low-competition keyword opportunities.

## How it works

1. You enter a seed keyword.
2. DataForSEO returns keyword ideas with search volume, CPC, and competition level.
3. You select the keywords worth checking.
4. For each selected keyword, the tool looks up the top 3 Google organic
   results and checks each domain's Ahrefs Domain Rating (DR) — free,
   no API key needed.
5. Opportunity Score = 100 - (lowest DR among the top 3). A low DR
   competitor sitting in the top 3 means a real shot at ranking there.

## Setup

1. Install dependencies:
   ```
   npm install
   ```

2. Copy `.env.local.example` to `.env.local` and fill in your DataForSEO
   login/password (same credentials already used in your Claude Code
   DataForSEO skill):
   ```
   DATAFORSEO_LOGIN=your_login_here
   DATAFORSEO_PASSWORD=your_password_here
   ```

3. Run locally:
   ```
   npm run dev
   ```
   Open http://localhost:3000

## Deploying to Vercel

1. Push this folder to a new GitHub repo (e.g. `keyword-opportunity-tool`).
2. Import the repo into Vercel.
3. In Vercel's Project Settings → Environment Variables, add:
   - `DATAFORSEO_LOGIN`
   - `DATAFORSEO_PASSWORD`
4. Deploy. Vercel will give you a free `.vercel.app` URL — no custom
   domain required since this is an internal tool.

## Cost notes

- Pulling keyword suggestions (step 1) is relatively cheap per seed keyword.
- Checking DR (step 2) costs more since it's one SERP lookup per keyword
  via DataForSEO, plus a free Ahrefs call per domain. That's why the tool
  makes you select which keywords to check instead of scoring everything
  automatically — keeps costs predictable and low.
- The Ahrefs Domain Rating endpoint itself is completely free and has no
  API key requirement, but it is rate-limited per IP, so avoid hammering
  it with huge batches back to back.

## Using this across multiple projects

Since this is a standalone tool separate from RhymeItNow, Warner Robins
Beauty, or Sedra's site, you can research keywords for any of them (or
future projects) just by changing the seed keyword — no need to switch
between different codebases or deployments.
