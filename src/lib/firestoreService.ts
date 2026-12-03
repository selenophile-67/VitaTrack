import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { Unsubscribe } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  AchievementRecord,
  ChallengeGroup,
  ChallengeMember,
  CustomGoal,
  DailyLog,
  HealthMetric,
  HydrationEntry,
  MenstrualCycleRecord,
  NutritionLog,
  SleepLog,
  UserProfile,
  YogaSessionRecord,
} from '../types/wellness';
import { getDateOffsetStr, getTodayDateStr } from './personalization';

export function makeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

export function createEmptyDailyLog(uid: string, date: string): DailyLog {
  return {
    uid,
    date,
    steps: 0,
    distanceKm: 0,
    caloriesBurned: 0,
    activeMinutes: 0,
    stepSource: 'manual',
    waterMl: 0,
    otherBeveragesMl: 0,
    yogaMinutes: 0,
    exerciseMinutes: 0,
    goalsCompleted: [],
    isRestDay: false,
  };
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      onData(snap.exists() ? (snap.data() as UserProfile) : null);
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export function subscribeDailyLogs(
  uid: string,
  onData: (logs: DailyLog[]) => void
): Unsubscribe {
  const path = `users/${uid}/dailyLogs`;
  const q = query(collection(db, 'users', uid, 'dailyLogs'), orderBy('date', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as DailyLog));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeHydrationEntries(
  uid: string,
  onData: (entries: HydrationEntry[]) => void
): Unsubscribe {
  const path = `users/${uid}/hydrationEntries`;
  const q = query(collection(db, 'users', uid, 'hydrationEntries'), orderBy('loggedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as HydrationEntry) })));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeHealthMetrics(
  uid: string,
  onData: (metrics: HealthMetric[]) => void
): Unsubscribe {
  const path = `users/${uid}/healthMetrics`;
  const q = query(collection(db, 'users', uid, 'healthMetrics'), orderBy('date', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as HealthMetric) })));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeYogaSessions(
  uid: string,
  onData: (sessions: YogaSessionRecord[]) => void
): Unsubscribe {
  const path = `users/${uid}/yogaSessions`;
  const q = query(collection(db, 'users', uid, 'yogaSessions'), orderBy('date', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as YogaSessionRecord) })));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeMenstrualCycles(
  uid: string,
  onData: (cycles: MenstrualCycleRecord[]) => void
): Unsubscribe {
  const path = `users/${uid}/menstrualCycles`;
  const q = query(collection(db, 'users', uid, 'menstrualCycles'), orderBy('startDate', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as MenstrualCycleRecord) })));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeAchievements(
  uid: string,
  onData: (items: AchievementRecord[]) => void
): Unsubscribe {
  const path = `users/${uid}/achievements`;
  return onSnapshot(
    collection(db, 'users', uid, 'achievements'),
    (snap) => {
      onData(snap.docs.map((d) => d.data() as AchievementRecord));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeCustomGoals(
  uid: string,
  onData: (items: CustomGoal[]) => void
): Unsubscribe {
  const path = `users/${uid}/customGoals`;
  return onSnapshot(
    collection(db, 'users', uid, 'customGoals'),
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as CustomGoal) })));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeSleepLogs(
  uid: string,
  onData: (logs: SleepLog[]) => void
): Unsubscribe {
  const path = `users/${uid}/sleepLogs`;
  const q = query(collection(db, 'users', uid, 'sleepLogs'), orderBy('date', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as SleepLog) })));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeNutritionLogs(
  uid: string,
  onData: (logs: NutritionLog[]) => void
): Unsubscribe {
  const path = `users/${uid}/nutritionLogs`;
  const q = query(collection(db, 'users', uid, 'nutritionLogs'), orderBy('date', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as NutritionLog) })));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeChallenges(
  onData: (groups: ChallengeGroup[]) => void
): Unsubscribe {
  const path = 'challenges';
  const q = query(collection(db, 'challenges'), orderBy('startDate', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as ChallengeGroup));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeChallengeMembers(
  challengeId: string,
  onData: (members: ChallengeMember[]) => void
): Unsubscribe {
  const path = `challenges/${challengeId}/members`;
  const q = query(collection(db, 'challenges', challengeId, 'members'), orderBy('currentValue', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as ChallengeMember));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createUserProfile(profile: Omit<UserProfile, 'createdAt' | 'updatedAt'>) {
  const path = `users/${profile.uid}`;
  const cleanPayload: Record<string, unknown> = {
    uid: profile.uid,
    fullName: profile.fullName.trim().slice(0, 120),
    email: profile.email.trim().slice(0, 200),
    dob: profile.dob,
    age: Math.max(5, Math.min(120, Math.round(profile.age))),
    sexProfile: profile.sexProfile,
    parentalConsentConfirmed: Boolean(profile.parentalConsentConfirmed),
    pregnancyStatus: profile.pregnancyStatus,
    reproductiveHealthEnabled: Boolean(profile.reproductiveHealthEnabled),
    heightCm: Math.max(50, Math.min(260, Number(profile.heightCm))),
    currentWeightKg: Math.max(15, Math.min(400, Number(profile.currentWeightKg))),
    fitnessLevel: profile.fitnessLevel,
    activityLevel: profile.activityLevel,
    healthConditions: (profile.healthConditions || []).slice(0, 15).map((s) => s.slice(0, 80)),
    dietaryPreferences: (profile.dietaryPreferences || []).slice(0, 10).map((s) => s.slice(0, 80)),
    primaryGoal: profile.primaryGoal.slice(0, 60),
    dailyStepTarget: Math.max(500, Math.min(50000, Math.round(profile.dailyStepTarget))),
    dailyWaterTargetMl: Math.max(500, Math.min(6000, Math.round(profile.dailyWaterTargetMl))),
    dailyYogaTargetMin: Math.max(5, Math.min(180, Math.round(profile.dailyYogaTargetMin))),
    dailyActiveTargetMin: Math.max(10, Math.min(300, Math.round(profile.dailyActiveTargetMin))),
    themeMode: profile.themeMode,
    accentTheme: profile.accentTheme,
    loginStreak: profile.loginStreak,
    longestLoginStreak: profile.longestLoginStreak,
    habitStreak: profile.habitStreak,
    longestHabitStreak: profile.longestHabitStreak,
    lastLoginDate: profile.lastLoginDate,
    totalActiveDays: profile.totalActiveDays,
    restDaysUsed: profile.restDaysUsed,
    streakProtectionEnabled: profile.streakProtectionEnabled,
    notificationPrefs: profile.notificationPrefs,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (profile.genderIdentity && profile.genderIdentity.trim()) {
    cleanPayload.genderIdentity = profile.genderIdentity.trim().slice(0, 60);
  }
  if (typeof profile.targetWeightKg === 'number' && !Number.isNaN(profile.targetWeightKg)) {
    cleanPayload.targetWeightKg = Math.max(15, Math.min(400, Number(profile.targetWeightKg)));
  }
  if (profile.reproductiveHealthConsentAt) {
    cleanPayload.reproductiveHealthConsentAt = profile.reproductiveHealthConsentAt.slice(0, 40);
  }
  if (profile.lastHabitDate) {
    cleanPayload.lastHabitDate = profile.lastHabitDate.slice(0, 10);
  }

  try {
    await setDoc(doc(db, 'users', profile.uid), cleanPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserProfileFields(uid: string, fields: Partial<UserProfile>) {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncLoginStreak(profile: UserProfile) {
  const today = getTodayDateStr();
  if (profile.lastLoginDate === today) return;

  const yesterday = getDateOffsetStr(-1);
  const twoDaysAgo = getDateOffsetStr(-2);

  let nextLoginStreak = 1;
  if (profile.lastLoginDate === yesterday) {
    nextLoginStreak = profile.loginStreak + 1;
  } else if (profile.streakProtectionEnabled && profile.lastLoginDate === twoDaysAgo) {
    nextLoginStreak = profile.loginStreak + 1;
  }

  const longestLoginStreak = Math.max(profile.longestLoginStreak, nextLoginStreak);

  await updateUserProfileFields(profile.uid, {
    loginStreak: nextLoginStreak,
    longestLoginStreak,
    lastLoginDate: today,
    totalActiveDays: profile.totalActiveDays + 1,
  });
}

export async function upsertDailyLog(
  uid: string,
  existingLog: DailyLog | undefined,
  date: string,
  patch: Partial<DailyLog>
) {
  const path = `users/${uid}/dailyLogs/${date}`;
  const base = existingLog || createEmptyDailyLog(uid, date);
  const merged = {
    uid,
    date,
    steps: Math.max(0, Math.min(150000, Math.round(patch.steps ?? base.steps))),
    distanceKm: Math.max(0, Math.min(200, Number((patch.distanceKm ?? base.distanceKm).toFixed(2)))),
    caloriesBurned: Math.max(0, Math.min(15000, Math.round(patch.caloriesBurned ?? base.caloriesBurned))),
    activeMinutes: Math.max(0, Math.min(1440, Math.round(patch.activeMinutes ?? base.activeMinutes))),
    stepSource: patch.stepSource ?? base.stepSource,
    waterMl: Math.max(0, Math.min(15000, Math.round(patch.waterMl ?? base.waterMl))),
    otherBeveragesMl: Math.max(0, Math.min(15000, Math.round(patch.otherBeveragesMl ?? base.otherBeveragesMl))),
    yogaMinutes: Math.max(0, Math.min(600, Math.round(patch.yogaMinutes ?? base.yogaMinutes))),
    exerciseMinutes: Math.max(0, Math.min(600, Math.round(patch.exerciseMinutes ?? base.exerciseMinutes))),
    goalsCompleted: (patch.goalsCompleted ?? base.goalsCompleted).slice(0, 25).map((g) => g.slice(0, 80)),
    isRestDay: patch.isRestDay ?? base.isRestDay,
  };

  try {
    if (!existingLog) {
      await setDoc(doc(db, 'users', uid, 'dailyLogs', date), {
        ...merged,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'dailyLogs', date), {
        steps: merged.steps,
        distanceKm: merged.distanceKm,
        caloriesBurned: merged.caloriesBurned,
        activeMinutes: merged.activeMinutes,
        stepSource: merged.stepSource,
        waterMl: merged.waterMl,
        otherBeveragesMl: merged.otherBeveragesMl,
        yogaMinutes: merged.yogaMinutes,
        exerciseMinutes: merged.exerciseMinutes,
        goalsCompleted: merged.goalsCompleted,
        isRestDay: merged.isRestDay,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existingLog ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function addHydrationEntry(
  uid: string,
  entry: Omit<HydrationEntry, 'id' | 'createdAt' | 'uid'>
) {
  const id = makeId('hyd');
  const path = `users/${uid}/hydrationEntries/${id}`;
  const payload: Record<string, unknown> = {
    uid,
    date: entry.date,
    beverageType: entry.beverageType,
    amountMl: Math.max(10, Math.min(5000, Math.round(entry.amountMl))),
    loggedAt: entry.loggedAt.slice(0, 40),
    createdAt: serverTimestamp(),
  };
  if (entry.note && entry.note.trim()) {
    payload.note = entry.note.trim().slice(0, 120);
  }
  try {
    await setDoc(doc(db, 'users', uid, 'hydrationEntries', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteHydrationEntry(uid: string, id: string) {
  const path = `users/${uid}/hydrationEntries/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'hydrationEntries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addHealthMetric(
  uid: string,
  metric: Omit<HealthMetric, 'id' | 'createdAt' | 'uid'>
) {
  const id = makeId('met');
  const path = `users/${uid}/healthMetrics/${id}`;
  const payload: Record<string, unknown> = {
    uid,
    date: metric.date,
    measurementSource: metric.measurementSource,
    createdAt: serverTimestamp(),
  };

  const numFields: (keyof Omit<HealthMetric, 'id' | 'createdAt' | 'uid'>)[] = [
    'weightKg',
    'waistCm',
    'chestCm',
    'hipsCm',
    'armsCm',
    'thighsCm',
    'heartRateBpm',
    'restingHrBpm',
    'exerciseHrBpm',
    'pulseRateBpm',
    'spo2Percent',
  ];
  for (const key of numFields) {
    const val = metric[key];
    if (typeof val === 'number' && !Number.isNaN(val)) {
      payload[key] = Number(val);
    }
  }
  if (metric.notes && metric.notes.trim()) {
    payload.notes = metric.notes.trim().slice(0, 300);
  }

  try {
    await setDoc(doc(db, 'users', uid, 'healthMetrics', id), payload);
    if (typeof metric.weightKg === 'number' && !Number.isNaN(metric.weightKg)) {
      await updateUserProfileFields(uid, {
        currentWeightKg: Number(metric.weightKg),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteHealthMetric(uid: string, id: string) {
  const path = `users/${uid}/healthMetrics/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'healthMetrics', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addYogaSession(
  uid: string,
  session: Omit<YogaSessionRecord, 'id' | 'createdAt' | 'uid'>
) {
  const id = makeId('yoga');
  const path = `users/${uid}/yogaSessions/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'yogaSessions', id), {
      uid,
      date: session.date,
      poseId: session.poseId.slice(0, 64),
      poseName: session.poseName.slice(0, 100),
      category: session.category.slice(0, 60),
      durationSec: Math.max(5, Math.min(7200, Math.round(session.durationSec))),
      completed: Boolean(session.completed),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addMenstrualCycle(
  uid: string,
  cycle: Omit<MenstrualCycleRecord, 'id' | 'createdAt' | 'updatedAt' | 'uid'>
) {
  const id = makeId('cyc');
  const path = `users/${uid}/menstrualCycles/${id}`;
  const payload: Record<string, unknown> = {
    uid,
    startDate: cycle.startDate,
    cycleLengthDays: Math.max(15, Math.min(60, Math.round(cycle.cycleLengthDays))),
    periodDurationDays: Math.max(1, Math.min(15, Math.round(cycle.periodDurationDays))),
    flowIntensity: cycle.flowIntensity,
    symptoms: (cycle.symptoms || []).slice(0, 15).map((s) => s.slice(0, 80)),
    mood: cycle.mood.slice(0, 40),
    crampLevel: Math.max(0, Math.min(10, Math.round(cycle.crampLevel))),
    energyLevel: Math.max(1, Math.min(5, Math.round(cycle.energyLevel))),
    ovulationTestResult: cycle.ovulationTestResult,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (cycle.endDate) payload.endDate = cycle.endDate.slice(0, 10);
  if (cycle.cervicalMucus) payload.cervicalMucus = cycle.cervicalMucus.slice(0, 40);
  if (typeof cycle.basalBodyTempC === 'number' && !Number.isNaN(cycle.basalBodyTempC)) {
    payload.basalBodyTempC = Number(cycle.basalBodyTempC);
  }
  if (cycle.notes && cycle.notes.trim()) {
    payload.notes = cycle.notes.trim().slice(0, 300);
  }

  try {
    await setDoc(doc(db, 'users', uid, 'menstrualCycles', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteMenstrualCycle(uid: string, id: string) {
  const path = `users/${uid}/menstrualCycles/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'menstrualCycles', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAllReproductiveData(uid: string) {
  const path = `users/${uid}/menstrualCycles`;
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'menstrualCycles'));
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    await updateUserProfileFields(uid, {
      reproductiveHealthEnabled: false,
      pregnancyStatus: 'none',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function unlockAchievement(
  uid: string,
  badge: Omit<AchievementRecord, 'uid' | 'createdAt'>
) {
  const path = `users/${uid}/achievements/${badge.badgeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'achievements', badge.badgeId), {
      uid,
      badgeId: badge.badgeId.slice(0, 64),
      name: badge.name.slice(0, 100),
      category: badge.category.slice(0, 40),
      rarity: badge.rarity,
      unlockedAt: badge.unlockedAt.slice(0, 40),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addCustomGoal(
  uid: string,
  goal: Omit<CustomGoal, 'id' | 'uid' | 'createdAt'>
) {
  const id = makeId('goal');
  const path = `users/${uid}/customGoals/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'customGoals', id), {
      uid,
      title: goal.title.trim().slice(0, 100),
      category: goal.category.slice(0, 40),
      targetValue: Math.max(1, Math.min(100000, Number(goal.targetValue))),
      unit: goal.unit.trim().slice(0, 24),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCustomGoal(uid: string, id: string) {
  const path = `users/${uid}/customGoals/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customGoals', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addSleepLog(
  uid: string,
  log: Omit<SleepLog, 'id' | 'uid' | 'createdAt'>
) {
  const id = makeId('slp');
  const path = `users/${uid}/sleepLogs/${id}`;
  const payload: Record<string, unknown> = {
    uid,
    date: log.date,
    bedtime: log.bedtime.slice(0, 10),
    wakeTime: log.wakeTime.slice(0, 10),
    totalHours: Math.max(0.5, Math.min(24, Number(log.totalHours))),
    deepSleepHours: Math.max(0, Math.min(24, Number(log.deepSleepHours))),
    lightSleepHours: Math.max(0, Math.min(24, Number(log.lightSleepHours))),
    qualityRating: Math.max(1, Math.min(5, Math.round(log.qualityRating))),
    source: log.source,
    createdAt: serverTimestamp(),
  };
  if (log.notes && log.notes.trim()) {
    payload.notes = log.notes.trim().slice(0, 200);
  }
  try {
    await setDoc(doc(db, 'users', uid, 'sleepLogs', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteSleepLog(uid: string, id: string) {
  const path = `users/${uid}/sleepLogs/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'sleepLogs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addNutritionLog(
  uid: string,
  meal: Omit<NutritionLog, 'id' | 'uid' | 'createdAt'>
) {
  const id = makeId('nut');
  const path = `users/${uid}/nutritionLogs/${id}`;
  const payload: Record<string, unknown> = {
    uid,
    date: meal.date,
    mealType: meal.mealType,
    foodName: meal.foodName.trim().slice(0, 120),
    calories: Math.max(0, Math.min(10000, Math.round(meal.calories))),
    proteinG: Math.max(0, Math.min(1000, Math.round(meal.proteinG))),
    carbsG: Math.max(0, Math.min(1000, Math.round(meal.carbsG))),
    fatsG: Math.max(0, Math.min(1000, Math.round(meal.fatsG))),
    createdAt: serverTimestamp(),
  };
  if (meal.notes && meal.notes.trim()) {
    payload.notes = meal.notes.trim().slice(0, 200);
  }
  try {
    await setDoc(doc(db, 'users', uid, 'nutritionLogs', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteNutritionLog(uid: string, id: string) {
  const path = `users/${uid}/nutritionLogs/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'nutritionLogs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createChallengeGroup(
  group: Omit<ChallengeGroup, 'challengeId' | 'createdAt'>
): Promise<string> {
  const challengeId = makeId('chg');
  const path = `challenges/${challengeId}`;
  try {
    await setDoc(doc(db, 'challenges', challengeId), {
      challengeId,
      title: group.title.trim().slice(0, 100),
      description: group.description.trim().slice(0, 240),
      metricType: group.metricType,
      targetValue: Math.max(1, Math.min(1000000, Math.round(group.targetValue))),
      startDate: group.startDate,
      endDate: group.endDate,
      visibility: group.visibility,
      joinCode: group.joinCode.trim().toUpperCase().slice(0, 16),
      createdBy: group.createdBy,
      creatorName: group.creatorName.trim().slice(0, 60),
      createdAt: serverTimestamp(),
    });
    return challengeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteChallengeGroup(challengeId: string) {
  const path = `challenges/${challengeId}`;
  try {
    await deleteDoc(doc(db, 'challenges', challengeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function joinChallengeGroup(
  challengeId: string,
  member: Omit<ChallengeMember, 'challengeId' | 'updatedAt'>
) {
  const path = `challenges/${challengeId}/members/${member.uid}`;
  const payload: Record<string, unknown> = {
    uid: member.uid,
    challengeId,
    displayName: member.displayName.trim().slice(0, 60),
    currentValue: Math.max(0, Math.min(1000000, Math.round(member.currentValue))),
    cheerCount: Math.max(0, Math.round(member.cheerCount)),
    isPublicMember: true,
    joinedAt: member.joinedAt.slice(0, 40),
    updatedAt: serverTimestamp(),
  };
  if (member.statusNote && member.statusNote.trim()) {
    payload.statusNote = member.statusNote.trim().slice(0, 120);
  }
  try {
    await setDoc(doc(db, 'challenges', challengeId, 'members', member.uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateChallengeProgress(
  challengeId: string,
  memberUid: string,
  patch: { currentValue?: number; statusNote?: string; displayName?: string }
) {
  const path = `challenges/${challengeId}/members/${memberUid}`;
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (typeof patch.currentValue === 'number') {
    clean.currentValue = Math.max(0, Math.min(1000000, Math.round(patch.currentValue)));
  }
  if (typeof patch.statusNote === 'string') {
    clean.statusNote = patch.statusNote.trim().slice(0, 120);
  }
  if (typeof patch.displayName === 'string') {
    clean.displayName = patch.displayName.trim().slice(0, 60);
  }
  try {
    await updateDoc(doc(db, 'challenges', challengeId, 'members', memberUid), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cheerChallengeMember(
  challengeId: string,
  memberUid: string,
  nextCheerCount: number
) {
  const path = `challenges/${challengeId}/members/${memberUid}`;
  try {
    await updateDoc(doc(db, 'challenges', challengeId, 'members', memberUid), {
      cheerCount: nextCheerCount,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function leaveChallengeGroup(challengeId: string, memberUid: string) {
  const path = `challenges/${challengeId}/members/${memberUid}`;
  try {
    await deleteDoc(doc(db, 'challenges', challengeId, 'members', memberUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteEntireAccountData(uid: string) {
  const subcollections = [
    'dailyLogs',
    'hydrationEntries',
    'healthMetrics',
    'yogaSessions',
    'menstrualCycles',
    'achievements',
    'customGoals',
    'sleepLogs',
    'nutritionLogs',
  ];
  try {
    for (const sub of subcollections) {
      const snap = await getDocs(collection(db, 'users', uid, sub));
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}
