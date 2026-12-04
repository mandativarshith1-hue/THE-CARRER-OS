import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  extractJsonObject,
  sanitizeOrbitContext,
  sanitizeStringArray,
  sanitizeText,
  validateCareerDiscoveryPayload,
  validateRoadmapPayload,
} from './validation.ts';
import {
  buildFallbackCareerDiscovery,
  buildFallbackOrbitReply,
  buildFallbackProjectIdeas,
  buildFallbackRoadmap,
  buildFallbackSkillLesson,
  buildFallbackTopicDetails,
} from './fallbackEngine.ts';
import {
  buildOrbitGroundingInstructions,
  buildYoutubeSearchUrl,
  extractWikipediaQuery,
  fetchYoutubeResources,
  formatYoutubeIsoDuration,
  isStudyIntentMessage,
} from './knowledgeService.ts';

describe('CareerOS server validation & fallback integrity', () => {
  it('sanitizes text and arrays safely', () => {
    assert.equal(sanitizeText('  hello\u0000world  ', 20), 'hello world');
    assert.deepEqual(sanitizeStringArray(['  A ', '', 'B']), ['A', 'B']);
  });

  it('extracts JSON from fenced markdown blocks', () => {
    const parsed = extractJsonObject('```json\n{"ok":true,"count":5}\n```') as {
      ok: boolean;
      count: number;
    };
    assert.equal(parsed.ok, true);
    assert.equal(parsed.count, 5);
  });

  it('produces valid offline preview career discovery and roadmap payloads', () => {
    const discovery = buildFallbackCareerDiscovery({
      displayName: 'Alex',
      stream: 'commerce_finance',
      interests: ['Financial Analysis'],
      hoursPerWeek: 10,
    });
    assert.equal(discovery.sourceMode, 'offline_preview');
    assert.equal(discovery.recommendations.length, 5);
    assert.equal(validateCareerDiscoveryPayload(discovery), true);

    const roadmap = buildFallbackRoadmap('FP&A Analyst', 10);
    assert.equal(roadmap.sourceMode, 'offline_preview');
    assert.equal(validateRoadmapPayload(roadmap), true);

    const orbit = buildFallbackOrbitReply('Next step?', {
      displayName: 'Alex',
      careerGoal: 'FP&A Analyst',
      pendingTasksCount: 4,
    });
    assert.equal(orbit.sourceMode, 'offline_preview');
    assert.match(orbit.reply, /I'm not sure about that\. I don't have enough reliable information to answer confidently\./);

    const orbitWithWiki = buildFallbackOrbitReply('Explain SQL', {
      displayName: 'Alex',
      careerGoal: 'Data Analyst',
      wikiArticles: [
        {
          title: 'SQL',
          extract: 'SQL is a domain-specific language used to manage data in relational databases.',
          url: 'https://en.wikipedia.org/wiki/SQL',
        },
      ],
    });
    assert.match(orbitWithWiki.reply, /Verified Wikipedia Summary \(SQL\)/);
    assert.match(orbitWithWiki.reply, /Orbit AI Guidance/);

    const lesson = buildFallbackSkillLesson('Financial Modeling', 'intermediate');
    assert.equal(lesson.sourceMode, 'offline_preview');
    assert.equal(lesson.level, 'intermediate');
    assert.ok(lesson.keyConcepts.length >= 2);
    assert.ok(lesson.quiz.length >= 2);

    const projectIdeas = buildFallbackProjectIdeas({
      careerTitle: 'AI Product Engineer',
      skills: ['TypeScript', 'APIs'],
      stream: 'engineering_tech',
    });
    assert.equal(projectIdeas.sourceMode, 'offline_preview');
    assert.equal(projectIdeas.ideas.length, 3);
  });

  it('strips spoofable student identity fields in sanitizeOrbitContext', () => {
    const sanitized = sanitizeOrbitContext({
      uid: 'other-student-uid',
      userId: 'other-student-id',
      email: 'private@example.com',
      displayName: 'Alex',
      careerGoal: 'AI Product Engineer',
      hoursPerWeek: 999,
      readinessScore: 150,
      interests: ['AI', '', 'Design'],
    });
    assert.equal('uid' in sanitized, false);
    assert.equal('userId' in sanitized, false);
    assert.equal('email' in sanitized, false);
    assert.equal(sanitized.displayName, 'Alex');
    assert.equal(sanitized.careerGoal, 'AI Product Engineer');
    assert.equal(sanitized.hoursPerWeek, 60);
    assert.equal(sanitized.readinessScore, 100);
    assert.deepEqual(sanitized.interests, ['AI', 'Design']);
  });

  it('extracts focused Wikipedia queries and study intent safely', () => {
    assert.equal(extractWikipediaQuery('Explain TypeScript for beginners please'), 'TypeScript');
    assert.equal(extractWikipediaQuery('hi'), null);
    assert.equal(extractWikipediaQuery('What is my xp right now?'), null);
    assert.equal(isStudyIntentMessage('How can I learn React tutorials?'), true);
    assert.equal(isStudyIntentMessage('Hello Orbit'), false);
  });

  it('formats YouTube durations and never invents fake videos when YOUTUBE_API_KEY is unset', async () => {
    assert.equal(formatYoutubeIsoDuration('PT15M4S'), '15:04');
    assert.equal(formatYoutubeIsoDuration('PT1H2M9S'), '1:02:09');
    assert.equal(formatYoutubeIsoDuration('invalid'), undefined);

    const originalYt = process.env.YOUTUBE_API_KEY;
    delete process.env.YOUTUBE_API_KEY;
    try {
      const yt = await fetchYoutubeResources('React Hooks', 'AI Product Engineer');
      assert.equal(yt.mode, 'search_fallback');
      assert.deepEqual(yt.videos, []);
      assert.equal(
        yt.searchUrl,
        buildYoutubeSearchUrl('React Hooks AI Product Engineer tutorial beginner')
      );
    } finally {
      if (originalYt !== undefined) process.env.YOUTUBE_API_KEY = originalYt;
    }
  });

  it('builds complete fallback topic details and strict grounding instructions', () => {
    const details = buildFallbackTopicDetails({
      topicTitle: 'REST APIs',
      careerTitle: 'Backend Engineer',
      estimatedMinutes: 50,
    });
    assert.equal(details.topicTitle, 'REST APIs');
    assert.equal(details.estimatedLearningTime, '~50 mins (task estimate)');
    assert.ok(details.writtenSummary.learningOrder.length >= 3);
    assert.ok(details.writtenSummary.practiceTask.length > 10);

    const prompt = buildOrbitGroundingInstructions({
      wiki: {
        status: 'not_found',
        searchedQuery: 'ZzzUnverifiedConcept999',
        articles: [],
      },
      youtube: null,
    });
    assert.match(prompt, /NO matching article was found/);
    assert.match(prompt, /I'm not sure about that\. I don't have enough reliable information to answer confidently\./);
  });
});
