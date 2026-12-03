import React, { useMemo, useState } from 'react';
import { Droplets, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { WaterBottleVisual } from './CircularProgress';
import { getDateOffsetStr, getTodayDateStr } from '../lib/personalization';
import {
  addHydrationEntry,
  deleteHydrationEntry,
  updateUserProfileFields,
  upsertDailyLog,
} from '../lib/firestoreService';
import type { BeverageType, DailyLog, HydrationEntry, UserProfile } from '../types/wellness';

interface HydrationTrackerProps {
  profile: UserProfile;
  todayLog: DailyLog;
  allLogs: DailyLog[];
  entries: HydrationEntry[];
}

const QUICK_AMOUNTS = [100, 200, 250, 500];

export const HydrationTracker: React.FC<HydrationTrackerProps> = ({
  profile,
  todayLog,
  allLogs,
  entries,
}) => {
  const [customMl, setCustomMl] = useState('300');
  const [beverageType, setBeverageType] = useState<BeverageType>('water');
  const [note, setNote] = useState('');
  const [targetInput, setTargetInput] = useState(String(profile.dailyWaterTargetMl));
  const [reportRange, setReportRange] = useState<'weekly' | 'monthly'>('weekly');
  const [saving, setSaving] = useState(false);

  const todayStr = getTodayDateStr();
  const todayEntries = useMemo(
    () => entries.filter((e) => e.date === todayStr),
    [entries, todayStr]
  );

  const handleLogFluid = async (amountMl: number, type: BeverageType, entryNote?: string) => {
    if (amountMl < 10 || amountMl > 5000) return;
    setSaving(true);
    try {
      await addHydrationEntry(profile.uid, {
        date: todayStr,
        beverageType: type,
        amountMl,
        note: entryNote,
        loggedAt: new Date().toISOString(),
      });

      const isWater = type === 'water';
      await upsertDailyLog(profile.uid, allLogs.find((l) => l.date === todayStr), todayStr, {
        waterMl: isWater ? todayLog.waterMl + amountMl : todayLog.waterMl,
        otherBeveragesMl: !isWater
          ? todayLog.otherBeveragesMl + amountMl
          : todayLog.otherBeveragesMl,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveEntry = async (entry: HydrationEntry) => {
    if (!entry.id) return;
    await deleteHydrationEntry(profile.uid, entry.id);
    if (entry.date === todayStr) {
      const isWater = entry.beverageType === 'water';
      await upsertDailyLog(profile.uid, allLogs.find((l) => l.date === todayStr), todayStr, {
        waterMl: isWater ? Math.max(0, todayLog.waterMl - entry.amountMl) : todayLog.waterMl,
        otherBeveragesMl: !isWater
          ? Math.max(0, todayLog.otherBeveragesMl - entry.amountMl)
          : todayLog.otherBeveragesMl,
      });
    }
  };

  const handleUpdateTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Math.max(500, Math.min(6000, Math.round(Number(targetInput) || 2000)));
    setTargetInput(String(parsed));
    await updateUserProfileFields(profile.uid, { dailyWaterTargetMl: parsed });
  };

  const chartData = useMemo(() => {
    const map = new Map(allLogs.map((l) => [l.date, l]));
    const count = reportRange === 'weekly' ? 7 : 30;
    return Array.from({ length: count }, (_, idx) => {
      const d = getDateOffsetStr(idx - (count - 1));
      const log = map.get(d);
      return {
        label: reportRange === 'monthly' ? d.slice(8) : d.slice(5),
        waterMl: log?.waterMl || 0,
        otherMl: log?.otherBeveragesMl || 0,
      };
    });
  }, [allLogs, reportRange]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Bottle & Summary */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col items-center text-center space-y-5">
          <div>
            <p className="text-xs font-medium text-sky-600 dark:text-sky-400">
              Daily Hydration Progress
            </p>
            <h2 className="text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {todayLog.waterMl.toLocaleString()} ml / {profile.dailyWaterTargetMl.toLocaleString()} ml consumed today.
            </h2>
            {todayLog.otherBeveragesMl > 0 && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                Other beverages logged separately: {todayLog.otherBeveragesMl.toLocaleString()} ml
              </p>
            )}
          </div>

          <WaterBottleVisual currentMl={todayLog.waterMl} targetMl={profile.dailyWaterTargetMl} />

          <div className="w-full space-y-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Quick Add Water
            </p>
            <div className="grid grid-cols-4 gap-2">
              {QUICK_AMOUNTS.map((ml) => (
                <button
                  key={ml}
                  type="button"
                  disabled={saving}
                  onClick={() => handleLogFluid(ml, 'water')}
                  className="py-2 rounded-lg bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/50 border border-sky-200 dark:border-sky-800 text-xs font-semibold tabular-nums text-sky-800 dark:text-sky-200 transition-colors"
                >
                  +{ml} ml
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleUpdateTarget} className="w-full pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2 text-left">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Configurable Daily Water Target (ml)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={500}
                max={6000}
                step={100}
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold whitespace-nowrap"
              >
                Save Target
              </button>
            </div>
          </form>
        </div>

        {/* Custom Entry + Report Chart */}
        <div className="lg:col-span-7 space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleLogFluid(Number(customMl) || 250, beverageType, note);
              setNote('');
            }}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Droplets className="w-4 h-4 text-sky-500" />
              <span>Custom Beverage &amp; Water Entry</span>
            </h3>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Beverage Type
                </label>
                <select
                  value={beverageType}
                  onChange={(e) => setBeverageType(e.target.value as BeverageType)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  <option value="water">Plain Water</option>
                  <option value="tea">Herbal / Green Tea</option>
                  <option value="electrolytes">Electrolytes</option>
                  <option value="juice">Juice / Smoothie</option>
                  <option value="other">Other Beverage</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Quantity (ml)
                </label>
                <input
                  type="number"
                  min={10}
                  max={5000}
                  value={customMl}
                  onChange={(e) => setCustomMl(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Morning glass"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors"
            >
              Log Intake
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Hydration Reports
              </h3>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                {(['weekly', 'monthly'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReportRange(r)}
                    className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors ${
                      reportRange === r
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="waterMl" name="Water (ml)" fill="#0EA5E9" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="otherMl" name="Other (ml)" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Today's History */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Today’s Water &amp; Beverage History
        </h3>
        {todayEntries.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No beverages logged yet today. Use a quick-add button above to record your first glass.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {todayEntries.map((entry) => (
              <div key={entry.id} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                <div className="flex items-center gap-3">
                  <span className="font-mono tabular-nums font-semibold text-sky-600 dark:text-sky-400">
                    {entry.amountMl} ml
                  </span>
                  <span className="capitalize text-slate-800 dark:text-slate-200">
                    {entry.beverageType}
                  </span>
                  {entry.note && (
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      · {entry.note}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {new Date(entry.loggedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveEntry(entry)}
                    aria-label="Delete hydration log"
                    className="text-slate-400 hover:text-rose-500 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
