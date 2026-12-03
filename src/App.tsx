import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  CalendarDays,
  CalendarHeart,
  Droplets,
  HeartPulse,
  Home,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sparkles,
  Sun,
  Trophy,
  User as UserIcon,
  Utensils,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { auth, db } from './lib/firebase';
import {
  addHydrationEntry,
  createEmptyDailyLog,
  joinChallengeGroup,
  subscribeAchievements,
  subscribeChallenges,
  subscribeCustomGoals,
  subscribeDailyLogs,
  subscribeHealthMetrics,
  subscribeHydrationEntries,
  subscribeMenstrualCycles,
  subscribeNutritionLogs,
  subscribeSleepLogs,
  subscribeUserProfile,
  subscribeYogaSessions,
  syncLoginStreak,
  unlockAchievement,
  updateChallengeProgress,
  updateUserProfileFields,
  upsertDailyLog,
} from './lib/firestoreService';
import { BADGE_DEFINITIONS, getTodayDateStr } from './lib/personalization';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthScreen, OnboardingWizard } from './components/AuthAndOnboarding';
import { DashboardHome } from './components/DashboardHome';
import { ActivityTracker } from './components/ActivityTracker';
import { HydrationTracker } from './components/HydrationTracker';
import { YogaModule } from './components/YogaModule';
import { SleepTracker } from './components/SleepTracker';
import { NutritionTracker } from './components/NutritionTracker';
import { ChallengesModule } from './components/ChallengesModule';
import { SmartCalendar } from './components/SmartCalendar';
import { WomensHealthModule } from './components/WomensHealthModule';
import { HealthMetricsModule } from './components/HealthMetricsModule';
import { AchievementsAndStreaks } from './components/AchievementsAndStreaks';
import { ReportsModule } from './components/ReportsModule';
import { ProfileSettingsModule } from './components/ProfileSettingsModule';
import { AssistantPanel } from './components/AssistantPanel';
import type {
  AchievementRecord,
  ChallengeGroup,
  CustomGoal,
  DailyLog,
  HealthMetric,
  HydrationEntry,
  MenstrualCycleRecord,
  NavSection,
  NutritionLog,
  SleepLog,
  UserProfile,
  YogaSessionRecord,
} from './types/wellness';

const ACCENT_CLASSES = {
  emerald: {
    activeNav: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300',
    primaryBtn: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    badgeText: 'text-emerald-600 dark:text-emerald-400',
  },
  sky: {
    activeNav: 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300',
    primaryBtn: 'bg-sky-600 hover:bg-sky-700 text-white',
    badgeText: 'text-sky-600 dark:text-sky-400',
  },
  lavender: {
    activeNav: 'bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300',
    primaryBtn: 'bg-violet-600 hover:bg-violet-700 text-white',
    badgeText: 'text-violet-600 dark:text-violet-400',
  },
};

function VitaTrackWorkspace() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);

  const [dailyLogs, setDailyLogs] = useState<DailyLog[]>([]);
  const [hydrationEntries, setHydrationEntries] = useState<HydrationEntry[]>([]);
  const [healthMetrics, setHealthMetrics] = useState<HealthMetric[]>([]);
  const [yogaSessions, setYogaSessions] = useState<YogaSessionRecord[]>([]);
  const [menstrualCycles, setMenstrualCycles] = useState<MenstrualCycleRecord[]>([]);
  const [achievements, setAchievements] = useState<AchievementRecord[]>([]);
  const [customGoals, setCustomGoals] = useState<CustomGoal[]>([]);
  const [sleepLogs, setSleepLogs] = useState<SleepLog[]>([]);
  const [nutritionLogs, setNutritionLogs] = useState<NutritionLog[]>([]);
  const [challenges, setChallenges] = useState<ChallengeGroup[]>([]);

  const [activeNav, setActiveNav] = useState<NavSection>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [badgeToast, setBadgeToast] = useState<string | null>(null);

  const unlockingRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setAuthUser(u);
      setAuthReady(true);
      if (!u) {
        setProfile(null);
        setProfileLoaded(false);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady || !authUser) return;
    const unsub = subscribeUserProfile(authUser.uid, (p) => {
      setProfile(p);
      setProfileLoaded(true);
    });
    return unsub;
  }, [authReady, authUser]);

  useEffect(() => {
    if (!authReady || !authUser || !profile) return;
    const uid = authUser.uid;
    const unsubs = [
      subscribeDailyLogs(uid, setDailyLogs),
      subscribeHydrationEntries(uid, setHydrationEntries),
      subscribeHealthMetrics(uid, setHealthMetrics),
      subscribeYogaSessions(uid, setYogaSessions),
      subscribeAchievements(uid, setAchievements),
      subscribeCustomGoals(uid, setCustomGoals),
      subscribeSleepLogs(uid, setSleepLogs),
      subscribeNutritionLogs(uid, setNutritionLogs),
      subscribeChallenges(setChallenges),
    ];
    if (profile.reproductiveHealthEnabled) {
      unsubs.push(subscribeMenstrualCycles(uid, setMenstrualCycles));
    } else {
      setMenstrualCycles([]);
    }
    return () => unsubs.forEach((fn) => fn());
  }, [authReady, authUser, profile?.uid, profile?.reproductiveHealthEnabled]);

  useEffect(() => {
    if (!profile) return;
    document.documentElement.classList.toggle('dark', profile.themeMode === 'dark');
    syncLoginStreak(profile).catch(() => {});
  }, [profile]);

  const todayStr = getTodayDateStr();
  const todayLog = useMemo(() => {
    if (!authUser) return createEmptyDailyLog('', todayStr);
    return dailyLogs.find((l) => l.date === todayStr) || createEmptyDailyLog(authUser.uid, todayStr);
  }, [dailyLogs, authUser, todayStr]);

  const latestMetric = useMemo(() => healthMetrics[0], [healthMetrics]);

  // Automatic Achievement Unlocking Engine
  useEffect(() => {
    if (!profile || !authUser) return;
    const unlockedIds = new Set(achievements.map((a) => a.badgeId));
    const ctx = {
      profile,
      todayLog,
      allDailyLogs: dailyLogs,
      yogaSessions,
      healthMetrics,
      hydrationTotalToday: todayLog.waterMl,
    };

    for (const def of BADGE_DEFINITIONS) {
      if (unlockedIds.has(def.id) || unlockingRef.current.has(def.id)) continue;
      if (def.getProgress(ctx) >= def.target) {
        unlockingRef.current.add(def.id);
        unlockAchievement(profile.uid, {
          badgeId: def.id,
          name: def.name,
          category: def.category,
          rarity: def.rarity,
          unlockedAt: new Date().toISOString(),
        }).then(() => {
          if (profile.notificationPrefs.achievements) {
            setBadgeToast(`Badge unlocked: ${def.name} (${def.rarity})`);
            window.setTimeout(() => setBadgeToast(null), 5000);
          }
        });
      }
    }
  }, [profile, authUser, todayLog, dailyLogs, yogaSessions, healthMetrics, achievements]);

  const handleQuickWater = async (amountMl: number) => {
    if (!profile) return;
    await addHydrationEntry(profile.uid, {
      date: todayStr,
      beverageType: 'water',
      amountMl,
      loggedAt: new Date().toISOString(),
    });
    await upsertDailyLog(profile.uid, dailyLogs.find((l) => l.date === todayStr), todayStr, {
      waterMl: todayLog.waterMl + amountMl,
    });
  };

  const handleQuickJoinChallenge = async (ch: ChallengeGroup) => {
    if (!profile) return;
    const periodLogs = dailyLogs.filter(
      (l) => l.date >= ch.startDate && l.date <= ch.endDate
    );
    const currentValue = periodLogs.reduce((sum, l) => {
      if (ch.metricType === 'steps') return sum + l.steps;
      if (ch.metricType === 'activeMinutes') return sum + l.activeMinutes;
      if (ch.metricType === 'yogaMinutes') return sum + l.yogaMinutes;
      return sum + l.waterMl;
    }, 0);

    const memberRef = doc(db, 'challenges', ch.challengeId, 'members', profile.uid);
    const existingSnap = await getDoc(memberRef);
    if (existingSnap.exists()) {
      await updateChallengeProgress(ch.challengeId, profile.uid, { currentValue });
    } else {
      await joinChallengeGroup(ch.challengeId, {
        uid: profile.uid,
        displayName: profile.fullName.split(' ')[0] || 'Member',
        currentValue,
        cheerCount: 0,
        statusNote: 'Joined from Dashboard',
        isPublicMember: true,
        joinedAt: new Date().toISOString(),
      });
    }
  };

  const activeReminders = useMemo(() => {
    if (!profile) return [];
    const list: { title: string; detail: string }[] = [];
    if (profile.notificationPrefs.morning && todayLog.steps < 500) {
      list.push({
        title: 'Morning Movement',
        detail: `Scheduled at ${profile.notificationPrefs.morningTime}. Start with a gentle 5-minute walk.`,
      });
    }
    if (profile.notificationPrefs.water && todayLog.waterMl < profile.dailyWaterTargetMl) {
      list.push({
        title: 'Hydration Check-in',
        detail: `${(profile.dailyWaterTargetMl - todayLog.waterMl).toLocaleString()} ml remaining toward today’s target.`,
      });
    }
    if (profile.notificationPrefs.yoga && todayLog.yogaMinutes < profile.dailyYogaTargetMin) {
      list.push({
        title: 'Yoga Practice',
        detail: `Try a ${profile.dailyYogaTargetMin}-minute guided session tailored to your goals.`,
      });
    }
    if (profile.notificationPrefs.period && profile.reproductiveHealthEnabled) {
      list.push({
        title: 'Cycle Log Opt-In Active',
        detail: 'Log symptoms or energy changes anytime in Women’s Health.',
      });
    }
    return list;
  }, [profile, todayLog]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-sm text-slate-500">
        Loading VitaTrack...
      </div>
    );
  }

  if (!authUser) {
    return <AuthScreen />;
  }

  if (!profileLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-sm text-slate-500">
        Syncing your wellness profile...
      </div>
    );
  }

  if (!profile) {
    return <OnboardingWizard user={authUser} onComplete={() => {}} />;
  }

  const accent = ACCENT_CLASSES[profile.accentTheme] || ACCENT_CLASSES.emerald;
  const showWomensHealth = profile.reproductiveHealthEnabled || profile.sexProfile === 'female';

  const navItems: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'activity', label: 'Activity', icon: Activity },
    { id: 'hydration', label: 'Hydration', icon: Droplets },
    { id: 'yoga', label: 'Yoga', icon: Sparkles },
    { id: 'sleep', label: 'Sleep', icon: Moon },
    { id: 'nutrition', label: 'Nutrition', icon: Utensils },
    { id: 'challenges', label: 'Challenges', icon: Trophy },
    { id: 'calendar', label: 'Calendar', icon: CalendarDays },
    ...(showWomensHealth
      ? [{ id: 'womens-health' as const, label: "Women's Health", icon: CalendarHeart }]
      : []),
    { id: 'health-metrics', label: 'Health Metrics', icon: HeartPulse },
    { id: 'achievements', label: 'Achievements', icon: Award },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'profile', label: 'Profile & Settings', icon: Settings },
  ];

  const currentNavLabel = navItems.find((n) => n.id === activeNav)?.label || 'Home';

  const selectNav = (id: NavSection) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-6 justify-between">
        <div className="space-y-6">
          <div className="px-2">
            <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              VitaTrack
            </span>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectNav(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? `${accent.activeNav} font-semibold`
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="px-2 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
              <UserIcon className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {profile.fullName}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {profile.habitStreak}d habit · {profile.loginStreak}d login
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 lg:hidden bg-slate-950/50 flex"
          >
            <div className="w-72 bg-white dark:bg-slate-900 h-full p-5 flex flex-col justify-between border-r border-slate-200 dark:border-slate-800">
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-lg font-bold">VitaTrack</span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close navigation"
                    className="p-1.5 rounded-lg text-slate-500"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <nav className="space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeNav === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectNav(item.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium ${
                          isActive
                            ? `${accent.activeNav} font-semibold`
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
            <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-1.5 rounded-lg text-slate-600 dark:text-slate-300"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm truncate">
              <span className="text-slate-400 hidden sm:inline">VitaTrack /</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {currentNavLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={() =>
                updateUserProfileFields(profile.uid, {
                  themeMode: profile.themeMode === 'dark' ? 'light' : 'dark',
                })
              }
              aria-label="Toggle color theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {profile.themeMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="View reminders"
              className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Bell className="w-4 h-4" />
              {activeReminders.length > 0 && (
                <span className="sr-only">{activeReminders.length} reminders</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setAssistantOpen(true)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${accent.primaryBtn}`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Assistant</span>
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg p-4 space-y-3 z-40">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Active Reminders ({activeReminders.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      setActiveNav('profile');
                    }}
                    className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    Configure
                  </button>
                </div>
                {activeReminders.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    You’re all caught up on your active reminders today.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {activeReminders.map((r) => (
                      <div
                        key={r.title}
                        className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-0.5"
                      >
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {r.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {r.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {badgeToast && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-5 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-between gap-4 text-xs font-semibold text-emerald-900 dark:text-emerald-200"
            >
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-600" />
                <span>{badgeToast}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setBadgeToast(null);
                  setActiveNav('achievements');
                }}
                className="underline"
              >
                View Gallery
              </button>
            </motion.div>
          )}

          {activeNav === 'home' && (
            <DashboardHome
              profile={profile}
              todayLog={todayLog}
              allLogs={dailyLogs}
              latestMetric={latestMetric}
              achievements={achievements}
              customGoals={customGoals}
              sleepLogs={sleepLogs}
              challenges={challenges}
              onJoinChallenge={handleQuickJoinChallenge}
              onQuickWater={handleQuickWater}
              onNavigate={setActiveNav}
            />
          )}

          {activeNav === 'activity' && (
            <ActivityTracker profile={profile} todayLog={todayLog} allLogs={dailyLogs} />
          )}

          {activeNav === 'hydration' && (
            <HydrationTracker
              profile={profile}
              todayLog={todayLog}
              allLogs={dailyLogs}
              entries={hydrationEntries}
            />
          )}

          {activeNav === 'yoga' && (
            <YogaModule
              profile={profile}
              todayLog={todayLog}
              allLogs={dailyLogs}
              sessions={yogaSessions}
            />
          )}

          {activeNav === 'sleep' && (
            <SleepTracker profile={profile} sleepLogs={sleepLogs} />
          )}

          {activeNav === 'nutrition' && (
            <NutritionTracker profile={profile} nutritionLogs={nutritionLogs} />
          )}

          {activeNav === 'challenges' && (
            <ChallengesModule
              profile={profile}
              challenges={challenges}
              allLogs={dailyLogs}
            />
          )}

          {activeNav === 'calendar' && (
            <SmartCalendar
              profile={profile}
              allLogs={dailyLogs}
              yogaSessions={yogaSessions}
              achievements={achievements}
              sleepLogs={sleepLogs}
              cycles={menstrualCycles}
            />
          )}

          {activeNav === 'womens-health' && (
            <WomensHealthModule profile={profile} cycles={menstrualCycles} />
          )}

          {activeNav === 'health-metrics' && (
            <HealthMetricsModule profile={profile} metrics={healthMetrics} />
          )}

          {activeNav === 'achievements' && (
            <AchievementsAndStreaks
              profile={profile}
              achievements={achievements}
              allLogs={dailyLogs}
              context={{
                profile,
                todayLog,
                allDailyLogs: dailyLogs,
                yogaSessions,
                healthMetrics,
                hydrationTotalToday: todayLog.waterMl,
              }}
            />
          )}

          {activeNav === 'reports' && (
            <ReportsModule
              profile={profile}
              allLogs={dailyLogs}
              metrics={healthMetrics}
              yogaSessions={yogaSessions}
              achievements={achievements}
            />
          )}

          {activeNav === 'profile' && (
            <ProfileSettingsModule
              profile={profile}
              dailyLogs={dailyLogs}
              metrics={healthMetrics}
              yogaSessions={yogaSessions}
              menstrualCycles={menstrualCycles}
              achievements={achievements}
            />
          )}
        </main>
      </div>

      <AssistantPanel
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        profile={profile}
        todayLog={todayLog}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <VitaTrackWorkspace />
    </ErrorBoundary>
  );
}
