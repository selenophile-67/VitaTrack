import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Bell, CheckCircle2, Footprints, Play, Smartphone, Square } from 'lucide-react';
import {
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
  estimateCaloriesBurned,
  estimateDistanceKm,
  getDateOffsetStr,
  getTodayDateStr,
} from '../lib/personalization';
import { updateUserProfileFields, upsertDailyLog } from '../lib/firestoreService';
import type { DailyLog, StepSource, UserProfile } from '../types/wellness';

interface ActivityTrackerProps {
  profile: UserProfile;
  todayLog: DailyLog;
  allLogs: DailyLog[];
}

const STEP_MILESTONES = [100, 500, 1000, 5000, 7500, 10000, 15000];

export const ActivityTracker: React.FC<ActivityTrackerProps> = ({
  profile,
  todayLog,
  allLogs,
}) => {
  const [range, setRange] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [manualSteps, setManualSteps] = useState('1500');
  const [manualMinutes, setManualMinutes] = useState('15');
  const [stepTargetInput, setStepTargetInput] = useState(String(profile.dailyStepTarget));
  const [sensorActive, setSensorActive] = useState(false);
  const [sensorStatus, setSensorStatus] = useState<string>('Ready on supported mobile browsers');
  const [saving, setSaving] = useState(false);
  const [healthSyncNotice, setHealthSyncNotice] = useState<string | null>(null);
  const [lastActivityTimestamp, setLastActivityTimestamp] = useState<number>(Date.now());
  const [inactivityAlert, setInactivityAlert] = useState(false);

  const lastAccelRef = useRef<number>(0);
  const lastStepTimeRef = useRef<number>(0);
  const todayStr = getTodayDateStr();

  // Monitor inactivity reminder (e.g., gentle check if idle while sensor/session is active)
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (Date.now() - lastActivityTimestamp > 45 * 60 * 1000 && todayLog.steps < profile.dailyStepTarget) {
        setInactivityAlert(true);
      }
    }, 60000);
    return () => window.clearInterval(timer);
  }, [lastActivityTimestamp, todayLog.steps, profile.dailyStepTarget]);

  useEffect(() => {
    if (!sensorActive) return;

    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity;
      if (!acc) return;
      const x = acc.x || 0;
      const y = acc.y || 0;
      const z = acc.z || 0;
      const mag = Math.sqrt(x * x + y * y + z * z);
      const delta = Math.abs(mag - lastAccelRef.current);
      lastAccelRef.current = mag;

      const now = Date.now();
      if (delta > 3.2 && now - lastStepTimeRef.current > 350) {
        lastStepTimeRef.current = now;
        setLastActivityTimestamp(now);
        setInactivityAlert(false);
        const nextSteps = todayLog.steps + 1;
        const nextDist = estimateDistanceKm(nextSteps, profile.heightCm);
        const nextActive = todayLog.activeMinutes + (nextSteps % 100 === 0 ? 1 : 0);
        const nextCal = estimateCaloriesBurned(nextSteps, profile.currentWeightKg, nextActive);
        upsertDailyLog(profile.uid, allLogs.find((l) => l.date === todayStr), todayStr, {
          steps: nextSteps,
          distanceKm: nextDist,
          activeMinutes: nextActive,
          caloriesBurned: nextCal,
          stepSource: 'sensor',
        });
      }
    };

    window.addEventListener('devicemotion', handleMotion);
    return () => window.removeEventListener('devicemotion', handleMotion);
  }, [sensorActive, todayLog, allLogs, profile, todayStr]);

  const toggleSensor = async () => {
    if (sensorActive) {
      setSensorActive(false);
      setSensorStatus('Motion step counter paused');
      return;
    }

    if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) {
      setSensorStatus('Motion sensor unavailable in this browser. Use manual entry below.');
      return;
    }

    const dm = DeviceMotionEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof dm.requestPermission === 'function') {
      try {
        const perm = await dm.requestPermission();
        if (perm !== 'granted') {
          setSensorStatus('Motion permission declined. Use manual activity logging.');
          return;
        }
      } catch {
        setSensorStatus('Could not access motion sensor. Use manual entry below.');
        return;
      }
    }
    setSensorActive(true);
    setSensorStatus('Listening to device accelerometer for live step detection');
  };

  const handleLogManualSteps = async (e: React.FormEvent, source: StepSource = 'manual') => {
    e.preventDefault();
    const addedSteps = Math.max(0, Number(manualSteps) || 0);
    const addedMin = Math.max(0, Number(manualMinutes) || 0);
    if (addedSteps === 0 && addedMin === 0) return;

    setSaving(true);
    try {
      const nextSteps = todayLog.steps + addedSteps;
      const nextMinutes = todayLog.activeMinutes + addedMin;
      const nextDist = estimateDistanceKm(nextSteps, profile.heightCm);
      const nextCal = estimateCaloriesBurned(nextSteps, profile.currentWeightKg, nextMinutes);
      await upsertDailyLog(profile.uid, allLogs.find((l) => l.date === todayStr), todayStr, {
        steps: nextSteps,
        activeMinutes: nextMinutes,
        distanceKm: nextDist,
        caloriesBurned: nextCal,
        stepSource: source,
      });
      setLastActivityTimestamp(Date.now());
      setInactivityAlert(false);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStepTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Math.max(500, Math.min(50000, Math.round(Number(stepTargetInput) || 7500)));
    setStepTargetInput(String(parsed));
    await updateUserProfileFields(profile.uid, { dailyStepTarget: parsed });
  };

  const handleExternalHealthBridge = (provider: 'Google Fit / Health Connect' | 'Apple Health') => {
    setHealthSyncNotice(
      `${provider} browser web sandbox cannot read native OS health stores directly without a mobile wrapper. Your permissions preference is noted—please log verified activity totals manually below.`
    );
  };

  const chartData = useMemo(() => {
    const map = new Map(allLogs.map((l) => [l.date, l]));
    const count = range === 'daily' ? 1 : range === 'weekly' ? 7 : 30;
    return Array.from({ length: count }, (_, idx) => {
      const d = getDateOffsetStr(idx - (count - 1));
      const log = map.get(d);
      return {
        label: range === 'monthly' ? d.slice(8) : d.slice(5),
        steps: log?.steps || 0,
        activeMinutes: log?.activeMinutes || 0,
      };
    });
  }, [allLogs, range]);

  const pct = Math.min(100, Math.round((todayLog.steps / profile.dailyStepTarget) * 100));

  return (
    <div className="space-y-6">
      {inactivityAlert && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-amber-900 dark:text-amber-200">
            <Bell className="w-4 h-4 shrink-0" />
            <span>You have been stationary for a while. A gentle 3-minute walk or stretch can refresh your energy.</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setInactivityAlert(false);
              setLastActivityTimestamp(Date.now());
            }}
            className="text-xs font-semibold text-amber-900 dark:text-amber-200 underline whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Summary & Target */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Today’s Movement · Source: {todayLog.stepSource.replace('_', ' ')}
              </p>
              <h2 className="text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {todayLog.steps.toLocaleString()} steps
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                {todayLog.distanceKm.toFixed(2)} km · {todayLog.caloriesBurned} kcal est. · {todayLog.activeMinutes} active min
              </p>
            </div>
            <CircularProgress
              value={todayLog.steps}
              max={profile.dailyStepTarget}
              size={96}
              strokeWidth={9}
              colorClass="stroke-emerald-500"
              label={`${pct}%`}
            />
          </div>

          <form onSubmit={handleUpdateStepTarget} className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Daily Step Target (Customizable)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={500}
                max={50000}
                step={500}
                value={stepTargetInput}
                onChange={(e) => setStepTargetInput(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold whitespace-nowrap"
              >
                Update Goal
              </button>
            </div>
          </form>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200">
                <Smartphone className="w-4 h-4 text-emerald-600" />
                <span>Device Motion Counter</span>
              </div>
              <button
                type="button"
                onClick={toggleSensor}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  sensorActive
                    ? 'bg-rose-600 text-white hover:bg-rose-700'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                {sensorActive ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{sensorActive ? 'Stop Sensor' : 'Start Sensor'}</span>
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{sensorStatus}</p>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleExternalHealthBridge('Google Fit / Health Connect')}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Google Fit / Health Connect
              </button>
              <button
                type="button"
                onClick={() => handleExternalHealthBridge('Apple Health')}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Apple Health
              </button>
            </div>
            {healthSyncNotice && (
              <p className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                {healthSyncNotice}
              </p>
            )}
          </div>
        </div>

        {/* Manual Activity Entry + Chart */}
        <div className="lg:col-span-7 space-y-6">
          <form
            onSubmit={(e) => handleLogManualSteps(e, 'manual')}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-600" />
                <span>Log Steps &amp; Physical Activity</span>
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">Manual entry</span>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Add Steps
                </label>
                <input
                  type="number"
                  min={0}
                  max={50000}
                  value={manualSteps}
                  onChange={(e) => setManualSteps(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Active Minutes
                </label>
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={manualMinutes}
                  onChange={(e) => setManualMinutes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors disabled:opacity-60"
                >
                  {saving ? 'Logging...' : 'Add to Today'}
                </button>
              </div>
            </div>
          </form>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Step History
              </h3>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                {(['daily', 'weekly', 'monthly'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRange(r)}
                    className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors ${
                      range === r
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="steps" name="Steps" fill="#10B981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Step Milestones */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Daily Step Milestones
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Every milestone reached unlocks an achievement badge in your gallery
            </p>
          </div>
          <Footprints className="w-5 h-5 text-emerald-600" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {STEP_MILESTONES.map((milestone) => {
            const reached = todayLog.steps >= milestone;
            return (
              <div
                key={milestone}
                className={`p-3.5 rounded-xl border text-center space-y-1 ${
                  reached
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50'
                }`}
              >
                <div className="flex items-center justify-center">
                  <CheckCircle2
                    className={`w-4 h-4 ${
                      reached ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-300 dark:text-slate-700'
                    }`}
                  />
                </div>
                <p className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {milestone.toLocaleString()}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {reached ? 'Unlocked' : 'Remaining'}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
