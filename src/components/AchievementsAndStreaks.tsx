import React, { useMemo, useState } from 'react';
import { Award, Flame, Shield, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { BADGE_DEFINITIONS, getTodayDateStr } from '../lib/personalization';
import type { AchievementContext } from '../lib/personalization';
import { updateUserProfileFields } from '../lib/firestoreService';
import type { AchievementRecord, DailyLog, UserProfile } from '../types/wellness';

interface AchievementsAndStreaksProps {
  profile: UserProfile;
  achievements: AchievementRecord[];
  context: AchievementContext;
  allLogs: DailyLog[];
}

const STREAK_MILESTONES = [1, 3, 7, 14, 30, 60, 100, 365];
const CATEGORIES = ['All', 'Steps', 'Hydration', 'Yoga', 'Consistency', 'General Wellness'] as const;

export const AchievementsAndStreaks: React.FC<AchievementsAndStreaksProps> = ({
  profile,
  achievements,
  context,
  allLogs,
}) => {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');

  const unlockedMap = useMemo(
    () => new Map(achievements.map((a) => [a.badgeId, a])),
    [achievements]
  );

  const visibleBadges = useMemo(() => {
    if (category === 'All') return BADGE_DEFINITIONS;
    return BADGE_DEFINITIONS.filter((b) => b.category === category);
  }, [category]);

  const monthDays = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const logMap = new Map(allLogs.map((l) => [l.date, l]));

    return Array.from({ length: totalDays }, (_, idx) => {
      const day = idx + 1;
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const log = logMap.get(dateStr);
      const isActive = Boolean(
        log && (log.steps >= 1000 || log.waterMl >= 500 || log.yogaMinutes > 0 || log.goalsCompleted.length > 0 || log.isRestDay)
      );
      return {
        day,
        dateStr,
        isActive,
        isRest: Boolean(log?.isRestDay),
        isToday: dateStr === getTodayDateStr(),
      };
    });
  }, [allLogs]);

  const toggleStreakProtection = async () => {
    await updateUserProfileFields(profile.uid, {
      streakProtectionEnabled: !profile.streakProtectionEnabled,
    });
  };

  return (
    <div className="space-y-6">
      {/* Streaks & Monthly Activity Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <motion.div
                animate={{ scale: [1, 1.08, 1] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-center"
              >
                <Flame className="w-5 h-5 text-amber-500" />
              </motion.div>
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Wellness &amp; Login Streaks
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Healthy habit streaks require real daily wellness actions—logging in alone does not count
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleStreakProtection}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                profile.streakProtectionEnabled
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Streak Protection: {profile.streakProtectionEnabled ? 'On' : 'Off'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Habit Streak</p>
              <p className="text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
                {profile.habitStreak}d
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Login Streak</p>
              <p className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {profile.loginStreak}d
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Longest Streak</p>
              <p className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {Math.max(profile.longestLoginStreak, profile.longestHabitStreak)}d
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Total Active Days</p>
              <p className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {profile.totalActiveDays}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Streak Milestone Path (Days)
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {STREAK_MILESTONES.map((days) => {
                const best = Math.max(profile.longestLoginStreak, profile.longestHabitStreak);
                const reached = best >= days;
                return (
                  <div
                    key={days}
                    className={`py-2 px-1 rounded-lg border text-center text-xs font-mono tabular-nums ${
                      reached
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200 font-semibold'
                        : 'border-slate-200 dark:border-slate-800 text-slate-400'
                    }`}
                  >
                    {days}d
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Monthly Activity Calendar */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Monthly Activity Calendar
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Rest days used: {profile.restDaysUsed}
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {monthDays.map((d) => (
              <div
                key={d.dateStr}
                title={d.dateStr}
                className={`h-9 rounded-lg border flex items-center justify-center text-xs font-mono tabular-nums ${
                  d.isRest
                    ? 'bg-violet-100 dark:bg-violet-950/50 border-violet-300 dark:border-violet-800 text-violet-800 dark:text-violet-200'
                    : d.isActive
                    ? 'bg-emerald-500 text-white border-emerald-600 font-semibold'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500'
                } ${d.isToday ? 'ring-2 ring-slate-900 dark:ring-white' : ''}`}
              >
                {d.day}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-500" /> Active day
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-violet-400" /> Rest day
            </span>
          </div>
        </div>
      </div>

      {/* Achievement Gallery */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-600" />
              <span>Achievement Gallery ({achievements.length} / {BADGE_DEFINITIONS.length})</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Unlock badges automatically as you hit step, hydration, yoga, and consistency milestones
            </p>
          </div>

          <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  category === cat
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleBadges.map((badge) => {
            const unlocked = unlockedMap.get(badge.id);
            const currentVal = badge.getProgress(context);
            const pct = Math.min(100, Math.round((currentVal / badge.target) * 100));
            const rarityColor =
              badge.rarity === 'Legendary'
                ? 'text-amber-600 dark:text-amber-400'
                : badge.rarity === 'Epic'
                ? 'text-violet-600 dark:text-violet-400'
                : badge.rarity === 'Rare'
                ? 'text-sky-600 dark:text-sky-400'
                : 'text-emerald-600 dark:text-emerald-400';

            return (
              <div
                key={badge.id}
                className={`p-4 rounded-xl border transition-colors flex items-start gap-3.5 ${
                  unlocked
                    ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40'
                }`}
              >
                {/* Custom SVG Badge Emblem */}
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${
                    unlocked
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-white dark:bg-slate-900 text-slate-400 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {unlocked ? <Sparkles className="w-5 h-5" /> : <Award className="w-5 h-5" />}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {badge.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <span className={`font-medium ${rarityColor}`}>{badge.rarity}</span> · {badge.category}
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{badge.criteria}</p>

                  {unlocked ? (
                    <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                      Earned {unlocked.unlockedAt.slice(0, 10)}
                    </p>
                  ) : (
                    <div className="space-y-1 pt-0.5">
                      <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-[11px] font-mono tabular-nums text-slate-500">
                        {Math.min(currentVal, badge.target).toLocaleString()} / {badge.target.toLocaleString()} ({pct}%)
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
