import { useState, useEffect } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, RefreshCw, Loader2 } from 'lucide-react';
import appLogo from '../assets/logos/AppIcon.png';
import api from '../utils/api';
import { useAuth } from '../context/authHook';

const VerifyOTP = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const email = location.state?.email || 'your email';
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(30);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const resetTimer = () => setTimer(30);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleChange = (element, index) => {
    if (isNaN(element.value)) return false;
    const newOtp = [...otp.map((d, idx) => (idx === index ? element.value : d))];
    setOtp(newOtp);
    
    // Move to next input
    if (element.value !== '' && element.nextSibling) {
      element.nextSibling.focus();
    }
  };

  // Distribute a pasted code across all six boxes
  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = (e.clipboardData.getData('text') || '').replace(/\D/g, '');
    if (!pasted) return;

    const digits = pasted.slice(0, 6).split('');
    const newOtp = ['','','','','',''].map((_, i) => digits[i] || '');
    setOtp(newOtp);

    // Focus the box after the last filled one
    const inputs = e.currentTarget.parentElement.querySelectorAll('input');
    const nextIndex = Math.min(digits.length, 5);
    inputs[nextIndex]?.focus();
  };

  const handleResend = async () => {
    setResending(true);
    setError('');
    setSuccess('');
    try {
      const response = await api.post('/auth/resend-otp', { email });
      setSuccess(response.data.message || 'A new code has been sent.');
      setOtp(['', '', '', '', '', '']);
      resetTimer();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not resend the code. Please try again.');
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    const otpCode = otp.join('');
    if (otpCode.length < 6) {
      setError('Please enter the full 6-digit code');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/auth/verify-otp', {
        email,
        otp: otpCode
      });

      // Save token and user info
      localStorage.setItem('token', response.data.token);
      login(response.data);

      // New users must complete username + preferences setup
      navigate('/onboarding');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-bg text-dark-text flex flex-col items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md animate-in fade-in slide-in-from-bottom-8 duration-700">
        <div className="flex flex-col items-center mb-10 text-center">
          <img src={appLogo} alt="Rovix" className="w-16 h-16 mb-4 rounded-2xl" />
          <h1 className="text-3xl font-bold text-dark-heading tracking-tight">Verify Email</h1>
          <p className="text-dark-text/60 mt-2">We sent a 6-digit code to <span className="text-dark-heading font-medium">{email}</span></p>
        </div>

        <div className="bg-dark-surface border border-dark-border p-8 rounded-[2rem] shadow-2xl">
          {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-sm animate-in fade-in zoom-in duration-300">
              {error}
            </div>
          )}
          {success && (
            <div className="mb-6 p-4 bg-green-500/10 border border-green-500/20 text-green-400 rounded-xl text-sm animate-in fade-in zoom-in duration-300">
              {success}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="flex justify-between gap-2" onPaste={handlePaste}>
              {otp.map((data, index) => (
                <input
                  key={index}
                  type="text"
                  inputMode="numeric"
                  maxLength="1"
                  className="w-12 h-14 bg-dark-bg border border-dark-border rounded-xl text-center text-2xl font-bold text-dark-accent focus:outline-none focus:border-dark-accent transition-all"
                  value={data}
                  onChange={(e) => handleChange(e.target, index)}
                  onKeyDown={(e) => {
                    // Backspace on an empty box moves focus to the previous one
                    if (e.key === 'Backspace' && !e.target.value && e.target.previousSibling) {
                      e.preventDefault();
                      e.target.previousSibling.focus();
                    }
                  }}
                  onFocus={(e) => e.target.select()}
                />
              ))}
            </div>

            <button 
              type="submit"
              disabled={loading}
              className={`w-full py-4 bg-dark-accent hover:bg-dark-accent/90 text-white font-bold text-lg rounded-xl transition-all flex items-center justify-center shadow-lg shadow-dark-accent/20 ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              {loading ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : (
                <>
                  Verify & Continue
                  <ShieldCheck className="w-5 h-5 ml-2" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-dark-text/60">
              Didn't receive the code?{' '}
              {timer > 0 ? (
                <span className="text-dark-text/40">Resend in {timer}s</span>
              ) : (
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending}
                  className={`text-dark-accent hover:underline font-semibold inline-flex items-center ${resending ? 'opacity-60 cursor-not-allowed' : ''}`}
                >
                  <RefreshCw className={`w-4 h-4 mr-1 ${resending ? 'animate-spin' : ''}`} />
                  {resending ? 'Sending...' : 'Resend Code'}
                </button>
              )}
            </p>
            <Link to="/register" className="inline-block mt-4 text-sm text-dark-text/40 hover:text-dark-accent transition-colors">
              Use a different email
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerifyOTP;
