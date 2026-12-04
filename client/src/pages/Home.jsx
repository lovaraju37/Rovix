import { useState, useEffect, useCallback } from 'react';
import Layout from '../components/layout/Layout';
import PostCard from '../components/posts/PostCard';
import { useCreatePost } from '../context/createPostHook';
import api from '../utils/api';
import { Loader2, PlusSquare } from 'lucide-react';

const Home = () => {
  const { openCreatePost } = useCreatePost();
  const [posts, setPosts] = useState([]);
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

  useEffect(() => {
    const loadInitialPosts = async () => {
      await Promise.resolve();
      await fetchPosts(1);
    };

    void loadInitialPosts();
  }, [fetchPosts]);

  // Called by CreatePostModal on success — prepend the new post
  const handlePostCreated = (newPost) => {
    setPosts((prev) => [newPost, ...prev]);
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
        {loading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-dark-accent animate-spin" />
          </div>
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
        {!loading && !error && posts.length === 0 && (
          <div className="bg-dark-surface border border-dark-border rounded-2xl p-12 flex flex-col items-center text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-dark-accent/10 flex items-center justify-center">
              <PlusSquare className="w-7 h-7 text-dark-accent" />
            </div>
            <h2 className="text-xl font-semibold text-dark-heading">Nothing here yet</h2>
            <p className="text-dark-text/50 max-w-sm text-sm">
              Be the first — share an interesting link or embed a video.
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
