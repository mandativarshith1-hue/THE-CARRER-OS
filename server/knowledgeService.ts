function cleanInput(value: unknown, maxLen = 1000): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

export interface WikipediaArticleSource {
  title: string;
  description?: string;
  extract: string;
  url: string;
}

export interface WikipediaLookupResult {
  status: 'found' | 'not_found' | 'skipped' | 'unavailable';
  searchedQuery: string;
  articles: WikipediaArticleSource[];
  note?: string;
}

export interface YoutubeVideoResource {
  videoId: string;
  title: string;
  channelTitle: string;
  description: string;
  thumbnailUrl: string;
  duration?: string;
  watchUrl: string;
  embedUrl: string;
}

export interface YoutubeDiscoveryResult {
  mode: 'youtube_api' | 'search_fallback';
  query: string;
  searchUrl: string;
  videos: YoutubeVideoResource[];
  notice: string;
}

const WIKI_USER_AGENT =
  'CareerOS/1.0 (Educational Career Platform; https://github.com/mandativarshith1-hue/CareerOS)';
const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_CACHE_ENTRIES = 250;

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

const knowledgeCache = new Map<string, CacheEntry<unknown>>();

function getCached<T>(key: string): T | null {
  const entry = knowledgeCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    knowledgeCache.delete(key);
    return null;
  }
  return entry.value as T;
}

function setCached<T>(key: string, value: T, ttlMs = CACHE_TTL_MS): void {
  if (knowledgeCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = knowledgeCache.keys().next().value;
    if (oldestKey) knowledgeCache.delete(oldestKey);
  }
  knowledgeCache.set(key, {
    expiresAt: Date.now() + ttlMs,
    value,
  });
}

const STOP_PHRASES = [
  /^(hi|hello|hey|thanks|thank you|ok|okay|bye|cool|nice)[!.\s]*$/i,
  /\b(my xp|my streak|my readiness|my tasks|my roadmap|my profile|open dashboard|confidential|internal staff|salary band|exact salary)\b/i,
];

const QUERY_STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'what', 'when', 'where',
  'how', 'why', 'who', 'right', 'now', 'exact', 'good', 'best', 'about', 'into',
  'tutorials', 'tutorial', 'beginners', 'beginner', 'explain', 'learn', 'study',
]);

const QUESTION_PREFIXES = [
  /^(?:can you\s+)?(?:please\s+)?(?:explain|teach me|tell me about|describe|summarize|what is|what are|how does|how do|define|overview of|learn about|study|understand)\s+/i,
  /^(?:in simple terms,?\s*)/i,
];

/**
 * Extracts a concise educational/concept query for Wikipedia from a user message,
 * or returns null for greetings and workspace-only housekeeping messages.
 */
export function extractWikipediaQuery(message: string): string | null {
  const clean = cleanInput(message, 300);
  if (clean.length < 3) return null;
  if (STOP_PHRASES.some((re) => re.test(clean))) return null;

  let stripped = clean.replace(/[?!.]+$/g, '').trim();
  for (const prefix of QUESTION_PREFIXES) {
    stripped = stripped.replace(prefix, '').trim();
  }

  // Trim conversational suffixes
  stripped = stripped
    .replace(/\b(?:for beginners|in simple terms|please|and give examples|with examples)\b.*$/i, '')
    .trim();

  if (stripped.length < 2) return null;

  // Keep query focused (up to 6 words) so MediaWiki search stays accurate
  const words = stripped.split(/\s+/).filter(Boolean).slice(0, 6);
  const query = words.join(' ');
  return query.length >= 2 ? query : null;
}

/**
 * Detects whether the student is explicitly asking to learn/study a topic so
 * Orbit AI can pair verified Wikipedia explanations with educational YouTube links.
 */
export function isStudyIntentMessage(message: string): boolean {
  return /\b(learn|study|tutorial|tutorials|video|videos|youtube|course|courses|explain|how to learn|roadmap topic|practice|beginner)\b/i.test(
    message
  );
}

/**
 * Searches English Wikipedia and retrieves official REST v1 summaries.
 * Never fabricates article titles or URLs.
 */
export async function fetchWikipediaContext(
  rawQuery: string,
  maxArticles = 2
): Promise<WikipediaLookupResult> {
  const searchedQuery = cleanInput(rawQuery, 120);
  if (!searchedQuery) {
    return { status: 'skipped', searchedQuery: '', articles: [] };
  }

  const cacheKey = `wiki:${searchedQuery.toLowerCase()}:${maxArticles}`;
  const cached = getCached<WikipediaLookupResult>(cacheKey);
  if (cached) return cached;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5500);

  try {
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      searchedQuery
    )}&srlimit=${Math.min(5, Math.max(2, maxArticles + 2))}&utf8=1&format=json`;

    const searchRes = await fetch(searchUrl, {
      headers: {
        'User-Agent': WIKI_USER_AGENT,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    if (!searchRes.ok) {
      return {
        status: 'unavailable',
        searchedQuery,
        articles: [],
        note: `Wikipedia search returned HTTP ${searchRes.status}.`,
      };
    }

    const searchJson = (await searchRes.json().catch(() => ({}))) as {
      query?: { search?: Array<{ title?: string }> };
    };

    const titles = (searchJson.query?.search || [])
      .map((item) => item.title?.trim())
      .filter((t): t is string => Boolean(t));

    if (titles.length === 0) {
      const notFound: WikipediaLookupResult = {
        status: 'not_found',
        searchedQuery,
        articles: [],
        note: `No relevant Wikipedia article was found for "${searchedQuery}".`,
      };
      setCached(cacheKey, notFound, 5 * 60 * 1000);
      return notFound;
    }

    const articles: WikipediaArticleSource[] = [];

    for (const title of titles) {
      if (articles.length >= maxArticles) break;

      const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        title.replace(/ /g, '_')
      )}`;

      const summaryRes = await fetch(summaryUrl, {
        headers: {
          'User-Agent': WIKI_USER_AGENT,
          Accept: 'application/json',
        },
        signal: controller.signal,
      });

      if (!summaryRes.ok) continue;

      const summary = (await summaryRes.json().catch(() => ({}))) as {
        type?: string;
        title?: string;
        description?: string;
        extract?: string;
        content_urls?: { desktop?: { page?: string } };
      };

      if (!summary.title || !summary.extract || summary.type === 'disambiguation') {
        continue;
      }

      // Guard against noisy fuzzy matches by verifying at least one core keyword overlaps
      const coreKeywords = searchedQuery
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length >= 2 && !QUERY_STOPWORDS.has(w));
      if (coreKeywords.length > 0) {
        const haystack = `${summary.title} ${summary.description || ''} ${summary.extract}`.toLowerCase();
        const hasMatch = coreKeywords.some((kw) => haystack.includes(kw));
        if (!hasMatch) continue;
      }

      const canonicalUrl =
        summary.content_urls?.desktop?.page ||
        `https://en.wikipedia.org/wiki/${encodeURIComponent(summary.title.replace(/ /g, '_'))}`;

      articles.push({
        title: summary.title,
        description: summary.description,
        extract: cleanInput(summary.extract, 750),
        url: canonicalUrl,
      });
    }

    const result: WikipediaLookupResult =
      articles.length > 0
        ? { status: 'found', searchedQuery, articles }
        : {
            status: 'not_found',
            searchedQuery,
            articles: [],
            note: `No non-disambiguation Wikipedia summary matched "${searchedQuery}".`,
          };

    setCached(cacheKey, result);
    return result;
  } catch {
    return {
      status: 'unavailable',
      searchedQuery,
      articles: [],
      note: 'Wikipedia service could not be reached right now.',
    };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Formats an ISO-8601 YouTube duration string (e.g. PT1H4M22S) into readable mm:ss or h:mm:ss.
 */
export function formatYoutubeIsoDuration(iso?: string): string | undefined {
  if (!iso || typeof iso !== 'string') return undefined;
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!match) return undefined;
  const hours = Number(match[1] || 0);
  const mins = Number(match[2] || 0);
  const secs = Number(match[3] || 0);
  if (hours === 0 && mins === 0 && secs === 0) return undefined;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${pad(mins)}:${pad(secs)}`;
  }
  return `${mins}:${pad(secs)}`;
}

export function buildYoutubeSearchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

/**
 * Fetches legitimate educational YouTube resources when YOUTUBE_API_KEY is configured,
 * or returns a clearly labelled Search YouTube fallback without inventing videos.
 */
export async function fetchYoutubeResources(
  topic: string,
  careerTitle?: string
): Promise<YoutubeDiscoveryResult> {
  const cleanTopic = cleanInput(topic, 100) || 'career skills';
  const cleanCareer = cleanInput(careerTitle, 60);
  const searchQuery = cleanCareer
    ? `${cleanTopic} ${cleanCareer} tutorial beginner`.trim()
    : `${cleanTopic} tutorial beginner`.trim();
  const searchUrl = buildYoutubeSearchUrl(searchQuery);

  const apiKey = process.env.YOUTUBE_API_KEY?.trim() || '';
  if (!apiKey || apiKey === 'your_youtube_api_key_here') {
    return {
      mode: 'search_fallback',
      query: searchQuery,
      searchUrl,
      videos: [],
      notice:
        'YouTube Data API key is not configured on the server. Use Search YouTube below to browse real educational tutorials for this topic.',
    };
  }

  const cacheKey = `yt:${searchQuery.toLowerCase()}`;
  const cached = getCached<YoutubeDiscoveryResult>(cacheKey);
  if (cached) return cached;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const ytSearchEndpoint =
      `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video` +
      `&videoEmbeddable=true&safeSearch=strict&relevanceLanguage=en&maxResults=4` +
      `&q=${encodeURIComponent(searchQuery)}&key=${encodeURIComponent(apiKey)}`;

    const searchRes = await fetch(ytSearchEndpoint, { signal: controller.signal });
    if (!searchRes.ok) {
      return {
        mode: 'search_fallback',
        query: searchQuery,
        searchUrl,
        videos: [],
        notice:
          'Unable to retrieve live YouTube Data API results right now. Use Search YouTube below to view real videos directly on YouTube.',
      };
    }

    const searchJson = (await searchRes.json().catch(() => ({}))) as {
      items?: Array<{
        id?: { videoId?: string };
        snippet?: {
          title?: string;
          channelTitle?: string;
          description?: string;
          thumbnails?: {
            high?: { url?: string };
            medium?: { url?: string };
            default?: { url?: string };
          };
        };
      }>;
    };

    const rawItems = (searchJson.items || []).filter(
      (item) => item.id?.videoId && /^[A-Za-z0-9_-]{6,20}$/.test(item.id.videoId)
    );

    if (rawItems.length === 0) {
      return {
        mode: 'search_fallback',
        query: searchQuery,
        searchUrl,
        videos: [],
        notice:
          'No embeddable YouTube API matches were returned for this query. Try Search YouTube below.',
      };
    }

    const ids = rawItems.map((i) => i.id!.videoId!).join(',');
    const detailsUrl =
      `https://www.googleapis.com/youtube/v3/videos?part=contentDetails,status` +
      `&id=${encodeURIComponent(ids)}&key=${encodeURIComponent(apiKey)}`;

    const durationMap = new Map<string, { duration?: string; embeddable: boolean }>();
    const detailsRes = await fetch(detailsUrl, { signal: controller.signal }).catch(() => null);
    if (detailsRes && detailsRes.ok) {
      const detailsJson = (await detailsRes.json().catch(() => ({}))) as {
        items?: Array<{
          id?: string;
          contentDetails?: { duration?: string };
          status?: { embeddable?: boolean };
        }>;
      };
      for (const detail of detailsJson.items || []) {
        if (!detail.id) continue;
        durationMap.set(detail.id, {
          duration: formatYoutubeIsoDuration(detail.contentDetails?.duration),
          embeddable: detail.status?.embeddable !== false,
        });
      }
    }

    const videos: YoutubeVideoResource[] = [];
    for (const item of rawItems) {
      const videoId = item.id!.videoId!;
      const meta = durationMap.get(videoId);
      if (meta && !meta.embeddable) continue;
      const snippet = item.snippet || {};
      const thumbnailUrl =
        snippet.thumbnails?.medium?.url ||
        snippet.thumbnails?.high?.url ||
        snippet.thumbnails?.default?.url;
      if (!thumbnailUrl || !snippet.title) continue;

      videos.push({
        videoId,
        title: cleanInput(snippet.title, 140),
        channelTitle: cleanInput(snippet.channelTitle || 'YouTube Creator', 80),
        description: cleanInput(snippet.description || '', 220),
        thumbnailUrl,
        duration: meta?.duration,
        watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
      });
    }

    if (videos.length === 0) {
      return {
        mode: 'search_fallback',
        query: searchQuery,
        searchUrl,
        videos: [],
        notice:
          'No embeddable educational videos with complete metadata were found. Use Search YouTube below.',
      };
    }

    const result: YoutubeDiscoveryResult = {
      mode: 'youtube_api',
      query: searchQuery,
      searchUrl,
      videos,
      notice: 'Verified educational videos retrieved via YouTube Data API.',
    };
    setCached(cacheKey, result, 30 * 60 * 1000);
    return result;
  } catch {
    return {
      mode: 'search_fallback',
      query: searchQuery,
      searchUrl,
      videos: [],
      notice:
        'YouTube video lookup timed out or is unavailable right now. Use Search YouTube below instead.',
    };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Formats retrieved Wikipedia and YouTube metadata plus strict Honesty System
 * instructions for Orbit AI system prompts. Shared across OpenRouter and Gemini.
 */
export function buildOrbitGroundingInstructions(params: {
  wiki: WikipediaLookupResult;
  youtube?: YoutubeDiscoveryResult | null;
}): string {
  const { wiki, youtube } = params;
  const wikiSection =
    wiki.status === 'found' && wiki.articles.length > 0
      ? `Retrieved Wikipedia Reference(s) (verified via Wikipedia REST API):
${wiki.articles
  .map(
    (a, idx) =>
      `[${idx + 1}] Title: "${a.title}"\nURL: ${a.url}\nSummary: ${a.extract}`
  )
  .join('\n\n')}`
      : wiki.status === 'not_found'
        ? `Wikipedia Search Result: Searched "${wiki.searchedQuery}", and NO matching article was found. Tell the user clearly if Wikipedia lacks an article — NEVER invent a Wikipedia title or URL.`
        : wiki.status === 'unavailable'
          ? `Wikipedia Search Result: Lookup for "${wiki.searchedQuery}" was temporarily unavailable (${wiki.note || 'network error'}). Do NOT guess or cite Wikipedia URLs.`
          : 'Wikipedia Lookup: Not needed for this conversational query.';

  const ytSection = youtube
    ? youtube.mode === 'youtube_api' && youtube.videos.length > 0
      ? `Verified YouTube Learning Videos (from YouTube Data API):
${youtube.videos
  .slice(0, 3)
  .map((v) => `- "${v.title}" by ${v.channelTitle} (${v.duration || 'video'}) — ${v.watchUrl}`)
  .join('\n')}`
      : `YouTube Study Fallback: Direct video search link is ${youtube.searchUrl} (Notice: YouTube Data API video metadata is not configured, so present this as a search link only — NEVER invent individual video titles or watch URLs).`
    : 'YouTube Lookup: None requested.';

  return `${wikiSection}

${ytSection}

HONESTY & GROUNDING RULES (MANDATORY):
1. NEVER invent answers, statistics, job postings, company claims, salaries, citations, Wikipedia links, or YouTube video URLs.
2. If you do not have enough reliable information to answer confidently, or if the user asks about real-time data, private internal metrics, or unverified claims, explicitly start your answer with:
   "I'm not sure about that. I don't have enough reliable information to answer confidently."
   Then explain what information is missing and suggest how the user can verify it responsibly.
3. If details in the student's CareerOS profile are missing, explicitly note what is missing rather than guessing.
4. Clearly separate **Verified Wikipedia Information** (citing only facts from the retrieved Wikipedia summary above) from **Orbit AI Guidance** (practical study advice, career suggestions, and examples).
5. Only mention URLs that appear verbatim in the Retrieved Wikipedia Reference(s) or Verified YouTube sections above. The UI will also attach the verified source cards below your message.`;
}

