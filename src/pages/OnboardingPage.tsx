import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Info, Sparkles, Wand2 } from 'lucide-react';
import { useCareerOS } from '../context/CareerOSContext';
import type { EducationLevel, EducationStream, LearningStyle, UserProfile, WorkPreference } from '../types/career';
import {
  AnimatedProgressBar,
  GradientBorder,
  MagneticButton,
  SpotlightCard,
  TextReveal,
} from '../components/effects';

const STREAMS: { id: EducationStream; label: string; hint: string }[] = [
  { id: 'engineering_tech', label: 'Engineering & Technology', hint: 'CS, IT, Electronics, Mechanical, Civil, AI' },
  { id: 'medical_healthcare', label: 'Medical & Healthcare', hint: 'MBBS, Nursing, Pharmacy, Allied Health, Public Health' },
  { id: 'commerce_finance', label: 'Commerce, Business & Finance', hint: 'B.Com, BBA, Economics, Accounting, Management' },
  { id: 'arts_design_humanities', label: 'Arts, Design & Humanities', hint: 'Design, Literature, Media, Psychology, Policy' },
  { id: 'science_research', label: 'Pure Sciences & Research', hint: 'Biology, Physics, Chemistry, Math, Environmental' },
  { id: 'vocational_diploma', label: 'Diploma & Skilled Trades', hint: 'Polytechnic, Certifications, Applied Craft' },
  { id: 'other', label: 'Other / Interdisciplinary', hint: 'Exploring or combining multiple domains' },
];

const SUGGESTED_INTERESTS: Record<EducationStream, string[]> = {
  engineering_tech: ['Software Engineering', 'AI & Machine Learning', 'Cloud & DevOps', 'Product Design', 'Cybersecurity', 'Data Analytics'],
  medical_healthcare: ['Clinical Informatics', 'Public Health', 'Clinical Research', 'MedTech', 'Patient Care Operations', 'Biostatistics'],
  commerce_finance: ['Financial Analysis', 'Product Strategy', 'Fintech', 'Risk & ESG', 'Entrepreneurship', 'Marketing Analytics'],
  arts_design_humanities: ['UX / Product Design', 'Content Strategy', 'Design Research', 'Education & Learning', 'Policy & Media', 'Visual Storytelling'],
  science_research: ['Applied Research', 'Bioinformatics', 'Climate & Sustainability', 'Science Communication', 'Lab Quality & R&D', 'Data Modeling'],
  vocational_diploma: ['Applied Systems', 'Technical Operations', 'Digital Craft', 'Field Supervision', 'Quality Assurance', 'Entrepreneurship'],
  other: ['Problem Solving', 'Project Management', 'Data Literacy', 'Communication', 'Creative Technology', 'Community Impact'],
};

function parseCsvList(input: string): string[] {
  return input
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export const OnboardingPage: React.FC = () => {
  const { state, updateUserProfile, navigate, setOrbitOpen } = useCareerOS();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<UserProfile>({ ...state.profile });
  const [skillsText, setSkillsText] = useState(state.profile.currentSkills.join(', '));
  const [strengthsText, setStrengthsText] = useState(state.profile.strengths.join(', '));
  const [improveText, setImproveText] = useState(state.profile.improvementAreas.join(', '));
  const [conversationalDraft, setConversationalDraft] = useState('');
  const [validationMsg, setValidationMsg] = useState<string | null>(null);

  const showInstitution =
    form.educationLevel !== 'working_professional' && form.educationLevel !== 'career_switcher';

  const toggleInterest = (tag: string) => {
    setForm((prev) => ({
      ...prev,
      interests: prev.interests.includes(tag)
        ? prev.interests.filter((i) => i !== tag)
        : [...prev.interests, tag],
    }));
  };

  const applyQuickOrbitParse = () => {
    if (!conversationalDraft.trim()) return;
    const text = conversationalDraft.toLowerCase();
    let detectedStream: EducationStream = form.stream;
    if (text.includes('med') || text.includes('nurse') || text.includes('bio') || text.includes('health')) {
      detectedStream = 'medical_healthcare';
    } else if (text.includes('com') || text.includes('finance') || text.includes('business') || text.includes('bba')) {
      detectedStream = 'commerce_finance';
    } else if (text.includes('design') || text.includes('art') || text.includes('media') || text.includes('psych')) {
      detectedStream = 'arts_design_humanities';
    } else if (text.includes('science') || text.includes('physics') || text.includes('chem')) {
      detectedStream = 'science_research';
    } else if (text.includes('code') || text.includes('eng') || text.includes('tech') || text.includes('software')) {
      detectedStream = 'engineering_tech';
    }

    const hourMatch = text.match(/(\d+)\s*(?:hr|hour)/);
    const hours = hourMatch ? Math.min(45, Math.max(2, Number(hourMatch[1]))) : form.hoursPerWeek;

    setForm((prev) => ({
      ...prev,
      stream: detectedStream,
      hoursPerWeek: hours,
      ambitions: prev.ambitions || conversationalDraft.trim(),
    }));
    setStep(2);
  };

  const handleNext = () => {
    setValidationMsg(null);
    if (step === 1 && !form.displayName.trim()) {
      setValidationMsg('Please enter your name or preferred display name.');
      return;
    }
    if (step === 2 && form.interests.length === 0) {
      setValidationMsg('Select at least one interest so Career Discovery can tailor your paths.');
      return;
    }
    setStep((s) => Math.min(4, s + 1));
  };

  const handleFinish = () => {
    const finalProfile: UserProfile = {
      ...form,
      displayName: form.displayName.trim() || 'Explorer',
      currentSkills: parseCsvList(skillsText),
      strengths: parseCsvList(strengthsText),
      improvementAreas: parseCsvList(improveText),
    };
    updateUserProfile(finalProfile, true);
    navigate('discovery');
  };

  const totalSteps = 4;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Progress Header */}
      <GradientBorder innerClassName="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-medium text-[#06B6D4]">
              Guided Onboarding · Step {step} of {totalSteps}
            </span>
            <h1 className="font-display text-[24px] sm:text-[28px] font-semibold text-white mt-1 leading-tight">
              <TextReveal text="Calibrate Your CareerOS Profile" />
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setOrbitOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-3.5 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-cyan-400" />
            Ask Orbit AI for help
          </button>
        </div>

        <AnimatedProgressBar value={step} max={totalSteps} showPercentage />

        <p className="text-xs text-[#A1A1AA] flex items-start gap-2">
          <Info className="w-4 h-4 shrink-0 text-slate-400 mt-0.5" />
          <span>
            Why we ask: CareerOS adapts questions to your background so your career matches and
            weekly roadmap reflect your real schedule and goals. You can edit everything anytime.
          </span>
        </p>
      </GradientBorder>

      {validationMsg && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          {validationMsg}
        </div>
      )}

      {/* Step 1: Basic Profile & Optional Conversational Jumpstart */}
      {step === 1 && (
        <SpotlightCard className="p-6 sm:p-8 space-y-6">
          <div className="rounded-2xl border border-purple-500/30 bg-[#A855F7]/10 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-purple-200">
              <Wand2 className="w-4 h-4 text-purple-300" />
              Optional Conversational Quick-Fill
            </div>
            <textarea
              rows={2}
              value={conversationalDraft}
              onChange={(e) => setConversationalDraft(e.target.value)}
              placeholder="e.g. I'm a 2nd-year B.Com student interested in financial analytics with 10 hours a week..."
              className="input-cosmic w-full px-3.5 py-2 text-sm"
            />
            {conversationalDraft.trim() && (
              <button
                type="button"
                onClick={applyQuickOrbitParse}
                className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 underline cursor-pointer"
              >
                Pre-fill background &amp; continue →
              </button>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Preferred Display Name *
              </label>
              <input
                type="text"
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                placeholder="How should Orbit AI address you?"
                className="input-cosmic w-full px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Current Stage / Education Level
              </label>
              <select
                value={form.educationLevel}
                onChange={(e) =>
                  setForm({ ...form, educationLevel: e.target.value as EducationLevel })
                }
                className="input-cosmic w-full px-3.5 py-2.5 text-sm"
              >
                <option value="high_school">High School / Pre-University</option>
                <option value="diploma">Diploma / Polytechnic</option>
                <option value="undergraduate">Undergraduate Student</option>
                <option value="graduate">Recent Graduate</option>
                <option value="postgraduate">Postgraduate / Masters / PhD</option>
                <option value="working_professional">Working Professional</option>
                <option value="career_switcher">Career Explorer / Switcher</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {form.educationLevel === 'working_professional' || form.educationLevel === 'career_switcher'
                  ? 'Years of Experience'
                  : 'Current Year / Semester'}
              </label>
              <input
                type="text"
                value={form.yearOrExperience}
                onChange={(e) => setForm({ ...form, yearOrExperience: e.target.value })}
                placeholder={
                  form.educationLevel === 'working_professional'
                    ? 'e.g. 2 years in retail operations'
                    : 'e.g. 2nd Year / Final Semester'
                }
                className="input-cosmic w-full px-4 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-2">
                Primary Field or Stream
              </label>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {STREAMS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setForm({ ...form, stream: s.id })}
                    className={`text-left rounded-xl p-3 border transition-all cursor-pointer ${
                      form.stream === s.id
                        ? 'border-cyan-400/70 bg-cyan-500/15 text-white shadow-[0_0_18px_-6px_rgba(6,182,212,0.5)]'
                        : 'border-white/10 bg-[#070711]/70 text-slate-300 hover:border-purple-400/40'
                    }`}
                  >
                    <div className="text-sm font-medium">{s.label}</div>
                    <div className="text-[11px] text-[#A1A1AA] mt-0.5">{s.hint}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Degree / Qualification (optional)
              </label>
              <input
                type="text"
                value={form.degreeOrQualification}
                onChange={(e) => setForm({ ...form, degreeOrQualification: e.target.value })}
                placeholder="e.g. B.Tech CSE, MBBS, B.Com, BA Design"
                className="input-cosmic w-full px-4 py-2.5 text-sm"
              />
            </div>

            {showInstitution && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Institution (optional)
                </label>
                <input
                  type="text"
                  value={form.institution}
                  onChange={(e) => setForm({ ...form, institution: e.target.value })}
                  placeholder="University / College / School"
                  className="input-cosmic w-full px-4 py-2.5 text-sm"
                />
              </div>
            )}
          </div>
        </SpotlightCard>
      )}

      {/* Step 2: Interests, Skills & Strengths */}
      {step === 2 && (
        <SpotlightCard className="p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Interests, Skills &amp; Strengths
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-1">
              Pick areas that energize you and list skills you already have (comma-separated).
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">
              Topics &amp; Career Areas of Interest *
            </label>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_INTERESTS[form.stream].map((tag) => {
                const selected = form.interests.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleInterest(tag)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      selected
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                        : 'border-white/15 bg-[#070711]/70 text-slate-300 hover:border-purple-400/50'
                    }`}
                  >
                    {selected ? '✓ ' : '+ '}
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Current Skills (comma-separated)
              </label>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="e.g. Excel, Python, Writing, Patient Communication"
                className="input-cosmic w-full px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Key Strengths (comma-separated)
              </label>
              <input
                type="text"
                value={strengthsText}
                onChange={(e) => setStrengthsText(e.target.value)}
                placeholder="e.g. Analytical thinking, Empathy, Organization"
                className="input-cosmic w-full px-4 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Areas You Want to Improve
              </label>
              <input
                type="text"
                value={improveText}
                onChange={(e) => setImproveText(e.target.value)}
                placeholder="e.g. Public speaking, System design, Portfolio storytelling"
                className="input-cosmic w-full px-4 py-2.5 text-sm"
              />
            </div>
          </div>
        </SpotlightCard>
      )}

      {/* Step 3: Ambitions, Learning Style & Availability */}
      {step === 3 && (
        <SpotlightCard className="p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-xl font-semibold text-white">
            Goals &amp; Learning Schedule
          </h2>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Career Ambitions or Questions on Your Mind
            </label>
            <textarea
              rows={3}
              value={form.ambitions}
              onChange={(e) => setForm({ ...form, ambitions: e.target.value })}
              placeholder="What kind of impact, role, or lifestyle are you aiming for in the next 1–3 years?"
              className="input-cosmic w-full px-4 py-2.5 text-sm"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Preferred Learning Style
              </label>
              <select
                value={form.learningStyle}
                onChange={(e) =>
                  setForm({ ...form, learningStyle: e.target.value as LearningStyle })
                }
                className="input-cosmic w-full px-3.5 py-2.5 text-sm"
              >
                <option value="hands_on_projects">Hands-on Projects &amp; Building</option>
                <option value="visual_videos">Visual Diagrams &amp; Videos</option>
                <option value="structured_reading">Structured Guides &amp; Reading</option>
                <option value="interactive_mentoring">Interactive Q&amp;A &amp; Mentoring</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Weekly Learning Time: <span className="text-cyan-300 font-mono">{form.hoursPerWeek} hrs/week</span>
              </label>
              <input
                type="range"
                min={2}
                max={40}
                value={form.hoursPerWeek}
                onChange={(e) => setForm({ ...form, hoursPerWeek: Number(e.target.value) })}
                className="w-full accent-cyan-400 mt-2"
              />
              <div className="flex justify-between text-[11px] text-[#A1A1AA] mt-1">
                <span>2 hrs (Light)</span>
                <span>15 hrs (Steady)</span>
                <span>40 hrs (Intensive)</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Work Preference
              </label>
              <select
                value={form.workPreference}
                onChange={(e) =>
                  setForm({ ...form, workPreference: e.target.value as WorkPreference })
                }
                className="input-cosmic w-full px-3.5 py-2.5 text-sm"
              >
                <option value="flexible">Flexible</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">On-site</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Preferred Location / Region (optional)
              </label>
              <input
                type="text"
                value={form.preferredRegion}
                onChange={(e) => setForm({ ...form, preferredRegion: e.target.value })}
                placeholder="e.g. India, Remote Global, Europe"
                className="input-cosmic w-full px-4 py-2.5 text-sm"
              />
            </div>
          </div>
        </SpotlightCard>
      )}

      {/* Step 4: Review & Edit */}
      {step === 4 && (
        <SpotlightCard className="p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-white">
              Review Your Structured Profile
            </h2>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-xs text-cyan-300 hover:underline cursor-pointer"
            >
              Edit from start
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div className="rounded-2xl bg-[#070711]/75 border border-white/10 p-4 space-y-1.5">
              <div className="text-xs text-[#A1A1AA]">Identity &amp; Stage</div>
              <div className="font-semibold text-white">{form.displayName || 'Explorer'}</div>
              <div className="text-slate-300 capitalize">
                {form.educationLevel.replace(/_/g, ' ')} · {form.stream.replace(/_/g, ' ')}
              </div>
              {form.degreeOrQualification && (
                <div className="text-xs text-[#A1A1AA]">{form.degreeOrQualification}</div>
              )}
            </div>

            <div className="rounded-2xl bg-[#070711]/75 border border-white/10 p-4 space-y-1.5">
              <div className="text-xs text-[#A1A1AA]">Schedule &amp; Learning</div>
              <div className="font-semibold text-cyan-300">{form.hoursPerWeek} hours / week</div>
              <div className="text-slate-300 capitalize">
                {form.learningStyle.replace(/_/g, ' ')} · {form.workPreference}
              </div>
              {form.preferredRegion && (
                <div className="text-xs text-[#A1A1AA]">Region: {form.preferredRegion}</div>
              )}
            </div>

            <div className="sm:col-span-2 rounded-2xl bg-[#070711]/75 border border-white/10 p-4 space-y-2">
              <div className="text-xs text-[#A1A1AA]">Interests &amp; Skills</div>
              <div className="flex flex-wrap gap-1.5">
                {form.interests.map((tag) => (
                  <span key={tag} className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-xs text-cyan-200">
                    {tag}
                  </span>
                ))}
                {parseCsvList(skillsText).map((s) => (
                  <span key={s} className="px-2.5 py-0.5 rounded-full bg-purple-500/15 border border-purple-500/30 text-xs text-purple-200">
                    {s}
                  </span>
                ))}
              </div>
              {form.ambitions && (
                <p className="text-xs text-slate-300 pt-1">Ambitions: {form.ambitions}</p>
              )}
            </div>
          </div>
        </SpotlightCard>
      )}

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => (step === 1 ? navigate('dashboard') : setStep((s) => s - 1))}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#101020]/80 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {step === 1 ? 'Skip to Dashboard' : 'Previous'}
        </button>

        {step < totalSteps ? (
          <MagneticButton
            variant="primary"
            onClick={handleNext}
            className="rounded-xl px-5 py-2.5 text-sm"
          >
            Continue
            <ArrowRight className="w-4 h-4" />
          </MagneticButton>
        ) : (
          <MagneticButton
            variant="primary"
            onClick={handleFinish}
            className="rounded-xl px-6 py-2.5 text-sm"
          >
            <Check className="w-4 h-4" />
            Save Profile &amp; Discover Careers
          </MagneticButton>
        )}
      </div>
    </div>
  );
};
