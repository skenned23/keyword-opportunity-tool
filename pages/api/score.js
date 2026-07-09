// pages/api/score.js
//
// Takes a list of keywords, looks up the top 3 organic Google results for
// each (via DataForSEO SERP API), then checks the Ahrefs Domain Rating
// (free, no API key needed) for each of those 3 ranking domains.
//
// Opportunity score = 100 - (lowest DR among the top 3 ranking domains)
// A weak lowest-DR competitor means a real shot at ranking there yourself.
//
// This step costs more than suggestions.js (one SERP call per keyword),
// so only call it for keywords you've actually selected, not the whole list.

function extractRootDomain(url) {
  try {
    const hostname = new URL(url).hostname
    return hostname.replace(/^www\./, '')
  } catch {
    return null
  }
}

async function getAhrefsDR(domain) {
  try {
    const response = await fetch(
      `https://api.ahrefs.com/v3/public/domain-rating-free?target=${encodeURIComponent(domain)}`,
      { headers: { Accept: 'application/json' } }
    )
    const data = await response.json()
    return data?.domain_rating?.domain_rating ?? null
  } catch {
    return null
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Use POST' })
  }

  const { keywords, locationCode = 2840, languageCode = 'en' } = req.body

  if (!Array.isArray(keywords) || keywords.length === 0) {
    return res.status(400).json({ error: 'Missing keywords array' })
  }

  const login = process.env.DATAFORSEO_LOGIN
  const password = process.env.DATAFORSEO_PASSWORD

  if (!login || !password) {
    return res.status(500).json({ error: 'DataForSEO credentials not configured on server' })
  }

  const auth = Buffer.from(`${login}:${password}`).toString('base64')

  const results = []

  // Run sequentially rather than in parallel — keeps us well under
  // both DataForSEO's and Ahrefs' rate limits, and keeps costs predictable.
  for (const keyword of keywords) {
    try {
      const serpResponse = await fetch(
        'https://api.dataforseo.com/v3/serp/google/organic/live/regular',
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify([
            {
              keyword,
              location_code: locationCode,
              language_code: languageCode,
              depth: 3,
            },
          ]),
        }
      )

      const serpData = await serpResponse.json()
      const items = serpData?.tasks?.[0]?.result?.[0]?.items || []

      const organicResults = items
        .filter(i => i.type === 'organic')
        .slice(0, 3)

      const domains = organicResults
        .map(i => extractRootDomain(i.url))
        .filter(Boolean)

      const drResults = []
      for (const domain of domains) {
        const dr = await getAhrefsDR(domain)
        drResults.push({ domain, dr })
      }

      const validDRs = drResults.filter(d => typeof d.dr === 'number').map(d => d.dr)
      const lowestDR = validDRs.length > 0 ? Math.min(...validDRs) : null
      const opportunityScore = lowestDR !== null ? Math.round(100 - lowestDR) : null

      results.push({
        keyword,
        topDomains: drResults,
        lowestDR,
        opportunityScore,
      })
    } catch (err) {
      console.error(`Scoring error for "${keyword}":`, err)
      results.push({
        keyword,
        topDomains: [],
        lowestDR: null,
        opportunityScore: null,
        error: true,
      })
    }
  }

  return res.status(200).json({ results })
}
