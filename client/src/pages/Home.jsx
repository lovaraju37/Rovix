import { useState, useEffect, useCallback } from 'react';
import Layout from '../components/layout/Layout';
import PostCard from '../components/posts/PostCard';
import { useCreatePost } from '../context/createPostHook';
import api from '../utils/api';
import { Loader2, PlusSquare, Users } from 'lucide-react';

const Home = () => {
  const { openCreatePost } = useCreatePost();
  const [posts, setPosts] = useState([]);
  const [followedCommunities, setFollowedCommunities] = useState([]);
  const [suggestedCommunities, setSuggestedCommunities] = useState([]);
  const [communitiesLoading, setCommunitiesLoading] = useState(true);
  const [communitiesError, setCommunitiesError] = useState('');
  const [joiningCommunityId, setJoiningCommunityId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchPosts = useCallback(async (pageNum = 1, replace = true) => {
    try {
      replace ? setLoading(true) : setLoadingMore(true);
      setError('');
      const { data } = await api.get(`/posts?page=${pageNum}&limit=20`);
      setPosts((prev) => replace ? data.posts : [...prev, ...data.posts]);
      setPage(data.page);
      setTotalPages(data.totalPages);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load posts');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  const fetchCommunities = useCallback(async () => {
    setCommunitiesLoading(true);
    setCommunitiesError('');
    try {
      const { data: joined } = await api.get('/communities/joined');
      setFollowedCommunities(joined);
      if (joined.length === 0) {
        const { data: suggestions } = await api.get('/communities/suggestions');
        setSuggestedCommunities(suggestions);
      } else {
        setSuggestedCommunities([]);
      }
    } catch (err) {
      setCommunitiesError(err.response?.data?.message || 'Could not load communities');
    } finally {
      setCommunitiesLoading(false);
    }
  }, []);

  useEffect(() => {
    const loadHome = async () => {
      await Promise.resolve();
      await Promise.all([fetchPosts(1), fetchCommunities()]);
    };

    void loadHome();
  }, [fetchCommunities, fetchPosts]);

  const handleFollowCommunity = async (community) => {
    if (joiningCommunityId) return;
    setJoiningCommunityId(community._id);
    setCommunitiesError('');
    try {
      await api.post(`/communities/${community._id}/join`);
      setFollowedCommunities((current) => [...current, community]);
      setSuggestedCommunities((current) => current.filter((item) => item._id !== community._id));
      await fetchPosts(1);
    } catch (err) {
      setCommunitiesError(err.response?.data?.message || 'Could not follow this community');
    } finally {
      setJoiningCommunityId('');
    }
  };

  // Called by CreatePostModal on success — prepend the new post
  const handlePostCreated = (newPost) => {
    const communityId = newPost.community?._id || newPost.community;
    if (followedCommunities.some((community) => String(community._id) === String(communityId))) {
      setPosts((prev) => [newPost, ...prev]);
    }
  };

  return (
    <Layout>
      <div className="space-y-5">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-dark-heading">Home Feed</h1>
            <p className="text-dark-text/50 text-sm mt-0.5">Latest posts from your communities</p>
          </div>
        </div>

        {/* Loading */}
        {(loading || communitiesLoading) && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-dark-accent animate-spin" />
          </div>
        )}

        {!communitiesLoading && communitiesError && (
          <div className="rounded-2xl border border-dark-border bg-dark-surface p-6 text-center">
            <p className="mb-4 text-red-400">{communitiesError}</p>
            <button
              type="button"
              onClick={fetchCommunities}
              className="rounded-xl bg-dark-border px-4 py-2 text-sm text-dark-heading transition-colors hover:bg-dark-border/60"
            >
              Retry
            </button>
          </div>
        )}

        {!communitiesLoading && !communitiesError && followedCommunities.length === 0 && (
          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-dark-heading">Find communities to follow</h2>
              <p className="mt-1 text-sm text-dark-text/50">
                Follow a community to start seeing its posts in your home feed.
              </p>
            </div>

            {suggestedCommunities.length > 0 ? (
              <div className="-mx-4 overflow-x-auto px-4 pb-3 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8">
                <div className="flex w-max gap-4">
                  {suggestedCommunities.map((community) => (
                    <article
                      key={community._id}
                      className="w-72 shrink-0 overflow-hidden rounded-2xl border border-dark-border bg-dark-surface"
                    >
                      <div className="h-36 overflow-hidden bg-gradient-to-br from-dark-accent/30 to-dark-border">
                        {(community.banner || community.icon) && (
                          <img
                            src={community.banner || community.icon}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                            onError={(event) => { event.currentTarget.style.display = 'none'; }}
                          />
                        )}
                      </div>
                      <div className="space-y-3 p-4">
                        <div>
                          <h3 className="truncate font-semibold text-dark-heading">r/{community.name}</h3>
                          <p className="mt-1 line-clamp-3 min-h-[3.75rem] text-sm text-dark-text/60">
                            {community.description}
                          </p>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="flex items-center gap-1.5 text-xs text-dark-text/40">
                            <Users className="h-3.5 w-3.5" />
                            {community.membersCount || 0} members
                          </span>
                          <button
                            type="button"
                            onClick={() => handleFollowCommunity(community)}
                            disabled={Boolean(joiningCommunityId)}
                            className="rounded-lg bg-dark-accent px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-dark-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {joiningCommunityId === community._id ? 'Following...' : 'Follow'}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dark-border bg-dark-surface p-8 text-center">
                <p className="text-sm text-dark-text/50">There are no communities to suggest yet.</p>
              </div>
            )}
          </section>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="bg-dark-surface border border-dark-border rounded-2xl p-8 text-center">
            <p className="text-red-400 mb-4">{error}</p>
            <button
              onClick={() => fetchPosts(1)}
              className="px-4 py-2 bg-dark-border hover:bg-dark-border/60 text-dark-heading rounded-xl text-sm transition-colors"
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty state */}
        {!loading && !communitiesLoading && !error && followedCommunities.length > 0 && posts.length === 0 && (
          <div className="bg-dark-surface border border-dark-border rounded-2xl p-12 flex flex-col items-center text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-dark-accent/10 flex items-center justify-center">
              <PlusSquare className="w-7 h-7 text-dark-accent" />
            </div>
            <h2 className="text-xl font-semibold text-dark-heading">No posts in your communities yet</h2>
            <p className="text-dark-text/50 max-w-sm text-sm">
              Be the first to share something with one of the communities you follow.
            </p>
            <button
              onClick={() => openCreatePost(handlePostCreated)}
              className="mt-2 px-6 py-3 bg-dark-accent hover:bg-dark-accent/90 text-white font-semibold rounded-xl transition-all shadow-lg shadow-dark-accent/20"
            >
              Create a post
            </button>
          </div>
        )}

        {/* Posts */}
        {!loading && !error && posts.length > 0 && (
          <div className="space-y-4">
            {posts.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                onPostUpdated={(updatedPost) => {
                  setPosts((prev) => prev.map((item) => item._id === updatedPost._id ? updatedPost : item));
                }}
                onPostDeleted={(postId) => {
                  setPosts((prev) => prev.filter((item) => item._id !== postId));
                }}
              />
            ))}

            {/* Pagination */}
            {page < totalPages && (
              <div className="flex justify-center pt-2">
                <button
                  onClick={() => fetchPosts(page + 1, false)}
                  disabled={loadingMore}
                  className="flex items-center gap-2 px-6 py-3 bg-dark-surface border border-dark-border hover:bg-dark-border/40 text-dark-heading font-medium rounded-xl transition-colors disabled:opacity-60"
                >
                  {loadingMore ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {loadingMore ? 'Loading...' : 'Load more'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Home;
