import type { AISourceMode } from '../types/career';

export function getAiSourceBadge(mode: AISourceMode | null | undefined, compact = false) {
  if (mode === 'gemini') {
    return {
      isLive: true,
      label: compact ? 'Gemini AI' : 'Generated via Google Gemini',
      className: 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200',
    };
  }
  if (mode === 'openrouter') {
    return {
      isLive: true,
      label: compact ? 'OpenRouter AI' : 'Generated via OpenRouter AI',
      className: 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200',
    };
  }
  return {
    isLive: false,
    label: compact ? 'Offline Preview' : 'Offline Preview Fallback (Not Live AI)',
    className: 'border-amber-400/40 bg-amber-500/10 text-amber-200',
  };
}
