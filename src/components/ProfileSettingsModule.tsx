import React, { useState } from 'react';
import { Bell, Download, Shield, Trash2 } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import {
  COMMON_CONDITIONS,
  FITNESS_GOALS,
  calculateAge,
} from '../lib/personalization';
import {
  deleteEntireAccountData,
  updateUserProfileFields,
} from '../lib/firestoreService';
import { exportAllUserDataJson } from '../lib/reportExport';
import type {
  AccentTheme,
  AchievementRecord,
  ActivityLevel,
  DailyLog,
  FitnessLevel,
  HealthMetric,
  MenstrualCycleRecord,
  PregnancyStatus,
  SexProfile,
  ThemeMode,
  UserProfile,
  YogaSessionRecord,
} from '../types/wellness';

interface ProfileSettingsModuleProps {
  profile: UserProfile;
  dailyLogs: DailyLog[];
  metrics: HealthMetric[];
  yogaSessions: YogaSessionRecord[];
  menstrualCycles: MenstrualCycleRecord[];
  achievements: AchievementRecord[];
}

export const ProfileSettingsModule: React.FC<ProfileSettingsModuleProps> = ({
  profile,
  dailyLogs,
  metrics,
  yogaSessions,
  menstrualCycles,
  achievements,
}) => {
  const [fullName, setFullName] = useState(profile.fullName);
  const [dob, setDob] = useState(profile.dob);
  const [sexProfile, setSexProfile] = useState<SexProfile>(profile.sexProfile);
  const [genderIdentity, setGenderIdentity] = useState(profile.genderIdentity || '');
  const [pregnancyStatus, setPregnancyStatus] = useState<PregnancyStatus>(profile.pregnancyStatus);
  const [reproductiveHealthEnabled, setReproductiveHealthEnabled] = useState(
    profile.reproductiveHealthEnabled
  );
  const [heightCm, setHeightCm] = useState(String(profile.heightCm));
  const [currentWeightKg, setCurrentWeightKg] = useState(String(profile.currentWeightKg));
  const [targetWeightKg, setTargetWeightKg] = useState(
    profile.targetWeightKg ? String(profile.targetWeightKg) : ''
  );
  const [fitnessLevel, setFitnessLevel] = useState<FitnessLevel>(profile.fitnessLevel);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile.activityLevel);
  const [primaryGoal, setPrimaryGoal] = useState(profile.primaryGoal);
  const [healthConditions, setHealthConditions] = useState<string[]>(profile.healthConditions || []);
  const [dailyStepTarget, setDailyStepTarget] = useState(String(profile.dailyStepTarget));
  const [dailyWaterTargetMl, setDailyWaterTargetMl] = useState(String(profile.dailyWaterTargetMl));
  const [dailyYogaTargetMin, setDailyYogaTargetMin] = useState(String(profile.dailyYogaTargetMin));

  const [notifPrefs, setNotifPrefs] = useState(profile.notificationPrefs);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);

  const toggleCondition = (item: string) => {
    setHealthConditions((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const age = calculateAge(dob);
    const updateData: Partial<UserProfile> = {
      fullName: fullName.trim(),
      dob,
      age,
      sexProfile,
      genderIdentity: genderIdentity.trim() || undefined,
      pregnancyStatus,
      reproductiveHealthEnabled,
      reproductiveHealthConsentAt: reproductiveHealthEnabled
        ? profile.reproductiveHealthConsentAt || new Date().toISOString()
        : undefined,
      heightCm: Number(heightCm) || profile.heightCm,
      currentWeightKg: Number(currentWeightKg) || profile.currentWeightKg,
      targetWeightKg: targetWeightKg.trim() ? Number(targetWeightKg) : undefined,
      fitnessLevel,
      activityLevel,
      primaryGoal,
      healthConditions,
      dailyStepTarget: Number(dailyStepTarget) || profile.dailyStepTarget,
      dailyWaterTargetMl: Number(dailyWaterTargetMl) || profile.dailyWaterTargetMl,
      dailyYogaTargetMin: Number(dailyYogaTargetMin) || profile.dailyYogaTargetMin,
    };

    await updateUserProfileFields(profile.uid, updateData);
    setSavedMsg('Profile preferences saved.');
    window.setTimeout(() => setSavedMsg(null), 3500);
  };

  const handleSaveNotificationsAndTheme = async (
    nextTheme?: ThemeMode,
    nextAccent?: AccentTheme,
    nextNotif = notifPrefs
  ) => {
    await updateUserProfileFields(profile.uid, {
      themeMode: nextTheme ?? profile.themeMode,
      accentTheme: nextAccent ?? profile.accentTheme,
      notificationPrefs: nextNotif,
    });
    setSavedMsg('Appearance and reminder settings updated.');
    window.setTimeout(() => setSavedMsg(null), 3000);
  };

  const handleExportAll = () => {
    exportAllUserDataJson({
      profile,
      dailyLogs,
      healthMetrics: metrics,
      yogaSessions,
      menstrualCycles,
      achievements,
    });
  };

  const handleDeleteAccount = async () => {
    await deleteEntireAccountData(profile.uid);
    await signOut(auth);
  };

  return (
    <div className="space-y-6">
      {savedMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs font-medium text-emerald-800 dark:text-emerald-200">
          {savedMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Personal Wellness Profile
          </h2>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Date of Birth · Age {calculateAge(dob)}
              </label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Sex-Related Health Profile
              </label>
              <select
                value={sexProfile}
                onChange={(e) => setSexProfile(e.target.value as SexProfile)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other / Prefer not to say</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Gender Identity (Optional)
              </label>
              <input
                type="text"
                value={genderIdentity}
                onChange={(e) => setGenderIdentity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Height (cm)
              </label>
              <input
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Current Weight (kg)
              </label>
              <input
                type="number"
                step="0.1"
                value={currentWeightKg}
                onChange={(e) => setCurrentWeightKg(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Target Weight (kg)
              </label>
              <input
                type="number"
                step="0.1"
                value={targetWeightKg}
                onChange={(e) => setTargetWeightKg(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Fitness Level
              </label>
              <select
                value={fitnessLevel}
                onChange={(e) => setFitnessLevel(e.target.value as FitnessLevel)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Activity Level
              </label>
              <select
                value={activityLevel}
                onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="Sedentary">Sedentary</option>
                <option value="Lightly Active">Lightly Active</option>
                <option value="Moderately Active">Moderately Active</option>
                <option value="Very Active">Very Active</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Primary Goal
              </label>
              <select
                value={primaryGoal}
                onChange={(e) => setPrimaryGoal(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {FITNESS_GOALS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Daily Step Goal
              </label>
              <input
                type="number"
                value={dailyStepTarget}
                onChange={(e) => setDailyStepTarget(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Daily Water Goal (ml)
              </label>
              <input
                type="number"
                value={dailyWaterTargetMl}
                onChange={(e) => setDailyWaterTargetMl(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Daily Yoga Goal (min)
              </label>
              <input
                type="number"
                value={dailyYogaTargetMin}
                onChange={(e) => setDailyYogaTargetMin(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Prenatal / Postpartum Mode
              </label>
              <select
                value={pregnancyStatus}
                onChange={(e) => setPregnancyStatus(e.target.value as PregnancyStatus)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="none">None</option>
                <option value="pregnant">Pregnant</option>
                <option value="postpartum">Postpartum</option>
              </select>
            </div>
            <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={reproductiveHealthEnabled}
                onChange={(e) => setReproductiveHealthEnabled(e.target.checked)}
                className="rounded"
              />
              <span>Enable Women’s Health Tracker</span>
            </label>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Health Conditions / Limitations
            </p>
            <div className="flex flex-wrap gap-1.5">
              {COMMON_CONDITIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggleCondition(c)}
                  className={`px-2.5 py-1 rounded-lg text-xs border transition-colors ${
                    healthConditions.includes(c)
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
          >
            Save Profile Changes
          </button>
        </form>

        {/* Notifications, Theme & Privacy Controls */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Appearance &amp; Theme
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {(['light', 'dark'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleSaveNotificationsAndTheme(mode, undefined)}
                  className={`py-2 rounded-lg border text-xs font-semibold capitalize ${
                    profile.themeMode === mode
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {mode} mode
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(['emerald', 'sky', 'lavender'] as const).map((accent) => (
                <button
                  key={accent}
                  type="button"
                  onClick={() => handleSaveNotificationsAndTheme(undefined, accent)}
                  className={`py-2 rounded-lg border text-xs font-medium capitalize ${
                    profile.accentTheme === accent
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {accent}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Bell className="w-4 h-4 text-emerald-600" />
              <span>Notifications &amp; Reminders</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Gentle, non-guilt reminders customized to your schedule
            </p>

            <div className="space-y-2 text-xs">
              {([
                { key: 'morning', label: 'Morning activity reminder' },
                { key: 'water', label: 'Water intake reminders' },
                { key: 'yoga', label: 'Yoga session reminders' },
                { key: 'exercise', label: 'Exercise reminders' },
                { key: 'weight', label: 'Weight logging reminder' },
                { key: 'period', label: 'Period tracking reminder (opt-in)' },
                { key: 'achievements', label: 'Streaks & badge celebrations' },
              ] as const).map((item) => (
                <label key={item.key} className="flex items-center justify-between py-1 cursor-pointer">
                  <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={notifPrefs[item.key]}
                    onChange={(e) => {
                      const next = { ...notifPrefs, [item.key]: e.target.checked };
                      setNotifPrefs(next);
                      handleSaveNotificationsAndTheme(undefined, undefined, next);
                    }}
                    className="rounded accent-emerald-600"
                  />
                </label>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Morning Time</label>
                <input
                  type="time"
                  value={notifPrefs.morningTime}
                  onChange={(e) => {
                    const next = { ...notifPrefs, morningTime: e.target.value };
                    setNotifPrefs(next);
                    handleSaveNotificationsAndTheme(undefined, undefined, next);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Water Interval (hrs)</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={notifPrefs.frequencyHours}
                  onChange={(e) => {
                    const next = { ...notifPrefs, frequencyHours: Number(e.target.value) || 2 };
                    setNotifPrefs(next);
                    handleSaveNotificationsAndTheme(undefined, undefined, next);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-600" />
              <span>Privacy &amp; Data Controls</span>
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportAll}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export All Data (JSON)</span>
              </button>

              {!confirmDeleteAccount ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAccount(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 dark:border-rose-900 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Account Data</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    className="px-3.5 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                  >
                    Confirm Permanent Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteAccount(false)}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
