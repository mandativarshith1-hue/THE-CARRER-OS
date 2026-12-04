import { extractJsonObject } from './validation.js';
import {
  buildOrbitGroundingInstructions,
  type WikipediaLookupResult,
  type YoutubeDiscoveryResult,
} from './knowledgeService.js';

export interface OpenRouterMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export class OpenRouterProviderError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = 'OpenRouterProviderError';
    this.statusCode = statusCode;
  }
}

export function getOpenRouterConfig() {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim() || '';
  const model = process.env.OPENROUTER_MODEL?.trim() || 'openai/gpt-4o-mini';
  const siteUrl = process.env.OPENROUTER_SITE_URL?.trim() || 'http://localhost:8787';
  const isConfigured = Boolean(
    apiKey && apiKey !== 'your_openrouter_api_key_here' && apiKey.startsWith('sk-')
  );
  return { apiKey, model, siteUrl, isConfigured };
}

export function isOpenRouterConfigured(): boolean {
  return getOpenRouterConfig().isConfigured;
}

const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_TIMEOUT_MS = 25_000;

export async function callOpenRouterChat(params: {
  messages: OpenRouterMessage[];
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
}): Promise<{ content: string; model: string }> {
  const { apiKey, model, siteUrl, isConfigured } = getOpenRouterConfig();
  if (!isConfigured || !apiKey) {
    throw new OpenRouterProviderError('OPENROUTER_NOT_CONFIGURED', 503);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), params.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  try {
    const bodyPayload: Record<string, unknown> = {
      model,
      messages: params.messages,
      temperature: params.temperature ?? 0.6,
      max_tokens: params.maxTokens ?? 900,
    };

    if (params.jsonMode) {
      bodyPayload.response_format = { type: 'json_object' };
    }

    const response = await fetch(OPENROUTER_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': siteUrl,
        'X-Title': 'CareerOS',
      },
      body: JSON.stringify(bodyPayload),
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => ({}))) as {
      model?: string;
      choices?: Array<{ message?: { content?: string | null } }>;
      error?: { message?: string; code?: number | string };
    };

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new OpenRouterProviderError(
          'AI provider authentication failed. Please verify the server OpenRouter configuration.',
          502
        );
      }
      if (response.status === 429) {
        throw new OpenRouterProviderError(
          'AI rate limit reached. Please pause a few seconds and try again.',
          429
        );
      }
      if (response.status === 402) {
        throw new OpenRouterProviderError(
          'OpenRouter account credit limit reached. Please check your OpenRouter credits.',
          502
        );
      }
      if (response.status === 404 || response.status === 400) {
        throw new OpenRouterProviderError(
          'The configured OpenRouter model is unavailable or rejected the request.',
          502
        );
      }
      throw new OpenRouterProviderError(
        'OpenRouter AI is temporarily unavailable. Please try again shortly.',
        502
      );
    }

    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new OpenRouterProviderError('OpenRouter returned an empty response. Please try again.', 502);
    }

    return {
      content,
      model: data.model || model,
    };
  } catch (err) {
    if (err instanceof OpenRouterProviderError) {
      throw err;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new OpenRouterProviderError(
        'Orbit AI request timed out. Please check your connection and try again.',
        504
      );
    }
    throw new OpenRouterProviderError(
      'Unable to reach OpenRouter AI service right now. Please try again.',
      502
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function generateOpenRouterJson<T>(
  prompt: string,
  validator?: (data: unknown) => boolean
): Promise<T> {
  let lastErr: unknown = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { content } = await callOpenRouterChat({
        messages: [
          {
            role: 'system',
            content:
              'You are a structured JSON API for CareerOS. Always return strictly valid JSON matching the requested schema.',
          },
          {
            role: 'user',
            content:
              attempt === 0
                ? prompt
                : `${prompt}\n\nIMPORTANT: Return ONLY valid JSON with no markdown commentary or trailing commas.`,
          },
        ],
        temperature: 0.5,
        maxTokens: 2200,
        jsonMode: true,
      });

      const parsed = extractJsonObject(content);
      if (validator && !validator(parsed)) {
        throw new Error('AI JSON failed structural validation');
      }
      return parsed as T;
    } catch (err) {
      lastErr = err;
      if (err instanceof OpenRouterProviderError && (err.statusCode === 429 || err.statusCode === 502)) {
        // Retry once only on format errors; propagate auth/rate-limit cleanly
        if (err.message.includes('rate limit') || err.message.includes('authentication')) {
          throw err;
        }
      }
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error('Failed to generate structured OpenRouter response');
}

export async function chatWithOrbitOpenRouter(input: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  context: Record<string, unknown>;
  wiki: WikipediaLookupResult;
  youtube?: YoutubeDiscoveryResult | null;
}) {
  const grounding = buildOrbitGroundingInstructions({
    wiki: input.wiki,
    youtube: input.youtube,
  });

  const systemPrompt = `You are Orbit AI, the warm, practical, honest, and grounded personal AI career companion inside CareerOS.

Student CareerOS Context (verified from their workspace):
${JSON.stringify(input.context, null, 2)}

${grounding}

Strict Rules:
1. Personalize your guidance using the student's actual profile, education, interests, career goal, skills, roadmap tasks, projects, progress, and tracked opportunities above.
2. NEVER invent qualifications, grades, projects, job offers, statistics, or profile details not present in the context.
3. Follow the MANDATORY HONESTY & GROUNDING RULES above strictly. If unsure, start with: "I'm not sure about that. I don't have enough reliable information to answer confidently."
4. Keep responses concise, structured, encouraging, and directly actionable.
5. Only propose a UI action when it genuinely helps the student's request. Never claim an action has already been saved.

Return strictly valid JSON with this shape:
{
  "reply": "Your markdown-friendly mentor response",
  "proposedAction": null
}
If proposing a single actionable step, set proposedAction to one of:
- { "type": "add_task", "label": "Add task: <short name>", "payload": { "title": "...", "description": "...", "frequency": "weekly", "estimatedMinutes": 45, "skillTag": "..." } }
- { "type": "create_project", "label": "Create project: <short name>", "payload": { "title": "...", "description": "...", "difficulty": "beginner", "estimatedHours": 8 } }
- { "type": "navigate", "label": "Open <Module>", "payload": { "route": "roadmap" } } (valid routes: discovery, roadmap, skills, projects, opportunities, identity, progress)`;

  const messages: OpenRouterMessage[] = [
    { role: 'system', content: systemPrompt },
    ...input.history.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    })),
    { role: 'user', content: input.message },
  ];

  const { content, model } = await callOpenRouterChat({
    messages,
    temperature: 0.6,
    maxTokens: 900,
    jsonMode: true,
  });

  try {
    const parsed = extractJsonObject(content) as {
      reply?: string;
      proposedAction?: Record<string, unknown> | null;
    };
    return {
      reply: String(parsed.reply || content).trim(),
      proposedAction: parsed.proposedAction || undefined,
      sourceMode: 'openrouter' as const,
      model,
    };
  } catch {
    return {
      reply: content,
      sourceMode: 'openrouter' as const,
      model,
    };
  }
}
