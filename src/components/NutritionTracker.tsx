import React, { useMemo, useState } from 'react';
import { Sparkles, Trash2, Utensils } from 'lucide-react';
import { CircularProgress } from './CircularProgress';
import { getTodayDateStr, recommendDailyNutritionTargets } from '../lib/personalization';
import { addNutritionLog, deleteNutritionLog, updateUserProfileFields } from '../lib/firestoreService';
import type { MealType, NutritionLog, UserProfile } from '../types/wellness';

interface NutritionTrackerProps {
  profile: UserProfile;
  nutritionLogs: NutritionLog[];
}

interface MealSuggestion {
  mealName: string;
  mealType: string;
  description: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
}

const PRESET_FOODS: {
  foodName: string;
  mealType: MealType;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
}[] = [
  { foodName: 'Greek Yogurt Bowl & Berries', mealType: 'breakfast', calories: 320, proteinG: 22, carbsG: 36, fatsG: 8 },
  { foodName: 'Oatmeal with Chia & Almonds', mealType: 'breakfast', calories: 360, proteinG: 12, carbsG: 52, fatsG: 11 },
  { foodName: 'Grilled Chickpea & Quinoa Salad', mealType: 'lunch', calories: 480, proteinG: 20, carbsG: 58, fatsG: 16 },
  { foodName: 'Salmon, Brown Rice & Greens', mealType: 'dinner', calories: 560, proteinG: 38, carbsG: 48, fatsG: 20 },
  { foodName: 'Apple Slices & Peanut Butter', mealType: 'snack', calories: 210, proteinG: 7, carbsG: 24, fatsG: 10 },
];

export const NutritionTracker: React.FC<NutritionTrackerProps> = ({
  profile,
  nutritionLogs,
}) => {
  const todayStr = getTodayDateStr();
  const targets = useMemo(() => recommendDailyNutritionTargets(profile), [profile]);

  const [mealType, setMealType] = useState<MealType>('breakfast');
  const [foodName, setFoodName] = useState('');
  const [calories, setCalories] = useState('350');
  const [proteinG, setProteinG] = useState('20');
  const [carbsG, setCarbsG] = useState('40');
  const [fatsG, setFatsG] = useState('12');
  const [saving, setSaving] = useState(false);

  const [mealPreference, setMealPreference] = useState('high-protein lunch or dinner');
  const [suggestions, setSuggestions] = useState<MealSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [suggestionError, setSuggestionError] = useState<string | null>(null);
  const [calTargetInput, setCalTargetInput] = useState(String(targets.calories));

  const todayMeals = useMemo(
    () => nutritionLogs.filter((n) => n.date === todayStr),
    [nutritionLogs, todayStr]
  );

  const totals = useMemo(() => {
    return todayMeals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.calories,
        proteinG: acc.proteinG + m.proteinG,
        carbsG: acc.carbsG + m.carbsG,
        fatsG: acc.fatsG + m.fatsG,
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatsG: 0 }
    );
  }, [todayMeals]);

  const handleLogMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodName.trim()) return;
    setSaving(true);
    try {
      await addNutritionLog(profile.uid, {
        date: todayStr,
        mealType,
        foodName: foodName.trim(),
        calories: Number(calories) || 0,
        proteinG: Number(proteinG) || 0,
        carbsG: Number(carbsG) || 0,
        fatsG: Number(fatsG) || 0,
      });
      setFoodName('');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickLogPreset = async (preset: (typeof PRESET_FOODS)[number]) => {
    await addNutritionLog(profile.uid, {
      date: todayStr,
      mealType: preset.mealType,
      foodName: preset.foodName,
      calories: preset.calories,
      proteinG: preset.proteinG,
      carbsG: preset.carbsG,
      fatsG: preset.fatsG,
    });
  };

  const handleGetMealSuggestions = async () => {
    setLoadingSuggestions(true);
    setSuggestionError(null);
    try {
      const resp = await fetch('/api/nutrition/meal-suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mealPreference,
          profileContext: {
            age: profile.age,
            primaryGoal: profile.primaryGoal,
            dietaryPreferences: profile.dietaryPreferences,
            pregnancyStatus: profile.pregnancyStatus,
          },
          remainingMacros: {
            caloriesRemaining: Math.max(0, targets.calories - totals.calories),
            proteinRemainingG: Math.max(0, targets.proteinG - totals.proteinG),
            carbsRemainingG: Math.max(0, targets.carbsG - totals.carbsG),
            fatsRemainingG: Math.max(0, targets.fatsG - totals.fatsG),
          },
        }),
      });
      const rawBody = await resp.text();
      let data: { meals?: MealSuggestion[]; error?: string } = {};
      try {
        data = rawBody ? JSON.parse(rawBody) : {};
      } catch {
        throw new Error('Meal suggestion service is temporarily busy. Please try again.');
      }
      if (!resp.ok) {
        throw new Error(data.error || 'Could not generate meal suggestions.');
      }
      setSuggestions(Array.isArray(data.meals) ? data.meals : []);
    } catch (err: unknown) {
      setSuggestionError(err instanceof Error ? err.message : 'Suggestion failed.');
    } finally {
      setLoadingSuggestions(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Macro Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Calories Consumed</p>
            <p className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {totals.calories.toLocaleString()} kcal
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              Target {targets.calories.toLocaleString()} kcal
            </p>
          </div>
          <CircularProgress
            value={totals.calories}
            max={targets.calories}
            size={78}
            strokeWidth={8}
            colorClass="stroke-emerald-500"
            label={`${Math.min(100, Math.round((totals.calories / targets.calories) * 100))}%`}
          />
        </div>

        {[
          { label: 'Protein', val: totals.proteinG, max: targets.proteinG, bar: 'bg-sky-500' },
          { label: 'Carbohydrates', val: totals.carbsG, max: targets.carbsG, bar: 'bg-emerald-500' },
          { label: 'Healthy Fats', val: totals.fatsG, max: targets.fatsG, bar: 'bg-violet-500' },
        ].map((macro) => {
          const pct = Math.min(100, Math.round((macro.val / macro.max) * 100));
          return (
            <div key={macro.label} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-500 dark:text-slate-400">{macro.label}</p>
                <span className="text-xs font-mono tabular-nums text-slate-500">{pct}%</span>
              </div>
              <p className="text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {macro.val}g <span className="text-xs font-normal text-slate-500">/ {macro.max}g</span>
              </p>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div className={`h-full ${macro.bar} rounded-full`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Log Food Form */}
        <form
          onSubmit={handleLogMeal}
          className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Utensils className="w-4 h-4 text-emerald-600" />
            <span>Log Food &amp; Macros</span>
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Meal
              </label>
              <select
                value={mealType}
                onChange={(e) => setMealType(e.target.value as MealType)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snack</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Food Name
              </label>
              <input
                type="text"
                value={foodName}
                onChange={(e) => setFoodName(e.target.value)}
                placeholder="e.g. Avocado toast & eggs"
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {[
              { label: 'kcal', val: calories, set: setCalories },
              { label: 'Protein (g)', val: proteinG, set: setProteinG },
              { label: 'Carbs (g)', val: carbsG, set: setCarbsG },
              { label: 'Fats (g)', val: fatsG, set: setFatsG },
            ].map((m) => (
              <div key={m.label}>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {m.label}
                </label>
                <input
                  type="number"
                  min={0}
                  value={m.val}
                  onChange={(e) => m.set(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs tabular-nums"
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
          >
            {saving ? 'Logging...' : 'Add Food Entry'}
          </button>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Quick-Add Balanced Meals</p>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_FOODS.map((p) => (
                <button
                  key={p.foodName}
                  type="button"
                  onClick={() => handleQuickLogPreset(p)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] hover:bg-slate-50 dark:hover:bg-slate-800 text-left"
                >
                  + {p.foodName} ({p.calories} kcal)
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <input
              type="number"
              min={800}
              max={6000}
              step={50}
              value={calTargetInput}
              onChange={(e) => setCalTargetInput(e.target.value)}
              className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs tabular-nums"
            />
            <button
              type="button"
              onClick={() =>
                updateUserProfileFields(profile.uid, {
                  dailyCalorieTarget: Math.max(800, Math.min(6000, Number(calTargetInput) || 2000)),
                })
              }
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
            >
              Update Daily Calorie Target
            </button>
          </div>
        </form>

        {/* AI Personalized Meal Suggestions & Today's Meals */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  <span>Personalized Meal Suggestions</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tailored to {profile.dietaryPreferences?.join(', ') || 'your preferences'} &amp; remaining macros
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={mealPreference}
                onChange={(e) => setMealPreference(e.target.value)}
                placeholder="e.g., quick vegetarian dinner, post-yoga snack"
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
              <button
                type="button"
                onClick={handleGetMealSuggestions}
                disabled={loadingSuggestions}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold whitespace-nowrap disabled:opacity-60"
              >
                {loadingSuggestions ? 'Generating...' : 'Suggest Meals'}
              </button>
            </div>

            {suggestionError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{suggestionError}</p>
            )}

            {suggestions.length > 0 && (
              <div className="grid sm:grid-cols-3 gap-3">
                {suggestions.map((s, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-1">
                      <p className="text-[11px] uppercase tracking-wide text-emerald-600 dark:text-emerald-400 font-semibold">
                        {s.mealType}
                      </p>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {s.mealName}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{s.description}</p>
                    </div>
                    <div className="space-y-2">
                      <p className="text-[11px] font-mono tabular-nums text-slate-500">
                        {s.calories} kcal · P {s.proteinG}g · C {s.carbsG}g · F {s.fatsG}g
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          addNutritionLog(profile.uid, {
                            date: todayStr,
                            mealType:
                              s.mealType.toLowerCase() === 'breakfast' ||
                              s.mealType.toLowerCase() === 'lunch' ||
                              s.mealType.toLowerCase() === 'dinner'
                                ? (s.mealType.toLowerCase() as MealType)
                                : 'snack',
                            foodName: s.mealName,
                            calories: s.calories,
                            proteinG: s.proteinG,
                            carbsG: s.carbsG,
                            fatsG: s.fatsG,
                          })
                        }
                        className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                      >
                        Log This Meal
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Today’s Food Log ({todayMeals.length})
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {todayMeals.map((m) => (
                <div key={m.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {m.foodName}{' '}
                      <span className="font-normal text-slate-500 capitalize">· {m.mealType}</span>
                    </p>
                    <p className="text-slate-500 tabular-nums font-mono">
                      {m.calories} kcal · Protein {m.proteinG}g · Carbs {m.carbsG}g · Fats {m.fatsG}g
                    </p>
                  </div>
                  {m.id && (
                    <button
                      type="button"
                      onClick={() => deleteNutritionLog(profile.uid, m.id!)}
                      aria-label="Delete food entry"
                      className="text-slate-400 hover:text-rose-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {todayMeals.length === 0 && (
                <p className="text-xs text-slate-500 py-2">
                  No meals logged today yet. Log a meal or generate personalized suggestions above.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
