
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Loader2, Users, X } from 'lucide-react';
import api from '../../utils/api';

const PREFERENCES = [
  'Technology', 'Gaming', 'Music', 'Movies', 'TV', 'Books',
  'Science', 'Sports', 'Travel', 'Food', 'Art', 'Photography',
  'News', 'Finance', 'Humor', 'Memes', 'Anime', 'Fitness',
  'Education', 'Cars', 'Nature', 'Space', 'AI', 'Startups',
  'Design', 'Fashion', 'History', 'Podcasts', 'Writing', 'Pets', 'Adult'
];

const CreateCommunityModal = ({ open, onClose, onCreated }) => {
  const [step, setStep] = useState(1);
  const [preference, setPreference] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [checkingName, setCheckingName] = useState(false);
  const [nameAvailable, setNameAvailable] = useState(null);
  const [nameReason, setNameReason] = useState('');

  useEffect(() => {
    if (!open) return;

    const resetTimer = setTimeout(() => {
      setStep(1);
      setPreference('');
      setName('');
      setDescription('');
      setCheckingName(false);
      setNameAvailable(null);
      setNameReason('');
      setCreating(false);
      setError('');
    }, 0);

    return () => clearTimeout(resetTimer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (step !== 2) return;
    const checkName = async () => {
      setCheckingName(true);
      setNameAvailable(null);
      setNameReason('');
      try {
        const { data } = await api.get('/communities/name-available', { params: { name: name.trim() } });
        setNameAvailable(data.available);
        setNameReason(data.available ? '' : data.reason);
      } catch {
        setNameAvailable(false);
        setNameReason('Could not verify community name');
      } finally {
        setCheckingName(false);
      }
    };
    const delay = setTimeout(() => {
      if (name.trim()) checkName();
    }, 300);
    return () => clearTimeout(delay);
  }, [name, step]);

  if (!open) return null;

  const nextFromPreference = () => {
    if (!preference) {
      setError('Please select what the community is about');
      return;
    }
    setError('');
    setStep(2);
  };

  const nextFromTitle = () => {
    const cleanName = name.trim();
    if (cleanName.length < 3) {
      setError('Community name must be at least 3 characters');
      return;
    }
    if (cleanName.length > 21) {
      setError('Community name cannot exceed 21 characters');
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(cleanName)) {
      setError('Community name can only contain letters, numbers and underscores');
      return;
    }
    if (nameAvailable === false) {
      setError(nameReason || 'Community name is not available');
      return;
    }
    setError('');
    setStep(3);
  };

  const createCommunity = async () => {
    if (!description.trim()) {
      setError('Please describe what the community is about');
      return;
    }

    setCreating(true);
    setError('');
    try {
      const { data } = await api.post('/communities', {
        preference,
        name: name.trim(),
        description: description.trim()
      });
      onCreated?.(data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create the community');
    } finally {
      setCreating(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-[80] bg-black/70" onClick={onClose} />
      <div className="fixed inset-x-0 top-[8vh] z-[90] mx-auto w-[calc(100%-2rem)] max-w-xl">
        <div className="max-h-[84vh] overflow-y-auto rounded-2xl border border-dark-border bg-dark-surface shadow-2xl">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-dark-border bg-dark-surface px-6 py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-dark-accent">Step {step} of 3</p>
              <h2 className="text-lg font-bold text-dark-heading">Start a community</h2>
            </div>
            <button type="button" onClick={onClose} className="rounded-lg p-2 text-dark-text hover:bg-dark-border" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-6 p-6">
            {error && <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">{error}</div>}

            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-bold text-dark-heading">What is the community about?</h3>
                  <p className="mt-1 text-sm text-dark-text/50">Choose the topic that fits it best.</p>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {PREFERENCES.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => { setPreference(item); setError(''); }}
                      className={`rounded-xl border px-3 py-3 text-sm font-medium transition-all ${preference === item ? 'border-dark-accent bg-dark-accent/15 text-dark-accent' : 'border-dark-border text-dark-text hover:border-dark-accent/50 hover:text-dark-heading'}`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={nextFromPreference} className="flex w-full items-center justify-center gap-2 rounded-xl bg-dark-accent px-5 py-3 font-semibold text-white hover:bg-dark-accent/90">
                  Next <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-bold text-dark-heading">Community title</h3>
                  <p className="mt-1 text-sm text-dark-text/50">3–21 characters. Letters, numbers and underscores only.</p>
                </div>
                <div className="relative">
                  <Users className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-dark-text/40" />
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                    maxLength={21}
                    placeholder="community_name"
                    autoFocus
                    className={`w-full rounded-xl border bg-dark-bg py-3 pl-12 pr-12 text-dark-heading focus:outline-none ${nameAvailable === false ? 'border-red-500/50 focus:border-red-500' : nameAvailable === true ? 'border-green-500/50 focus:border-green-500' : 'border-dark-border focus:border-dark-accent'}`}
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2">
                    {checkingName && <Loader2 className="h-5 w-5 animate-spin text-dark-text/40" />}
                    {!checkingName && nameAvailable === true && <CheckCircle2 className="h-5 w-5 text-green-500" />}
                    {!checkingName && nameAvailable === false && <X className="h-5 w-5 text-red-400" />}
                  </div>
                </div>
                <p className={`text-xs ${nameAvailable === false ? 'text-red-400' : nameAvailable === true ? 'text-green-400' : 'text-dark-text/40'}`}>
                  {checkingName ? 'Checking availability...' : nameAvailable === false ? nameReason : nameAvailable === true ? `r/${name.trim()} is available` : 'Choose a unique community name'}
                </p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setStep(1)} className="flex items-center justify-center gap-2 rounded-xl border border-dark-border px-5 py-3 font-semibold text-dark-text hover:bg-dark-border">
                    <ArrowLeft className="h-4 w-4" /> Back
                  </button>
                  <button type="button" onClick={nextFromTitle} disabled={checkingName || nameAvailable !== true} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-dark-accent px-5 py-3 font-semibold text-white hover:bg-dark-accent/90 disabled:cursor-not-allowed disabled:opacity-50">
                    Next <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-bold text-dark-heading">About the community</h3>
                  <p className="mt-1 text-sm text-dark-text/50">Describe it so people know what to share.</p>
                </div>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={500}
                  rows={6}
                  placeholder="Tell people what this community is for..."
                  autoFocus
                  className="w-full resize-none rounded-xl border border-dark-border bg-dark-bg p-4 text-dark-heading placeholder:text-dark-text/30 focus:border-dark-accent focus:outline-none"
                />
                <div className="flex items-center justify-between text-xs text-dark-text/40">
                  <span>{preference} · r/{name}</span>
                  <span>{description.length}/500</span>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setStep(2)} className="flex items-center justify-center gap-2 rounded-xl border border-dark-border px-5 py-3 font-semibold text-dark-text hover:bg-dark-border">
                    <ArrowLeft className="h-4 w-4" /> Back
                  </button>
                  <button type="button" onClick={createCommunity} disabled={creating} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-dark-accent px-5 py-3 font-semibold text-white hover:bg-dark-accent/90 disabled:opacity-60">
                    {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                    {creating ? 'Creating...' : 'Create community'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default CreateCommunityModal;
