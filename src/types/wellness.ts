export type SexProfile = 'female' | 'male' | 'other';
export type PregnancyStatus = 'none' | 'pregnant' | 'postpartum';
export type FitnessLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type ActivityLevel = 'Sedentary' | 'Lightly Active' | 'Moderately Active' | 'Very Active';
export type ThemeMode = 'light' | 'dark';
export type AccentTheme = 'emerald' | 'sky' | 'lavender';
export type BeverageType = 'water' | 'tea' | 'electrolytes' | 'juice' | 'other';
export type MeasurementSource = 'manual' | 'smartwatch' | 'estimated';
export type StepSource = 'sensor' | 'manual' | 'health_sync';
export type FlowIntensity = 'light' | 'medium' | 'heavy';
export type OvulationTestResult = 'none' | 'negative' | 'positive';
export type BadgeRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type ChallengeMetricType = 'steps' | 'activeMinutes' | 'yogaMinutes' | 'waterMl';

export interface NotificationPrefs {
  morning: boolean;
  water: boolean;
  yoga: boolean;
  exercise: boolean;
  weight: boolean;
  period: boolean;
  achievements: boolean;
  frequencyHours: number;
  morningTime: string;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  dob: string;
  age: number;
  sexProfile: SexProfile;
  genderIdentity?: string;
  parentalConsentConfirmed: boolean;
  pregnancyStatus: PregnancyStatus;
  reproductiveHealthEnabled: boolean;
  reproductiveHealthConsentAt?: string;
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg?: number;
  fitnessLevel: FitnessLevel;
  activityLevel: ActivityLevel;
  healthConditions?: string[];
  dietaryPreferences?: string[];
  primaryGoal: string;
  dailyStepTarget: number;
  dailyWaterTargetMl: number;
  dailyYogaTargetMin: number;
  dailyActiveTargetMin: number;
  dailySleepTargetHours?: number;
  dailyCalorieTarget?: number;
  themeMode: ThemeMode;
  accentTheme: AccentTheme;
  loginStreak: number;
  longestLoginStreak: number;
  habitStreak: number;
  longestHabitStreak: number;
  lastLoginDate: string;
  lastHabitDate?: string;
  totalActiveDays: number;
  restDaysUsed: number;
  streakProtectionEnabled: boolean;
  notificationPrefs: NotificationPrefs;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DailyLog {
  uid: string;
  date: string;
  steps: number;
  distanceKm: number;
  caloriesBurned: number;
  activeMinutes: number;
  stepSource: StepSource;
  waterMl: number;
  otherBeveragesMl: number;
  yogaMinutes: number;
  exerciseMinutes: number;
  goalsCompleted: string[];
  isRestDay: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HydrationEntry {
  id?: string;
  uid: string;
  date: string;
  beverageType: BeverageType;
  amountMl: number;
  note?: string;
  loggedAt: string;
  createdAt?: unknown;
}

export interface HealthMetric {
  id?: string;
  uid: string;
  date: string;
  weightKg?: number;
  waistCm?: number;
  chestCm?: number;
  hipsCm?: number;
  armsCm?: number;
  thighsCm?: number;
  heartRateBpm?: number;
  restingHrBpm?: number;
  exerciseHrBpm?: number;
  pulseRateBpm?: number;
  spo2Percent?: number;
  measurementSource: MeasurementSource;
  notes?: string;
  createdAt?: unknown;
}

export interface YogaSessionRecord {
  id?: string;
  uid: string;
  date: string;
  poseId: string;
  poseName: string;
  category: string;
  durationSec: number;
  completed: boolean;
  createdAt?: unknown;
}

export interface MenstrualCycleRecord {
  id?: string;
  uid: string;
  startDate: string;
  endDate?: string;
  cycleLengthDays: number;
  periodDurationDays: number;
  flowIntensity: FlowIntensity;
  symptoms: string[];
  mood: string;
  crampLevel: number;
  energyLevel: number;
  cervicalMucus?: string;
  basalBodyTempC?: number;
  ovulationTestResult: OvulationTestResult;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AchievementRecord {
  badgeId: string;
  uid: string;
  name: string;
  category: string;
  rarity: BadgeRarity;
  unlockedAt: string;
  createdAt?: unknown;
}

export interface CustomGoal {
  id?: string;
  uid: string;
  title: string;
  category: string;
  targetValue: number;
  unit: string;
  createdAt?: unknown;
}

export interface SleepLog {
  id?: string;
  uid: string;
  date: string;
  bedtime: string;
  wakeTime: string;
  totalHours: number;
  deepSleepHours: number;
  lightSleepHours: number;
  qualityRating: number;
  source: 'manual' | 'wearable';
  notes?: string;
  createdAt?: unknown;
}

export interface NutritionLog {
  id?: string;
  uid: string;
  date: string;
  mealType: MealType;
  foodName: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  notes?: string;
  createdAt?: unknown;
}

export interface ChallengeGroup {
  challengeId: string;
  title: string;
  description: string;
  metricType: ChallengeMetricType;
  targetValue: number;
  startDate: string;
  endDate: string;
  visibility: 'public' | 'group';
  joinCode: string;
  createdBy: string;
  creatorName: string;
  createdAt?: unknown;
}

export interface ChallengeMember {
  uid: string;
  challengeId: string;
  displayName: string;
  currentValue: number;
  cheerCount: number;
  statusNote?: string;
  isPublicMember: boolean;
  joinedAt: string;
  updatedAt?: unknown;
}

export type NavSection =
  | 'home'
  | 'activity'
  | 'hydration'
  | 'yoga'
  | 'sleep'
  | 'nutrition'
  | 'challenges'
  | 'calendar'
  | 'womens-health'
  | 'health-metrics'
  | 'achievements'
  | 'reports'
  | 'profile';
