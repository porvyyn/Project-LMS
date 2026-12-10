const YOUTUBE_VIDEO_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
])

const PATH_PREFIXES = ['/embed/', '/shorts/', '/live/', '/v/']

/**
 * Extracts a YouTube video ID from watch, youtu.be, embed, or shorts URLs.
 */
export function extractYouTubeVideoId(url?: string | null): string | null {
  if (!url) return null

  const trimmed = url.trim()
  if (!trimmed) return null

  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return null
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
  let candidateId: string | null = null

  if (host === 'youtu.be') {
    const segments = parsed.pathname.split('/').filter(Boolean)
    candidateId = segments[0] ?? null
  } else if (YOUTUBE_HOSTS.has(host)) {
    if (parsed.pathname === '/watch') {
      candidateId = parsed.searchParams.get('v')
    } else if (PATH_PREFIXES.some(prefix => parsed.pathname.startsWith(prefix))) {
      const segments = parsed.pathname.split('/').filter(Boolean)
      candidateId = segments[1] ?? null
    }
  }

  if (!candidateId || !YOUTUBE_VIDEO_ID_REGEX.test(candidateId)) {
    return null
  }

  return candidateId
}

/**
 * Checks whether a string is a valid supported YouTube video URL.
 */
export function isValidYouTubeUrl(url?: string | null): boolean {
  return extractYouTubeVideoId(url) !== null
}

/**
 * Builds a responsive YouTube embed URL from a supported YouTube URL.
 */
export function getYouTubeEmbedUrl(
  url?: string | null,
  options?: { enableJsApi?: boolean },
): string | null {
  const videoId = extractYouTubeVideoId(url)
  if (!videoId) return null

  const params = new URLSearchParams({ rel: '0' })
  if (options?.enableJsApi) {
    params.set('enablejsapi', '1')
  }

  return `https://www.youtube.com/embed/${videoId}?${params.toString()}`
}
