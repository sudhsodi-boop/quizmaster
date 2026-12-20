import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { useAuth } from '../../context/AuthContext';
import { accountService } from '../../services/accountService';
import { Zap, Shield, Laptop, Smartphone, Mail, Lock, User, AlertCircle, KeyRound, GraduationCap, Presentation, Chrome } from 'lucide-react';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose }) => {
  const { loginAsDemo, loginWithEmail, registerWithEmail, loginWithGoogle, isFirebaseActive } = useAuth();
  const inviteToken = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('invite') || undefined
    : undefined;
  const [tab, setTab] = useState<'demo' | 'login' | 'register' | 'recover'>(inviteToken ? 'register' : 'demo');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState(true);
  const [role, setRole] = useState<'player' | 'host' | 'admin'>('player');

  const handleDemoSelect = (selectedRole: 'admin' | 'host' | 'player') => {
    loginAsDemo(selectedRole);
    onClose();
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await loginWithGoogle();
      if (res.success) {
        onClose();
      } else {
        setError(res.error || 'Google sign-in failed');
      }
    } catch (err: unknown) {
      const error = err as Error;
      setError(error.message || 'Google sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (tab === 'login') {
        const res = await loginWithEmail(email, password);
        if (res.success) {
          if (!rememberMe) {
            // Session-only: clear persistence on unload via sessionStorage semantics
            try { sessionStorage.setItem('qm_session_only', '1'); } catch { /* ignore */ }
          }
          onClose();
        } else {
          setError(res.error || 'Failed to sign in');
        }
      } else if (tab === 'recover') {
        const res = await accountService.recover(email, recoveryCode, password);
        if (res.success) {
          onClose();
          window.location.reload();
        } else {
          setError(res.error || 'Recovery failed');
        }
      } else {
        const res = await registerWithEmail(email, password, name, inviteToken);
        if (res.success) {
          onClose();
        } else {
          setError(res.error || 'Failed to create account');
        }
      }
    } catch (err: unknown) {
      const error = err as Error;
      setError(error.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="md">
      <div className="lm-head text-center mb-6">
        <div className="lm-logo w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white mx-auto mb-3 shadow-lg shadow-brand-500/25">
          <Zap className="w-7 h-7 fill-amber-300 text-amber-300" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Welcome to QuizMaster
        </h2>
        <p className="lm-sub text-sm text-slate-500 mt-1">
          {isFirebaseActive ? 'Connected to Firebase Authentication' : 'Instant local access & demo modes'}
        </p>
      </div>

      {/* Tabs */}
      <div className="lm-tabs flex bg-slate-100 p-1 rounded-xl mb-6">
        <button
          onClick={() => { setTab('demo'); setError(null); }}
          className={`tap-target flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
            tab === 'demo' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Instant Demo
        </button>
        <button
          onClick={() => { setTab('login'); setError(null); }}
          className={`tap-target flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
            tab === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Sign In
        </button>
        <button
          onClick={() => { setTab('register'); setError(null); }}
          className={`tap-target flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
            tab === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Register
        </button>
        <button
          onClick={() => { setTab('recover'); setError(null); }}
          className={`tap-target flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
            tab === 'recover' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Recover
        </button>
      </div>

      {isFirebaseActive && (
        <button
          onClick={handleGoogleSignIn}
          className={`tap-target flex-1 py-1.5 text-xs font-bold rounded-lg transition hover:bg-brand-50/50 text-slate-800`}
          title="Sign in with Google"
        >
          <Chrome className="w-4 h-4 fill-brand-600 text-brand-300 mr-1" />
          Google
        </button>
      )}

      {inviteToken && (
        <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center space-x-2">
          <KeyRound className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>You have an invitation. Create your account below.</span>
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {/* Instant Demo Selection */}
      {tab === 'demo' && (
        <div className="lm-demo space-y-3">
          <p className="text-xs font-semibold text-slate-500 mb-2">
            Select a role to start testing immediately with zero credentials required:
          </p>

          <button
            onClick={() => handleDemoSelect('admin')}
            className={`lm-card w-full p-3.5 border-2 border-slate-200 hover:border-brand-500 hover:bg-brand-50/50 rounded-2xl flex items-center space-x-3 text-left transition group active:scale-[0.99] ${role === 'admin' ? 'border-brand-600' : ''}` }
          >
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 group-hover:bg-brand-600 group-hover:text-white transition-colors">
              <Shield className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <span className="font-bold text-sm text-slate-900">Admin Mode</span>
                <span className="text-[0.625rem] bg-purple-100 text-purple-800 font-bold px-1.5 py-0.5 rounded-full">Recommended</span>
              </div>
              <p className="text-xs text-slate-500">Create, edit, duplicate, and manage quizzes</p>
            </div>
          </button>

          <button
            onClick={() => handleDemoSelect('host')}
            className={`lm-card w-full p-3.5 border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 rounded-2xl flex items-center space-x-3 text-left transition group active:scale-[0.99] ${role === 'host' ? 'border-brand-600' : ''}` }
          >
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <Laptop className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <span className="font-bold text-sm text-slate-900">Host Mode</span>
              <p className="text-xs text-slate-500">Launch live games and control question flow</p>
            </div>
          </button>

          <button
            onClick={() => handleDemoSelect('player')}
            className={`lm-card w-full p-3.5 border-2 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/50 rounded-2xl flex items-center space-x-3 text-left transition group active:scale-[0.99] ${role === 'player' ? 'border-brand-600' : ''}` }
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <span className="font-bold text-sm text-slate-900">Participant Mode</span>
              <p className="text-xs text-slate-500">Join games with PIN and submit answers</p>
            </div>
          </button>
        </div>
      )}

      {/* Email / Password Forms */}
      {(tab === 'login' || tab === 'register') && (
        <form onSubmit={handleEmailSubmit} className="space-y-4">
          {tab === 'register' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Your Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Alex Morgan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                placeholder="admin@quizmaster.io"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition"
              />
            </div>
            <div className="flex items-center space-x-2 mt-1">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-slate-400 w-4 h-4 focus:ring-brand-500"
              />
              <span className="text-xs text-slate-600">Remember Me</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold text-sm rounded-xl transition shadow-md shadow-brand-500/20 active:scale-95"
          >
            {loading ? 'Processing...' : tab === 'login' ? 'Sign In to Dashboard' : 'Create My Account'}
          </button>
        </form>
      )}

      {tab === 'recover' && (
        <form onSubmit={handleEmailSubmit} className="space-y-4">
          <p className="text-xs text-slate-500">
            Enter your email, the one-time recovery code from Account & workspace, and a new password.
          </p>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition"
            />
          </div>
          <div className="relative">
            <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              required
              placeholder="Recovery code (XXXX-XXXX-XXXX-XXXX)"
              value={recoveryCode}
              onChange={(e) => setRecoveryCode(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition"
            />
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="password"
              required
              minLength={8}
              placeholder="New password (8+ characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold text-sm rounded-xl transition shadow-md shadow-brand-500/20 active:scale-95"
          >
            {loading ? 'Processing...' : 'Reset Password'}
          </button>
        </form>
      )}
    </Modal>
  );
};
