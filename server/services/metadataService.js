// Open Graph metadata fetching + video provider detection.
// Modular: VIDEO_PROVIDERS makes it easy to add vimeo/streamable etc. later.

const FETCH_TIMEOUT_MS = 8000;
const MAX_HTML_BYTES = 1024 * 1024; // 1 MB — enough for <head>, stops runaway reads

// ---- URL and iframe input normalization ----------------------------------

exports.extractIframeSrc = (input) => {
  const html = String(input || '').trim();
  if (!/<iframe\b/i.test(html)) return null;

  const match = html.match(/<iframe\b[^>]*\bsrc\s*=\s*(?:(["'])(.*?)\1|([^\s>]+))/i);
  if (!match) return null;

  return String(match[2] || match[3] || '')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .trim();
};

exports.normalizeMediaInput = (input) => exports.extractIframeSrc(input) || String(input || '').trim();

// ---- URL validation --------------------------------------------------------

const BLOCKED_HOSTNAMES = [
  'localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]',
  'metadata.google.internal', '169.254.169.254'
];

const isPrivateIp = (hostname) =>
  /^127\./.test(hostname) ||
  /^10\./.test(hostname) ||
  /^192\.168\./.test(hostname) ||
  /^172\.(1[6-9]|2\d|3[01])\./.test(hostname) ||
  /^169\.254\./.test(hostname);

/**
 * Validate and normalize a user-supplied URL.
 * Throws on anything that is not a public http(s) resource.
 */
exports.validateUrl = (input) => {
  let parsed;
  try {
    parsed = new URL(String(input).trim());
  } catch {
    throw new Error('That does not look like a valid URL');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http and https links are supported');
  }

  const host = parsed.hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.includes(host) || isPrivateIp(host) || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('That URL is not allowed');
  }

  return parsed.toString();
};

// ---- Video providers -------------------------------------------------------

const VIDEO_PROVIDERS = [
  {
    id: 'youtube',
    // watch?v= | youtu.be/ | /shorts/ | /embed/ | /live/
    match: (url) => {
      const u = new URL(url);
      const host = u.hostname.replace(/^(www\.|m\.)/, '');
      if (host !== 'youtube.com' && host !== 'youtu.be') return null;

      let id = null;
      if (host === 'youtu.be') {
        id = u.pathname.split('/')[1] || null;
      } else if (u.pathname.startsWith('/shorts/') || u.pathname.startsWith('/embed/') || u.pathname.startsWith('/live/')) {
        id = u.pathname.split('/')[2] || null;
      } else {
        id = u.searchParams.get('v');
      }
      if (!id || !/^[\w-]{6,20}$/.test(id)) return null;

      return {
        platform: 'youtube',
        embedUrl: `https://www.youtube.com/embed/${id}?rel=0`,
        thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
      };
    }
  },
  {
    id: 'vimeo',
    // vimeo.com/123456789 | player.vimeo.com/video/123456789
    match: (url) => {
      const u = new URL(url);
      const host = u.hostname.replace(/^www\./, '');
      if (host !== 'vimeo.com' && host !== 'player.vimeo.com') return null;

      const parts = u.pathname.split('/').filter(Boolean);
      const id = parts.find((p) => /^\d{6,12}$/.test(p));
      if (!id) return null;

      return {
        platform: 'vimeo',
        embedUrl: `https://player.vimeo.com/video/${id}?dnt=1`,
        thumbnail: null // fetched from OG
      };
    }
  },
  {
    id: 'dailymotion',
    // dailymotion.com/video/x7abc12 | dai.ly/x7abc12
    match: (url) => {
      const u = new URL(url);
      const host = u.hostname.replace(/^www\./, '');
      if (host !== 'dailymotion.com' && host !== 'dai.ly') return null;

      let id = null;
      if (host === 'dai.ly') {
        id = u.pathname.split('/')[1];
      } else {
        const m = u.pathname.match(/\/video\/([a-zA-Z0-9]+)/);
        id = m?.[1] || null;
      }
      if (!id) return null;

      return {
        platform: 'dailymotion',
        embedUrl: `https://www.dailymotion.com/embed/video/${id}`,
        thumbnail: `https://www.dailymotion.com/thumbnail/video/${id}`
      };
    }
  },
  {
    id: 'twitch',
    // twitch.tv/videos/123456 | clips.twitch.tv/ClipSlug | twitch.tv/channel/clip/ClipSlug
    match: (url) => {
      const u = new URL(url);
      const host = u.hostname.replace(/^www\./, '');
      if (host !== 'twitch.tv' && host !== 'clips.twitch.tv') return null;

      const parts = u.pathname.split('/').filter(Boolean);
      const parent = 'rovix.app'; // required by Twitch embed API

      // VOD: twitch.tv/videos/123456
      if (parts[0] === 'videos' && /^\d+$/.test(parts[1])) {
        return {
          platform: 'twitch',
          embedUrl: `https://player.twitch.tv/?video=${parts[1]}&parent=${parent}&autoplay=false`,
          thumbnail: null
        };
      }

      // Clip: clips.twitch.tv/Slug or twitch.tv/*/clip/Slug
      const clipIdx = parts.indexOf('clip');
      const slug = host === 'clips.twitch.tv' ? parts[0] : (clipIdx !== -1 ? parts[clipIdx + 1] : null);
      if (slug) {
        return {
          platform: 'twitch',
          embedUrl: `https://clips.twitch.tv/embed?clip=${slug}&parent=${parent}&autoplay=false`,
          thumbnail: null
        };
      }

      return null;
    }
  },
  {
    id: 'streamable',
    // streamable.com/abc123
    match: (url) => {
      const u = new URL(url);
      const host = u.hostname.replace(/^www\./, '');
      if (host !== 'streamable.com') return null;

      const id = u.pathname.split('/').filter(Boolean)[0];
      if (!id || id.length > 10) return null;

      return {
        platform: 'streamable',
        embedUrl: `https://streamable.com/e/${id}`,
        thumbnail: null
      };
    }
  },
  {
    id: 'redgifs',
    // redgifs.com/ifr/slug | redgifs.com/watch/slug
    match: (url) => {
      const u = new URL(url);
      const host = u.hostname.replace(/^www\./, '');
      if (host !== 'redgifs.com') return null;

      const [, type, id] = u.pathname.split('/');
      if (!['ifr', 'watch'].includes(type) || !id || !/^[\w-]+$/.test(id)) return null;

      return {
        platform: 'redgifs',
        embedUrl: `https://www.redgifs.com/ifr/${id}`,
        thumbnail: null
      };
    }
  }
];

exports.detectIframe = (url) => {
  const isEmbed = /(?:\/embed\/|\/video\/|youtube-nocookie\.com|player\.vimeo\.com|\/e\/|iframe)/i.test(url);
  if (!isEmbed) return null;

  return {
    platform: 'custom',
    embedUrl: url,
    thumbnail: null
  };
};

exports.detectVideo = (url) => {
  for (const provider of VIDEO_PROVIDERS) {
    const result = provider.match(url);
    if (result) return result;
  }

  if (exports.isDirectVideoUrl(url)) {
    return {
      platform: 'direct',
      embedUrl: url,
      thumbnail: null
    };
  }

  return exports.detectIframe(url);
};

const IMAGE_EXT = /\.(jpe?g|png|gif|webp|avif|bmp)(\?.*)?$/i;
exports.isImageUrl = (url) => IMAGE_EXT.test(url);

// ---- HTML fetching + OG parsing --------------------------------------------

const decodeEntities = (str) =>
  String(str)
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));

/**
 * Fetch the page (up to MAX_HTML_BYTES) and pull out Open Graph / fallback meta.
 */
const fetchHtml = async (url) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; RovixBot/1.0; +https://rovix.app)',
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'en'
      }
    });

    if (!res.ok) {
      throw new Error(`The site responded with status ${res.status}`);
    }

    // Read the body with a hard cap
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let html = '';
    let received = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.length;
      html += decoder.decode(value, { stream: true });
      // OG tags live in <head>; 1 MB is plenty, and we can stop early
      if (received >= MAX_HTML_BYTES || /<\/head>/i.test(html)) {
        reader.cancel().catch(() => {});
        break;
      }
    }

    return html;
  } finally {
    clearTimeout(timer);
  }
};

/** Extract all <meta> tag attributes, then pick og: / twitter: / fallback ones. */
const parseMetaTags = (html) => {
  const metas = {};
  const tagRe = /<meta\s[^>]*>/gi;
  const attrRe = /(\w[\w-]*)\s*=\s*["']([^"']*)["']/gi;

  let tagMatch;
  while ((tagMatch = tagRe.exec(html))) {
    const tag = tagMatch[0];
    let name, content;
    let attrMatch;
    while ((attrMatch = attrRe.exec(tag))) {
      const key = attrMatch[1].toLowerCase();
      if (key === 'property' || key === 'name' || key === 'itemprop') name = attrMatch[2].toLowerCase();
      if (key === 'content') content = attrMatch[2];
    }
    if (name && content !== undefined && !(name in metas)) {
      metas[name] = decodeEntities(content).trim();
    }
  }
  return metas;
};

const absoluteUrl = (maybeRelative, base) => {
  if (!maybeRelative) return '';
  try {
    return new URL(maybeRelative, base).toString();
  } catch {
    return '';
  }
};

const hostnameOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

/**
 * Build a link preview for any URL. Returns:
 * { postType, url, title, description, image, siteName, videoPlatform?, embedUrl? }
 */
exports.getPreview = async (rawUrl) => {
  const url = exports.validateUrl(rawUrl);

  // Video link? (YouTube etc.)
  const video = exports.detectVideo(url);
  if (video) {
    let meta = {};
    try {
      const html = await fetchHtml(url);
      meta = parseMetaTags(html);
    } catch { /* embed works regardless */ }

    const ogImage = absoluteUrl(meta['og:image'] || meta['twitter:image'], url);

    return {
      postType: 'video',
      url,
      videoPlatform: video.platform,
      embedUrl: video.embedUrl,
      title: meta['og:title'] || meta['twitter:title'] || '',
      description: meta['og:description'] || meta['description'] || '',
      image: ogImage || video.thumbnail || '',
      siteName: meta['og:site_name'] || hostnameOf(url)
    };
  }

  // Direct image link? Embed the image itself.
  if (exports.isImageUrl(url)) {
    return {
      postType: 'image',
      url,
      title: decodeURIComponent(url.split('/').pop().split('?')[0] || ''),
      description: '',
      image: url,
      siteName: hostnameOf(url)
    };
  }

  // Regular link — fetch and parse Open Graph
  const html = await fetchHtml(url);
  const metas = parseMetaTags(html);

  const title =
    metas['og:title'] ||
    metas['twitter:title'] ||
    (html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] || '').trim() ||
    hostnameOf(url);

  return {
    postType: 'link',
    url,
    title: decodeEntities(title),
    description: metas['og:description'] || metas['description'] || '',
    image: absoluteUrl(metas['og:image'] || metas['twitter:image'], url),
    siteName: metas['og:site_name'] || hostnameOf(url)
  };
};

exports.isDirectVideoUrl = (url) => {
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();
    const hasVideoExtension = /\.(mp4|webm|ogg|ogv|mov|m4v|m3u8)(\?.*)?$/i.test(u.pathname + u.search);
    const isKnownCdn = /(^|\.)(ahcdn\.com|cdnvideo\.com|streamable\.com)$/i.test(host);
    return hasVideoExtension || isKnownCdn;
  } catch {
    return false;
  }
};
