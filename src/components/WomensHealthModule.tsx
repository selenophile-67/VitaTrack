import React, { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Lock, ShieldAlert, Trash2 } from 'lucide-react';
import {
  computeCyclePredictions,
  getCycleDayPhaseForCalendar,
  getTodayDateStr,
} from '../lib/personalization';
import {
  addMenstrualCycle,
  deleteAllReproductiveData,
  deleteMenstrualCycle,
  updateUserProfileFields,
} from '../lib/firestoreService';
import type {
  FlowIntensity,
  MenstrualCycleRecord,
  OvulationTestResult,
  UserProfile,
} from '../types/wellness';

interface WomensHealthModuleProps {
  profile: UserProfile;
  cycles: MenstrualCycleRecord[];
}

const SYMPTOM_OPTIONS = [
  'Cramps',
  'Fatigue',
  'Bloating',
  'Headache',
  'Backache',
  'Tender breasts',
  'Mood shifts',
  'Clear focus',
];

export const WomensHealthModule: React.FC<WomensHealthModuleProps> = ({
  profile,
  cycles,
}) => {
  const [monthCursor, setMonthCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const [startDate, setStartDate] = useState(getTodayDateStr());
  const [endDate, setEndDate] = useState('');
  const [cycleLengthDays, setCycleLengthDays] = useState('28');
  const [periodDurationDays, setPeriodDurationDays] = useState('5');
  const [flowIntensity, setFlowIntensity] = useState<FlowIntensity>('medium');
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [mood, setMood] = useState('Calm');
  const [crampLevel, setCrampLevel] = useState('2');
  const [energyLevel, setEnergyLevel] = useState('3');
  const [cervicalMucus, setCervicalMucus] = useState('');
  const [basalBodyTempC, setBasalBodyTempC] = useState('');
  const [ovulationTestResult, setOvulationTestResult] = useState<OvulationTestResult>('none');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmWipe, setConfirmWipe] = useState(false);

  const predictions = useMemo(() => computeCyclePredictions(cycles), [cycles]);

  const irregularityNotice = useMemo(() => {
    if (cycles.length < 2) return null;
    const lengths = cycles.map((c) => c.cycleLengthDays);
    const min = Math.min(...lengths);
    const max = Math.max(...lengths);
    if (max - min >= 8 || min < 21 || max > 35) {
      return `Your logged cycle lengths span ${min} to ${max} days. Variation can happen naturally from stress, travel, or sleep changes; consider discussing persistent irregularities with a clinician.`;
    }
    return null;
  }, [cycles]);

  const calendarDays = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: { day: number | null; dateStr: string | null }[] = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ day: null, dateStr: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, dateStr });
    }
    return cells;
  }, [monthCursor]);

  const toggleSymptom = (s: string) => {
    setSymptoms((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const handleEnableModule = async () => {
    await updateUserProfileFields(profile.uid, {
      reproductiveHealthEnabled: true,
      reproductiveHealthConsentAt: new Date().toISOString(),
    });
  };

  const handleSaveCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addMenstrualCycle(profile.uid, {
        startDate,
        endDate: endDate.trim() || undefined,
        cycleLengthDays: Number(cycleLengthDays) || 28,
        periodDurationDays: Number(periodDurationDays) || 5,
        flowIntensity,
        symptoms,
        mood,
        crampLevel: Number(crampLevel) || 0,
        energyLevel: Number(energyLevel) || 3,
        cervicalMucus: cervicalMucus.trim() || undefined,
        basalBodyTempC: basalBodyTempC.trim() ? Number(basalBodyTempC) : undefined,
        ovulationTestResult,
        notes: notes.trim() || undefined,
      });
      setNotes('');
      setSymptoms([]);
    } finally {
      setSaving(false);
    }
  };

  const handleWipeData = async () => {
    await deleteAllReproductiveData(profile.uid);
    setConfirmWipe(false);
  };

  if (!profile.reproductiveHealthEnabled) {
    return (
      <div className="max-w-2xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 space-y-5">
        <div className="flex items-center gap-3">
          <Lock className="w-5 h-5 text-violet-600" />
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Women’s Health &amp; Cycle Tracking (Opt-In)
          </h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          This private module lets you track menstrual dates, symptoms, energy, and estimated cycle phases. Your records are strictly isolated to your authenticated account, never shared, and can be disabled or permanently deleted at any time.
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Important: Ovulation and fertile-window dates are statistical estimates, never a contraceptive method, and never a diagnostic tool.
        </p>
        <button
          type="button"
          onClick={handleEnableModule}
          className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
        >
          Enable Women’s Health Tracker
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Privacy & Non-Diagnostic Notice */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300">
          <ShieldAlert className="w-4 h-4 text-violet-600 dark:text-violet-400 mt-0.5 shrink-0" />
          <p>
            Cycle and ovulation windows are estimates only—not a reliable contraceptive method and not a medical diagnosis. Your reproductive health records are private to your account.
          </p>
        </div>

        {!confirmWipe ? (
          <button
            type="button"
            onClick={() => setConfirmWipe(true)}
            className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline whitespace-nowrap shrink-0"
          >
            Disable &amp; Delete Data
          </button>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleWipeData}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
            >
              Confirm Delete All
            </button>
            <button
              type="button"
              onClick={() => setConfirmWipe(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* Phase Overview & Predictions */}
      {predictions && predictions.currentPhase && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className={`lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-3 ${predictions.currentPhase.colorClass}`}>
            <p className="text-xs font-medium">
              Cycle Day {predictions.currentPhase.cycleDay} · Current Phase Estimate
            </p>
            <h2 className="text-2xl font-semibold">
              {predictions.currentPhase.phaseName}
            </h2>
            <p className="text-xs leading-relaxed opacity-90">
              {predictions.currentPhase.summary}
            </p>
            <div className="pt-2 border-t border-current/15 text-xs">
              <strong>Wellness suggestion:</strong> {predictions.currentPhase.wellnessTip}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 grid sm:grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Next Period Estimate</p>
              <p className="text-lg font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {predictions.nextPeriodStart}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Avg cycle {predictions.averageCycleLength}d · Period {predictions.averagePeriodDuration}d
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Estimated Ovulation</p>
              <p className="text-lg font-mono font-semibold tabular-nums text-sky-600 dark:text-sky-400 mt-1">
                {predictions.estimatedOvulationDate}
              </p>
              <p className="text-xs text-slate-500 mt-1">Statistical estimate only</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Est. Fertile Window</p>
              <p className="text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {predictions.fertileWindowStart} to {predictions.fertileWindowEnd}
              </p>
              <p className="text-xs text-slate-500 mt-1">Not for contraception</p>
            </div>

            {irregularityNotice && (
              <div className="sm:col-span-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-amber-700 dark:text-amber-300">
                {irregularityNotice}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Calendar + Cycle Log Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Phase Calendar */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-rose-500" />
              <span>
                {monthCursor.toLocaleString('default', { month: 'long', year: 'numeric' })}
              </span>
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

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-500">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((cell, idx) => {
              if (!cell.day || !cell.dateStr) {
                return <div key={idx} className="h-10" />;
              }
              const phase = getCycleDayPhaseForCalendar(cell.dateStr, cycles, predictions);
              const phaseStyle =
                phase === 'menstrual'
                  ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200 border-rose-300 dark:border-rose-800'
                  : phase === 'follicular'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
                  : phase === 'ovulation'
                  ? 'bg-sky-100 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 border-sky-300 dark:border-sky-800'
                  : phase === 'luteal'
                  ? 'bg-violet-50 dark:bg-violet-950/40 text-violet-900 dark:text-violet-200 border-violet-200 dark:border-violet-800'
                  : 'bg-slate-50 dark:bg-slate-950/50 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800';

              const isToday = cell.dateStr === getTodayDateStr();
              return (
                <div
                  key={cell.dateStr}
                  className={`h-10 rounded-lg border flex items-center justify-center text-xs font-mono tabular-nums ${phaseStyle} ${
                    isToday ? 'ring-2 ring-slate-900 dark:ring-white font-semibold' : ''
                  }`}
                >
                  {cell.day}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-rose-400" /> Menstrual
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-400" /> Follicular
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-sky-400" /> Ovulation Window
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-violet-400" /> Luteal
            </span>
          </div>
        </div>

        {/* Log Cycle Form */}
        <form
          onSubmit={handleSaveCycle}
          className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Record Menstrual Cycle &amp; Daily Observations
          </h3>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Period Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Period End Date (Optional)
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Cycle Length (days)
              </label>
              <input
                type="number"
                min={15}
                max={60}
                value={cycleLengthDays}
                onChange={(e) => setCycleLengthDays(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Period Duration (days)
              </label>
              <input
                type="number"
                min={1}
                max={15}
                value={periodDurationDays}
                onChange={(e) => setPeriodDurationDays(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Flow Intensity
              </label>
              <select
                value={flowIntensity}
                onChange={(e) => setFlowIntensity(e.target.value as FlowIntensity)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="light">Light</option>
                <option value="medium">Medium</option>
                <option value="heavy">Heavy</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Mood
              </label>
              <select
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="Calm">Calm</option>
                <option value="Energetic">Energetic</option>
                <option value="Tired">Tired</option>
                <option value="Sensitive">Sensitive</option>
                <option value="Focused">Focused</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Cramps (0–10) · Energy (1–5)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={crampLevel}
                  onChange={(e) => setCrampLevel(e.target.value)}
                  className="w-1/2 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                />
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={energyLevel}
                  onChange={(e) => setEnergyLevel(e.target.value)}
                  className="w-1/2 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Ovulation Test (Opt.)
              </label>
              <select
                value={ovulationTestResult}
                onChange={(e) => setOvulationTestResult(e.target.value as OvulationTestResult)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="none">Not taken</option>
                <option value="negative">Negative</option>
                <option value="positive">Positive (LH surge)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Cervical Mucus (Opt.)
              </label>
              <input
                type="text"
                value={cervicalMucus}
                onChange={(e) => setCervicalMucus(e.target.value)}
                placeholder="Dry / Sticky / Clear"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Basal Temp °C (Opt.)
              </label>
              <input
                type="number"
                step="0.05"
                min={34}
                max={41}
                value={basalBodyTempC}
                onChange={(e) => setBasalBodyTempC(e.target.value)}
                placeholder="36.6"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Symptoms
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SYMPTOM_OPTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSymptom(s)}
                  className={`px-2.5 py-1 rounded-lg text-xs border transition-colors ${
                    symptoms.includes(s)
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional private notes"
            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
          >
            {saving ? 'Saving...' : 'Save Cycle Record'}
          </button>
        </form>
      </div>

      {/* Historical Cycles */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Historical Cycle Records
        </h3>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {cycles.map((c) => (
            <div key={c.id} className="py-3 flex items-center justify-between gap-4 text-xs">
              <div className="space-y-0.5">
                <p className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  Started {c.startDate} {c.endDate ? `to ${c.endDate}` : ''} · {c.cycleLengthDays}d cycle · {c.periodDurationDays}d period
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  Flow: {c.flowIntensity} · Mood: {c.mood} · Cramps {c.crampLevel}/10 · Energy {c.energyLevel}/5
                  {c.symptoms.length > 0 ? ` · ${c.symptoms.join(', ')}` : ''}
                </p>
              </div>
              {c.id && (
                <button
                  type="button"
                  onClick={() => deleteMenstrualCycle(profile.uid, c.id!)}
                  aria-label="Delete cycle record"
                  className="text-slate-400 hover:text-rose-500 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
          {cycles.length === 0 && (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
              No cycle logs recorded yet. Add your most recent period start date to see phase predictions on the calendar.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
