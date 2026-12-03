import React, { useMemo, useState } from 'react';
import { Moon, Star, Trash2, Upload } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getDateOffsetStr, getTodayDateStr } from '../lib/personalization';
import { addSleepLog, deleteSleepLog, updateUserProfileFields } from '../lib/firestoreService';
import type { SleepLog, UserProfile } from '../types/wellness';

interface SleepTrackerProps {
  profile: UserProfile;
  sleepLogs: SleepLog[];
}

export const SleepTracker: React.FC<SleepTrackerProps> = ({ profile, sleepLogs }) => {
  const [date, setDate] = useState(getTodayDateStr());
  const [bedtime, setBedtime] = useState('22:45');
  const [wakeTime, setWakeTime] = useState('06:30');
  const [totalHours, setTotalHours] = useState('7.5');
  const [deepSleepHours, setDeepSleepHours] = useState('2.1');
  const [lightSleepHours, setLightSleepHours] = useState('5.4');
  const [qualityRating, setQualityRating] = useState(4);
  const [source, setSource] = useState<'manual' | 'wearable'>('manual');
  const [notes, setNotes] = useState('');
  const [sleepGoalInput, setSleepGoalInput] = useState(String(profile.dailySleepTargetHours || 8));
  const [saving, setSaving] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const sleepTarget = profile.dailySleepTargetHours || 8;

  const weeklyChart = useMemo(() => {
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

  const avgDuration = useMemo(() => {
    if (!sleepLogs.length) return 0;
    const recent = sleepLogs.slice(0, 7);
    return Number((recent.reduce((s, l) => s + l.totalHours, 0) / recent.length).toFixed(1));
  }, [sleepLogs]);

  const consistencyScore = useMemo(() => {
    if (sleepLogs.length < 2) return sleepLogs.length ? 100 : 0;
    const recent = sleepLogs.slice(0, 7);
    const bedMins = recent.map((l) => {
      const [h, m] = l.bedtime.split(':').map(Number);
      const val = (h || 0) * 60 + (m || 0);
      return val < 720 ? val + 1440 : val;
    });
    const avg = bedMins.reduce((a, b) => a + b, 0) / bedMins.length;
    const variance =
      bedMins.reduce((s, v) => s + Math.abs(v - avg), 0) / bedMins.length;
    return Math.max(20, Math.min(100, Math.round(100 - variance * 0.6)));
  }, [sleepLogs]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const total = Number(totalHours) || 7.5;
    const deep = Math.min(total, Number(deepSleepHours) || Number((total * 0.28).toFixed(1)));
    const light = Math.max(0, Number((total - deep).toFixed(1)));
    setSaving(true);
    try {
      await addSleepLog(profile.uid, {
        date,
        bedtime,
        wakeTime,
        totalHours: total,
        deepSleepHours: deep,
        lightSleepHours: light,
        qualityRating,
        source,
        notes: notes.trim() || undefined,
      });
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  const handleWearableJsonImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const entries = Array.isArray(parsed) ? parsed.slice(0, 7) : [parsed];
      let imported = 0;
      for (const item of entries) {
        if (item && typeof item.totalHours === 'number' && typeof item.date === 'string') {
          await addSleepLog(profile.uid, {
            date: item.date.slice(0, 10),
            bedtime: typeof item.bedtime === 'string' ? item.bedtime.slice(0, 5) : '23:00',
            wakeTime: typeof item.wakeTime === 'string' ? item.wakeTime.slice(0, 5) : '07:00',
            totalHours: item.totalHours,
            deepSleepHours: typeof item.deepSleepHours === 'number' ? item.deepSleepHours : Number((item.totalHours * 0.28).toFixed(1)),
            lightSleepHours: typeof item.lightSleepHours === 'number' ? item.lightSleepHours : Number((item.totalHours * 0.72).toFixed(1)),
            qualityRating: typeof item.qualityRating === 'number' ? item.qualityRating : 4,
            source: 'wearable',
            notes: 'Imported wearable export',
          });
          imported++;
        }
      }
      setImportNotice(
        imported > 0
          ? `Imported ${imported} sleep record(s) from wearable export.`
          : 'No valid sleep records found. Expected JSON fields: date, totalHours.'
      );
    } catch {
      setImportNotice('Could not parse wearable JSON file.');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Latest Sleep Duration</p>
          <p className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {sleepLogs[0] ? `${sleepLogs[0].totalHours} hrs` : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1">Target: {sleepTarget} hrs/night</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">7-Day Average</p>
          <p className="text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {avgDuration ? `${avgDuration} hrs` : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1">{sleepLogs.length} nights recorded</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Bedtime Consistency</p>
          <p className="text-2xl font-semibold tabular-nums text-sky-600 dark:text-sky-400 mt-1">
            {consistencyScore}%
          </p>
          <p className="text-xs text-slate-500 mt-1">Based on logged bedtimes</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Log Sleep Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Moon className="w-4 h-4 text-violet-500" />
              <span>Log Sleep &amp; Quality</span>
            </h2>
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
              <Upload className="w-3.5 h-3.5" />
              <span>Import Wearable JSON</span>
              <input type="file" accept=".json" onChange={handleWearableJsonImport} className="hidden" />
            </label>
          </div>

          {importNotice && (
            <p className="text-xs text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/30 p-2.5 rounded-lg border border-sky-200 dark:border-sky-800">
              {importNotice}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Date (Wake Morning)
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Data Source
              </label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as 'manual' | 'wearable')}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="manual">Manual Log</option>
                <option value="wearable">Wearable Export</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Bedtime
              </label>
              <input
                type="time"
                value={bedtime}
                onChange={(e) => setBedtime(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Wake Time
              </label>
              <input
                type="time"
                value={wakeTime}
                onChange={(e) => setWakeTime(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Total (hrs)
              </label>
              <input
                type="number"
                step="0.1"
                min={0.5}
                max={24}
                value={totalHours}
                onChange={(e) => {
                  const val = Number(e.target.value) || 0;
                  setTotalHours(e.target.value);
                  const d = Number((val * 0.28).toFixed(1));
                  setDeepSleepHours(String(d));
                  setLightSleepHours(String(Math.max(0, Number((val - d).toFixed(1)))));
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Deep (hrs)
              </label>
              <input
                type="number"
                step="0.1"
                min={0}
                max={24}
                value={deepSleepHours}
                onChange={(e) => setDeepSleepHours(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Light (hrs)
              </label>
              <input
                type="number"
                step="0.1"
                min={0}
                max={24}
                value={lightSleepHours}
                onChange={(e) => setLightSleepHours(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Restfulness Quality (1–5)
            </p>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((rating) => (
                <button
                  key={rating}
                  type="button"
                  onClick={() => setQualityRating(rating)}
                  className={`flex-1 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1 ${
                    qualityRating === rating
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Star className="w-3 h-3" />
                  <span>{rating}</span>
                </button>
              ))}
            </div>
          </div>

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes (e.g., felt rested, evening screen-free)"
            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
          >
            {saving ? 'Saving...' : 'Save Sleep Log'}
          </button>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <input
              type="number"
              step="0.5"
              min={4}
              max={14}
              value={sleepGoalInput}
              onChange={(e) => setSleepGoalInput(e.target.value)}
              className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs tabular-nums"
            />
            <button
              type="button"
              onClick={() =>
                updateUserProfileFields(profile.uid, {
                  dailySleepTargetHours: Math.max(4, Math.min(14, Number(sleepGoalInput) || 8)),
                })
              }
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
            >
              Update Sleep Goal (hrs)
            </button>
          </div>
        </form>

        {/* Weekly Sleep Stages Chart & History */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Weekly Sleep Stages (Deep vs Light)
              </h3>
              <span className="text-xs text-slate-500">Goal: {sleepTarget}h</span>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyChart} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="deep" stackId="a" name="Deep Sleep (hrs)" fill="#0EA5E9" />
                  <Bar dataKey="light" stackId="a" name="Light Sleep (hrs)" fill="#6EE7B7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Recent Sleep Logs
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {sleepLogs.slice(0, 8).map((log) => (
                <div key={log.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {log.date} · {log.totalHours} hrs ({log.bedtime} – {log.wakeTime})
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      Deep {log.deepSleepHours}h · Light {log.lightSleepHours}h · Quality {log.qualityRating}/5 · {log.source}
                    </p>
                  </div>
                  {log.id && (
                    <button
                      type="button"
                      onClick={() => deleteSleepLog(profile.uid, log.id!)}
                      aria-label="Delete sleep log"
                      className="text-slate-400 hover:text-rose-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {sleepLogs.length === 0 && (
                <p className="text-xs text-slate-500 py-2">No sleep logs recorded yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
