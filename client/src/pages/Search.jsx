import { useCallback, useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Loader2, Search as SearchIcon, Users } from 'lucide-react';
import Layout from '../components/layout/Layout';
import PostCard from '../components/posts/PostCard';
import api from '../utils/api';

const tabs = [
  { value: 'posts', label: 'Posts' },
  { value: 'communities', label: 'Communities' },
  { value: 'users', label: 'Users' }
];

const initialsOf = (username = '') => username.slice(0, 2).toUpperCase();

const Search = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = (searchParams.get('q') || '').trim();
  const requestedType = searchParams.get('type');
  const type = tabs.some((tab) => tab.value === requestedType) ? requestedType : 'posts';
  const [results, setResults] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (requestedType !== type) {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        next.set('type', type);
        return next;
      }, { replace: true });
    }
  }, [requestedType, setSearchParams, type]);

  useEffect(() => {
    let active = true;

    if (query.length < 2) {
      return () => { active = false; };
    }

    const fetchResults = async () => {
      setResults([]);
      setPage(1);
      setTotalPages(0);
      setTotal(0);
      setError('');
      setLoading(true);
      try {
        const { data } = await api.get('/search', {
          params: { q: query, type, page: 1, limit: 20 }
        });
        if (active) {
          setResults(data.results);
          setPage(data.page);
          setTotalPages(data.totalPages);
          setTotal(data.total);
        }
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Could not search');
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchResults();
    return () => { active = false; };
  }, [query, retryCount, type]);

  const loadMore = useCallback(async () => {
    if (loadingMore || page >= totalPages) return;
    setLoadingMore(true);
    setError('');
    try {
      const { data } = await api.get('/search', {
        params: { q: query, type, page: page + 1, limit: 20 }
      });
      setResults((current) => [...current, ...data.results]);
      setPage(data.page);
      setTotalPages(data.totalPages);
      setTotal(data.total);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load more results');
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, page, query, totalPages, type]);

  const selectTab = (nextType) => {
    const next = new URLSearchParams(searchParams);
    next.set('type', nextType);
    setSearchParams(next);
  };

  return (
    <Layout>
      <div className="space-y-5">
        <header>
          <h1 className="text-2xl font-bold text-dark-heading">Search</h1>
          <p className="mt-1 text-sm text-dark-text/50">
            {query ? <>Results for <span className="text-dark-heading">“{query}”</span></> : 'Search posts, communities, and people'}
          </p>
        </header>

        <div className="flex flex-wrap gap-2 border-b border-dark-border">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => selectTab(tab.value)}
              className={`border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                type === tab.value
                  ? 'border-dark-accent text-dark-accent'
                  : 'border-transparent text-dark-text/60 hover:text-dark-heading'
              }`}
              aria-current={type === tab.value ? 'page' : undefined}
            >
              {tab.label}
            </button>
          ))}
          {!loading && query.length >= 2 && (
            <span className="ml-auto self-center text-xs text-dark-text/40">{total} results</span>
          )}
        </div>

        {query.length < 2 ? (
          <div className="rounded-2xl border border-dark-border bg-dark-surface p-12 text-center">
            <SearchIcon className="mx-auto mb-3 h-8 w-8 text-dark-text/30" />
            <p className="font-medium text-dark-heading">Enter at least 2 characters</p>
            <p className="mt-1 text-sm text-dark-text/50">Use the search box above to find content on Rovix.</p>
          </div>
        ) : loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-dark-accent" /></div>
        ) : error ? (
          <div className="rounded-2xl border border-dark-border bg-dark-surface p-8 text-center">
            <p className="mb-4 text-red-400">{error}</p>
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className="rounded-xl bg-dark-border px-4 py-2 text-sm text-dark-heading hover:bg-dark-border/60"
            >
              Try again
            </button>
          </div>
        ) : results.length === 0 ? (
          <div className="rounded-2xl border border-dark-border bg-dark-surface p-12 text-center">
            <p className="font-medium text-dark-heading">No {type} found</p>
            <p className="mt-1 text-sm text-dark-text/50">Try another search or choose a different category.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {type === 'posts' && results.map((post) => (
              <PostCard key={post._id} post={post} />
            ))}

            {type === 'communities' && results.map((community) => (
              <Link
                key={community._id}
                to={`/community/${community._id}`}
                className="flex gap-4 rounded-2xl border border-dark-border bg-dark-surface p-4 transition-colors hover:border-dark-accent/40"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-dark-accent/10">
                  {community.icon
                    ? <img src={community.icon} alt="" className="h-full w-full object-cover" />
                    : <Users className="h-5 w-5 text-dark-accent" />}
                </div>
                <div className="min-w-0">
                  <h2 className="font-semibold text-dark-heading">r/{community.name}</h2>
                  <p className="mt-1 line-clamp-2 text-sm text-dark-text/60">{community.description}</p>
                  <p className="mt-2 text-xs text-dark-text/40">{community.membersCount || 0} members · {community.preference}</p>
                </div>
              </Link>
            ))}

            {type === 'users' && results.map((person) => (
              <article key={person._id} className="flex items-center gap-4 rounded-2xl border border-dark-border bg-dark-surface p-4">
                {person.avatar ? (
                  <img src={person.avatar} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-dark-accent/15">
                    <span className="text-sm font-bold text-dark-accent">{initialsOf(person.username)}</span>
                  </div>
                )}
                <div className="min-w-0">
                  <h2 className="font-semibold text-dark-heading">u/{person.username}</h2>
                  {person.bio && <p className="mt-1 line-clamp-2 text-sm text-dark-text/60">{person.bio}</p>}
                </div>
              </article>
            ))}

            {page < totalPages && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="flex items-center gap-2 rounded-xl border border-dark-border bg-dark-surface px-6 py-3 font-medium text-dark-heading transition-colors hover:bg-dark-border/40 disabled:opacity-60"
                >
                  {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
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

export default Search;
