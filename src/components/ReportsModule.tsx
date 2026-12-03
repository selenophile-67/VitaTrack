import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getDateOffsetStr } from '../lib/personalization';
import { exportWellnessPdfReport } from '../lib/reportExport';
import type {
  AchievementRecord,
  DailyLog,
  HealthMetric,
  UserProfile,
  YogaSessionRecord,
} from '../types/wellness';

interface ReportsModuleProps {
  profile: UserProfile;
  allLogs: DailyLog[];
  metrics: HealthMetric[];
  yogaSessions: YogaSessionRecord[];
  achievements: AchievementRecord[];
}

export const ReportsModule: React.FC<ReportsModuleProps> = ({
  profile,
  allLogs,
  metrics,
  yogaSessions,
  achievements,
}) => {
  const [period, setPeriod] = useState<'Weekly' | 'Monthly'>('Weekly');
  const daysCount = period === 'Weekly' ? 7 : 30;
  const startDateStr = getDateOffsetStr(-(daysCount - 1));

  const periodLogs = useMemo(() => {
    const map = new Map(allLogs.map((l) => [l.date, l]));
    return Array.from({ length: daysCount }, (_, idx) => {
      const d = getDateOffsetStr(idx - (daysCount - 1));
      return (
        map.get(d) || {
          uid: profile.uid,
          date: d,
          steps: 0,
          distanceKm: 0,
          caloriesBurned: 0,
          activeMinutes: 0,
          stepSource: 'manual' as const,
          waterMl: 0,
          otherBeveragesMl: 0,
          yogaMinutes: 0,
          exerciseMinutes: 0,
          goalsCompleted: [],
          isRestDay: false,
        }
      );
    });
  }, [allLogs, daysCount, profile.uid]);

  const summary = useMemo(() => {
    const totalSteps = periodLogs.reduce((s, l) => s + l.steps, 0);
    const totalDistance = periodLogs.reduce((s, l) => s + l.distanceKm, 0);
    const totalWater = periodLogs.reduce((s, l) => s + l.waterMl, 0);
    const totalActiveMin = periodLogs.reduce((s, l) => s + l.activeMinutes + l.yogaMinutes, 0);
    const totalGoals = periodLogs.reduce((s, l) => s + l.goalsCompleted.length, 0);
    const yogaCount = yogaSessions.filter((y) => y.completed && y.date >= startDateStr).length;

    const periodWeights = metrics
      .filter((m) => typeof m.weightKg === 'number' && m.date >= startDateStr)
      .sort((a, b) => a.date.localeCompare(b.date));
    const weightDelta =
      periodWeights.length >= 2
        ? Number(((periodWeights[periodWeights.length - 1].weightKg || 0) - (periodWeights[0].weightKg || 0)).toFixed(1))
        : 0;

    return {
      totalSteps,
      avgSteps: Math.round(totalSteps / daysCount),
      totalDistance: Number(totalDistance.toFixed(2)),
      totalWater,
      avgWater: Math.round(totalWater / daysCount),
      totalActiveMin,
      totalGoals,
      yogaCount,
      weightDelta,
    };
  }, [periodLogs, yogaSessions, metrics, daysCount, startDateStr]);

  const handleExportPdf = () => {
    exportWellnessPdfReport({
      periodLabel: period,
      profile,
      logs: [...periodLogs].reverse(),
      metrics,
      yogaSessions,
      achievements,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          {(['Weekly', 'Monthly'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                period === p
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {p} Report
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleExportPdf}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export {period} PDF</span>
        </button>
      </div>

      {/* Report KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">Total Steps</p>
          <p className="text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {summary.totalSteps.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
            Avg {summary.avgSteps.toLocaleString()}/day
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">Distance</p>
          <p className="text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {summary.totalDistance} km
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">{daysCount}-day total</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">Water Consumed</p>
          <p className="text-xl font-semibold tabular-nums text-sky-600 dark:text-sky-400 mt-1">
            {(summary.totalWater / 1000).toFixed(1)} L
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
            Avg {summary.avgWater} ml/day
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">Yoga &amp; Exercise</p>
          <p className="text-xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {summary.totalActiveMin} min
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
            {summary.yogaCount} yoga sessions
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">Weight Delta</p>
          <p className="text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {summary.weightDelta > 0 ? `+${summary.weightDelta}` : summary.weightDelta} kg
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
            Current {profile.currentWeightKg} kg
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">Goals &amp; Badges</p>
          <p className="text-xl font-semibold tabular-nums text-violet-600 dark:text-violet-400 mt-1">
            {summary.totalGoals}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
            {achievements.length} total badges
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {period} Step Consistency
          </h3>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={periodLogs.map((l) => ({ date: l.date.slice(5), steps: l.steps }))}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="steps" name="Steps" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {period} Hydration &amp; Active Minutes
          </h3>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={periodLogs.map((l) => ({
                  date: l.date.slice(5),
                  waterMl: l.waterMl,
                  activeMin: l.activeMinutes + l.yogaMinutes,
                }))}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                <Tooltip />
                <Line type="monotone" dataKey="waterMl" name="Water (ml)" stroke="#0EA5E9" strokeWidth={2} />
                <Line type="monotone" dataKey="activeMin" name="Active Min" stroke="#8B5CF6" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3 overflow-x-auto">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {period} Breakdown Table
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Metrics shown directly without synthetic composite health scores
          </span>
        </div>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <th className="py-2 pr-4 font-medium">Date</th>
              <th className="py-2 pr-4 font-medium text-right">Steps</th>
              <th className="py-2 pr-4 font-medium text-right">Distance</th>
              <th className="py-2 pr-4 font-medium text-right">Water</th>
              <th className="py-2 pr-4 font-medium text-right">Yoga</th>
              <th className="py-2 pr-4 font-medium text-right">Active</th>
              <th className="py-2 font-medium text-right">Goals Done</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
            {[...periodLogs].reverse().map((l) => (
              <tr key={l.date} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                <td className="py-2 pr-4 font-mono text-slate-700 dark:text-slate-300">{l.date}</td>
                <td className="py-2 pr-4 text-right">{l.steps.toLocaleString()}</td>
                <td className="py-2 pr-4 text-right">{l.distanceKm.toFixed(2)} km</td>
                <td className="py-2 pr-4 text-right">{l.waterMl.toLocaleString()} ml</td>
                <td className="py-2 pr-4 text-right">{l.yogaMinutes} min</td>
                <td className="py-2 pr-4 text-right">{l.activeMinutes} min</td>
                <td className="py-2 text-right">{l.goalsCompleted.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
