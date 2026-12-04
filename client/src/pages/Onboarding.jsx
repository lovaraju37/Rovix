import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Loader2, ArrowRight, ArrowLeft, Check, X, Dices,
  CheckCircle2, AlertCircle, Sparkles, User
} from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/authHook';

const TOPICS = [
  'Technology', 'Gaming', 'Music', 'Movies', 'TV', 'Books',
  'Science', 'Sports', 'Travel', 'Food', 'Art', 'Photography',
  'News', 'Finance', 'Humor', 'Memes', 'Anime', 'Fitness',
  'Education', 'Cars', 'Nature', 'Space', 'AI', 'Startups',
  'Design', 'Fashion', 'History', 'Podcasts', 'Writing', 'Pets', 'Adult'
];

const Onboarding = () => {
  const navigate = useNavigate();
  const { updateUser } = useAuth();

  const [step, setStep] = useState(1);
  const [username, setUsername] = useState('');
  const [checking, setChecking] = useState(false);
  const [available, setAvailable] = useState(null); // null = not checked, true/false
  const [reason, setReason] = useState('');
  const [genLoading, setGenLoading] = useState(false);
  const [selected, setSelected] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Debounced availability check
  useEffect(() => {
    const trimmed = username.trim();

    if (trimmed.length < 3) {
      const resetTimer = setTimeout(() => {
        setAvailable(null);
        setReason('');
        setChecking(false);
      }, 0);
      return () => clearTimeout(resetTimer);
    }

    const t = setTimeout(async () => {
      setChecking(true);
      try {
        const { data } = await api.get('/auth/username-available', { params: { username: trimmed } });
        setAvailable(data.available);
        setReason(data.reason || '');
      } catch {
        setAvailable(null);
      } finally {
        setChecking(false);
      }
    }, 500);

    return () => clearTimeout(t);
  }, [username]);

  const generateRandom = async () => {
    setGenLoading(true);
    setAvailable(null);
    try {
      const { data } = await api.get('/auth/random-username');
      setUsername(data.username); // triggers the availability check above
    } catch {
      setError('Could not generate a username. Try typing one.');
    } finally {
      setGenLoading(false);
    }
  };

  const toggleTopic = (topic) => {
    setSelected((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const goToPreferences = (e) => {
    e?.preventDefault();
    if (!available) {
      setError('Please pick an available username first');
      return;
    }
    setError('');
    setStep(2);
  };

  const finish = async () => {
    setSaving(true);
    setError('');
    try {
      const { data } = await api.post('/users/onboarding', {
        username: username.trim(),
        preferences: selected
      });
      updateUser({ ...data, token: JSON.parse(localStorage.getItem('user'))?.token });
      navigate('/home');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const skip = () => {
    // Allow skipping preferences — username is still required
    if (!available) {
      setError('Please pick an available username first');
      setStep(1);
      return;
    }
    finish();
  };

  return (
    <div className="min-h-screen bg-dark-bg text-dark-text flex flex-col items-center justify-center p-6 font-sans">
      <div className="w-full max-w-xl animate-in fade-in slide-in-from-bottom-8 duration-700">
        {/* Header */}
        <div className="flex flex-col items-center mb-10 text-center">
          <h1 className="text-3xl font-bold text-dark-heading tracking-tight">Welcome to Rovix</h1>
          <p className="text-dark-text/60 mt-2">
            {step === 1 ? 'First, choose how the community will know you.' : 'Pick a few topics you care about.'}
          </p>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-2 mb-8">
          <div className={`flex-1 h-1.5 rounded-full transition-colors ${step >= 1 ? 'bg-dark-accent' : 'bg-dark-border'}`} />
          <div className={`flex-1 h-1.5 rounded-full transition-colors ${step >= 2 ? 'bg-dark-accent' : 'bg-dark-border'}`} />
        </div>

        <div className="bg-dark-surface border border-dark-border p-8 rounded-[2rem] shadow-2xl">
          {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> {error}
            </div>
          )}

          {/* STEP 1: Username */}
          {step === 1 && (
            <form onSubmit={goToPreferences} className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-dark-text/80 ml-1 flex items-center gap-1.5">
                  <User className="w-4 h-4" /> Username
                </label>

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                      placeholder="e.g. cosmic_falcon"
                      maxLength={30}
                      autoFocus
                      className={`w-full bg-dark-bg border py-3 px-4 rounded-xl text-dark-heading placeholder:text-dark-text/30 focus:outline-none transition-all ${
                        available === false
                          ? 'border-red-500/50 focus:border-red-500'
                          : available === true
                            ? 'border-green-500/50 focus:border-green-500'
                            : 'border-dark-border focus:border-dark-accent'
                      }`}
                    />
                    {/* Status icon */}
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center">
                      {checking && <Loader2 className="w-5 h-5 text-dark-text/40 animate-spin" />}
                      {!checking && available === true && <CheckCircle2 className="w-5 h-5 text-green-500" />}
                      {!checking && available === false && <X className="w-5 h-5 text-red-500" />}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={generateRandom}
                    disabled={genLoading}
                    title="Generate a random username"
                    className={`px-4 border border-dark-border hover:bg-dark-border/40 rounded-xl text-dark-heading transition-all flex items-center gap-2 shrink-0 ${genLoading ? 'opacity-70 cursor-not-allowed' : ''}`}
                  >
                    {genLoading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Dices className="w-5 h-5" />
                    )}
                    <span className="hidden sm:inline text-sm font-medium">Surprise me</span>
                  </button>
                </div>

                <p className={`text-xs ml-1 ${available === false ? 'text-red-400' : available === true ? 'text-green-400' : 'text-dark-text/40'}`}>
                  {available === false
                    ? reason || 'Not available'
                    : available === true
                      ? `"${username.trim()}" is available`
                      : '3-30 characters. Letters, numbers and underscores.'}
                </p>
              </div>

              <button
                type="submit"
                disabled={!available}
                className={`w-full py-4 bg-dark-accent hover:bg-dark-accent/90 text-white font-bold text-lg rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-dark-accent/20 ${!available ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                Continue
                <ArrowRight className="w-5 h-5" />
              </button>
            </form>
          )}

          {/* STEP 2: Preferences */}
          {step === 2 && (
            <div className="space-y-8">
              <div className="flex flex-wrap gap-2.5">
                {TOPICS.map((topic) => {
                  const on = selected.includes(topic);
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => toggleTopic(topic)}
                      className={`px-4 py-2 rounded-full border text-sm font-medium transition-all flex items-center gap-1.5 ${
                        on
                          ? 'bg-dark-accent/15 border-dark-accent text-dark-accent'
                          : 'bg-dark-bg border-dark-border text-dark-text hover:border-dark-accent/50 hover:text-dark-heading'
                      }`}
                    >
                      {on ? <Check className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5 opacity-40" />}
                      {topic}
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-dark-text/40 ml-1">
                {selected.length > 0
                  ? `${selected.length} selected — you can change these anytime in Settings.`
                  : 'Selecting topics helps us suggest communities. Optional.'}
              </p>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-5 py-4 border border-dark-border hover:bg-dark-border/40 text-dark-heading font-semibold rounded-xl transition-all flex items-center gap-2"
                >
                  <ArrowLeft className="w-5 h-5" /> Back
                </button>
                <button
                  type="button"
                  onClick={finish}
                  disabled={saving}
                  className={`flex-1 py-4 bg-dark-accent hover:bg-dark-accent/90 text-white font-bold text-lg rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-dark-accent/20 ${saving ? 'opacity-70 cursor-not-allowed' : ''}`}
                >
                  {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
                  {saving ? 'Saving...' : 'Enter Rovix'}
                </button>
              </div>

              <button
                type="button"
                onClick={skip}
                className="w-full text-center text-sm text-dark-text/40 hover:text-dark-accent transition-colors"
              >
                Skip preferences for now
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Onboarding;
