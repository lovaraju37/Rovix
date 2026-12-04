import { Home, Compass, Zap, Bookmark, Settings, TrendingUp } from 'lucide-react';

export const feedItems = [
	{ icon: Home, label: 'Home', to: '/home' },
	{ icon: TrendingUp, label: 'Popular', to: '/popular' },
	{ icon: Zap, label: 'Latest', to: '/latest' },
	{ icon: Compass, label: 'Explore', to: '/explore' },
];

export const personalItems = [
	{ icon: Bookmark, label: 'Saved Posts', to: '/saved' },
	{ icon: Settings, label: 'Settings', to: '/settings' },
];
