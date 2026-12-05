import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useCreatePost } from './context/createPostHook';
import { useCommunity } from './context/communityHook';
import Landing from './pages/Landing';
import Home from './pages/Home';
import Register from './pages/Register';
import Login from './pages/Login';
import VerifyOTP from './pages/VerifyOTP';
import OAuthCallback from './pages/OAuthCallback';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import ComingSoon from './pages/ComingSoon';
import Onboarding from './pages/Onboarding';
import Community from './pages/Community';
import Search from './pages/Search';
import { useAuth } from './context/authHook';
import './App.css';

// Wraps logged-in-only pages; sends guests to login
const RequireAuth = ({ children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  // Not onboarded yet? Always land on the setup wizard first
  if (!user.onboardingComplete) return <Navigate to="/onboarding" replace />;
  return children;
};

// The onboarding wizard itself: needs a session, but blocks already-onboarded users
const RequireOnboarding = ({ children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.onboardingComplete) return <Navigate to="/home" replace />;
  return children;
};

function App() {
  return (
    <Router>
      <RouteModalSync />
      <div className="app">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/home" element={<RequireAuth><Home /></RequireAuth>} />
          <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
          <Route path="/settings" element={<RequireAuth><Settings /></RequireAuth>} />
          <Route path="/popular" element={<RequireAuth><ComingSoon title="Popular" /></RequireAuth>} />
          <Route path="/latest" element={<RequireAuth><ComingSoon title="Latest" /></RequireAuth>} />
          <Route path="/explore" element={<RequireAuth><ComingSoon title="Explore" /></RequireAuth>} />
          <Route path="/communities" element={<RequireAuth><ComingSoon title="Communities" /></RequireAuth>} />
          <Route path="/saved" element={<RequireAuth><ComingSoon title="Saved Posts" /></RequireAuth>} />
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/verify-otp" element={<VerifyOTP />} />
          <Route path="/oauth/callback" element={<OAuthCallback />} />
          <Route path="/onboarding" element={<RequireOnboarding><Onboarding /></RequireOnboarding>} />
          <Route path="/community/:id" element={<RequireAuth><Community /></RequireAuth>} />
          <Route path="/search" element={<RequireAuth><Search /></RequireAuth>} />
        </Routes>
      </div>
    </Router>
  );
}

const RouteModalSync = () => {
  const location = useLocation();
  const { closeCreatePost } = useCreatePost();
  const { closeCreateCommunity } = useCommunity();

  useEffect(() => {
    closeCreatePost();
    closeCreateCommunity();
  }, [location.pathname, closeCreatePost, closeCreateCommunity]);

  return null;
};

export default App;
