import { useEffect, useState } from 'react';
import { ImagePlus, Loader2, Save, Trash2, X } from 'lucide-react';
import api from '../../utils/api';

const PREFERENCES = [
  'Technology', 'Gaming', 'Music', 'Movies', 'TV', 'Books',
  'Science', 'Sports', 'Travel', 'Food', 'Art', 'Photography',
  'News', 'Finance', 'Humor', 'Memes', 'Anime', 'Fitness',
  'Education', 'Cars', 'Nature', 'Space', 'AI', 'Startups',
  'Design', 'Fashion', 'History', 'Podcasts', 'Writing', 'Pets', 'Adult'
];

const useImagePreview = (file, fallback, removed) => {
  const [preview, setPreview] = useState({ file: null, url: '' });

  useEffect(() => {
    if (!file) return undefined;

    const reader = new FileReader();
    reader.onload = () => setPreview({ file, url: String(reader.result || '') });
    reader.onerror = () => setPreview({ file, url: '' });
    reader.readAsDataURL(file);
    return () => reader.abort();
  }, [file]);

  return file ? (preview.file === file ? preview.url : '') : removed ? '' : fallback;
};

const CommunitySettingsModal = ({ community, onClose, onSaved }) => {
  const [name, setName] = useState(community.name || '');
  const [description, setDescription] = useState(community.description || '');
  const [preference, setPreference] = useState(community.preference || PREFERENCES[0]);
  const [iconFile, setIconFile] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);
  const [removeIcon, setRemoveIcon] = useState(false);
  const [removeBanner, setRemoveBanner] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const iconPreview = useImagePreview(iconFile, community?.icon, removeIcon);
  const bannerPreview = useImagePreview(bannerFile, community?.banner, removeBanner);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event) => {
      if (event.key === 'Escape' && !saving) onClose();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose, saving]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    const formData = new FormData();
    formData.append('name', name.trim());
    formData.append('description', description.trim());
    formData.append('preference', preference);
    if (iconFile) formData.append('icon', iconFile);
    if (bannerFile) formData.append('banner', bannerFile);
    if (removeIcon) formData.append('removeIcon', 'true');
    if (removeBanner) formData.append('removeBanner', 'true');

    try {
      const { data } = await api.put(`/communities/${community._id}/settings`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      onSaved(data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save community settings');
    } finally {
      setSaving(false);
    }
  };

  const handleImageChange = (event, setFile, setRemoved) => {
    const file = event.target.files?.[0] || null;
    setFile(file);
    if (file) setRemoved(false);
    event.target.value = '';
  };

  const removeImage = (file, setFile, setRemoved, existingImage) => {
    if (file) setFile(null);
    setRemoved(Boolean(existingImage));
  };

  return (
    <>
      <button type="button" disabled={saving} className="fixed inset-0 z-[100] bg-black/70 disabled:cursor-default" onClick={onClose} aria-label="Close settings" />
      <div className="fixed inset-x-0 top-[6vh] z-[110] mx-auto w-[calc(100%-2rem)] max-w-2xl">
        <form onSubmit={handleSubmit} className="max-h-[88vh] overflow-y-auto rounded-2xl border border-dark-border bg-dark-surface shadow-2xl">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-dark-border bg-dark-surface px-6 py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-dark-accent">Community settings</p>
              <h2 className="text-lg font-bold text-dark-heading">r/{community.name}</h2>
            </div>
            <button type="button" onClick={onClose} className="rounded-lg p-2 text-dark-text hover:bg-dark-border" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-5 p-6">
            {error && <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">{error}</div>}

            <label className="block space-y-2 text-sm font-medium text-dark-text/80">
              Community name
              <input
                value={name}
                onChange={(event) => setName(event.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                minLength={3}
                maxLength={21}
                required
                className="w-full rounded-xl border border-dark-border bg-dark-bg px-4 py-3 text-dark-heading focus:border-dark-accent focus:outline-none"
              />
              <span className="block text-xs font-normal text-dark-text/40">3–21 characters; letters, numbers and underscores.</span>
            </label>

            <label className="block space-y-2 text-sm font-medium text-dark-text/80">
              Topic
              <select
                value={preference}
                onChange={(event) => setPreference(event.target.value)}
                required
                className="w-full rounded-xl border border-dark-border bg-dark-bg px-4 py-3 text-dark-heading focus:border-dark-accent focus:outline-none"
              >
                {PREFERENCES.map((topic) => <option key={topic} value={topic}>{topic}</option>)}
              </select>
            </label>

            <label className="block space-y-2 text-sm font-medium text-dark-text/80">
              Description
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={500}
                rows={4}
                required
                className="w-full resize-none rounded-xl border border-dark-border bg-dark-bg p-4 text-dark-heading focus:border-dark-accent focus:outline-none"
              />
              <span className="block text-right text-xs font-normal text-dark-text/40">{description.length}/500</span>
            </label>

            <ImageUploadField
              label="Community icon"
              help="Square images work best. JPEG, PNG, WebP, or GIF; up to 5 MB."
              preview={iconPreview}
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(event) => handleImageChange(event, setIconFile, setRemoveIcon)}
              onRemove={() => removeImage(iconFile, setIconFile, setRemoveIcon, community.icon)}
              hasImage={Boolean(iconPreview)}
              previewClass="h-20 w-20 rounded-2xl"
            />

            <ImageUploadField
              label="Community backdrop"
              help="Wide images work best. JPEG, PNG, WebP, or GIF; up to 5 MB."
              preview={bannerPreview}
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(event) => handleImageChange(event, setBannerFile, setRemoveBanner)}
              onRemove={() => removeImage(bannerFile, setBannerFile, setRemoveBanner, community.banner)}
              hasImage={Boolean(bannerPreview)}
              previewClass="h-24 w-full rounded-xl"
            />

            <div className="flex justify-end gap-2 border-t border-dark-border pt-5">
              <button type="button" onClick={onClose} disabled={saving} className="rounded-xl border border-dark-border px-5 py-3 text-sm font-semibold text-dark-text hover:bg-dark-border disabled:opacity-50">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-xl bg-dark-accent px-5 py-3 text-sm font-semibold text-white hover:bg-dark-accent/90 disabled:cursor-not-allowed disabled:opacity-60">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {saving ? 'Saving...' : 'Save settings'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
};

const ImageUploadField = ({ label, help, preview, accept, onChange, onRemove, hasImage, previewClass }) => (
  <div className="space-y-2">
    <span className="block text-sm font-medium text-dark-text/80">{label}</span>
    <div className="flex flex-wrap items-center gap-4">
      <div className={`flex shrink-0 items-center justify-center overflow-hidden border border-dark-border bg-dark-bg ${previewClass}`}>
        {preview ? (
          <img src={preview} alt={`${label} preview`} className="h-full w-full object-cover" />
        ) : (
          <ImagePlus className="h-6 w-6 text-dark-text/30" />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="cursor-pointer rounded-lg border border-dark-border px-3 py-2 text-sm font-medium text-dark-text hover:bg-dark-border">
          Choose image
          <input type="file" accept={accept} onChange={onChange} className="sr-only" />
        </label>
        {hasImage && (
          <button type="button" onClick={onRemove} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-red-400 hover:bg-red-500/10">
            <Trash2 className="h-4 w-4" /> Remove
          </button>
        )}
      </div>
    </div>
    <p className="text-xs text-dark-text/40">{help}</p>
  </div>
);

export default CommunitySettingsModal;
