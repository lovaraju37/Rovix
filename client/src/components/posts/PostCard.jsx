import { useEffect, useRef, useState } from 'react';
import { ArrowUp, ArrowDown, MessageSquare, Share2, Bookmark, ExternalLink, Globe, Video, MoreVertical, Pencil, Trash2, Check, X } from 'lucide-react';
import VideoEmbed from './VideoEmbed';
import api from '../../utils/api';
import { useAuth } from '../../context/authHook';

const timeAgo = (date) => {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 2592000) return `${Math.floor(s / 86400)}d ago`;
  return new Date(date).toLocaleDateString();
};

const initialsOf = (name = '') => name.slice(0, 2).toUpperCase();

const PostCard = ({ post, onPostUpdated, onPostDeleted }) => {
  const { user } = useAuth();
  const [score, setScore] = useState(post.votes?.score ?? 0);
  const [vote, setVote] = useState(null); // 'up' | 'down' | null
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(post.title);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [gifOpen, setGifOpen] = useState(false);
  const [actionError, setActionError] = useState('');

  const isOwner = Boolean(user && (
    (post.author?._id && String(post.author._id) === String(user._id)) ||
    (post.author?.id && String(post.author.id) === String(user._id))
  ));

  const handleVote = (dir) => {
    if (vote === dir) {
      // undo vote
      setScore((s) => dir === 'up' ? s - 1 : s + 1);
      setVote(null);
    } else {
      // switch or fresh vote
      const delta = vote ? (dir === 'up' ? 2 : -2) : (dir === 'up' ? 1 : -1);
      setScore((s) => s + delta);
      setVote(dir);
    }
  };

  const { title, content, url, postType, metadata, author, community, commentCount, tags, createdAt } = post;
  const isGifThumbnail = /\.gif(?:[?#]|$)/i.test(metadata?.thumbnail || '');

  const handleEdit = async () => {
    if (!editTitle.trim()) {
      setActionError('Title cannot be empty');
      return;
    }

    setSaving(true);
    setActionError('');
    try {
      const { data } = await api.put(`/posts/${post._id}`, { title: editTitle.trim() });
      setEditing(false);
      setMenuOpen(false);
      onPostUpdated?.(data);
    } catch (error) {
      setActionError(error.response?.data?.message || 'Failed to update post. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setActionError('');
    try {
      await api.delete(`/posts/${post._id}`);
      setDeleteModalOpen(false);
      setMenuOpen(false);
      onPostDeleted?.(post._id);
    } catch (error) {
      setActionError(error.response?.data?.message || 'Failed to delete post. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    if (!menuOpen) return;

    const closeOnOutsideClick = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);

    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!gifOpen) return;

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setGifOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [gifOpen]);

  return (
    <>
      {gifOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Full-screen GIF: ${title}`}
          onClick={() => setGifOpen(false)}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/90 p-4"
        >
          <button
            type="button"
            onClick={() => setGifOpen(false)}
            aria-label="Close GIF"
            className="absolute right-4 top-4 rounded-full bg-black/60 p-3 text-white hover:bg-black/80"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={metadata.thumbnail}
            alt={title}
            referrerPolicy="no-referrer"
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] max-w-[95vw] object-contain"
          />
        </div>
      )}

      {deleteModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`delete-post-title-${post._id}`}
            className="w-full max-w-sm rounded-2xl border border-dark-border bg-dark-surface p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-500/10">
                <Trash2 className="h-5 w-5 text-red-400" />
              </div>
              <h2 id={`delete-post-title-${post._id}`} className="text-lg font-bold text-dark-heading">
                Delete post?
              </h2>
            </div>

            <p className="mb-6 text-sm leading-relaxed text-dark-text/70">
              This post will be permanently deleted. This action cannot be undone.
            </p>

            {actionError && <p className="mb-4 text-sm text-red-400">{actionError}</p>}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDeleteModalOpen(false);
                  setActionError('');
                }}
                disabled={deleting}
                className="rounded-xl border border-dark-border px-4 py-2 text-sm font-medium text-dark-text hover:bg-dark-border disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-xl bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      <article className="bg-dark-surface border border-dark-border rounded-2xl overflow-hidden hover:border-dark-accent/30 transition-colors">

        {/* Media: video embed or link thumbnail */}
        {postType === 'video' && metadata?.embedUrl && (
          <VideoEmbed
            embedUrl={metadata.embedUrl}
            thumbnail={metadata.thumbnail || ''}
            title={title}
            platform={metadata.videoPlatform}
          />
        )}

        {postType === 'link' && metadata?.thumbnail && (
          isGifThumbnail ? (
            <button
              type="button"
              onClick={() => setGifOpen(true)}
              aria-label="Open GIF full screen"
              className="block w-full cursor-zoom-in bg-black"
            >
              <img
                src={metadata.thumbnail}
                alt=""
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-full object-contain"
                onError={(e) => { e.currentTarget.parentElement.style.display = 'none'; }}
              />
            </button>
          ) : (
            <a href={url} target="_blank" rel="noopener noreferrer" className="block bg-black">
              <img
                src={metadata.thumbnail}
                alt=""
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-full object-contain"
                onError={(e) => { e.currentTarget.parentElement.style.display = 'none'; }}
              />
            </a>
          )
        )}

        <div className="p-4">
          {/* Meta row */}
          <div className="relative flex items-center gap-2 text-xs text-dark-text/50 mb-2 flex-wrap pr-8">
            {community?.name && (
              <>
                <span className="text-dark-accent font-semibold">r/{community.name}</span>
                <span>·</span>
              </>
            )}
            {/* Author avatar */}
            <div className="flex items-center gap-1.5">
              {author?.avatar ? (
                <img src={author.avatar} alt={author.username} className="w-4 h-4 rounded-full object-cover" />
              ) : (
                <div className="w-4 h-4 rounded-full bg-dark-accent/20 flex items-center justify-center">
                  <span className="text-[8px] font-bold text-dark-accent">{initialsOf(author?.username)}</span>
                </div>
              )}
              <span>u/{author?.username}</span>
            </div>
            <span>·</span>
            <span>{timeAgo(createdAt)}</span>

            {/* Post menu (edit, delete) */}
            {isOwner && (
              <div ref={menuRef} className="absolute right-0 top-0">
                <button
                  type="button"
                  onClick={() => setMenuOpen((open) => !open)}
                  className="p-1.5 rounded-lg text-dark-text/50 hover:text-dark-heading hover:bg-dark-border transition-colors"
                  aria-label="Post options"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 top-9 w-36 bg-dark-bg border border-dark-border rounded-xl shadow-2xl py-1.5 z-30">
                    <button
                      type="button"
                      onClick={() => {
                        setEditTitle(title);
                        setEditing(true);
                        setMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-dark-text hover:bg-dark-border hover:text-dark-heading transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                      Edit title
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setDeleteModalOpen(true);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {actionError && (
            <p className="mb-2 text-xs text-red-400">{actionError}</p>
          )}

          {/* Title */}
          {editing ? (
            <div className="flex items-center gap-2 mb-3">
              <input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                maxLength={300}
                autoFocus
                className="flex-1 bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-dark-heading text-sm focus:outline-none focus:border-dark-accent"
              />
              <button
                type="button"
                onClick={handleEdit}
                disabled={saving}
                className="p-2 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 disabled:opacity-50"
                aria-label="Save title"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setEditTitle(title);
                  setActionError('');
                }}
                className="p-2 rounded-lg text-dark-text/60 hover:bg-dark-border"
                aria-label="Cancel title edit"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <h2 className="text-dark-heading font-semibold text-base leading-snug mb-2">
              {url ? (
                <a href={url} target="_blank" rel="noopener noreferrer" className="hover:text-dark-accent transition-colors">
                  {title}
                </a>
              ) : title}
            </h2>
          )}

          {/* Description */}
          {content && (
            <p className="text-dark-text/70 text-sm line-clamp-3 mb-3 leading-relaxed">{content}</p>
          )}

          {/* Link preview bar (no thumbnail) */}
          {postType === 'link' && !metadata?.thumbnail && url && (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-3 py-2 bg-dark-bg border border-dark-border rounded-lg text-xs text-dark-text/60 hover:border-dark-accent/40 transition-colors mb-3 truncate"
            >
              <Globe className="w-3.5 h-3.5 shrink-0 text-dark-accent/60" />
              <span className="truncate">{metadata?.siteName || url}</span>
              <ExternalLink className="w-3 h-3 shrink-0 ml-auto" />
            </a>
          )}

          {/* Site name badge on posts that have a thumbnail */}
          {postType === 'link' && metadata?.thumbnail && metadata?.siteName && (
            <div className="flex items-center gap-1.5 text-xs text-dark-text/40 mb-3">
              <Globe className="w-3 h-3" />
              {metadata.siteName}
            </div>
          )}

          {/* Video platform badge */}
          {postType === 'video' && metadata?.videoPlatform && (
            <div className="flex items-center gap-1.5 text-xs text-dark-text/40 mb-3">
              <Video className="w-3 h-3" />
              <span className="capitalize">{metadata.videoPlatform} · embedded video</span>
            </div>
          )}

          {/* Tags */}
          {tags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 bg-dark-bg border border-dark-border text-dark-text/50 rounded-full text-xs"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-1 mt-1 -ml-1">
            {/* Voting */}
            <div className="flex items-center bg-dark-bg border border-dark-border rounded-full overflow-hidden">
              <button
                onClick={() => handleVote('up')}
                className={`flex items-center gap-1 px-3 py-1.5 text-sm transition-colors ${
                  vote === 'up' ? 'text-orange-400 bg-orange-400/10' : 'text-dark-text/60 hover:text-orange-400 hover:bg-orange-400/5'
                }`}
                aria-label="Upvote"
              >
                <ArrowUp className="w-4 h-4" />
                <span className="font-semibold text-xs">{score}</span>
              </button>
              <div className="w-px h-5 bg-dark-border" />
              <button
                onClick={() => handleVote('down')}
                className={`px-2.5 py-1.5 transition-colors ${
                  vote === 'down' ? 'text-blue-400 bg-blue-400/10' : 'text-dark-text/60 hover:text-blue-400 hover:bg-blue-400/5'
                }`}
                aria-label="Downvote"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
            </div>

            {/* Comments */}
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-dark-text/60 hover:bg-dark-border hover:text-dark-heading transition-colors text-sm">
              <MessageSquare className="w-4 h-4" />
              <span className="text-xs font-medium">{commentCount ?? 0}</span>
            </button>

            {/* Share */}
            <button
              onClick={() => { navigator.clipboard?.writeText(url || window.location.href); }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-dark-text/60 hover:bg-dark-border hover:text-dark-heading transition-colors text-sm"
            >
              <Share2 className="w-4 h-4" />
              <span className="text-xs font-medium hidden sm:inline">Share</span>
            </button>

            {/* Save */}
            <button className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-full text-dark-text/60 hover:bg-dark-border hover:text-dark-heading transition-colors text-sm">
              <Bookmark className="w-4 h-4" />
            </button>
          </div>

          {/* Edit mode */}
          {editing && (
            <div className="mt-4">
              <textarea
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full p-3 text-sm bg-dark-bg border border-dark-border rounded-lg resize-none focus:ring-1 focus:ring-dark-accent focus:outline-none mb-2"
                rows={3}
                placeholder="Edit post title..."
              />
              {actionError && (
                <div className="text-red-500 text-xs mb-2">{actionError}</div>
              )}
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setEditing(false)}
                  className="px-4 py-2 text-sm bg-dark-border rounded-lg text-dark-text/70 hover:bg-dark-border/80 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleEdit}
                  className="px-4 py-2 text-sm bg-dark-accent rounded-lg text-white hover:bg-dark-accent/90 transition-colors flex items-center gap-2"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <svg className="animate-spin h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                      </svg>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      Save
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </article>
    </>
  );
};

export default PostCard;
