import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2, MoreVertical, PlusSquare, Users, Settings, Share2, Flag } from 'lucide-react';
import Layout from '../components/layout/Layout';
import PostCard from '../components/posts/PostCard';
import CommunitySettingsModal from '../components/communities/CommunitySettingsModal';
import api from '../utils/api';
import { useAuth } from '../context/authHook';
import { useCreatePost } from '../context/createPostHook';

const Community = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { openCreatePost } = useCreatePost();
  const [community, setCommunity] = useState(null);
  const [posts, setPosts] = useState([]);
  const [filter, setFilter] = useState('latest');
  const [loading, setLoading] = useState(true);
  const [postsLoading, setPostsLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadCommunity = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/communities/${id}`);
        if (active) setCommunity(data);
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Could not load this community');
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadCommunity();
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    let active = true;
    const loadPosts = async () => {
      setPostsLoading(true);
      try {
        const { data } = await api.get('/posts', {
          params: { communityId: id, sort: filter, limit: 50 }
        });
        if (active) setPosts(data.posts);
      } catch {
        if (active) setPosts([]);
      } finally {
        if (active) setPostsLoading(false);
      }
    };
    void loadPosts();
    return () => { active = false; };
  }, [id, filter]);

  useEffect(() => {
    if (!menuOpen) return;
    const closeMenu = (event) => {
      if (!event.target.closest('[data-community-menu]')) setMenuOpen(false);
    };
    document.addEventListener('pointerdown', closeMenu);
    return () => document.removeEventListener('pointerdown', closeMenu);
  }, [menuOpen]);

  const toggleMembership = async () => {
    if (!community || joining) return;
    setJoining(true);
    try {
      const endpoint = `/communities/${id}/join`;
      const { data } = community.isJoined
        ? await api.delete(endpoint)
        : await api.post(endpoint);
      setCommunity((current) => ({
        ...current,
        isJoined: Boolean(data.joined),
        membersCount: Math.max(0, (current.membersCount || 0) + (data.joined ? (current.isJoined ? 0 : 1) : (current.isJoined ? -1 : 0)))
      }));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update membership');
    } finally {
      setJoining(false);
    }
  };

  const handlePostCreated = (post) => {
    setPosts((current) => [post, ...current]);
  };

  const openPostModal = () => openCreatePost(handlePostCreated, id);

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-dark-accent" /></div>
      </Layout>
    );
  }

  if (!community) {
    return (
      <Layout>
        <div className="rounded-2xl border border-dark-border bg-dark-surface p-10 text-center">
          <p className="text-red-400">{error || 'Community not found'}</p>
        </div>
      </Layout>
    );
  }

  const isCreator = String(community.creator?._id || community.creator) === String(user?._id);

  return (
    <Layout>
      <div className="space-y-5">
        <section className="overflow-hidden rounded-2xl border border-dark-border bg-dark-surface">
          <div className="relative h-44 bg-gradient-to-r from-dark-accent/30 to-dark-border md:h-56">
            {community.banner && <img src={community.banner} alt="" className="h-full w-full object-cover" />}
          </div>

          <div className="px-5 pb-5 md:px-7">
            <div className="flex items-end justify-between gap-3">
              <div className="-mt-10 flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border-4 border-dark-surface bg-dark-bg shadow-xl">
                {community.icon ? (
                  <img src={community.icon} alt={community.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-3xl font-bold text-dark-accent">{community.name.slice(0, 1).toUpperCase()}</span>
                )}
              </div>

              <div className="relative mb-1 flex items-center gap-2" data-community-menu>
                <button
                  type="button"
                  onClick={toggleMembership}
                  disabled={joining}
                  className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors ${community.isJoined ? 'border border-dark-border text-dark-heading hover:border-red-500/40 hover:text-red-400' : 'bg-dark-accent text-white hover:bg-dark-accent/90'}`}
                >
                  {joining ? 'Please wait...' : community.isJoined ? 'Joined' : 'Join'}
                </button>
                <button
                  type="button"
                  onClick={() => setMenuOpen((open) => !open)}
                  className="rounded-lg p-2.5 text-dark-text/60 hover:bg-dark-border hover:text-dark-heading"
                  aria-label="Community options"
                >
                  <MoreVertical className="h-5 w-5" />
                </button>
                {menuOpen && (
                  <div className="absolute right-0 top-12 z-30 w-44 rounded-xl border border-dark-border bg-dark-bg py-1.5 shadow-2xl">
                    {isCreator && (
                      <button
                        type="button"
                        onClick={() => { setMenuOpen(false); setSettingsOpen(true); }}
                        className="flex w-full items-center gap-2 px-3 py-2 text-sm text-dark-text hover:bg-dark-border"
                      >
                        <Settings className="h-4 w-4" /> Community settings
                      </button>
                    )}
                    <button className="flex w-full items-center gap-2 px-3 py-2 text-sm text-dark-text hover:bg-dark-border">
                      <Share2 className="h-4 w-4" /> Share community
                    </button>
                    <button className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10">
                      <Flag className="h-4 w-4" /> Report
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-3">
              <h1 className="text-2xl font-bold text-dark-heading">r/{community.name}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-dark-text/50">
                <span className="flex items-center gap-1.5"><Users className="h-4 w-4" /> {community.membersCount || 0} members</span>
                <span>·</span>
                <span>{community.preference}</span>
              </div>
              {community.description && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-dark-text/70">{community.description}</p>}
            </div>
          </div>
        </section>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-xl border border-dark-border bg-dark-surface p-1">
            {[['latest', 'Latest'], ['top', 'Top'], ['oldest', 'Oldest']].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${filter === value ? 'bg-dark-accent/15 text-dark-accent' : 'text-dark-text/60 hover:text-dark-heading'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={openPostModal}
            className="flex items-center gap-2 rounded-xl bg-dark-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-dark-accent/90"
          >
            <PlusSquare className="h-4 w-4" /> Create Post
          </button>
        </div>

        {postsLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-7 w-7 animate-spin text-dark-accent" /></div>
        ) : posts.length === 0 ? (
          <div className="rounded-2xl border border-dark-border bg-dark-surface p-10 text-center">
            <p className="font-semibold text-dark-heading">No posts here yet</p>
            <p className="mt-1 text-sm text-dark-text/50">Be the first to post in r/{community.name}.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                onPostDeleted={(postId) => setPosts((current) => current.filter((item) => item._id !== postId))}
                onPostUpdated={(updated) => setPosts((current) => current.map((item) => item._id === updated._id ? updated : item))}
              />
            ))}
          </div>
        )}
      </div>
      {settingsOpen && (
        <CommunitySettingsModal
          community={community}
          onClose={() => setSettingsOpen(false)}
          onSaved={(updated) => setCommunity((current) => ({ ...current, ...updated }))}
        />
      )}
    </Layout>
  );
};

export default Community;
