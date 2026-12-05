import { useState, useEffect, useRef } from 'react';
import { Link2, Image as ImageIcon, Video, X, Globe, ChevronDown, Plus, Loader2, ExternalLink, CheckCircle2 } from 'lucide-react';
import api from '../../utils/api';
import VideoEmbed from './VideoEmbed';

// Post type tabs
const POST_TABS = [
  { id: 'link', label: 'Link', icon: Link2 },
  { id: 'media', label: 'Image / Video', icon: ImageIcon },
];

const CreatePostModal = ({ open, onClose, onPostCreated, selectedCommunityId = '' }) => {
  const [community, setCommunity] = useState(''); // '' = personal post
  const [communityOpen, setCommunityOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [postTab, setPostTab] = useState('link');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [communities, setCommunities] = useState([]);
  const [communitiesLoading, setCommunitiesLoading] = useState(false);
  const lastFetchedUrl = useRef('');

  // Reset when opened
  useEffect(() => {
    if (!open) return;

    const resetTimer = setTimeout(() => {
      setCommunity(selectedCommunityId || '');
      setCommunityOpen(false);
      setTitle('');
      setPostTab('link');
      setUrl('');
      setDescription('');
      setTags([]);
      setTagInput('');
      setSubmitError('');
      setSubmitting(false);
      setSubmitted(false);
      setPreview(null);
      setPreviewLoading(false);
      setPreviewError('');
      lastFetchedUrl.current = '';
    }, 0);

    return () => clearTimeout(resetTimer);
  }, [open, selectedCommunityId]);

  // Lock scroll + Escape to close
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', esc);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', esc);
    };
  }, [open, onClose]);

  // Debounced preview fetch when URL changes
  useEffect(() => {
    const trimmed = url.trim();
    if (!trimmed) {
      const clearTimer = setTimeout(() => {
        setPreview(null);
        setPreviewError('');
      }, 0);
      return () => clearTimeout(clearTimer);
    }

    const iframeMatch = trimmed.match(/<iframe\b[^>]*\bsrc\s*=\s*(?:(["'])(.*?)\1|([^\s>]+))/i);
    const normalizedUrl = iframeMatch ? String(iframeMatch[2] || iframeMatch[3] || '') : trimmed;

    if (!/^https?:\/\/.{4,}/.test(normalizedUrl)) return;
    if (normalizedUrl === lastFetchedUrl.current) return;  // don't re-fetch

    const isDirectVideo = /(?:^https?:\/\/.*\.ahcdn\.com\/|\.(mp4|webm|ogg|ogv|mov|m4v|m3u8)(?:\?.*)?$)/i.test(normalizedUrl);

    if (isDirectVideo) {
      const t = setTimeout(() => {
        lastFetchedUrl.current = normalizedUrl;
        setPreviewLoading(false);
        setPreviewError('');
        setPreview({
          postType: 'video',
          url: normalizedUrl,
          videoPlatform: 'direct',
          embedUrl: normalizedUrl,
          title: '',
          image: '',
          siteName: new URL(normalizedUrl).hostname
        });
        setPostTab('media');
      }, 0);
      return () => clearTimeout(t);
    }

    const t = setTimeout(async () => {
      setPreviewLoading(true);
      setPreviewError('');
      setPreview(null);
      try {
        const { data } = await api.post('/metadata/preview', { url: normalizedUrl });
        lastFetchedUrl.current = normalizedUrl;
        setPreview(data);
        // A video URL switches to the media tab automatically
        if (data.postType === 'video') setPostTab('media');
        // Auto-fill the title if the user hasn't typed one
        if (!title.trim() && data.title) setTitle(data.title);
      } catch (err) {
        setPreviewError(err.response?.data?.message || 'Could not fetch a preview for this URL');
      } finally {
        setPreviewLoading(false);
      }
    }, 700);

    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  // Fetch communities for the selector
  useEffect(() => {
    if (!open) return;

    const fetchCommunities = async () => {
      setCommunitiesLoading(true);
      try {
        const { data } = await api.get('/communities');
        setCommunities(data);
      } catch {
        setCommunities([]);
      } finally {
        setCommunitiesLoading(false);
      }
    };

    void fetchCommunities();
  }, [open]);

  const addTag = () => {
    const cleaned = tagInput.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (cleaned && !tags.includes(cleaned) && tags.length < 5) {
      setTags([...tags, cleaned]);
    }
    setTagInput('');
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    }
    if (e.key === 'Backspace' && !tagInput && tags.length) {
      setTags(tags.slice(0, -1));
    }
  };

  const selectedCommunity = communities.find((c) => c._id === community); // Community data is loaded from the API when the modal opens

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!title.trim()) {
      setSubmitError('Please add a title before posting.');
      return;
    }
    if (!url.trim()) {
      setSubmitError(postTab === 'link'
        ? 'Please add the link you want to share.'
        : 'Please add an image or video URL.');
      return;
    }

    setSubmitting(true);
    try {
      const iframeMatch = url.trim().match(/<iframe\b[^>]*\bsrc\s*=\s*(?:(["'])(.*?)\1|([^\s>]+))/i);
      const submittedUrl = iframeMatch ? String(iframeMatch[2] || iframeMatch[3] || '') : url.trim();

      const payload = {
        title: title.trim(),
        url: submittedUrl,
        description: description.trim(),
        tags,
        communityId: community || undefined,
      };

      const { data } = await api.post('/posts', payload);
      setSubmitted(true);
      if (onPostCreated) onPostCreated(data);
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Could not create the post. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/70 z-[80] animate-in fade-in duration-200" onClick={onClose} />

      {/* Modal card */}
      <div className="fixed inset-x-0 top-[4vh] mx-auto w-[calc(100%-2rem)] max-w-2xl z-[90]">
        <form
          onSubmit={handleSubmit}
          className="bg-dark-surface border border-dark-border rounded-2xl shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300 max-h-[88vh] overflow-y-auto custom-scrollbar"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-dark-border sticky top-0 bg-dark-surface z-10">
            <h2 className="text-lg font-bold text-dark-heading">Create a post</h2>
            <button
              type="button"
              onClick={onClose}
              className="p-2 hover:bg-dark-border rounded-lg text-dark-text transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            {submitError && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-sm">
                {submitError}
              </div>
            )}

            {submitted && (
              <div className="p-3 bg-green-500/10 border border-green-500/20 text-green-400 rounded-xl text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Post created successfully!
              </div>
            )}

            {/* 1. Community selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setCommunityOpen(!communityOpen)}
                className="flex items-center gap-2 px-4 py-2.5 bg-dark-bg border border-dark-border hover:border-dark-accent/50 rounded-xl text-sm transition-colors"
              >
                {selectedCommunity ? (
                  <>
                    <span className="text-dark-heading font-medium">r/{selectedCommunity.name}</span>
                  </>
                ) : (
                  <>
                    <Globe className="w-4 h-4 text-dark-text/50" />
                    <span className="text-dark-text/70">Personal post</span>
                    <span className="text-dark-text/40 text-xs">(no community)</span>
                  </>
                )}
                <ChevronDown className={`w-4 h-4 text-dark-text/50 transition-transform ${communityOpen ? 'rotate-180' : ''}`} />
              </button>

              {communityOpen && (
                <div className="absolute top-12 left-0 w-72 bg-dark-bg border border-dark-border rounded-xl shadow-2xl py-1.5 z-20">
                  <button
                    type="button"
                    onClick={() => { setCommunity(''); setCommunityOpen(false); }}
                    className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors ${
                      community === '' ? 'text-dark-accent bg-dark-accent/10' : 'text-dark-text hover:bg-dark-border'
                    }`}
                  >
                    <Globe className="w-4 h-4" />
                    <span className="font-medium">Personal post</span>
                    <span className="text-dark-text/40 text-xs ml-auto">on your profile</span>
                  </button>

                  <div className="px-4 pt-2 pb-1 text-xs font-semibold text-dark-text/40 uppercase tracking-wider">
                    Communities
                  </div>
                  {communitiesLoading && (
                    <div className="animate-pulse space-y-2">
                      {[...Array(3)].map((_, i) => (
                        <div key={i} className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-dark-bg border border-dark-border">
                          <div className="w-7 h-7 rounded-full bg-dark-accent/15 animate-pulse" />
                          <div className="flex-1 h-3 rounded-full bg-dark-accent/15 animate-pulse" />
                        </div>
                      ))}
                    </div>
                  )}
                  {!communitiesLoading && communities.length === 0 && (
                    <div className="px-4 py-2.5 text-sm text-dark-text/50 text-center">
                      No communities found. Create one to get started!
                    </div>
                  )}
                  {!communitiesLoading && communities.map((c) => (
                    <button
                      key={c._id}
                      type="button"
                      onClick={() => { setCommunity(c._id); setCommunityOpen(false); }}
                      className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors ${
                        community === c._id ? 'text-dark-accent bg-dark-accent/10' : 'text-dark-text hover:bg-dark-border'
                      }`}
                    >
                      <div className="w-7 h-7 rounded-full bg-dark-accent/15 flex items-center justify-center text-xs font-bold text-dark-accent shrink-0">
                        {c.name.slice(0, 1).toUpperCase()}
                      </div>
                      <span className="font-medium">r/{c.name}</span>
                      <span className="text-dark-text/40 text-xs ml-auto">{c.membersCount || 0} members</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Title */}
            <div className="space-y-2">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={300}
                placeholder="An interesting title"
                className="w-full bg-dark-bg border border-dark-border py-3 px-4 rounded-xl text-dark-heading text-base placeholder:text-dark-text/30 focus:outline-none focus:border-dark-accent transition-all"
              />
              <p className="text-xs text-dark-text/40 text-right">{title.length}/300</p>
            </div>

            {/* 3. Post body — tabbed */}
            <div className="bg-dark-bg border border-dark-border rounded-xl overflow-hidden">
              {/* Tabs */}
              <div className="flex border-b border-dark-border">
                {POST_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPostTab(tab.id)}
                    className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-colors ${
                      postTab === tab.id
                        ? 'text-dark-accent border-b-2 border-dark-accent bg-dark-accent/5'
                        : 'text-dark-text/60 hover:text-dark-heading'
                    }`}
                  >
                    <tab.icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-4 space-y-3">
                {postTab === 'link' ? (
                  <>
                    <div className="relative">
                      <Link2 className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-text/40" />
                      <input
                        type="text"
                        value={url}
                        onChange={(e) => { setUrl(e.target.value); setPreview(null); setPreviewError(''); lastFetchedUrl.current = ''; }}
                        placeholder="https://example.com/article"
                        className="w-full bg-dark-surface border border-dark-border py-3 pl-11 pr-10 rounded-lg text-dark-heading text-sm placeholder:text-dark-text/30 focus:outline-none focus:border-dark-accent transition-all"
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        {previewLoading && <Loader2 className="w-4 h-4 text-dark-accent animate-spin" />}
                        {!previewLoading && preview && <span className="text-green-400 text-xs font-medium">✓</span>}
                        {!previewLoading && previewError && <span className="text-dark-text/40 text-xs">!</span>}
                      </div>
                    </div>
                    <p className="text-xs text-dark-text/40">
                      Rovix will fetch a preview (title, thumbnail and site name) automatically.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="relative">
                      <Video className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-text/40" />
                      <input
                        type="text"
                        value={url}
                        onChange={(e) => { setUrl(e.target.value); setPreview(null); setPreviewError(''); lastFetchedUrl.current = ''; }}
                        placeholder="YouTube or Redgifs link, iframe code or direct image URL"
                        className="w-full bg-dark-surface border border-dark-border py-3 pl-11 pr-10 rounded-lg text-dark-heading text-sm placeholder:text-dark-text/30 focus:outline-none focus:border-dark-accent transition-all"
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        {previewLoading && <Loader2 className="w-4 h-4 text-dark-accent animate-spin" />}
                        {!previewLoading && preview && <span className="text-green-400 text-xs font-medium">✓</span>}
                        {!previewLoading && previewError && <span className="text-dark-text/40 text-xs">!</span>}
                      </div>
                    </div>
                    <p className="text-xs text-dark-text/40">
                      YouTube and Redgifs videos are embedded. Direct image URLs are previewed inline.
                      Direct uploads arrive with the media module.
                    </p>
                  </>
                )}

                {/* Description */}
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={4000}
                  rows={4}
                  placeholder="Text (optional) — say something about this..."
                  className="w-full bg-dark-surface border border-dark-border py-3 px-4 rounded-lg text-dark-heading text-sm placeholder:text-dark-text/30 focus:outline-none focus:border-dark-accent transition-all resize-none"
                />
              </div>
            </div>

            {/* Link preview embed */}
            {(previewLoading || previewError || preview) && (
              <div className="space-y-2">
                <div className="text-xs font-medium text-dark-text/50 uppercase tracking-wider">Preview</div>

                {previewLoading && (
                  <div className="flex items-center gap-2 p-4 bg-dark-bg border border-dark-border rounded-xl text-sm text-dark-text/60">
                    <Loader2 className="w-4 h-4 animate-spin text-dark-accent" />
                    Fetching preview...
                  </div>
                )}

                {!previewLoading && previewError && (
                  <div className="p-4 bg-dark-bg border border-dark-border rounded-xl text-sm text-dark-text/60">
                    {previewError}
                  </div>
                )}

                {!previewLoading && preview && preview.postType === 'video' && (
                  <div className="bg-dark-bg border border-dark-border rounded-xl overflow-hidden">
                    <VideoEmbed
                      embedUrl={preview.embedUrl}
                      thumbnail={preview.image || ''}
                      title={preview.title || 'Video'}
                      platform={preview.videoPlatform}
                    />
                    <div className="px-4 py-3 flex items-center gap-2 text-xs text-dark-text/50">
                      <Video className="w-3.5 h-3.5 text-dark-accent/70" />
                      <span className="text-dark-heading font-medium">{preview.siteName}</span>
                      <span>·</span>
                      <span className="capitalize">{preview.videoPlatform}</span>
                    </div>
                  </div>
                )}

                {!previewLoading && preview && preview.postType === 'image' && (
                  <div className="bg-dark-bg border border-dark-border rounded-xl overflow-hidden">
                    <img
                      src={preview.image}
                      alt={preview.title}
                      referrerPolicy="no-referrer"
                      className="w-full max-h-72 object-contain bg-black/40"
                    />
                  </div>
                )}

                {!previewLoading && preview && preview.postType === 'link' && (
                  <a
                    href={preview.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block bg-dark-bg border border-dark-border hover:border-dark-accent/40 rounded-xl overflow-hidden transition-colors"
                  >
                    {preview.image ? (
                      <img
                        src={preview.image}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-full h-40 object-cover"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      />
                    ) : (
                      <div className="w-full h-24 bg-dark-surface flex items-center justify-center">
                        <Globe className="w-8 h-8 text-dark-text/20" />
                      </div>
                    )}
                    <div className="p-4">
                      <p className="text-sm font-medium text-dark-heading leading-snug line-clamp-2">
                        {preview.title || preview.url}
                      </p>
                      {preview.description && (
                        <p className="text-xs text-dark-text/50 mt-1.5 line-clamp-2">{preview.description}</p>
                      )}
                      <div className="flex items-center gap-1.5 mt-2.5 text-xs text-dark-text/40">
                        <ExternalLink className="w-3 h-3" />
                        {preview.siteName}
                      </div>
                    </div>
                  </a>
                )}
              </div>
            )}

            {/* 4. Tags */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-dark-text/80">Tags</label>
                <span className="text-xs text-dark-text/40">{tags.length}/5</span>
              </div>

              <div className="flex flex-wrap gap-2 p-2.5 bg-dark-bg border border-dark-border rounded-xl min-h-[46px]">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-dark-accent/15 border border-dark-accent/25 text-dark-accent rounded-full text-xs font-medium"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => setTags(tags.filter((t) => t !== tag))}
                      className="hover:text-dark-heading transition-colors"
                      aria-label={`Remove ${tag}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}

                {tags.length < 5 && (
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                    onBlur={addTag}
                    placeholder={tags.length ? 'Add tag...' : 'Add up to 5 tags, press Enter'}
                    className="flex-1 min-w-[140px] bg-transparent text-dark-heading text-sm placeholder:text-dark-text/30 focus:outline-none"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-dark-border sticky bottom-0 bg-dark-surface rounded-b-2xl">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-5 py-2.5 text-sm font-medium text-dark-text hover:text-dark-heading hover:bg-dark-border/40 rounded-xl transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || submitted || !title.trim() || !url.trim()}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-dark-accent hover:bg-dark-accent/90 text-white text-sm font-semibold rounded-xl transition-all shadow-lg shadow-dark-accent/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Posting...</>
                : submitted
                  ? <><CheckCircle2 className="w-4 h-4" /> Posted!</>
                  : <><Plus className="w-4 h-4" /> Post</>
              }
            </button>
          </div>
        </form>
      </div>
    </>
  );
};

export default CreatePostModal;
