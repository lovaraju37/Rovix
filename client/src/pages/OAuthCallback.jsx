import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authHook';

const OAuthCallback = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    const callbackHash = location.hash || window.location.hash;
    const params = new URLSearchParams(callbackHash.replace(/^#/, ''));
    const token = params.get('token');
    const encodedUser = params.get('user');

    if (!token || !encodedUser) {
      console.error('OAuth callback is missing response data:', {
        tokenPresent: Boolean(token),
        userPresent: Boolean(encodedUser)
      });
      navigate('/login?oauthError=Google%20sign-in%20failed', { replace: true });
      return;
    }

    try {
      const user = JSON.parse(encodedUser);
      if (!user || typeof user !== 'object' || !user._id || !user.token) {
        throw new Error('OAuth callback returned invalid user data');
      }
      localStorage.setItem('token', token);
      login(user);
      navigate(user.onboardingComplete ? '/home' : '/onboarding', { replace: true });
    } catch (error) {
      console.error('OAuth callback processing failed:', error);
      navigate('/login?oauthError=Google%20sign-in%20failed', { replace: true });
    }
  }, [location.hash, login, navigate]);

  return (
    <div className="min-h-screen bg-dark-bg text-dark-text flex items-center justify-center">
      <p>Completing Google sign-in...</p>
    </div>
  );
};

export default OAuthCallback;
