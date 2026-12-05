import { useState } from 'react';
import { Play, ExternalLink } from 'lucide-react';

const PLATFORM_LABELS = {
  youtube: 'YouTube',
  vimeo: 'Vimeo',
  dailymotion: 'Dailymotion',
  twitch: 'Twitch',
  streamable: 'Streamable',
  redgifs: 'Redgifs',
  pornhub: 'Pornhub',
  reddit: 'Reddit',
  custom: 'Embedded video',
  direct: 'Direct video'
};

// Platforms whose embeds require a registered domain and actively reject localhost.
// For these we show a thumbnail link-out instead of an iframe.
const LINK_ONLY_PLATFORMS = new Set(['dailymotion']);

// Permissions required by video embed providers.
// sandbox is intentionally omitted — it blocks autoplay and fullscreen on YouTube/Vimeo
// regardless of the allow= attribute, causing 403s and silent failures.
const ALLOW = [
  'accelerometer',
  'autoplay',
  'clipboard-write',
  'encrypted-media',
  'fullscreen',
  'gyroscope',
  'picture-in-picture',
  'web-share'
].join('; ');

const IFrame = ({ src, title }) => (
  <div className="aspect-video bg-black w-full">
    <iframe
      src={src}
      title={title}
      className="w-full h-full"
      frameBorder="0"
      allow={ALLOW}
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  </div>
);

/**
 * Shows a thumbnail with a play button overlay.
 * On click, swaps to the real iframe with autoplay=1.
 * Platforms with no thumbnail render the iframe directly.
 */
const VideoEmbed = ({ embedUrl, thumbnail, title = 'Video', platform, url }) => {
  const [playing, setPlaying] = useState(false);
  const label = PLATFORM_LABELS[platform] || platform || 'Video';

  if (platform === 'direct') {
    return (
      <div className="aspect-video w-full bg-black">
        <video
          src={embedUrl}
          controls
          playsInline
          preload="metadata"
          className="h-full w-full"
          aria-label={title}
        />
      </div>
    );
  }

  if (platform === 'pornhub') {
    // Pornhub GIF stream URLs are short-lived and may be restricted to the request IP.
    return <IFrame src={embedUrl} title={title} />;
  }

  if (platform === 'reddit') {
    return (
      <div className="w-full bg-dark-bg">
        <iframe
          src={embedUrl}
          title={title}
          className="h-[480px] w-full"
          frameBorder="0"
          allow={ALLOW}
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  }

  const autoplayUrl = `${embedUrl}${embedUrl.includes('?') ? '&' : '?'}autoplay=1`;

  // Dailymotion (and any future link-only platform): show thumbnail that opens the
  // original page in a new tab instead of an iframe that gets 403'd.
  if (LINK_ONLY_PLATFORMS.has(platform)) {
    const target = url || embedUrl;
    return (
      <a
        href={target}
        target="_blank"
        rel="noopener noreferrer"
        className="relative w-full aspect-video bg-black group flex items-center justify-center overflow-hidden"
        aria-label={`Watch ${title} on ${label}`}
      >
        {thumbnail ? (
          <img
            src={thumbnail}
            alt={title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
          />
        ) : (
          <div className="w-full h-full bg-dark-bg flex items-center justify-center">
            <Play className="w-10 h-10 text-dark-text/20" />
          </div>
        )}

        <div className="absolute inset-0 bg-black/30 group-hover:bg-black/20 transition-colors" />

        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-16 h-16 rounded-full bg-dark-accent/90 group-hover:bg-dark-accent group-hover:scale-110 transition-all duration-200 flex items-center justify-center shadow-2xl">
            <Play className="w-7 h-7 text-white fill-white ml-1" />
          </div>
        </div>

        {/* Badge shows it opens externally */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 px-2 py-1 bg-black/70 text-white text-xs font-medium rounded-md">
          {label}
          <ExternalLink className="w-3 h-3 opacity-70" />
        </div>
      </a>
    );
  }

  // No thumbnail — go straight to the iframe (Vimeo/Twitch/Streamable fallback)
  if (!thumbnail) {
    return <IFrame src={embedUrl} title={title} />;
  }

  if (playing) {
    return <IFrame src={autoplayUrl} title={title} />;
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className="relative w-full aspect-video bg-black group block overflow-hidden focus:outline-none"
      aria-label={`Play ${title} on ${label}`}
    >
      <img
        src={thumbnail}
        alt={title}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        onError={(e) => { e.currentTarget.style.display = 'none'; }}
      />

      {/* Overlay */}
      <div className="absolute inset-0 bg-black/30 group-hover:bg-black/20 transition-colors" />

      {/* Play button */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-16 h-16 rounded-full bg-dark-accent/90 group-hover:bg-dark-accent group-hover:scale-110 transition-all duration-200 flex items-center justify-center shadow-2xl">
          <Play className="w-7 h-7 text-white fill-white ml-1" />
        </div>
      </div>

      {/* Platform badge */}
      <div className="absolute bottom-3 left-3 px-2 py-1 bg-black/70 text-white text-xs font-medium rounded-md">
        {label}
      </div>
    </button>
  );
};

export default VideoEmbed;
