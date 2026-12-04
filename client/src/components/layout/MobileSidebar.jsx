import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { X, LogOut, User, Users } from 'lucide-react';
import { useAuth } from '../../context/authHook';
import { useCommunity } from '../../context/communityHook';
import { feedItems, personalItems } from './navItems';
import api from '../../utils/api';

const initialsOf = (username = '') =>
  username.replace(/^user_/, '').slice(0, 2).toUpperCase();

const NavSection = ({ title, items, onNavigate }) => {
  const location = useLocation();
  return (
    <div>
      <h3 className="text-xs font-semibold text-dark-text/40 uppercase tracking-wider mb-3 px-3">
        {title}
      </h3>
      <div className="space-y-1">
        {items.map((item) => {
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.label}
              to={item.to}
              onClick={onNavigate}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${
                active
                  ? 'bg-dark-accent/10 text-dark-accent font-medium'
                  : 'text-dark-text hover:bg-dark-border hover:text-dark-heading'
              }`}
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
};

const MobileSidebar = ({ open, onClose }) => {
  const { user, logout } = useAuth();
  const { openCreateCommunity } = useCommunity();
  const navigate = useNavigate();
  const [communities, setCommunities] = useState([]);

  useEffect(() => {
    if (!open) return;

    const fetchCommunities = async () => {
      try {
        const { data } = await api.get('/communities');
        setCommunities([...data].sort((a, b) => a.name.localeCompare(b.name)));
      } catch {
        setCommunities([]);
      }
    };

    void fetchCommunities();
  }, [open]);

  // Close with Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    if (open) document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  // Lock body scroll while open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  const handleLogout = () => {
    onClose();
    logout();
    navigate('/');
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 z-[60] animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Drawer */}
      <aside
        className="fixed left-0 top-0 bottom-0 w-72 bg-dark-surface border-r border-dark-border z-[70] flex flex-col animate-in slide-in-from-left duration-300"
      >
        {/* Drawer header */}
        <div className="flex items-center justify-between p-4 border-b border-dark-border shrink-0">
          <div className="flex items-center gap-2">
            {user && (
              <>
                {user.avatar ? (
                  <img src={user.avatar} alt={user.username} className="w-8 h-8 rounded-full object-cover" />
                ) : (
                  <div className="w-8 h-8 bg-dark-accent/20 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-dark-accent">{initialsOf(user.username)}</span>
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-dark-heading truncate">{user.username}</p>
                </div>
              </>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-dark-border rounded-lg text-dark-text transition-colors"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
          {/* Start Community — prominent button */}
          <button
            onClick={() => { onClose(); openCreateCommunity(); }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-dark-accent/10 hover:bg-dark-accent/20 border border-dark-accent/25 text-dark-accent font-semibold rounded-lg transition-all"
          >
            <Users className="w-5 h-5" />
            Start Community
          </button>

          <NavSection title="Feeds" items={feedItems} onNavigate={onClose} />
          <NavSection title="Personal" items={personalItems} onNavigate={onClose} />

          <div className="pt-6 border-t border-dark-border">
            <h3 className="text-xs font-semibold text-dark-text/40 uppercase tracking-wider mb-3 px-3">
              Communities
            </h3>
            <div className="space-y-1">
              {communities.length > 0 ? (
                communities.map((community) => (
                  <Link
                    key={community._id}
                    to={`/community/${community._id}`}
                    onClick={onClose}
                    className="block px-3 py-2.5 rounded-lg text-dark-text hover:bg-dark-border hover:text-dark-heading transition-colors"
                  >
                    r/{community.name}
                  </Link>
                ))
              ) : null}
            </div>
          </div>
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-dark-border shrink-0 space-y-1">
          <Link
            to="/profile"
            onClick={onClose}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-dark-text hover:bg-dark-border hover:text-dark-heading transition-all"
          >
            <User className="w-5 h-5" /> Profile
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-red-400 hover:bg-red-500/10 transition-all"
          >
            <LogOut className="w-5 h-5" /> Sign out
          </button>
        </div>
      </aside>
    </>
  );
};

export default MobileSidebar;
