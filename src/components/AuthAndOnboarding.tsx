import React, { useMemo, useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { ShieldCheck, ArrowRight, ArrowLeft, Check } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import {
  COMMON_CONDITIONS,
  DIETARY_PREFERENCES,
  FITNESS_GOALS,
  calculateAge,
  getTodayDateStr,
  recommendInitialTargets,
} from '../lib/personalization';
import { createUserProfile } from '../lib/firestoreService';
import type {
  AccentTheme,
  ActivityLevel,
  FitnessLevel,
  PregnancyStatus,
  SexProfile,
} from '../types/wellness';

export const AuthScreen: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign-in could not be completed.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
      <div className="max-w-4xl w-full grid lg:grid-cols-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-between space-y-8">
          <div className="space-y-4">
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              VitaTrack Wellness Ecosystem
            </span>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 leading-tight [text-wrap:balance]">
              Track your health. Build healthy habits. Celebrate every step.
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
              An all-in-one personal companion adapting daily movement, hydration, yoga routines, health metrics, and optional reproductive health tracking to your age, ability, and goals.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Adaptive Personalization
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Tailored plans for youth, adults, seniors, and prenatal or postpartum safety.
              </p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Private by Design
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Strict owner-only database rules, explicit opt-in controls, and full data export.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {error && (
              <div className="p-3 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              <span>{loading ? 'Connecting account...' : 'Continue with Google'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Verified Google authentication secures your personal wellness records.</span>
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-slate-100 dark:bg-slate-800">
          <img
            src="/src/assets/images/yoga_beginner_mountain_1796303598003.jpg"
            alt="Calm morning wellness practice"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent flex items-end p-6">
            <p className="text-xs text-slate-100 leading-relaxed">
              Daily steps · Hydration · Guided yoga · Heart &amp; SpO2 logs · Weekly &amp; monthly PDF reports
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

interface OnboardingWizardProps {
  user: User;
  onComplete: () => void;
}

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({ user, onComplete }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState(user.displayName || '');
  const [dob, setDob] = useState('1996-06-15');
  const [sexProfile, setSexProfile] = useState<SexProfile>('female');
  const [genderIdentity, setGenderIdentity] = useState('');
  const [parentalConsentConfirmed, setParentalConsentConfirmed] = useState(false);
  const [pregnancyStatus, setPregnancyStatus] = useState<PregnancyStatus>('none');
  const [reproductiveHealthEnabled, setReproductiveHealthEnabled] = useState(false);

  const [heightCm, setHeightCm] = useState(168);
  const [currentWeightKg, setCurrentWeightKg] = useState(65);
  const [targetWeightKg, setTargetWeightKg] = useState<string>('');
  const [fitnessLevel, setFitnessLevel] = useState<FitnessLevel>('Beginner');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('Lightly Active');
  const [healthConditions, setHealthConditions] = useState<string[]>([]);
  const [dietaryPreferences, setDietaryPreferences] = useState<string[]>(['Balanced / No restriction']);

  const [primaryGoal, setPrimaryGoal] = useState<string>('General wellness');
  const [accentTheme, setAccentTheme] = useState<AccentTheme>('emerald');
  const [customStepTarget, setCustomStepTarget] = useState<number | null>(null);
  const [customWaterTarget, setCustomWaterTarget] = useState<number | null>(null);

  const age = useMemo(() => calculateAge(dob), [dob]);
  const isMinor = age < 18;

  const recommended = useMemo(
    () =>
      recommendInitialTargets({
        age,
        weightKg: currentWeightKg,
        fitnessLevel,
        activityLevel,
        pregnancyStatus,
        hasJointLimitation: healthConditions.some((c) => c.toLowerCase().includes('joint') || c.toLowerCase().includes('knee')),
      }),
    [age, currentWeightKg, fitnessLevel, activityLevel, pregnancyStatus, healthConditions]
  );

  const dailyStepTarget = customStepTarget ?? recommended.dailyStepTarget;
  const dailyWaterTargetMl = customWaterTarget ?? recommended.dailyWaterTargetMl;

  const toggleSelection = (list: string[], setList: (next: string[]) => void, item: string) => {
    if (list.includes(item)) {
      setList(list.filter((i) => i !== item));
    } else {
      setList([...list, item]);
    }
  };

  const handleNext = () => {
    setError(null);
    if (step === 1) {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (!dob) {
        setError('Please enter your date of birth.');
        return;
      }
      if (isMinor && !parentalConsentConfirmed) {
        setError('Parental or guardian supervision consent is required for users under 18.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (heightCm < 50 || heightCm > 260 || currentWeightKg < 15 || currentWeightKg > 400) {
        setError('Please enter realistic height (50–260 cm) and weight (15–400 kg) values.');
        return;
      }
      setStep(3);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const today = getTodayDateStr();
      const parsedTarget = targetWeightKg.trim() ? Number(targetWeightKg) : undefined;
      await createUserProfile({
        uid: user.uid,
        fullName: fullName.trim(),
        email: user.email || `${user.uid}@vitatrack.local`,
        dob,
        age,
        sexProfile,
        genderIdentity: genderIdentity.trim() || undefined,
        parentalConsentConfirmed: isMinor ? parentalConsentConfirmed : true,
        pregnancyStatus,
        reproductiveHealthEnabled,
        reproductiveHealthConsentAt: reproductiveHealthEnabled ? new Date().toISOString() : undefined,
        heightCm,
        currentWeightKg,
        targetWeightKg: parsedTarget,
        fitnessLevel,
        activityLevel,
        healthConditions,
        dietaryPreferences,
        primaryGoal,
        dailyStepTarget,
        dailyWaterTargetMl,
        dailyYogaTargetMin: recommended.dailyYogaTargetMin,
        dailyActiveTargetMin: recommended.dailyActiveTargetMin,
        themeMode: 'light',
        accentTheme,
        loginStreak: 1,
        longestLoginStreak: 1,
        habitStreak: 0,
        longestHabitStreak: 0,
        lastLoginDate: today,
        totalActiveDays: 1,
        restDaysUsed: 0,
        streakProtectionEnabled: true,
        notificationPrefs: {
          morning: true,
          water: true,
          yoga: true,
          exercise: true,
          weight: false,
          period: reproductiveHealthEnabled,
          achievements: true,
          frequencyHours: 2,
          morningTime: '08:00',
        },
      });
      onComplete();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save your profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4 sm:px-6 flex items-center justify-center">
      <div className="max-w-2xl w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Step {step} of 3 · Profile Setup
            </p>
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              Personalize Your VitaTrack Companion
            </h1>
          </div>
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 whitespace-nowrap"
          >
            Sign out
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-colors ${
                idx <= step ? 'bg-emerald-600' : 'bg-slate-200 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>

        {error && (
          <div className="p-3 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rivera"
                    required
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={user.email || ''}
                    disabled
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/60 text-sm text-slate-500 dark:text-slate-400"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Date of Birth <span className="text-slate-500">· Age {age}</span>
                  </label>
                  <input
                    type="date"
                    value={dob}
                    max={getTodayDateStr()}
                    onChange={(e) => setDob(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Sex-Related Health Profile
                  </label>
                  <select
                    value={sexProfile}
                    onChange={(e) => setSexProfile(e.target.value as SexProfile)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other / Prefer not to say</option>
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Gender Identity (Optional)
                  </label>
                  <input
                    type="text"
                    value={genderIdentity}
                    onChange={(e) => setGenderIdentity(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Prenatal / Postpartum Safety Mode
                  </label>
                  <select
                    value={pregnancyStatus}
                    onChange={(e) => setPregnancyStatus(e.target.value as PregnancyStatus)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value="none">Not applicable</option>
                    <option value="pregnant">Currently pregnant (low-impact guidance)</option>
                    <option value="postpartum">Postpartum recovery</option>
                  </select>
                </div>
              </div>

              {isMinor && (
                <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 space-y-2">
                  <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                    Youth Protection &amp; Parental Supervision (Age {age})
                  </p>
                  <p className="text-xs text-amber-800 dark:text-amber-300">
                    VitaTrack adapts youth accounts to use pediatric growth guidance and balanced activity goals without restrictive weight-loss targets.
                  </p>
                  <label className="flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={parentalConsentConfirmed}
                      onChange={(e) => setParentalConsentConfirmed(e.target.checked)}
                      className="mt-0.5 rounded border-amber-400"
                    />
                    <span>I confirm a parent or guardian has reviewed and consented to this account.</span>
                  </label>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={260}
                    value={heightCm}
                    onChange={(e) => setHeightCm(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Current Weight (kg)
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={400}
                    step="0.1"
                    value={currentWeightKg}
                    onChange={(e) => setCurrentWeightKg(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Target Weight (kg, opt.)
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={400}
                    step="0.1"
                    value={targetWeightKg}
                    onChange={(e) => setTargetWeightKg(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Fitness Level
                  </label>
                  <select
                    value={fitnessLevel}
                    onChange={(e) => setFitnessLevel(e.target.value as FitnessLevel)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Daily Activity Level
                  </label>
                  <select
                    value={activityLevel}
                    onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="Sedentary">Sedentary</option>
                    <option value="Lightly Active">Lightly Active</option>
                    <option value="Moderately Active">Moderately Active</option>
                    <option value="Very Active">Very Active</option>
                  </select>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Health Conditions or Physical Limitations (Optional)
                </p>
                <div className="flex flex-wrap gap-2">
                  {COMMON_CONDITIONS.map((item) => {
                    const active = healthConditions.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleSelection(healthConditions, setHealthConditions, item)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Dietary Preferences (Optional)
                </p>
                <div className="flex flex-wrap gap-2">
                  {DIETARY_PREFERENCES.map((item) => {
                    const active = dietaryPreferences.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleSelection(dietaryPreferences, setDietaryPreferences, item)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Primary Fitness Goal
                </label>
                <select
                  value={primaryGoal}
                  onChange={(e) => setPrimaryGoal(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {FITNESS_GOALS.filter((g) => (isMinor ? g !== 'Weight loss' : true)).map((goal) => (
                    <option key={goal} value={goal}>
                      {goal}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Daily Step Target (Recommended: {recommended.dailyStepTarget.toLocaleString()})
                  </label>
                  <input
                    type="number"
                    min={500}
                    max={50000}
                    step={500}
                    value={dailyStepTarget}
                    onChange={(e) => setCustomStepTarget(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Daily Water Target ml (Recommended: {recommended.dailyWaterTargetMl.toLocaleString()})
                  </label>
                  <input
                    type="number"
                    min={500}
                    max={6000}
                    step={100}
                    value={dailyWaterTargetMl}
                    onChange={(e) => setCustomWaterTarget(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Dashboard Accent Palette
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { id: 'emerald', label: 'Emerald Calm' },
                    { id: 'sky', label: 'Sky Clarity' },
                    { id: 'lavender', label: 'Lavender Rest' },
                  ] as const).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAccentTheme(opt.id)}
                      className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                        accentTheme === opt.id
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reproductiveHealthEnabled}
                    onChange={(e) => setReproductiveHealthEnabled(e.target.checked)}
                    className="mt-0.5 rounded"
                  />
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 block">
                      Enable Women’s Health &amp; Menstrual Cycle Tracker (Optional)
                    </span>
                    <span className="text-xs text-slate-600 dark:text-slate-400 block">
                      Strictly opt-in and isolated to your private account. Cycle predictions are estimates only and never used for medical diagnosis or contraception. You can export or permanently erase this data at any time.
                    </span>
                  </div>
                </label>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving Profile...' : 'Launch VitaTrack'}</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
