import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Sparkles, X } from 'lucide-react';
import { useCareerOS } from '../context/CareerOSContext';
import { isFirebaseConfigured } from '../lib/firebase';

export const StatusBanners: React.FC = () => {
  const { apiHealth, authUser, migrationBanner, dismissMigrationBanner, navigate } = useCareerOS();

  const liveAiActive =
    apiHealth.ok && (apiHealth.openrouterConfigured || apiHealth.geminiConfigured || apiHealth.aiLive);

  return (
    <div className="space-y-2 mb-5">
      {migrationBanner && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-[13px] text-emerald-200">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{migrationBanner}</span>
          </div>
          <button
            type="button"
            onClick={dismissMigrationBanner}
            className="text-emerald-300 hover:text-white p-1 cursor-pointer"
            aria-label="Dismiss migration notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-xs">
        {liveAiActive ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-cyan-200">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            {apiHealth.openrouterConfigured
              ? `Live Orbit AI (OpenRouter · ${apiHealth.orbitModel || apiHealth.model})`
              : `Live Gemini AI (${apiHealth.model})`}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 text-amber-200">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            Offline Preview Mode — configure AI key on server for live AI
          </span>
        )}

        {authUser?.mode === 'guest' && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-purple-200">
            <Info className="w-3.5 h-3.5 text-purple-400" />
            Guest Mode: Saved in this browser only.{' '}
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="underline font-medium hover:text-white ml-1 cursor-pointer"
            >
              Sign in to sync
            </button>
          </span>
        )}

        {authUser?.mode === 'local_dev' && !isFirebaseConfigured && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-sky-200">
            <Info className="w-3.5 h-3.5 text-sky-400" />
            Local Dev Account (Firebase env vars not configured)
          </span>
        )}
      </div>
    </div>
  );
};
