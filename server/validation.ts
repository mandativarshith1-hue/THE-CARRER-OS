export function sanitizeText(value: unknown, maxLen = 1000): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeStringArray(value: unknown, maxItems = 15, maxItemLen = 80): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => sanitizeText(item, maxItemLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

/**
 * Strips potentially sensitive or spoofable identity fields (uid, userId, email, token)
 * and keeps only sanitized educational/career context for Orbit AI personalization.
 */
export function sanitizeOrbitContext(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object') return {};
  const src = raw as Record<string, unknown>;
  const safe: Record<string, unknown> = {};

  const strFields: Array<[string, number]> = [
    ['displayName', 80],
    ['educationLevel', 50],
    ['stream', 60],
    ['degreeOrQualification', 120],
    ['institution', 120],
    ['yearOrExperience', 60],
    ['ambitions', 400],
    ['learningStyle', 50],
    ['preferredRegion', 80],
    ['workPreference', 40],
    ['careerGoal', 120],
    ['careerTagline', 200],
    ['roadmapOverview', 300],
  ];

  for (const [key, maxLen] of strFields) {
    const val = sanitizeText(src[key], maxLen);
    if (val) safe[key] = val;
  }

  const arrFields: Array<[string, number, number]> = [
    ['interests', 12, 60],
    ['currentSkills', 15, 60],
    ['strengths', 10, 60],
    ['improvementAreas', 10, 60],
    ['nextPendingTasks', 6, 120],
    ['completedTaskTitles', 6, 120],
    ['skillsSummary', 12, 80],
    ['projectsSummary', 8, 120],
    ['opportunitiesTracked', 8, 100],
  ];

  for (const [key, maxItems, maxItemLen] of arrFields) {
    const arr = sanitizeStringArray(src[key], maxItems, maxItemLen);
    if (arr.length > 0) safe[key] = arr;
  }

  if (typeof src.hoursPerWeek === 'number') {
    safe.hoursPerWeek = clampNumber(src.hoursPerWeek, 1, 60, 8);
  }
  if (typeof src.pendingTasksCount === 'number') {
    safe.pendingTasksCount = clampNumber(src.pendingTasksCount, 0, 200, 0);
  }
  if (typeof src.completedTasksCount === 'number') {
    safe.completedTasksCount = clampNumber(src.completedTasksCount, 0, 200, 0);
  }
  if (typeof src.projectsCount === 'number') {
    safe.projectsCount = clampNumber(src.projectsCount, 0, 100, 0);
  }
  if (typeof src.readinessScore === 'number') {
    safe.readinessScore = clampNumber(src.readinessScore, 0, 100, 0);
  }
  if (typeof src.xp === 'number') {
    safe.xp = clampNumber(src.xp, 0, 1000000, 0);
  }
  if (typeof src.streakDays === 'number') {
    safe.streakDays = clampNumber(src.streakDays, 0, 10000, 1);
  }

  return safe;
}

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced && fenced[1]) {
      return JSON.parse(fenced[1].trim());
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('Could not parse JSON object from AI response');
  }
}

export function validateCareerDiscoveryPayload(data: unknown): boolean {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  if (typeof obj.analysisSummary !== 'string' || !Array.isArray(obj.recommendations)) return false;
  if (obj.recommendations.length === 0) return false;
  return obj.recommendations.every(
    (rec) =>
      rec &&
      typeof rec === 'object' &&
      typeof (rec as Record<string, unknown>).title === 'string' &&
      typeof (rec as Record<string, unknown>).whyItMatches === 'string'
  );
}

export function validateRoadmapPayload(data: unknown): boolean {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  return (
    typeof obj.overview === 'string' &&
    Array.isArray(obj.milestones) &&
    obj.milestones.length > 0 &&
    Array.isArray(obj.tasks) &&
    obj.tasks.length > 0
  );
}
