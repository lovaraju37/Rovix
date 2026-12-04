import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import api from '../utils/api';
import {
  Loader2, Mail, CalendarDays, FileText, MessageSquare,
  TrendingUp, ArrowUp, Link as LinkIcon, Video, Settings
} from 'lucide-react';
import { useCreatePost } from '../context/createPostHook';

const initialsOf = (username = '') =>
  username.replace(/^user_/, '').slice(0, 2).toUpperCase();

const timeAgo = (date) => {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 2592000) return `${Math.floor(s / 86400)}d ago`;
  return new Date(date).toLocaleDateString();
};

const PostCard = ({ post }) => (
  <div className="bg-dark-bg border border-dark-border rounded-xl p-4 hover:border-dark-accent/30 transition-colors">
    <div className="flex items-start gap-3">
      {/* Type badge */}
      <div className="mt-0.5 shrink-0">
        {post.postType === 'video'
          ? <Video className="w-4 h-4 text-dark-accent/70" />
          : <LinkIcon className="w-4 h-4 text-dark-accent/70" />}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-dark-heading text-sm font-medium leading-snug line-clamp-2 mb-2">
          {post.title}
        </p>

        <div className="flex flex-wrap items-center gap-3 text-xs text-dark-text/50">
          {post.community && (
            <span className="text-dark-accent/80">r/{post.community}</span>
          )}
          <span className="inline-flex items-center gap-1">
            <ArrowUp className="w-3 h-3" /> {post.score}
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageSquare className="w-3 h-3" /> {post.commentCount}
          </span>
          <span>{timeAgo(post.createdAt)}</span>
        </div>
      </div>
    </div>
  </div>
);

const StatCard = ({ icon: Icon, label, value }) => (
  <div className="bg-dark-bg border border-dark-border rounded-xl p-4 flex items-center gap-4">
    <div className="w-10 h-10 rounded-lg bg-dark-accent/10 flex items-center justify-center shrink-0">
      <Icon className="w-5 h-5 text-dark-accent" />
    </div>
    <div>
      <p className="text-2xl font-bold text-dark-heading">{value}</p>
      <p className="text-xs text-dark-text/50">{label}</p>
    </div>
  </div>
);

const Profile = () => {
  const { openCreatePost } = useCreatePost();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [profileRes, postsRes] = await Promise.all([
          api.get('/users/me'),
          api.get('/users/me/posts?limit=6')
        ]);
        setProfile(profileRes.data);
        setPosts(postsRes.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Could not load your profile');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-8 h-8 text-dark-accent animate-spin" />
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="bg-dark-surface border border-dark-border p-12 rounded-2xl text-center text-red-400">
          {error}
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Profile card */}
        <section className="bg-dark-surface border border-dark-border rounded-2xl overflow-hidden">
          {/* Banner */}
          <div className="h-28 bg-dark-bg border-b border-dark-border" />

          <div className="px-6 pb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 -mt-12">
            <div className="flex items-end gap-4">
              {profile.avatar ? (
                <img
                  src={profile.avatar}
                  alt={profile.username}
                  className="w-24 h-24 rounded-2xl border-4 border-dark-surface object-cover bg-dark-bg"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              ) : (
                <div className="w-24 h-24 rounded-2xl border-4 border-dark-surface bg-dark-accent/15 flex items-center justify-center">
                  <span className="text-2xl font-bold text-dark-accent">
                    {initialsOf(profile.username)}
                  </span>
                </div>
              )}
              <div className="pb-2">
                <h1 className="text-2xl font-bold text-dark-heading">{profile.username}</h1>
                <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-dark-text/60">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="w-4 h-4" /> {profile.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="w-4 h-4" />
                    Joined {new Date(profile.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            <Link
              to="/settings"
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-dark-border hover:bg-dark-border/40 rounded-xl text-sm font-medium text-dark-heading transition-colors self-end sm:self-auto"
            >
              <Settings className="w-4 h-4" /> Edit profile
            </Link>
          </div>

          {/* Bio */}
          {profile.bio && (
            <div className="px-6 pb-6">
              <p className="text-dark-text/80 text-sm leading-relaxed">{profile.bio}</p>
            </div>
          )}
        </section>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <StatCard icon={FileText} label="Posts" value={profile.postCount} />
          <StatCard icon={MessageSquare} label="Comments" value={0} />
          <StatCard icon={TrendingUp} label="Post karma" value={0} />
        </div>

        {/* Recent posts */}
        <section className="bg-dark-surface border border-dark-border rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-semibold text-dark-heading">Recent posts</h2>
            {posts.length > 0 && (
              <span className="text-xs text-dark-text/40">{posts.length} shown</span>
            )}
          </div>

          {posts.length === 0 ? (
            <div className="text-center py-12 space-y-3">
              <div className="w-14 h-14 rounded-full bg-dark-bg border border-dark-border flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6 text-dark-text/30" />
              </div>
              <p className="text-dark-heading font-medium">No posts yet</p>
              <p className="text-dark-text/50 text-sm max-w-xs mx-auto">
                When you share links or videos, they'll appear here.
              </p>
              <button
                type="button"
                onClick={() => openCreatePost()}
                className="inline-flex items-center gap-2 mt-2 px-5 py-2.5 bg-dark-accent/10 hover:bg-dark-accent/20 border border-dark-accent/20 text-dark-accent text-sm font-medium rounded-xl transition-colors"
              >
                Create your first post
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {posts.map((post) => (
                <PostCard key={post._id} post={post} />
              ))}
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
};

export default Profile;
