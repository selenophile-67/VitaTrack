import React, { useEffect, useMemo, useState } from 'react';
import { Camera, CheckCircle2, Pause, Play, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { motion } from 'motion/react';
import {
  YOGA_POSES,
  getRecommendedYogaPoses,
  getTodayDateStr,
} from '../lib/personalization';
import type { YogaPose } from '../lib/personalization';
import { addYogaSession, upsertDailyLog } from '../lib/firestoreService';
import { YogaPoseDetector } from './YogaPoseDetector';
import type { DailyLog, UserProfile, YogaSessionRecord } from '../types/wellness';

interface YogaModuleProps {
  profile: UserProfile;
  todayLog: DailyLog;
  allLogs: DailyLog[];
  sessions: YogaSessionRecord[];
}

const CATEGORIES = [
  'All',
  'Recommended For You',
  'Beginner Yoga',
  'Flexibility Yoga',
  'Stress Relief Yoga',
  'Senior Citizen Yoga',
  'Fitness and Strength Yoga',
] as const;

export const YogaModule: React.FC<YogaModuleProps> = ({
  profile,
  todayLog,
  allLogs,
  sessions,
}) => {
  const [practiceMode, setPracticeMode] = useState<'guided' | 'camera'>('guided');
  const [selectedCategory, setSelectedCategory] = useState<(typeof CATEGORIES)[number]>('Recommended For You');
  const recommended = useMemo(() => getRecommendedYogaPoses(profile), [profile]);
  const [activePose, setActivePose] = useState<YogaPose>(recommended[0] || YOGA_POSES[0]);
  const [secondsLeft, setSecondsLeft] = useState(activePose.durationSec);
  const [running, setRunning] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [completedBanner, setCompletedBanner] = useState<string | null>(null);

  const visiblePoses = useMemo(() => {
    if (selectedCategory === 'Recommended For You') return recommended;
    if (selectedCategory === 'All') {
      return profile.pregnancyStatus === 'pregnant'
        ? YOGA_POSES.filter((p) => p.recommendedFor.includes('prenatal_safe'))
        : YOGA_POSES;
    }
    return YOGA_POSES.filter((p) => p.category === selectedCategory);
  }, [selectedCategory, recommended, profile.pregnancyStatus]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const speakCue = (text: string) => {
    if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.92;
    window.speechSynthesis.speak(utter);
  };

  const selectPose = (pose: YogaPose) => {
    setRunning(false);
    setActivePose(pose);
    setSecondsLeft(pose.durationSec);
    setCompletedBanner(null);
  };

  const handleStart = () => {
    setRunning(true);
    setCompletedBanner(null);
    speakCue(`Starting ${activePose.name}. ${activePose.steps[0]}`);
  };

  const handleCompleteSession = async () => {
    setRunning(false);
    const elapsedSec = Math.max(15, activePose.durationSec - secondsLeft || activePose.durationSec);
    const addedMin = Math.max(1, Math.round(elapsedSec / 60));
    const todayStr = getTodayDateStr();

    await addYogaSession(profile.uid, {
      date: todayStr,
      poseId: activePose.id,
      poseName: activePose.name,
      category: activePose.category,
      durationSec: elapsedSec,
      completed: true,
    });

    await upsertDailyLog(profile.uid, allLogs.find((l) => l.date === todayStr), todayStr, {
      yogaMinutes: todayLog.yogaMinutes + addedMin,
    });

    setCompletedBanner(`Completed ${activePose.name} (+${addedMin} min logged today).`);
    setSecondsLeft(activePose.durationSec);
    speakCue(`Well done! You completed ${activePose.name}.`);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-6">
      {/* Mode Switcher + Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setPracticeMode('guided')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                practiceMode === 'guided'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
              <span>Guided Practice</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setPracticeMode('camera');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                practiceMode === 'camera'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Camera className="w-3.5 h-3.5 text-emerald-500" />
              <span>AI Camera Pose Check</span>
            </button>
          </div>
        </div>

        <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
          Today’s yoga: <strong className="text-slate-900 dark:text-slate-100">{todayLog.yogaMinutes} min</strong> / {profile.dailyYogaTargetMin} min · {sessions.filter((s) => s.completed).length} sessions completed
        </div>
      </div>

      {practiceMode === 'camera' ? (
        <YogaPoseDetector
          profile={profile}
          poses={visiblePoses.length ? visiblePoses : YOGA_POSES}
          selectedPose={activePose}
          onSelectPose={selectPose}
          voiceEnabled={voiceEnabled}
        />
      ) : (
        <>
          {/* Category Filters */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

      {/* Active Yoga Studio Player */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="relative h-64 sm:h-72 bg-slate-100 dark:bg-slate-800">
            <img
              src={activePose.imageUrl}
              alt={activePose.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent flex items-end p-6">
              <div className="text-white space-y-1">
                <p className="text-xs text-emerald-300 font-medium">
                  {activePose.category} · {activePose.difficulty} · {Math.round(activePose.durationSec / 60)} min
                </p>
                <h2 className="text-2xl font-semibold">{activePose.name}</h2>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {activePose.description}
            </p>

            {/* Session Timer + Breathing Pacer */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <motion.div
                  animate={running ? { scale: [1, 1.14, 1] } : { scale: 1 }}
                  transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-12 h-12 rounded-full border-2 border-emerald-500 flex items-center justify-center bg-emerald-50 dark:bg-emerald-950/40 shrink-0"
                >
                  <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                    {running ? 'Breathe' : 'Ready'}
                  </span>
                </motion.div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Session Timer</p>
                  <p className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {mins}:{secs}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!running ? (
                  <button
                    type="button"
                    onClick={handleStart}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{secondsLeft < activePose.durationSec ? 'Resume' : 'Start'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setRunning(false)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setSecondsLeft(activePose.durationSec);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>

                <button
                  type="button"
                  onClick={handleCompleteSession}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Complete</span>
                </button>

                <button
                  type="button"
                  onClick={() => setVoiceEnabled((v) => !v)}
                  aria-label="Toggle guided voice cues"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  title="Guided Voice Cues"
                >
                  {voiceEnabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setPracticeMode('camera');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs font-medium text-emerald-700 dark:text-emerald-300"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Check Posture</span>
                </button>
              </div>
            </div>

            {completedBanner && (
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs font-medium text-emerald-800 dark:text-emerald-200">
                {completedBanner}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-6 pt-2">
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Step-by-Step Instructions
                </h3>
                <ol className="space-y-2 text-xs text-slate-600 dark:text-slate-300 list-decimal pl-4">
                  {activePose.steps.map((s, i) => (
                    <li key={i} className="leading-relaxed">
                      {s}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Benefits
                  </h3>
                  <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {activePose.benefits.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 space-y-1">
                  <h4 className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                    Safety Precautions
                  </h4>
                  <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                    {activePose.precautions}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pose Library List */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {selectedCategory} ({visiblePoses.length})
            </h3>
          </div>

          <div className="space-y-2 max-h-[620px] overflow-y-auto pr-1">
            {visiblePoses.map((pose) => {
              const isSelected = pose.id === activePose.id;
              return (
                <button
                  key={pose.id}
                  type="button"
                  onClick={() => selectPose(pose)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-colors flex items-center gap-3.5 ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <img
                    src={pose.imageUrl}
                    alt={pose.name}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-lg object-cover shrink-0 bg-slate-100 dark:bg-slate-800"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {pose.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {pose.category} · {pose.difficulty} · {Math.round(pose.durationSec / 60)} min
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
