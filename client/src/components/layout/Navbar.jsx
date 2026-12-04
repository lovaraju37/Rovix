import { useState, useRef, useEffect } from 'react';
import { Search, Bell, Plus, User, LogOut, Settings, ChevronDown, Menu } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import appLogo from '../../assets/logos/AppIcon.png';
import { useAuth } from '../../context/authHook';
import { useCreatePost } from '../../context/createPostHook';
import MobileSidebar from './MobileSidebar';

const initialsOf = (username = '') => username.replace(/^user_/, '').slice(0, 2).toUpperCase();

const Navbar = () => {
  const { user, logout } = useAuth();
  const { openCreatePost } = useCreatePost();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuRef = useRef(null);
  const showCreatePostButton = location.pathname === '/home'
    || location.pathname === '/profile'
    || location.pathname.startsWith('/community/');

  // Close dropdown when clicking outside
  useEffect(() => {
    const handler = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <>
    <nav className="fixed top-0 left-0 right-0 h-16 bg-dark-surface border-b border-dark-border z-50 px-4 flex items-center justify-between">
      {/* Left: hamburger (mobile/tablet) + brand */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setDrawerOpen(true)}
          className="p-2 hover:bg-dark-border rounded-lg text-dark-text transition-colors lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="w-6 h-6" />
        </button>
        <Link to="/home" className="flex items-center gap-2">
          <img src={appLogo} alt="Rovix" className="w-10 h-10 rounded-lg shadow-lg" />
          <span className="text-xl font-bold text-dark-heading hidden sm:block tracking-tight">ROVIX</span>
        </Link>
      </div>

      {/* Center: Search */}
      <div className="flex-1 max-w-xl mx-4">
        <div className="relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-text/50 group-focus-within:text-dark-accent transition-colors" />
          <input
            type="text"
            placeholder="Search communities, posts..."
            className="w-full bg-dark-bg border border-dark-border py-2 pl-10 pr-4 rounded-full text-dark-text focus:outline-none focus:border-dark-accent transition-all text-sm"
          />
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2 md:gap-3">
        {user && showCreatePostButton && (
          <button
            type="button"
            onClick={() => openCreatePost()}
            className="p-2 hover:bg-dark-border rounded-lg text-dark-text transition-colors hidden sm:flex items-center"
            title="Create post"
          >
            <Plus className="w-5 h-5" />
          </button>
        )}

        <button className="p-2 hover:bg-dark-border rounded-lg text-dark-text transition-colors">
          <Bell className="w-6 h-6" />
        </button>

        {user ? (
          <>
            <div className="h-8 w-[1px] bg-dark-border mx-1 hidden sm:block" />
            {/* Avatar + dropdown */}
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-2 p-1 hover:bg-dark-border rounded-lg transition-colors"
              >
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.username}
                    className="w-8 h-8 rounded-full object-cover"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                ) : (
                  <div className="w-8 h-8 bg-dark-accent/20 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-dark-accent">{initialsOf(user.username)}</span>
                  </div>
                )}
                <span className="text-sm font-medium text-dark-heading hidden md:block max-w-[120px] truncate">
                  {user.username}
                </span>
                <ChevronDown className={`w-4 h-4 text-dark-text/60 hidden md:block transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-12 w-52 bg-dark-surface border border-dark-border rounded-xl shadow-2xl py-1.5 z-50">
                  <div className="px-4 py-2.5 border-b border-dark-border">
                    <p className="text-sm font-semibold text-dark-heading truncate">{user.username}</p>
                    <p className="text-xs text-dark-text/50 truncate">{user.email}</p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-dark-text hover:bg-dark-border hover:text-dark-heading transition-colors"
                  >
                    <User className="w-4 h-4" /> Profile
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-dark-text hover:bg-dark-border hover:text-dark-heading transition-colors"
                  >
                    <Settings className="w-4 h-4" /> Settings
                  </Link>
                  <div className="border-t border-dark-border mt-1 pt-1">
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:bg-red-500/10 w-full text-left transition-colors"
                    >
                      <LogOut className="w-4 h-4" /> Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <Link to="/login" className="px-4 py-2 text-sm font-medium text-dark-text hover:text-dark-heading transition-colors">
              Sign in
            </Link>
            <Link to="/register" className="px-4 py-2 text-sm font-medium bg-dark-accent hover:bg-dark-accent/90 text-white rounded-lg transition-colors">
              Sign up
            </Link>
          </div>
        )}
      </div>
    </nav>

    {/* Mobile / tablet navigation drawer */}
    <MobileSidebar open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
};

export default Navbar;
