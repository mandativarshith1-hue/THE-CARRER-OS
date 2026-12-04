import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, Info, KeyRound, Mail, Sparkles, User } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useCareerOS } from '../context/CareerOSContext';
import { isFirebaseConfigured } from '../lib/firebase';
import {
  FloatingParticlesBackground,
  GradientBorder,
  LiquidNav,
  MagneticButton,
} from '../components/effects';

export const AuthPage: React.FC = () => {
  const {
    navigate,
    authError,
    clearAuthError,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    enterAsGuest,
  } = useCareerOS();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
      } else {
        await registerWithEmail(name, email, password);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-cosmic-mesh text-[#F8FAFC] flex flex-col justify-center py-10 px-4 overflow-hidden">
      <FloatingParticlesBackground density="low" />
      <div className="relative z-10 max-w-md w-full mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="inline-flex items-center gap-1.5 text-sm text-[#A1A1AA] hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
          <BrandLogo size="sm" />
        </div>

        <GradientBorder innerClassName="p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="font-display text-[22px] sm:text-[26px] font-semibold text-white leading-tight">
              {mode === 'login' ? 'Welcome back to CareerOS' : 'Create your CareerOS account'}
            </h1>
            <p className="text-[13px] sm:text-sm text-[#A1A1AA] mt-1">
              {isFirebaseConfigured
                ? 'Sign in with Google or email to sync your career workspace across sessions.'
                : 'Local Dev Auth Mode: Firebase keys are not configured in .env, so accounts are stored locally for testing.'}
            </p>
          </div>

          {!isFirebaseConfigured && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-start gap-2.5">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <span>
                Firebase env variables (`VITE_FIREBASE_*`) are not set. Email sign-in uses a
                local development fallback; add Firebase config in `.env` for production Google &amp;
                Firestore sync.
              </span>
            </div>
          )}

          {authError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full flex items-center justify-center gap-2.5 rounded-xl border border-white/15 bg-[#101020]/90 hover:border-cyan-400/50 hover:bg-[#16162d] px-4 py-3 text-sm font-medium text-white transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.5 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.3H12z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-white/10" />
            <span className="px-3 text-xs uppercase tracking-wider text-[#A1A1AA]">or with email</span>
            <div className="flex-grow border-t border-white/10" />
          </div>

          <LiquidNav
            items={[
              { id: 'login', label: 'Sign In' },
              { id: 'register', label: 'Create Account' },
            ]}
            activeId={mode}
            onSelect={(id) => {
              setMode(id as 'login' | 'register');
              clearAuthError();
            }}
            className="w-full grid grid-cols-2"
            ariaLabel="Authentication mode"
          />

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Full or Preferred Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="input-cosmic w-full pl-10 pr-4 py-2.5 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-cosmic w-full pl-10 pr-4 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="input-cosmic w-full pl-10 pr-4 py-2.5 text-sm"
                />
              </div>
            </div>

            <MagneticButton
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl py-3 text-sm"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In to CareerOS'
                : 'Register & Start'}
            </MagneticButton>
          </form>

          {/* Guest Exploration */}
          <div className="pt-2 border-t border-white/10 space-y-2.5">
            <button
              type="button"
              onClick={enterAsGuest}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-cyan-500/35 bg-cyan-500/10 hover:bg-cyan-500/20 px-4 py-2.5 text-sm font-medium text-cyan-200 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#06B6D4]" />
              Explore CareerOS as Guest
            </button>
            <p className="text-[11px] text-[#A1A1AA] text-center leading-relaxed">
              Guest progress is saved in this browser only and will not sync across devices. If you
              register later on this browser, CareerOS migrates your guest work automatically.
            </p>
          </div>
        </GradientBorder>
      </div>
    </div>
  );
};
