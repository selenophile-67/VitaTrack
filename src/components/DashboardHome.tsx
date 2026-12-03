import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Calendar,
  Droplets,
  Flame,
  Footprints,
  HeartPulse,
  Moon,
  Plus,
  Scale,
  ShieldCheck,
  Sparkles,
  Timer,
  Trash2,
  Trophy,
  Wind,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CircularProgress } from './CircularProgress';
import {
  computePersonalWellnessScore,
  getDateOffsetStr,
  getPersonalizationInsights,
  getPersonalizedGreeting,
  getTodayDateStr,
} from '../lib/personalization';
import {
  addCustomGoal,
  deleteCustomGoal,
  updateUserProfileFields,
  upsertDailyLog,
} from '../lib/firestoreService';
import type {
  AchievementRecord,
  ChallengeGroup,
  CustomGoal,
  DailyLog,
  HealthMetric,
  NavSection,
  SleepLog,
  UserProfile,
} from '../types/wellness';

interface DashboardHomeProps {
  profile: UserProfile;
  todayLog: DailyLog;
  allLogs: DailyLog[];
  latestMetric: HealthMetric | undefined;
  achievements: AchievementRecord[];
  customGoals: CustomGoal[];
  sleepLogs: SleepLog[];
  challenges: ChallengeGroup[];
  onJoinChallenge?: (challenge: ChallengeGroup) => Promise<void> | void;
  onQuickWater: (amountMl: number) => void;
  onNavigate: (section: NavSection) => void;
}

const DEFAULT_DAILY_GOALS = [
  { id: 'steps', label: 'Complete daily step target' },
  { id: 'water', label: 'Meet daily hydration goal' },
  { id: 'yoga', label: 'Complete a yoga session' },
  { id: 'exercise', label: 'Perform physical activity' },
  { id: 'sleep', label: 'Maintain consistent sleep routine' },
  { id: 'breathing', label: 'Complete breathing exercises' },
  { id: 'metrics', label: 'Log daily health metrics' },
];

export const DashboardHome: React.FC<DashboardHomeProps> = ({
  profile,
  todayLog,
  allLogs,
  latestMetric,
  achievements,
  customGoals,
  sleepLogs,
  challenges,
  onJoinChallenge,
  onQuickWater,
  onNavigate,
}) => {
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('15');
  const [newGoalUnit, setNewGoalUnit] = useState('min');
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [joiningChallenge, setJoiningChallenge] = useState(false);
  const [challengeFeedback, setChallengeFeedback] = useState<string | null>(null);

  const todayStr = getTodayDateStr();
  const insights = useMemo(() => getPersonalizationInsights(profile), [profile]);
  const wellnessScore = useMemo(
    () => computePersonalWellnessScore(profile, todayLog, sleepLogs),
    [profile, todayLog, sleepLogs]
  );

  const totalGoalItems = DEFAULT_DAILY_GOALS.length + customGoals.length;
  const completedCount = todayLog.goalsCompleted.length;
  const stepPct = Math.min(100, Math.round((todayLog.steps / profile.dailyStepTarget) * 100));
  const waterPct = Math.min(100, Math.round((todayLog.waterMl / profile.dailyWaterTargetMl) * 100));
  const activePct = Math.min(
    100,
    Math.round(((todayLog.activeMinutes + todayLog.yogaMinutes) / profile.dailyActiveTargetMin) * 100)
  );
  const overallCompletionPct = Math.round((stepPct + waterPct + activePct) / 3);
  const greeting = getPersonalizedGreeting(profile, overallCompletionPct);

  const latestAchievement = useMemo(() => {
    if (!achievements.length) return null;
    return [...achievements].sort((a, b) => b.unlockedAt.localeCompare(a.unlockedAt))[0];
  }, [achievements]);

  const sevenDayData = useMemo(() => {
    const map = new Map(allLogs.map((l) => [l.date, l]));
    return Array.from({ length: 7 }, (_, i) => {
      const d = getDateOffsetStr(i - 6);
      const log = map.get(d);
      return {
        day: d.slice(5),
        steps: log?.steps || 0,
        waterMl: log?.waterMl || 0,
      };
    });
  }, [allLogs]);

  const sevenDaySleep = useMemo(() => {
    const map = new Map(sleepLogs.map((s) => [s.date, s]));
    return Array.from({ length: 7 }, (_, i) => {
      const d = getDateOffsetStr(i - 6);
      const log = map.get(d);
      return {
        day: d.slice(5),
        deep: log?.deepSleepHours || 0,
        light: log?.lightSleepHours || 0,
        total: log?.totalHours || 0,
      };
    });
  }, [sleepLogs]);

  const latestSleep = sleepLogs[0];
  const featuredChallenge = challenges[0] || null;

  const handleFeaturedChallengeJoin = async () => {
    if (!featuredChallenge) {
      onNavigate('challenges');
      return;
    }
    if (!onJoinChallenge) {
      onNavigate('challenges');
      return;
    }
    setJoiningChallenge(true);
    setChallengeFeedback(null);
    try {
      await onJoinChallenge(featuredChallenge);
      setChallengeFeedback(`Joined ${featuredChallenge.title}`);
    } finally {
      setJoiningChallenge(false);
    }
  };

  const handleToggleGoal = async (goalId: string) => {
    const exists = todayLog.goalsCompleted.includes(goalId);
    const next = exists
      ? todayLog.goalsCompleted.filter((g) => g !== goalId)
      : [...todayLog.goalsCompleted, goalId];
    await upsertDailyLog(profile.uid, allLogs.find((l) => l.date === todayStr), todayStr, {
      goalsCompleted: next,
    });
    if (!exists && next.length >= 3 && profile.lastHabitDate !== todayStr) {
      await updateUserProfileFields(profile.uid, {
        habitStreak: profile.habitStreak + 1,
        longestHabitStreak: Math.max(profile.longestHabitStreak, profile.habitStreak + 1),
        lastHabitDate: todayStr,
      });
    }
  };

  const handleToggleRestDay = async () => {
    const nextRest = !todayLog.isRestDay;
    await upsertDailyLog(profile.uid, allLogs.find((l) => l.date === todayStr), todayStr, {
      isRestDay: nextRest,
    });
    if (nextRest) {
      await updateUserProfileFields(profile.uid, {
        restDaysUsed: profile.restDaysUsed + 1,
      });
    }
  };

  const handleCreateCustomGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalTitle.trim()) return;
    await addCustomGoal(profile.uid, {
      title: newGoalTitle.trim(),
      category: 'Personal Habit',
      targetValue: Number(newGoalTarget) || 1,
      unit: newGoalUnit.trim() || 'min',
    });
    setNewGoalTitle('');
    setShowAddGoal(false);
  };

  return (
    <div className="space-y-6">
      {/* Greeting & Quick Actions */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>{todayStr}</span>
            <span aria-hidden="true">·</span>
            <span>Goal: {profile.primaryGoal}</span>
            <span aria-hidden="true">·</span>
            <span>{profile.fitnessLevel}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100 leading-snug [text-wrap:balance]">
            {greeting}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onQuickWater(250)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Droplets className="w-3.5 h-3.5" />
            <span>+250 ml Water</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('yoga')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Start Yoga</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('health-metrics')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Scale className="w-3.5 h-3.5" />
            <span>Record Weight</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('activity')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Log Activity</span>
          </button>
        </div>
      </section>

      {/* Primary Circular KPI Rings (4-column strip) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Daily Steps</p>
            <p className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {todayLog.steps.toLocaleString()}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              Goal {profile.dailyStepTarget.toLocaleString()} · {todayLog.distanceKm.toFixed(2)} km
            </p>
          </div>
          <CircularProgress
            value={todayLog.steps}
            max={profile.dailyStepTarget}
            size={84}
            strokeWidth={8}
            colorClass="stroke-emerald-500"
            label={`${stepPct}%`}
          />
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Water Intake</p>
            <p className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {todayLog.waterMl.toLocaleString()} ml
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              Target {profile.dailyWaterTargetMl.toLocaleString()} ml
            </p>
          </div>
          <CircularProgress
            value={todayLog.waterMl}
            max={profile.dailyWaterTargetMl}
            size={84}
            strokeWidth={8}
            colorClass="stroke-sky-500"
            label={`${waterPct}%`}
          />
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Activity &amp; Yoga</p>
            <p className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {todayLog.activeMinutes + todayLog.yogaMinutes} min
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              Yoga {todayLog.yogaMinutes}m · {todayLog.caloriesBurned} kcal
            </p>
          </div>
          <CircularProgress
            value={todayLog.activeMinutes + todayLog.yogaMinutes}
            max={profile.dailyActiveTargetMin}
            size={84}
            strokeWidth={8}
            colorClass="stroke-violet-500"
            label={`${activePct}%`}
          />
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Daily Goal Progress</p>
            <p className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {overallCompletionPct}%
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {completedCount}/{totalGoalItems} habits checked
            </p>
          </div>
          <CircularProgress
            value={overallCompletionPct}
            max={100}
            size={84}
            strokeWidth={8}
            colorClass="stroke-emerald-600"
            label={`${completedCount}/${totalGoalItems}`}
          />
        </div>
      </section>

      {/* Secondary Vitals & Streak Strip */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Calories Burned</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-2">
            {todayLog.caloriesBurned.toLocaleString()} kcal
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Current Weight</span>
            <Scale className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-2">
            {profile.currentWeightKg} kg
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Heart Rate</span>
            <HeartPulse className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-2">
            {latestMetric?.heartRateBpm ? `${latestMetric.heartRateBpm} bpm` : '—'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Pulse &amp; SpO2</span>
            <Wind className="w-4 h-4 text-sky-500" />
          </div>
          <p className="text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-2">
            {latestMetric?.pulseRateBpm ? `${latestMetric.pulseRateBpm}` : '—'}
            <span className="text-xs font-normal text-slate-500"> · </span>
            {latestMetric?.spo2Percent ? `${latestMetric.spo2Percent}%` : '—'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Current Streak</span>
            <Footprints className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-2">
            {profile.habitStreak}h · {profile.loginStreak}d
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Habit · Login streak
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('achievements')}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-left hover:border-emerald-400 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Latest Badge</span>
            <Award className="w-4 h-4 text-violet-500" />
          </div>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-2 truncate">
            {latestAchievement ? latestAchievement.name : 'First Login'}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {achievements.length} unlocked
          </p>
        </button>
      </section>

      {/* Main Split: 7-Day Trend Chart + Daily Habit Checklist */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                7-Day Steps &amp; Hydration Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Consistent movement and steady fluids build daily momentum
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              Full reports
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sevenDayData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="stepsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="waterFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="steps"
                  name="Steps"
                  stroke="#10B981"
                  strokeWidth={2}
                  fill="url(#stepsFill)"
                />
                <Area
                  type="monotone"
                  dataKey="waterMl"
                  name="Water (ml)"
                  stroke="#0EA5E9"
                  strokeWidth={2}
                  fill="url(#waterFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Today’s Wellness Goals
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {completedCount} of {totalGoalItems} completed
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleRestDay}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  todayLog.isRestDay
                    ? 'bg-violet-600 text-white border-violet-600'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {todayLog.isRestDay ? 'Rest Day Active' : 'Mark Rest Day'}
              </button>
              <button
                type="button"
                onClick={() => setShowAddGoal((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {showAddGoal && (
            <form onSubmit={handleCreateCustomGoal} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
              <input
                type="text"
                value={newGoalTitle}
                onChange={(e) => setNewGoalTitle(e.target.value)}
                placeholder="e.g., 10 min evening stretch"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={newGoalTarget}
                  onChange={(e) => setNewGoalTarget(e.target.value)}
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs tabular-nums"
                />
                <input
                  type="text"
                  value={newGoalUnit}
                  onChange={(e) => setNewGoalUnit(e.target.value)}
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
                <button
                  type="submit"
                  className="ml-auto px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                >
                  Save Goal
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {DEFAULT_DAILY_GOALS.map((goal) => {
              const checked = todayLog.goalsCompleted.includes(goal.id);
              const label =
                goal.id === 'steps'
                  ? `Complete ${profile.dailyStepTarget.toLocaleString()} steps`
                  : goal.id === 'water'
                  ? `Drink ${profile.dailyWaterTargetMl.toLocaleString()} ml of water`
                  : goal.id === 'yoga'
                  ? `Complete ${profile.dailyYogaTargetMin} minutes of yoga`
                  : goal.label;

              return (
                <label
                  key={goal.id}
                  className="py-2.5 flex items-center gap-3 cursor-pointer text-sm"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleGoal(goal.id)}
                    className="w-4 h-4 rounded accent-emerald-600"
                  />
                  <span
                    className={
                      checked
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-800 dark:text-slate-200'
                    }
                  >
                    {label}
                  </span>
                </label>
              );
            })}

            {customGoals.map((cg) => {
              const gid = `custom-${cg.id}`;
              const checked = todayLog.goalsCompleted.includes(gid);
              return (
                <div key={cg.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                  <label className="flex items-center gap-3 cursor-pointer flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleGoal(gid)}
                      className="w-4 h-4 rounded accent-emerald-600"
                    />
                    <span
                      className={`truncate ${
                        checked
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {cg.title} ({cg.targetValue} {cg.unit})
                    </span>
                  </label>
                  {cg.id && (
                    <button
                      type="button"
                      onClick={() => deleteCustomGoal(profile.uid, cg.id!)}
                      aria-label="Delete custom goal"
                      className="text-slate-400 hover:text-rose-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Personal Wellness Score + Sleep Quality + Upcoming Challenge */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Transparent Personal Wellness Score */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="w-4 h-4" />
                <span>Habit Consistency Index</span>
              </div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Personal Wellness Score
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {wellnessScore.summary}
              </p>
            </div>
            <CircularProgress
              value={wellnessScore.totalScore}
              max={100}
              size={84}
              strokeWidth={8}
              colorClass="stroke-emerald-500"
              label={`${wellnessScore.totalScore}`}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            {[
              { label: 'Activity', val: wellnessScore.breakdown.activity, bar: 'bg-emerald-500' },
              { label: 'Hydration', val: wellnessScore.breakdown.hydration, bar: 'bg-sky-500' },
              { label: 'Yoga & Mind', val: wellnessScore.breakdown.yoga, bar: 'bg-violet-500' },
              { label: 'Sleep Habits', val: wellnessScore.breakdown.sleep, bar: 'bg-indigo-500' },
            ].map((item) => (
              <div
                key={item.label}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">{item.label}</span>
                  <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {item.val}/25
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${item.bar}`}
                    style={{ width: `${Math.round((item.val / 25) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            {wellnessScore.disclaimer}
          </p>
        </div>

        {/* Sleep Quality Widget */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Moon className="w-4 h-4 text-indigo-500" />
                <span>Sleep Quality</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Deep vs Light sleep stages (7-day)
              </p>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold tabular-nums">
              {latestSleep ? `${latestSleep.totalHours.toFixed(1)} hrs` : 'No log'}
            </div>
          </div>

          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sevenDaySleep} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="deep" name="Deep Sleep (h)" stackId="s" fill="#0D9488" radius={[0, 0, 0, 0]} />
                <Bar dataKey="light" name="Light Sleep (h)" stackId="s" fill="#6EE7B7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              {latestSleep
                ? `Last night · ${latestSleep.bedtime}–${latestSleep.wakeTime}`
                : 'Log sleep to track consistency'}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('sleep')}
              className="font-medium text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              Open Sleep Tracker
            </button>
          </div>
        </div>

        {/* Upcoming Challenge Widget */}
        <div className="lg:col-span-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Upcoming Challenge
              </h2>
              <Trophy className="w-4 h-4 text-amber-500" />
            </div>

            {featuredChallenge ? (
              <div className="p-3.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-emerald-300">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{featuredChallenge.startDate} to {featuredChallenge.endDate}</span>
                </div>
                <p className="text-sm font-semibold">{featuredChallenge.title}</p>
                <p className="text-xs text-slate-300 tabular-nums">
                  Target: {featuredChallenge.targetValue.toLocaleString()} {featuredChallenge.metricType}
                </p>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Weekend Walk Club
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Start a weekly step or yoga group challenge and invite friends to stay motivated.
                </p>
              </div>
            )}

            {challengeFeedback && (
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {challengeFeedback}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <button
              type="button"
              disabled={joiningChallenge}
              onClick={handleFeaturedChallengeJoin}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
            >
              {featuredChallenge
                ? joiningChallenge
                  ? 'Joining...'
                  : 'Join Challenge'
                : 'Create or Join Challenge'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('challenges')}
              className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              View All Challenges
            </button>
          </div>
        </div>
      </section>

      {/* Personalization Insights */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {insights.map((ins) => (
          <div
            key={ins.title}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5"
          >
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {ins.focusTag}
            </p>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {ins.title}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {ins.body}
            </p>
          </div>
        ))}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5">
          <p className="text-xs font-medium text-sky-600 dark:text-sky-400">
            Session Focus
          </p>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <Timer className="w-4 h-4 text-sky-500" />
            <span>Guided Yoga &amp; Breathwork</span>
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {todayLog.yogaMinutes >= profile.dailyYogaTargetMin
              ? `Great job completing ${todayLog.yogaMinutes} minutes of yoga today.`
              : `Aim for ${profile.dailyYogaTargetMin} minutes of tailored yoga and breathing today.`}
          </p>
        </div>
      </section>
    </div>
  );
};
