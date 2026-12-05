import { useEffect, useState } from 'react';
import { Loader2, Search, UserRound, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';

const SearchBox = ({ initialQuery = '' }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || query.trim().length < 2) return undefined;

    let active = true;
    const timer = setTimeout(() => {
      const fetchSuggestions = async () => {
        setLoading(true);
        setError('');
        try {
          const { data } = await api.get('/search/suggestions', {
            params: { q: query.trim() }
          });
          if (active) setSuggestions(data);
        } catch (err) {
          if (active) setError(err.response?.data?.message || 'Could not load suggestions');
        } finally {
          if (active) setLoading(false);
        }
      };

      void fetchSuggestions();
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, query]);

  const submitSearch = (event, type = 'posts', searchQuery = query) => {
    event.preventDefault();
    const value = searchQuery.trim();
    if (value.length < 2) return;
    setOpen(false);
    navigate(`/search?q=${encodeURIComponent(value)}&type=${type}`);
  };

  const chooseCommunity = (communityId) => {
    setOpen(false);
    navigate(`/community/${communityId}`);
  };

  const currentSuggestions = suggestions?.query === query.trim() ? suggestions : null;
  const showSuggestions = open && query.trim().length >= 2;

  return (
    <form
      className="relative group"
      onSubmit={(event) => submitSearch(event)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      role="search"
    >
      <button
        type="submit"
        className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-text/50 transition-colors hover:text-dark-accent group-focus-within:text-dark-accent"
        aria-label="Search"
      >
        <Search className="w-5 h-5" />
      </button>
      <input
        type="search"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setSuggestions(null);
          setError('');
          setLoading(event.target.value.trim().length >= 2);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false);
        }}
        placeholder="Search posts, communities, users..."
        aria-label="Search Rovix"
        aria-expanded={showSuggestions}
        aria-controls="search-suggestions"
        autoComplete="off"
        className="w-full bg-dark-bg border border-dark-border py-2 pl-10 pr-4 rounded-full text-dark-text focus:outline-none focus:border-dark-accent transition-all text-sm"
      />

      {showSuggestions && (
        <div
          id="search-suggestions"
          role="listbox"
          aria-label="Search suggestions"
          className="absolute left-0 right-0 top-full z-[80] mt-2 max-h-[70vh] overflow-y-auto rounded-xl border border-dark-border bg-dark-surface py-2 shadow-2xl"
        >
          <section className="px-3 py-2">
            <h2 className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-dark-text/40">Posts</h2>
            <button
              type="button"
              role="option"
              aria-selected="false"
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => submitSearch(event, 'posts')}
              className="w-full rounded-lg px-2 py-2 text-left text-sm text-dark-text hover:bg-dark-border"
            >
              Search posts for <span className="font-medium text-dark-heading">“{query.trim()}”</span>
            </button>
            {currentSuggestions?.posts.map((post) => (
              <button
                key={post._id}
                type="button"
                role="option"
                aria-selected="false"
                onMouseDown={(event) => event.preventDefault()}
                onClick={(event) => submitSearch(event, 'posts', query)}
                className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-dark-border"
              >
                <Search className="h-4 w-4 shrink-0 text-dark-text/40" />
                <span className="min-w-0 flex-1 truncate text-sm text-dark-heading">{post.title}</span>
                {post.community?.name && (
                  <span className="shrink-0 text-xs text-dark-accent/70">r/{post.community.name}</span>
                )}
              </button>
            ))}
          </section>

          <section className="border-t border-dark-border px-3 py-2">
            <h2 className="flex items-center gap-2 px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-dark-text/40">
              <UserRound className="h-3.5 w-3.5" /> Users
            </h2>
            {currentSuggestions?.users.length ? currentSuggestions.users.map((person) => (
              <button
                key={person._id}
                type="button"
                role="option"
                aria-selected="false"
                onMouseDown={(event) => event.preventDefault()}
                onClick={(event) => submitSearch(event, 'users', person.username)}
                className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-dark-border"
              >
                {person.avatar ? (
                  <img src={person.avatar} alt="" className="h-8 w-8 rounded-full object-cover" />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-dark-accent/15 text-xs font-bold text-dark-accent">
                    {person.username.slice(0, 2).toUpperCase()}
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate text-sm text-dark-heading">u/{person.username}</span>
                <span className="shrink-0 text-xs text-dark-text/40">{person.postCount} posts</span>
              </button>
            )) : (
              <p className="px-2 py-2 text-xs text-dark-text/40">
                {loading ? 'Loading suggestions...' : 'No matching users'}
              </p>
            )}
          </section>

          <section className="border-t border-dark-border px-3 py-2">
            <h2 className="flex items-center gap-2 px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-dark-text/40">
              <Users className="h-3.5 w-3.5" /> Communities
            </h2>
            {currentSuggestions?.communities.length ? currentSuggestions.communities.map((community) => (
              <button
                key={community._id}
                type="button"
                role="option"
                aria-selected="false"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => chooseCommunity(community._id)}
                className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-dark-border"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-dark-accent/15 text-xs font-bold text-dark-accent">
                  {community.icon
                    ? <img src={community.icon} alt="" className="h-full w-full object-cover" />
                    : community.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm text-dark-heading">r/{community.name}</span>
                <span className="shrink-0 text-xs text-dark-text/40">{community.followerCount} followers</span>
              </button>
            )) : (
              <p className="px-2 py-2 text-xs text-dark-text/40">
                {loading ? 'Loading suggestions...' : 'No matching communities'}
              </p>
            )}
          </section>

          {error && <p role="status" className="border-t border-dark-border px-5 py-3 text-xs text-red-400">{error}</p>}
          {loading && (
            <div className="flex items-center gap-2 border-t border-dark-border px-5 py-3 text-xs text-dark-text/40">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Updating suggestions...
            </div>
          )}
        </div>
      )}
    </form>
  );
};

export default SearchBox;
