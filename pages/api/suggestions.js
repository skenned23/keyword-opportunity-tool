// pages/api/suggestions.js
//
// Takes a seed keyword and pulls keyword ideas from DataForSEO Labs.
// Returns keyword, search volume, CPC, and competition level for each.
// This step is relatively cheap — it's the DR-checking step (score.js)
// that costs more, so we only run that on keywords you actually select.

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Use POST' })
  }

  const { seed, locationCode = 2840, languageCode = 'en', limit = 50 } = req.body
  // locationCode 2840 = United States. See DataForSEO location codes list
  // for other countries if you ever need to target a different market.

  if (!seed || typeof seed !== 'string') {
    return res.status(400).json({ error: 'Missing seed keyword' })
  }

  const login = process.env.DATAFORSEO_LOGIN
  const password = process.env.DATAFORSEO_PASSWORD

  if (!login || !password) {
    return res.status(500).json({ error: 'DataForSEO credentials not configured on server' })
  }

  const auth = Buffer.from(`${login}:${password}`).toString('base64')

  try {
    const response = await fetch(
      'https://api.dataforseo.com/v3/dataforseo_labs/google/keyword_suggestions/live',
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          {
            keyword: seed,
            location_code: locationCode,
            language_code: languageCode,
            limit,
            include_serp_info: false,
          },
        ]),
      }
    )

    const data = await response.json()

    const items = data?.tasks?.[0]?.result?.[0]?.items || []

    const keywords = items.map(item => ({
      keyword: item.keyword,
      volume: item.keyword_info?.search_volume ?? null,
      cpc: item.keyword_info?.cpc ?? null,
      competition: item.keyword_info?.competition_level ?? null,
    }))

    // DataForSEO always returns HTTP 200, even on auth/billing failures —
    // the real status is buried inside the JSON body. Surface it here so
    // we can see exactly what went wrong instead of silently returning [].
    if (keywords.length === 0) {
      return res.status(200).json({
        keywords: [],
        debug: {
          top_level_status_code: data?.status_code,
          top_level_status_message: data?.status_message,
          task_status_code: data?.tasks?.[0]?.status_code,
          task_status_message: data?.tasks?.[0]?.status_message,
        },
      })
    }

    return res.status(200).json({ keywords })
  } catch (err) {
    console.error('DataForSEO suggestions error:', err)
    return res.status(500).json({ error: 'Failed to fetch keyword suggestions' })
  }
}
