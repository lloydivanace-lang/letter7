export interface ParsedMedia {
  provider: 'spotify' | 'youtube' | 'invalid';
  embedUrl: string | null;
  originalUrl: string;
  spotifyType?: string;
}

/**
 * Validates that a URL uses safe http/https protocols (or root-relative paths).
 */
export function sanitizeUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('/')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Parses Spotify (track/playlist/album/episode/show) or YouTube (watch/youtu.be/shorts/embed)
 * links into clean embed URLs with autoplay support when triggered by user interaction.
 */
export function parseMediaUrl(rawUrl: string, autoplay: boolean): ParsedMedia {
  const safe = sanitizeUrl(rawUrl);
  if (!safe) {
    return {
      provider: 'invalid',
      embedUrl: null,
      originalUrl: rawUrl,
    };
  }

  try {
    const url = new URL(safe, window.location.origin);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    // Spotify handling
    if (host === 'open.spotify.com' || host.endsWith('.spotify.com')) {
      const segments = url.pathname.split('/').filter(Boolean);
      // Strip optional locale prefix like /intl-en/track/...
      const cleanSegments = segments[0]?.startsWith('intl-') ? segments.slice(1) : segments;
      const [type, id] = cleanSegments;
      const supportedTypes = ['track', 'playlist', 'album', 'episode', 'show'];

      if (type && id && supportedTypes.includes(type)) {
        const params = new URLSearchParams({
          utm_source: 'generator',
          theme: '0',
        });
        if (autoplay) {
          params.set('autoplay', '1');
        }
        return {
          provider: 'spotify',
          spotifyType: type,
          embedUrl: `https://open.spotify.com/embed/${encodeURIComponent(type)}/${encodeURIComponent(id)}?${params.toString()}`,
          originalUrl: safe,
        };
      }
    }

    // YouTube handling
    let youtubeId: string | null = null;
    if (host === 'youtu.be') {
      youtubeId = url.pathname.split('/').filter(Boolean)[0] || null;
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      if (url.pathname === '/watch') {
        youtubeId = url.searchParams.get('v');
      } else if (url.pathname.startsWith('/shorts/')) {
        youtubeId = url.pathname.split('/')[2] || null;
      } else if (url.pathname.startsWith('/embed/')) {
        youtubeId = url.pathname.split('/')[2] || null;
      } else if (url.pathname.startsWith('/live/')) {
        youtubeId = url.pathname.split('/')[2] || null;
      }
    }

    if (youtubeId && /^[a-zA-Z0-9_-]{6,20}$/.test(youtubeId)) {
      const params = new URLSearchParams({
        rel: '0',
        modestbranding: '1',
        playsinline: '1',
        enablejsapi: '1',
      });
      if (autoplay) {
        params.set('autoplay', '1');
      }
      const listId = url.searchParams.get('list');
      if (listId) {
        params.set('list', listId);
      }

      return {
        provider: 'youtube',
        embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(youtubeId)}?${params.toString()}`,
        originalUrl: safe,
      };
    }
  } catch {
    // Fall through to invalid
  }

  return {
    provider: 'invalid',
    embedUrl: null,
    originalUrl: safe,
  };
}
