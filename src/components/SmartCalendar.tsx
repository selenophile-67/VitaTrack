import React, { useMemo, useState } from 'react';
import { Award, Calendar, ChevronLeft, ChevronRight, Droplets, Footprints, Sparkles } from 'lucide-react';
import {
  computeCyclePredictions,
  getCycleDayPhaseForCalendar,
  getTodayDateStr,
} from '../lib/personalization';
import type {
  AchievementRecord,
  DailyLog,
  MenstrualCycleRecord,
  SleepLog,
  UserProfile,
  YogaSessionRecord,
} from '../types/wellness';

interface SmartCalendarProps {
  profile: UserProfile;
  allLogs: DailyLog[];
  yogaSessions: YogaSessionRecord[];
  achievements: AchievementRecord[];
  sleepLogs: SleepLog[];
  cycles: MenstrualCycleRecord[];
}

export const SmartCalendar: React.FC<SmartCalendarProps> = ({
  profile,
  allLogs,
  yogaSessions,
  achievements,
  sleepLogs,
  cycles,
}) => {
  const [monthCursor, setMonthCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(getTodayDateStr());
  const [layers, setLayers] = useState({
    activity: true,
    hydration: true,
    yoga: true,
    achievements: true,
    cycle: true,
  });

  const predictions = useMemo(
    () => (profile.reproductiveHealthEnabled ? computeCyclePredictions(cycles) : null),
    [profile.reproductiveHealthEnabled, cycles]
  );

  const logMap = useMemo(() => new Map(allLogs.map((l) => [l.date, l])), [allLogs]);
  const sleepMap = useMemo(() => new Map(sleepLogs.map((s) => [s.date, s])), [sleepLogs]);

  const yogaByDate = useMemo(() => {
    const map = new Map<string, YogaSessionRecord[]>();
    for (const s of yogaSessions) {
      const list = map.get(s.date) || [];
      list.push(s);
      map.set(s.date, list);
    }
    return map;
  }, [yogaSessions]);

  const badgesByDate = useMemo(() => {
    const map = new Map<string, AchievementRecord[]>();
    for (const a of achievements) {
      const d = a.unlockedAt.slice(0, 10);
      const list = map.get(d) || [];
      list.push(a);
      map.set(d, list);
    }
    return map;
  }, [achievements]);

  const cells = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const list: { day: number | null; dateStr: string | null }[] = [];
    for (let i = 0; i < firstWeekday; i++) list.push({ day: null, dateStr: null });
    for (let d = 1; d <= daysInMonth; d++) {
      list.push({
        day: d,
        dateStr: `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      });
    }
    return list;
  }, [monthCursor]);

  const selectedLog = logMap.get(selectedDate);
  const selectedYoga = yogaByDate.get(selectedDate) || [];
  const selectedBadges = badgesByDate.get(selectedDate) || [];
  const selectedSleep = sleepMap.get(selectedDate);
  const selectedPhase =
    profile.reproductiveHealthEnabled && predictions
      ? getCycleDayPhaseForCalendar(selectedDate, cycles, predictions)
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-600" />
            <span>Smart Monthly Wellness Calendar</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Unified view of activity, hydration, yoga, achievements{profile.reproductiveHealthEnabled ? ', and cycle phases' : ''}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {([
            { key: 'activity', label: 'Activity' },
            { key: 'hydration', label: 'Hydration' },
            { key: 'yoga', label: 'Yoga' },
            { key: 'achievements', label: 'Badges' },
            ...(profile.reproductiveHealthEnabled ? [{ key: 'cycle' as const, label: 'Cycle Phases' }] : []),
          ] as { key: keyof typeof layers; label: string }[]).map((item) => {
            const active = layers[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setLayers((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {monthCursor.toLocaleString('default', { month: 'long', year: 'numeric' })}
            </h3>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1))
                }
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1))
                }
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-slate-500">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((cell, idx) => {
              if (!cell.day || !cell.dateStr) {
                return <div key={idx} className="h-16" />;
              }
              const log = logMap.get(cell.dateStr);
              const hasActivity = layers.activity && Boolean(log && log.steps >= profile.dailyStepTarget * 0.6);
              const hasHydration = layers.hydration && Boolean(log && log.waterMl >= profile.dailyWaterTargetMl * 0.75);
              const hasYoga = layers.yoga && ((yogaByDate.get(cell.dateStr)?.length || 0) > 0 || Boolean(log && log.yogaMinutes > 0));
              const hasBadge = layers.achievements && (badgesByDate.get(cell.dateStr)?.length || 0) > 0;
              const phase =
                layers.cycle && profile.reproductiveHealthEnabled && predictions
                  ? getCycleDayPhaseForCalendar(cell.dateStr, cycles, predictions)
                  : null;

              const bgCycle =
                phase === 'menstrual'
                  ? 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900'
                  : phase === 'ovulation'
                  ? 'bg-sky-50/80 dark:bg-sky-950/30 border-sky-200 dark:border-sky-900'
                  : phase === 'follicular'
                  ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200/70 dark:border-emerald-900/60'
                  : phase === 'luteal'
                  ? 'bg-violet-50/60 dark:bg-violet-950/25 border-violet-200/70 dark:border-violet-900/60'
                  : 'bg-slate-50/50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800';

              const isSelected = cell.dateStr === selectedDate;
              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr!)}
                  className={`h-16 p-1.5 rounded-xl border text-left flex flex-col justify-between transition-colors ${bgCycle} ${
                    isSelected ? 'ring-2 ring-emerald-600' : ''
                  }`}
                >
                  <span className="text-xs font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                    {cell.day}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {hasActivity && <span className="w-2 h-2 rounded-full bg-emerald-500" title="Activity goal" />}
                    {hasHydration && <span className="w-2 h-2 rounded-full bg-sky-500" title="Hydration" />}
                    {hasYoga && <span className="w-2 h-2 rounded-full bg-violet-500" title="Yoga" />}
                    {hasBadge && <span className="w-2 h-2 rounded-full bg-amber-500" title="Badge earned" />}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Activity</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Hydration</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-violet-500" /> Yoga</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Achievement</span>
          </div>
        </div>

        {/* Selected Day Summary */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Selected Day</p>
            <h3 className="text-lg font-mono font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              {selectedDate}
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                <Footprints className="w-4 h-4 text-emerald-500" /> Steps
              </span>
              <span className="font-mono font-semibold tabular-nums">
                {(selectedLog?.steps || 0).toLocaleString()}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                <Droplets className="w-4 h-4 text-sky-500" /> Hydration
              </span>
              <span className="font-mono font-semibold tabular-nums">
                {(selectedLog?.waterMl || 0).toLocaleString()} ml
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                <Sparkles className="w-4 h-4 text-violet-500" /> Yoga
              </span>
              <span className="font-mono font-semibold tabular-nums">
                {selectedLog?.yogaMinutes || 0} min ({selectedYoga.length} sessions)
              </span>
            </div>

            {selectedSleep && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-300">Sleep Logged</span>
                <span className="font-mono font-semibold tabular-nums">
                  {selectedSleep.totalHours} hrs ({selectedSleep.qualityRating}/5)
                </span>
              </div>
            )}

            {selectedPhase && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900">
                <p className="font-semibold capitalize text-rose-800 dark:text-rose-200">
                  Cycle Phase: {selectedPhase}
                </p>
              </div>
            )}

            {selectedBadges.length > 0 && (
              <div className="pt-2 space-y-1.5">
                <p className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-500" /> Badges Earned
                </p>
                {selectedBadges.map((b) => (
                  <p key={b.badgeId} className="text-slate-600 dark:text-slate-300">
                    • {b.name} ({b.rarity})
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
