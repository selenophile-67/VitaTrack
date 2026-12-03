import { jsPDF } from 'jspdf';
import type {
  AchievementRecord,
  DailyLog,
  HealthMetric,
  MenstrualCycleRecord,
  UserProfile,
  YogaSessionRecord,
} from '../types/wellness';

export function exportWellnessPdfReport(params: {
  periodLabel: 'Weekly' | 'Monthly';
  profile: UserProfile;
  logs: DailyLog[];
  metrics: HealthMetric[];
  yogaSessions: YogaSessionRecord[];
  achievements: AchievementRecord[];
}) {
  const { periodLabel, profile, logs, metrics, yogaSessions, achievements } = params;
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 44;
  let y = 52;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(20);
  pdf.setTextColor(15, 23, 42);
  pdf.text(`VitaTrack ${periodLabel} Wellness Report`, margin, y);
  y += 22;

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10);
  pdf.setTextColor(71, 85, 105);
  pdf.text(
    `Member: ${profile.fullName} · Goal: ${profile.primaryGoal} · Generated ${new Date().toLocaleDateString()}`,
    margin,
    y
  );
  y += 24;

  const totalSteps = logs.reduce((s, l) => s + l.steps, 0);
  const avgSteps = logs.length ? Math.round(totalSteps / logs.length) : 0;
  const totalDist = logs.reduce((s, l) => s + l.distanceKm, 0);
  const totalWater = logs.reduce((s, l) => s + l.waterMl, 0);
  const avgWater = logs.length ? Math.round(totalWater / logs.length) : 0;
  const totalActiveMin = logs.reduce((s, l) => s + l.activeMinutes + l.yogaMinutes, 0);
  const completedGoalsCount = logs.reduce((s, l) => s + l.goalsCompleted.length, 0);

  const weights = metrics
    .filter((m) => typeof m.weightKg === 'number')
    .sort((a, b) => a.date.localeCompare(b.date));
  const weightDelta =
    weights.length >= 2
      ? Number(((weights[weights.length - 1].weightKg || 0) - (weights[0].weightKg || 0)).toFixed(1))
      : 0;

  pdf.setDrawColor(226, 232, 240);
  pdf.line(margin, y, 550, y);
  y += 22;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(13);
  pdf.setTextColor(15, 23, 42);
  pdf.text('Summary Highlights', margin, y);
  y += 20;

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10.5);
  pdf.setTextColor(30, 41, 59);
  const lines = [
    `Total Steps: ${totalSteps.toLocaleString()} steps (Daily average: ${avgSteps.toLocaleString()} steps)`,
    `Total Distance Travelled: ${totalDist.toFixed(2)} km`,
    `Total Water Consumed: ${totalWater.toLocaleString()} ml (Daily average: ${avgWater.toLocaleString()} ml)`,
    `Completed Yoga Sessions: ${yogaSessions.filter((s) => s.completed).length} sessions`,
    `Active & Yoga Duration: ${totalActiveMin} minutes`,
    `Weight Change in Period: ${weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg (Current: ${profile.currentWeightKg} kg)`,
    `Daily Goal Check-ins Completed: ${completedGoalsCount}`,
    `Streaks: ${profile.loginStreak}-day login streak · ${profile.habitStreak}-day healthy habit streak`,
    `Badges Unlocked: ${achievements.length} badges`,
  ];

  for (const line of lines) {
    pdf.text(`•  ${line}`, margin, y);
    y += 18;
  }

  y += 14;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(13);
  pdf.text('Daily Activity Log', margin, y);
  y += 18;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.5);
  pdf.text('Date', margin, y);
  pdf.text('Steps', margin + 95, y);
  pdf.text('Distance', margin + 165, y);
  pdf.text('Water', margin + 235, y);
  pdf.text('Yoga', margin + 305, y);
  pdf.text('Active Min', margin + 365, y);
  pdf.text('Goals Done', margin + 440, y);
  y += 14;

  pdf.setFont('helvetica', 'normal');
  for (const log of logs.slice(0, 18)) {
    if (y > 760) {
      pdf.addPage();
      y = 50;
    }
    pdf.text(log.date, margin, y);
    pdf.text(log.steps.toLocaleString(), margin + 95, y);
    pdf.text(`${log.distanceKm.toFixed(2)} km`, margin + 165, y);
    pdf.text(`${log.waterMl.toLocaleString()} ml`, margin + 235, y);
    pdf.text(`${log.yogaMinutes} min`, margin + 305, y);
    pdf.text(`${log.activeMinutes} min`, margin + 365, y);
    pdf.text(`${log.goalsCompleted.length}`, margin + 440, y);
    y += 16;
  }

  y += 16;
  pdf.setFontSize(8.5);
  pdf.setTextColor(100, 116, 139);
  pdf.text(
    'Note: VitaTrack reports reflect self-logged, sensor-estimated, or synced wellness records and are not medical diagnoses.',
    margin,
    Math.min(y, 800)
  );

  pdf.save(`vitatrack-${periodLabel.toLowerCase()}-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportAllUserDataJson(data: {
  profile: UserProfile;
  dailyLogs: DailyLog[];
  healthMetrics: HealthMetric[];
  yogaSessions: YogaSessionRecord[];
  menstrualCycles: MenstrualCycleRecord[];
  achievements: AchievementRecord[];
}) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `vitatrack-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
