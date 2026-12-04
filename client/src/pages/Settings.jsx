import { useState, useEffect } from 'react';
import Layout from '../components/layout/Layout';
import api from '../utils/api';
import { useAuth } from '../context/authHook';
import {
  User, Mail, Save, Loader2, KeyRound, Check, Camera,
  AlertCircle, CheckCircle2, CalendarDays, Lock, Eye, EyeOff, Sparkles
} from 'lucide-react';

const TOPICS = [
  'Technology', 'Gaming', 'Music', 'Movies', 'TV', 'Books',
  'Science', 'Sports', 'Travel', 'Food', 'Art', 'Photography',
  'News', 'Finance', 'Humor', 'Memes', 'Anime', 'Fitness',
  'Education', 'Cars', 'Nature', 'Space', 'AI', 'Startups',
  'Design', 'Fashion', 'History', 'Podcasts', 'Writing', 'Pets', 'Adult'
];

const Settings = () => {
  const { updateUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [prefSaving, setPrefSaving] = useState(false);

  const [form, setForm] = useState({ username: '', bio: '', avatar: '' });
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const [selected, setSelected] = useState([]);
  const [prefError, setPrefError] = useState('');
  const [prefSuccess, setPrefSuccess] = useState('');

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/users/me');
        setProfile(data);
        setForm({ username: data.username, bio: data.bio || '', avatar: data.avatar || '' });
        setSelected(data.preferences || []);
      } catch (err) {
        setFormError(err.response?.data?.message || 'Could not load your profile');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');
    setSaving(true);
    try {
      const { data } = await api.put('/users/me', form);
      setProfile((p) => ({ ...p, ...data }));
      updateUser(data);
      setFormSuccess('Profile updated');
    } catch (err) {
      setFormError(err.response?.data?.message || 'Could not update your profile');
    } finally {
      setSaving(false);
    }
  };

  const toggleTopic = (topic) => {
    setSelected((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
    setPrefSuccess('');
  };

  const savePreferences = async () => {
    setPrefError('');
    setPrefSuccess('');
    setPrefSaving(true);
    try {
      await api.put('/users/me/preferences', { preferences: selected });
      setPrefSuccess('Preferences saved');
    } catch (err) {
      setPrefError(err.response?.data?.message || 'Could not save preferences');
    } finally {
      setPrefSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');

    if (pwForm.newPassword.length < 8) {
      setPwError('New password must be at least 8 characters');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError('New passwords do not match');
      return;
    }

    setPwSaving(true);
    try {
      const { data } = await api.put('/users/me/password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword
      });
      setPwSuccess(data.message || 'Password updated');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwError(err.response?.data?.message || 'Could not change your password');
    } finally {
      setPwSaving(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-8 h-8 text-dark-accent animate-spin" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8">
        {/* Account info */}
        <section className="bg-dark-surface border border-dark-border rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <User className="w-5 h-5 text-dark-accent" />
            <h2 className="text-lg font-semibold text-dark-heading">Account</h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2 text-dark-text/60">
              <Mail className="w-4 h-4" /> {profile.email}
            </div>
            <div className="flex items-center gap-2 text-dark-text/60">
              <CalendarDays className="w-4 h-4" />
              Joined {new Date(profile.createdAt).toLocaleDateString()}
            </div>
          </div>
        </section>

        {/* Profile details */}
        <section className="bg-dark-surface border border-dark-border rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <User className="w-5 h-5 text-dark-accent" />
            <h2 className="text-lg font-semibold text-dark-heading">Profile details</h2>
          </div>

          {formError && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> {formError}
            </div>
          )}
          {formSuccess && (
            <div className="mb-4 p-3 bg-green-500/10 border border-green-500/20 text-green-400 rounded-xl text-sm flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" /> {formSuccess}
            </div>
          )}

          <form onSubmit={handleProfileSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-medium text-dark-text/80 ml-1">Username</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={30}
                className="w-full bg-dark-bg border border-dark-border py-3 px-4 rounded-xl text-dark-heading focus:outline-none focus:border-dark-accent transition-all"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
              <p className="text-xs text-dark-text/40 ml-1">Letters, numbers and underscores only.</p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-dark-text/80 ml-1">Bio</label>
              <textarea
                maxLength={160}
                rows={3}
                placeholder="Tell the community about yourself..."
                className="w-full bg-dark-bg border border-dark-border py-3 px-4 rounded-xl text-dark-heading placeholder:text-dark-text/30 focus:outline-none focus:border-dark-accent transition-all resize-none"
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
              />
              <p className="text-xs text-dark-text/40 ml-1 text-right">{form.bio.length}/160</p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-dark-text/80 ml-1 flex items-center gap-1.5">
                <Camera className="w-4 h-4" /> Avatar image URL
              </label>
              <input
                type="url"
                placeholder="https://example.com/photo.jpg"
                className="w-full bg-dark-bg border border-dark-border py-3 px-4 rounded-xl text-dark-heading placeholder:text-dark-text/30 focus:outline-none focus:border-dark-accent transition-all"
                value={form.avatar}
                onChange={(e) => setForm({ ...form, avatar: e.target.value })}
              />
              <p className="text-xs text-dark-text/40 ml-1">Leave empty to use your initials.</p>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className={`inline-flex items-center gap-2 px-6 py-3 bg-dark-accent hover:bg-dark-accent/90 text-white font-semibold rounded-xl transition-all shadow-lg shadow-dark-accent/20 ${saving ? 'opacity-70 cursor-not-allowed' : ''}`}
              >
                {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </section>

        {/* Preferences */}
        <section className="bg-dark-surface border border-dark-border rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-5 h-5 text-dark-accent" />
            <h2 className="text-lg font-semibold text-dark-heading">Your interests</h2>
          </div>
          <p className="text-sm text-dark-text/50 mb-6 ml-7">
            Topics you picked during setup. Tap to change what Rovix suggests for you.
          </p>

          {prefError && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-sm">{prefError}</div>
          )}
          {prefSuccess && (
            <div className="mb-4 p-3 bg-green-500/10 border border-green-500/20 text-green-400 rounded-xl text-sm">{prefSuccess}</div>
          )}

          <div className="flex flex-wrap gap-2.5 mb-5">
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
                  {on ? <Check className="w-3.5 h-3.5" /> : null}
                  {topic}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={savePreferences}
            disabled={prefSaving}
            className={`inline-flex items-center gap-2 px-6 py-3 border-2 border-dark-border hover:bg-dark-border/40 text-dark-heading font-semibold rounded-xl transition-all ${prefSaving ? 'opacity-70 cursor-not-allowed' : ''}`}
          >
            {prefSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
            {prefSaving ? 'Saving...' : 'Save preferences'}
          </button>
        </section>

        {/* Change password */}
        <section className="bg-dark-surface border border-dark-border rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <KeyRound className="w-5 h-5 text-dark-accent" />
            <h2 className="text-lg font-semibold text-dark-heading">Change password</h2>
          </div>

          {pwError && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> {pwError}
            </div>
          )}
          {pwSuccess && (
            <div className="mb-4 p-3 bg-green-500/10 border border-green-500/20 text-green-400 rounded-xl text-sm flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" /> {pwSuccess}
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-medium text-dark-text/80 ml-1">Current password</label>
              <div className="relative">
                <input
                  type={showCurrent ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  className="w-full bg-dark-bg border border-dark-border py-3 pl-11 pr-12 rounded-xl text-dark-heading focus:outline-none focus:border-dark-accent transition-all"
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                />
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-text/40" />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-dark-text/40 hover:text-dark-text transition-colors"
                  aria-label="Toggle current password visibility"
                >
                  {showCurrent ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="text-sm font-medium text-dark-text/80 ml-1">New password</label>
                <div className="relative">
                  <input
                    type={showNew ? 'text' : 'password'}
                    required
                    minLength={8}
                    placeholder="••••••••"
                    className="w-full bg-dark-bg border border-dark-border py-3 pl-11 pr-12 rounded-xl text-dark-heading focus:outline-none focus:border-dark-accent transition-all"
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  />
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-text/40" />
                  <button
                    type="button"
                    onClick={() => setShowNew(!showNew)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-dark-text/40 hover:text-dark-text transition-colors"
                    aria-label="Toggle new password visibility"
                  >
                    {showNew ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-dark-text/80 ml-1">Confirm new password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="••••••••"
                  className="w-full bg-dark-bg border border-dark-border py-3 pl-11 pr-4 rounded-xl text-dark-heading focus:outline-none focus:border-dark-accent transition-all"
                  value={pwForm.confirmPassword}
                  onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={pwSaving}
                className={`inline-flex items-center gap-2 px-6 py-3 border-2 border-dark-border hover:bg-dark-border/40 text-dark-heading font-semibold rounded-xl transition-all ${pwSaving ? 'opacity-70 cursor-not-allowed' : ''}`}
              >
                {pwSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
                {pwSaving ? 'Updating...' : 'Update password'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </Layout>
  );
};

export default Settings;
