import { Link, useLocation } from 'react-router-dom';
import { Users } from 'lucide-react';
import { feedItems, personalItems } from './navItems';
import { useCommunity } from '../../context/communityHook';
import { useEffect, useState } from 'react';
import api from '../../utils/api';

const NavSection = ({ title, items }) => {
  const location = useLocation();
  return (
    <div>
      <h3 className="text-xs font-semibold text-dark-text/40 uppercase tracking-wider mb-4 px-3">
        {title}
      </h3>
      <div className="space-y-1">
        {items.map((item) => {
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.label}
              to={item.to}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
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

const Sidebar = () => {
  const { openCreateCommunity } = useCommunity();
  const [communities, setCommunities] = useState([]);

  useEffect(() => {
    const fetchCommunities = async () => {
      try {
        const { data } = await api.get('/communities');
        setCommunities([...data].sort((a, b) => a.name.localeCompare(b.name)));
      } catch {
        setCommunities([]);
      }
    };

    void fetchCommunities();
  }, []);

  return (
    <aside className="fixed left-0 top-16 bottom-0 w-64 bg-dark-surface border-r border-dark-border hidden lg:flex flex-col p-4 overflow-y-auto custom-scrollbar">
      {/* Start Community — prominent button */}
      <button
        onClick={openCreateCommunity}
        className="w-full flex items-center justify-center gap-2 px-3 py-2.5 mb-4 bg-dark-accent/10 hover:bg-dark-accent/20 border border-dark-accent/25 text-dark-accent font-semibold rounded-lg transition-all"
      >
        <Users className="w-5 h-5" />
        Start Community
      </button>

      <div className="space-y-6">
        <NavSection title="Feeds" items={feedItems} />
        <NavSection title="Personal" items={personalItems} />

        <div className="pt-6 border-t border-dark-border">
          <h3 className="text-xs font-semibold text-dark-text/40 uppercase tracking-wider mb-4 px-3">
            Communities
          </h3>
          <div className="space-y-1">
            {communities.length > 0 ? (
              communities.map((community) => (
                <Link
                  key={community._id}
                  to={`/community/${community._id}`}
                  className="block px-3 py-2 rounded-lg text-dark-text hover:bg-dark-border transition-colors"
                >
                  r/{community.name}
                </Link>
              ))
            ) : (
              <p className="px-3 py-2 text-sm text-dark-text/50">
                You haven't joined any communities yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
