import React, { useMemo, useState } from 'react';
import { AlertTriangle, HeartPulse, Info, Scale, Trash2 } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getTodayDateStr, interpretBmi } from '../lib/personalization';
import { addHealthMetric, deleteHealthMetric, updateUserProfileFields } from '../lib/firestoreService';
import type { HealthMetric, MeasurementSource, UserProfile } from '../types/wellness';

interface HealthMetricsModuleProps {
  profile: UserProfile;
  metrics: HealthMetric[];
}

export const HealthMetricsModule: React.FC<HealthMetricsModuleProps> = ({
  profile,
  metrics,
}) => {
  const [tab, setTab] = useState<'weight' | 'vitals'>('weight');

  // Weight & Measurements state
  const [weightKg, setWeightKg] = useState(String(profile.currentWeightKg));
  const [targetWeightKg, setTargetWeightKg] = useState(
    profile.targetWeightKg ? String(profile.targetWeightKg) : ''
  );
  const [heightCm, setHeightCm] = useState(String(profile.heightCm));
  const [waistCm, setWaistCm] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [hipsCm, setHipsCm] = useState('');
  const [armsCm, setArmsCm] = useState('');
  const [thighsCm, setThighsCm] = useState('');
  const [weightRange, setWeightRange] = useState<'weekly' | 'monthly' | 'yearly'>('monthly');

  // Vitals state
  const [heartRateBpm, setHeartRateBpm] = useState('');
  const [restingHrBpm, setRestingHrBpm] = useState('');
  const [exerciseHrBpm, setExerciseHrBpm] = useState('');
  const [pulseRateBpm, setPulseRateBpm] = useState('');
  const [spo2Percent, setSpo2Percent] = useState('');
  const [measurementSource, setMeasurementSource] = useState<MeasurementSource>('manual');
  const [notes, setNotes] = useState('');
  const [highHrAlert, setHighHrAlert] = useState('110');
  const [lowSpo2Alert, setLowSpo2Alert] = useState('94');
  const [saving, setSaving] = useState(false);

  const bmiInfo = useMemo(
    () => interpretBmi(profile.currentWeightKg, profile.heightCm, profile.age),
    [profile.currentWeightKg, profile.heightCm, profile.age]
  );

  const weightHistory = useMemo(
    () =>
      metrics
        .filter((m) => typeof m.weightKg === 'number')
        .sort((a, b) => a.date.localeCompare(b.date)),
    [metrics]
  );

  const filteredWeightChart = useMemo(() => {
    const days = weightRange === 'weekly' ? 7 : weightRange === 'monthly' ? 30 : 365;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    const cutoffStr = cutoff.toISOString().slice(0, 10);
    return weightHistory
      .filter((m) => m.date >= cutoffStr)
      .map((m) => ({
        date: m.date.slice(5),
        weightKg: m.weightKg,
      }));
  }, [weightHistory, weightRange]);

  const vitalsHistory = useMemo(
    () =>
      metrics
        .filter(
          (m) =>
            typeof m.heartRateBpm === 'number' ||
            typeof m.restingHrBpm === 'number' ||
            typeof m.pulseRateBpm === 'number' ||
            typeof m.spo2Percent === 'number'
        )
        .sort((a, b) => a.date.localeCompare(b.date)),
    [metrics]
  );

  const latestVitals = vitalsHistory[vitalsHistory.length - 1];
  const hasConcerningVital = Boolean(
    latestVitals &&
      ((latestVitals.restingHrBpm && latestVitals.restingHrBpm > Number(highHrAlert)) ||
        (latestVitals.spo2Percent && latestVitals.spo2Percent < Number(lowSpo2Alert)))
  );

  const handleSaveWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const w = Number(weightKg);
    const h = Number(heightCm);
    if (!w || w < 15 || w > 400) return;

    setSaving(true);
    try {
      await addHealthMetric(profile.uid, {
        date: getTodayDateStr(),
        weightKg: w,
        waistCm: waistCm ? Number(waistCm) : undefined,
        chestCm: chestCm ? Number(chestCm) : undefined,
        hipsCm: hipsCm ? Number(hipsCm) : undefined,
        armsCm: armsCm ? Number(armsCm) : undefined,
        thighsCm: thighsCm ? Number(thighsCm) : undefined,
        measurementSource: 'manual',
      });

      const profileUpdate: Partial<UserProfile> = {
        currentWeightKg: w,
      };
      if (h >= 50 && h <= 260) profileUpdate.heightCm = h;
      if (targetWeightKg.trim()) {
        const tw = Number(targetWeightKg);
        if (tw >= 15 && tw <= 400) profileUpdate.targetWeightKg = tw;
      }
      await updateUserProfileFields(profile.uid, profileUpdate);
      setWaistCm('');
      setChestCm('');
      setHipsCm('');
      setArmsCm('');
      setThighsCm('');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!heartRateBpm && !restingHrBpm && !exerciseHrBpm && !pulseRateBpm && !spo2Percent) return;
    setSaving(true);
    try {
      await addHealthMetric(profile.uid, {
        date: getTodayDateStr(),
        heartRateBpm: heartRateBpm ? Number(heartRateBpm) : undefined,
        restingHrBpm: restingHrBpm ? Number(restingHrBpm) : undefined,
        exerciseHrBpm: exerciseHrBpm ? Number(exerciseHrBpm) : undefined,
        pulseRateBpm: pulseRateBpm ? Number(pulseRateBpm) : undefined,
        spo2Percent: spo2Percent ? Number(spo2Percent) : undefined,
        measurementSource,
        notes: notes.trim() || undefined,
      });
      setHeartRateBpm('');
      setRestingHrBpm('');
      setExerciseHrBpm('');
      setPulseRateBpm('');
      setSpo2Percent('');
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 w-fit">
        <button
          type="button"
          onClick={() => setTab('weight')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            tab === 'weight'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Weight &amp; Body Measurements
        </button>
        <button
          type="button"
          onClick={() => setTab('vitals')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            tab === 'vitals'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Heart Rate, Pulse &amp; SpO2
        </button>
      </div>

      {tab === 'weight' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveWeight}
              className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
            >
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Scale className="w-4 h-4 text-emerald-600" />
                <span>Log Weight &amp; Measurements</span>
              </h2>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={15}
                    max={400}
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Target (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={15}
                    max={400}
                    value={targetWeightKg}
                    onChange={(e) => setTargetWeightKg(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={260}
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                  Optional Body Measurements (cm)
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {[
                    { label: 'Waist', val: waistCm, set: setWaistCm },
                    { label: 'Chest', val: chestCm, set: setChestCm },
                    { label: 'Hips', val: hipsCm, set: setHipsCm },
                    { label: 'Arms', val: armsCm, set: setArmsCm },
                    { label: 'Thighs', val: thighsCm, set: setThighsCm },
                  ].map((f) => (
                    <div key={f.label}>
                      <label className="block text-[11px] text-slate-500 mb-1">{f.label}</label>
                      <input
                        type="number"
                        step="0.5"
                        value={f.val}
                        onChange={(e) => f.set(e.target.value)}
                        placeholder="—"
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs tabular-nums"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
              >
                {saving ? 'Saving...' : 'Save Weight Entry'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      BMI Reference · Age {profile.age}
                    </p>
                    <h3 className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {bmiInfo.bmi} <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">· {bmiInfo.category}</span>
                    </h3>
                  </div>
                  {weightHistory.length >= 2 && (
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      {weightHistory.length} check-ins recorded — keep building steady habits!
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {bmiInfo.guidance}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Weight Trend
                  </h3>
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                    {(['weekly', 'monthly', 'yearly'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setWeightRange(r)}
                        className={`px-3 py-1 rounded-md text-xs font-medium capitalize ${
                          weightRange === r
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
                {filteredWeightChart.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
                    Log your weight above to visualize trends over time.
                  </p>
                ) : (
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={filteredWeightChart} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip />
                        <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#10B981" strokeWidth={2.5} dot={{ r: 3 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Hardware Accuracy & Emergency Notice */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-4 flex items-start gap-3">
            <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 mt-0.5 shrink-0" />
            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                Hardware Transparency &amp; Safety Guidance
              </p>
              <p>
                Standard smartphone cameras or browsers cannot reliably measure clinical heart rate or blood oxygen (SpO2) without compatible smartwatch or pulse-oximeter hardware. Always label whether a reading is from a smartwatch, manual measurement, or estimate. VitaTrack does not diagnose medical conditions. If you experience chest pain, severe shortness of breath, dizziness, or fainting, seek urgent medical care or call local emergency services immediately.
              </p>
            </div>
          </div>

          {hasConcerningVital && (
            <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-4 flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 mt-0.5 shrink-0" />
              <div className="text-xs text-rose-900 dark:text-rose-200 space-y-1">
                <p className="font-semibold">Alert Threshold Triggered</p>
                <p>
                  Your latest reading crossed your configured alert threshold (Resting HR &gt; {highHrAlert} bpm or SpO2 &lt; {lowSpo2Alert}%). Rest calmly for 5 minutes, ensure your sensor is fitted cleanly on warm fingers/wrist, and repeat the measurement. Contact a healthcare professional if unusual readings persist or if you feel unwell.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveVitals}
              className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
            >
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <HeartPulse className="w-4 h-4 text-rose-500" />
                <span>Record Heart Rate, Pulse &amp; SpO2</span>
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Measurement Source
                </label>
                <select
                  value={measurementSource}
                  onChange={(e) => setMeasurementSource(e.target.value as MeasurementSource)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  <option value="manual">Manual measurement (e.g., radial pulse / cuff)</option>
                  <option value="smartwatch">Compatible Smartwatch / Pulse Oximeter</option>
                  <option value="estimated">Estimated value</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Heart Rate (BPM)
                  </label>
                  <input
                    type="number"
                    min={25}
                    max={250}
                    value={heartRateBpm}
                    onChange={(e) => setHeartRateBpm(e.target.value)}
                    placeholder="72"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Resting HR (BPM)
                  </label>
                  <input
                    type="number"
                    min={25}
                    max={180}
                    value={restingHrBpm}
                    onChange={(e) => setRestingHrBpm(e.target.value)}
                    placeholder="64"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Exercise HR (BPM)
                  </label>
                  <input
                    type="number"
                    min={40}
                    max={250}
                    value={exerciseHrBpm}
                    onChange={(e) => setExerciseHrBpm(e.target.value)}
                    placeholder="132"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Pulse Rate (BPM)
                  </label>
                  <input
                    type="number"
                    min={25}
                    max={250}
                    value={pulseRateBpm}
                    onChange={(e) => setPulseRateBpm(e.target.value)}
                    placeholder="70"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Blood Oxygen SpO2 (%)
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={100}
                    value={spo2Percent}
                    onChange={(e) => setSpo2Percent(e.target.value)}
                    placeholder="98"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                  />
                </div>
              </div>

              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Context notes (e.g., after morning walk)"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
              >
                {saving ? 'Saving...' : 'Save Vitals Reading'}
              </button>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Alert Resting HR &gt;</label>
                  <input
                    type="number"
                    value={highHrAlert}
                    onChange={(e) => setHighHrAlert(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Alert SpO2 &lt; (%)</label>
                  <input
                    type="number"
                    value={lowSpo2Alert}
                    onChange={(e) => setLowSpo2Alert(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs tabular-nums"
                  />
                </div>
              </div>
            </form>

            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Vitals History Chart
                </h3>
                {vitalsHistory.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
                    Record heart rate or SpO2 readings to view trends over time.
                  </p>
                ) : (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={vitalsHistory.map((v) => ({
                          date: v.date.slice(5),
                          hr: v.heartRateBpm || v.restingHrBpm,
                          spo2: v.spo2Percent,
                        }))}
                        margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip />
                        <Line type="monotone" dataKey="hr" name="Heart Rate (bpm)" stroke="#E11D48" strokeWidth={2} />
                        <Line type="monotone" dataKey="spo2" name="SpO2 (%)" stroke="#0EA5E9" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Recent Records
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {metrics.slice(0, 8).map((m) => (
                    <div key={m.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2 font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                          <span>{m.date}</span>
                          {typeof m.weightKg === 'number' && <span>· {m.weightKg} kg</span>}
                          {typeof m.heartRateBpm === 'number' && <span>· HR {m.heartRateBpm} bpm</span>}
                          {typeof m.restingHrBpm === 'number' && <span>· Rest {m.restingHrBpm} bpm</span>}
                          {typeof m.spo2Percent === 'number' && <span>· SpO2 {m.spo2Percent}%</span>}
                        </div>
                        <p className="text-slate-500 dark:text-slate-400 capitalize">
                          Source: {m.measurementSource} {m.notes ? `· ${m.notes}` : ''}
                        </p>
                      </div>
                      {m.id && (
                        <button
                          type="button"
                          onClick={() => deleteHealthMetric(profile.uid, m.id!)}
                          aria-label="Delete health record"
                          className="text-slate-400 hover:text-rose-500 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                  {metrics.length === 0 && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                      No health metrics logged yet.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
