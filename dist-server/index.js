import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { chatWithOrbit, evaluateInterviewAnswer, generateCareerDiscovery, generateCareerRoadmap, generateInterviewQuestions, generateProjectIdeas, generateResumeAssist, generateRoadmapTopicDetails, generateSkillLesson, isGeminiConfigured, } from './geminiService.js';
import { getOpenRouterConfig, isOpenRouterConfigured, OpenRouterProviderError, } from './openrouterService.js';
import { clampNumber, sanitizeOrbitContext, sanitizeStringArray, sanitizeText, } from './validation.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = Number(process.env.PORT) || 8787;
// Security headers
app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
});
const allowedOrigin = process.env.CORS_ORIGIN?.trim();
app.use(cors({
    origin: allowedOrigin ? allowedOrigin.split(',').map((s) => s.trim()) : true,
}));
app.use(express.json({ limit: '512kb' }));
const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
        error: 'Too many AI requests in a short window. Please pause for a few seconds and try again.',
    },
});
const orbitLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
        error: 'Orbit AI message limit reached for this minute. Please wait briefly before sending more messages.',
    },
});
/**
 * Validates an Authorization Bearer JWT if provided (Firebase ID token) without breaking
 * unauthenticated Guest/Local Preview sessions when Firebase is unconfigured.
 * Rejects malformed or expired Bearer tokens with 401.
 */
function validateOptionalAuthHeader(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        next();
        return;
    }
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
        res.status(401).json({ error: 'Invalid Authorization header format.' });
        return;
    }
    const token = match[1].trim();
    const parts = token.split('.');
    if (parts.length !== 3) {
        res.status(401).json({ error: 'Invalid authentication token.' });
        return;
    }
    try {
        const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
        if (typeof payload.exp === 'number' && payload.exp * 1000 < Date.now()) {
            res.status(401).json({ error: 'Authentication session expired. Please sign in again.' });
            return;
        }
        if (!payload.sub || typeof payload.sub !== 'string') {
            res.status(401).json({ error: 'Invalid authentication token subject.' });
            return;
        }
    }
    catch {
        res.status(401).json({ error: 'Malformed authentication token.' });
        return;
    }
    next();
}
app.get('/api/health', (_req, res) => {
    const openRouter = getOpenRouterConfig();
    const geminiOn = isGeminiConfigured();
    const openRouterOn = openRouter.isConfigured;
    res.json({
        ok: true,
        service: 'CareerOS API',
        geminiConfigured: geminiOn,
        openrouterConfigured: openRouterOn,
        aiLive: geminiOn || openRouterOn,
        provider: openRouterOn ? 'openrouter' : geminiOn ? 'gemini' : 'offline_preview',
        model: geminiOn
            ? process.env.GEMINI_MODEL || 'gemini-2.5-flash'
            : openRouterOn
                ? openRouter.model
                : null,
        orbitModel: openRouterOn
            ? openRouter.model
            : geminiOn
                ? process.env.GEMINI_MODEL || 'gemini-2.5-flash'
                : null,
        timestamp: new Date().toISOString(),
    });
});
app.use('/api/ai', aiLimiter, validateOptionalAuthHeader);
app.post('/api/ai/career-discovery', async (req, res) => {
    try {
        const body = req.body ?? {};
        const profile = {
            displayName: sanitizeText(body.displayName, 80),
            educationLevel: sanitizeText(body.educationLevel, 40),
            stream: sanitizeText(body.stream, 50),
            degreeOrQualification: sanitizeText(body.degreeOrQualification, 120),
            institution: sanitizeText(body.institution, 120),
            yearOrExperience: sanitizeText(body.yearOrExperience, 60),
            interests: sanitizeStringArray(body.interests),
            currentSkills: sanitizeStringArray(body.currentSkills),
            strengths: sanitizeStringArray(body.strengths),
            improvementAreas: sanitizeStringArray(body.improvementAreas),
            ambitions: sanitizeText(body.ambitions, 500),
            learningStyle: sanitizeText(body.learningStyle, 50),
            hoursPerWeek: clampNumber(body.hoursPerWeek, 1, 60, 8),
            preferredRegion: sanitizeText(body.preferredRegion, 80),
            workPreference: sanitizeText(body.workPreference, 30),
        };
        const result = await generateCareerDiscovery(profile);
        res.json(result);
    }
    catch (err) {
        const status = err instanceof OpenRouterProviderError ? err.statusCode : 502;
        const message = err instanceof OpenRouterProviderError
            ? err.message
            : 'Unable to complete career discovery analysis right now. Please try again.';
        console.error('Career discovery error:', err instanceof Error ? err.message : 'unknown');
        res.status(status).json({ error: message });
    }
});
app.post('/api/ai/roadmap', async (req, res) => {
    try {
        const body = req.body ?? {};
        const careerTitle = sanitizeText(body.careerTitle, 120);
        if (!careerTitle) {
            res.status(400).json({ error: 'careerTitle is required' });
            return;
        }
        const hoursPerWeek = clampNumber(body.hoursPerWeek, 2, 50, 8);
        const profile = typeof body.profile === 'object' && body.profile ? body.profile : {};
        const result = await generateCareerRoadmap({ careerTitle, hoursPerWeek, profile });
        res.json(result);
    }
    catch (err) {
        const status = err instanceof OpenRouterProviderError ? err.statusCode : 502;
        const message = err instanceof OpenRouterProviderError
            ? err.message
            : 'Unable to generate roadmap right now. Please try again.';
        console.error('Roadmap generation error:', err instanceof Error ? err.message : 'unknown');
        res.status(status).json({ error: message });
    }
});
app.post('/api/ai/lesson', async (req, res) => {
    try {
        const body = req.body ?? {};
        const skillName = sanitizeText(body.skillName, 100);
        if (!skillName) {
            res.status(400).json({ error: 'skillName is required' });
            return;
        }
        const level = body.level === 'intermediate' || body.level === 'advanced' ? body.level : 'beginner';
        const careerTitle = sanitizeText(body.careerTitle, 100);
        const result = await generateSkillLesson({ skillName, level, careerTitle });
        res.json(result);
    }
    catch (err) {
        const status = err instanceof OpenRouterProviderError ? err.statusCode : 502;
        const message = err instanceof OpenRouterProviderError
            ? err.message
            : 'Unable to generate skill lesson right now.';
        console.error('Lesson generation error:', err instanceof Error ? err.message : 'unknown');
        res.status(status).json({ error: message });
    }
});
app.post('/api/ai/project-ideas', async (req, res) => {
    try {
        const body = req.body ?? {};
        const careerTitle = sanitizeText(body.careerTitle, 100) || 'Career Explorer';
        const skills = sanitizeStringArray(body.skills);
        const stream = sanitizeText(body.stream, 50) || 'general';
        const result = await generateProjectIdeas({ careerTitle, skills, stream });
        res.json(result);
    }
    catch (err) {
        const status = err instanceof OpenRouterProviderError ? err.statusCode : 502;
        const message = err instanceof OpenRouterProviderError
            ? err.message
            : 'Unable to generate project ideas right now.';
        console.error('Project ideas error:', err instanceof Error ? err.message : 'unknown');
        res.status(status).json({ error: message });
    }
});
app.post('/api/ai/resume-assist', async (req, res) => {
    try {
        const body = req.body ?? {};
        const careerGoal = sanitizeText(body.careerGoal, 100);
        const resume = typeof body.resume === 'object' && body.resume ? body.resume : {};
        const result = await generateResumeAssist({ careerGoal, resume });
        res.json(result);
    }
    catch (err) {
        const status = err instanceof OpenRouterProviderError ? err.statusCode : 502;
        const message = err instanceof OpenRouterProviderError
            ? err.message
            : 'Unable to generate resume assistance right now.';
        console.error('Resume assist error:', err instanceof Error ? err.message : 'unknown');
        res.status(status).json({ error: message });
    }
});
app.post('/api/ai/interview/questions', async (req, res) => {
    try {
        const body = req.body ?? {};
        const careerTitle = sanitizeText(body.careerTitle, 100) || 'Early Career Candidate';
        const level = sanitizeText(body.level, 50) || 'entry-level';
        const result = await generateInterviewQuestions({ careerTitle, level });
        res.json(result);
    }
    catch (err) {
        const status = err instanceof OpenRouterProviderError ? err.statusCode : 502;
        const message = err instanceof OpenRouterProviderError
            ? err.message
            : 'Unable to generate interview questions right now.';
        console.error('Interview questions error:', err instanceof Error ? err.message : 'unknown');
        res.status(status).json({ error: message });
    }
});
app.post('/api/ai/interview/evaluate', async (req, res) => {
    try {
        const body = req.body ?? {};
        const careerTitle = sanitizeText(body.careerTitle, 100) || 'Candidate';
        const question = sanitizeText(body.question, 400);
        const answer = sanitizeText(body.answer, 2000);
        if (!question || !answer) {
            res.status(400).json({ error: 'Both question and answer are required.' });
            return;
        }
        const result = await evaluateInterviewAnswer({ careerTitle, question, answer });
        res.json(result);
    }
    catch (err) {
        const status = err instanceof OpenRouterProviderError ? err.statusCode : 502;
        const message = err instanceof OpenRouterProviderError
            ? err.message
            : 'Unable to evaluate answer right now.';
        console.error('Interview evaluate error:', err instanceof Error ? err.message : 'unknown');
        res.status(status).json({ error: message });
    }
});
app.post('/api/ai/orbit', orbitLimiter, async (req, res) => {
    try {
        const body = req.body ?? {};
        if (typeof body.message !== 'string') {
            res.status(400).json({ error: 'Message must be text.' });
            return;
        }
        const message = sanitizeText(body.message, 2000);
        if (!message) {
            res.status(400).json({ error: 'Please enter a non-empty message.' });
            return;
        }
        const rawHistory = Array.isArray(body.history) ? body.history : [];
        const history = rawHistory
            .filter((m) => m && typeof m === 'object')
            .slice(-10)
            .map((m) => ({
            role: (m.role === 'assistant' ? 'assistant' : 'user'),
            content: sanitizeText(m.content, 1200),
        }))
            .filter((m) => m.content.length > 0);
        const context = sanitizeOrbitContext(body.context);
        const result = await chatWithOrbit({ message, history, context });
        res.json(result);
    }
    catch (err) {
        const status = err instanceof OpenRouterProviderError ? err.statusCode : 502;
        const message = err instanceof OpenRouterProviderError
            ? err.message
            : 'Orbit AI encountered a temporary error. Please try again.';
        console.error('Orbit chat error:', err instanceof Error ? err.message : 'unknown');
        res.status(status).json({ error: message });
    }
});
app.post('/api/ai/topic-details', aiLimiter, async (req, res) => {
    try {
        const body = req.body ?? {};
        const topicTitle = sanitizeText(body.topicTitle, 140);
        if (!topicTitle) {
            res.status(400).json({ error: 'Topic title is required.' });
            return;
        }
        const result = await generateRoadmapTopicDetails({
            topicTitle,
            topicDescription: sanitizeText(body.topicDescription, 400) || undefined,
            phase: sanitizeText(body.phase, 80) || undefined,
            skillTag: sanitizeText(body.skillTag, 80) || undefined,
            careerTitle: sanitizeText(body.careerTitle, 100) || undefined,
            skillLevel: sanitizeText(body.skillLevel, 40) || undefined,
            estimatedMinutes: typeof body.estimatedMinutes === 'number'
                ? clampNumber(body.estimatedMinutes, 5, 600, 45)
                : undefined,
            objectives: sanitizeStringArray(body.objectives, 6, 160),
            suggestedProject: sanitizeText(body.suggestedProject, 220) || undefined,
        });
        res.json(result);
    }
    catch (err) {
        console.error('Topic details error:', err instanceof Error ? err.message : 'unknown');
        res.status(500).json({ error: 'Unable to load topic resources right now.' });
    }
});
// Serve built frontend in production when dist/ exists
const distPath = path.resolve(__dirname, '../dist');
if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
    });
}
app.listen(PORT, () => {
    console.log(`[CareerOS API] Listening on http://localhost:${PORT} | OpenRouter live: ${isOpenRouterConfigured()} | Gemini live: ${isGeminiConfigured()}`);
});
