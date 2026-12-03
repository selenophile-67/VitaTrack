import type {
  ActivityLevel,
  BadgeRarity,
  DailyLog,
  FitnessLevel,
  HealthMetric,
  MenstrualCycleRecord,
  SleepLog,
  UserProfile,
  YogaSessionRecord,
} from '../types/wellness';

export const FITNESS_GOALS = [
  'Weight loss',
  'Weight gain',
  'Muscle building',
  'Maintaining fitness',
  'Improving stamina',
  'Improving flexibility',
  'Improving cardiovascular health',
  'Stress reduction',
  'General wellness',
  'Healthy aging',
] as const;

export const COMMON_CONDITIONS = [
  'Knee or joint sensitivity',
  'Lower back stiffness',
  'Asthma / respiratory sensitivity',
  'Hypertension / blood pressure management',
  'Type 1 or Type 2 diabetes',
  'Balance or mobility support',
  'Neck or shoulder tension',
] as const;

export const DIETARY_PREFERENCES = [
  'Balanced / No restriction',
  'Vegetarian',
  'Vegan',
  'Pescatarian',
  'Gluten-free',
  'Dairy-free',
  'High-protein',
  'Mediterranean',
] as const;

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDateOffsetStr(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function calculateAge(dob: string): number {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return 28;
  const [year, month, day] = dob.split('-').map(Number);
  const today = new Date();
  let age = today.getFullYear() - year;
  const mDiff = today.getMonth() + 1 - month;
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < day)) {
    age--;
  }
  return Math.max(5, Math.min(120, age));
}

export function getAgeCohort(age: number): 'youth' | 'young_adult' | 'adult' | 'senior' {
  if (age < 18) return 'youth';
  if (age < 30) return 'young_adult';
  if (age < 60) return 'adult';
  return 'senior';
}

export function recommendInitialTargets(params: {
  age: number;
  weightKg: number;
  fitnessLevel: FitnessLevel;
  activityLevel: ActivityLevel;
  pregnancyStatus: 'none' | 'pregnant' | 'postpartum';
  hasJointLimitation: boolean;
}) {
  let stepTarget = 7500;
  if (params.fitnessLevel === 'Beginner') stepTarget = 5500;
  if (params.fitnessLevel === 'Advanced') stepTarget = 10000;
  if (params.activityLevel === 'Sedentary') stepTarget = Math.min(stepTarget, 5500);
  if (params.activityLevel === 'Very Active') stepTarget = Math.max(stepTarget, 10000);
  if (params.age >= 65 || params.hasJointLimitation) {
    stepTarget = Math.min(stepTarget, 6000);
  }
  if (params.age < 18) {
    stepTarget = Math.min(Math.max(stepTarget, 6500), 9000);
  }

  // Hydration baseline ~30-35 ml/kg bounded sensibly, adjusted for activity & pregnancy
  let waterTargetMl = Math.round((params.weightKg * 32) / 100) * 100;
  if (params.activityLevel === 'Moderately Active') waterTargetMl += 200;
  if (params.activityLevel === 'Very Active') waterTargetMl += 400;
  if (params.pregnancyStatus === 'pregnant' || params.pregnancyStatus === 'postpartum') {
    waterTargetMl += 300;
  }
  waterTargetMl = Math.max(1400, Math.min(3500, waterTargetMl));

  const yogaTargetMin =
    params.fitnessLevel === 'Beginner' ? 15 : params.fitnessLevel === 'Intermediate' ? 20 : 30;
  const activeTargetMin =
    params.age < 18 ? 45 : params.fitnessLevel === 'Beginner' ? 25 : params.fitnessLevel === 'Intermediate' ? 35 : 45;

  return {
    dailyStepTarget: stepTarget,
    dailyWaterTargetMl: waterTargetMl,
    dailyYogaTargetMin: yogaTargetMin,
    dailyActiveTargetMin: activeTargetMin,
  };
}

export function estimateDistanceKm(steps: number, heightCm: number): number {
  const strideMeters = (heightCm * 0.415) / 100;
  return Number(((steps * strideMeters) / 1000).toFixed(2));
}

export function estimateCaloriesBurned(steps: number, weightKg: number, activeMinutes: number): number {
  const stepCal = steps * 0.04 * (weightKg / 70);
  const minuteCal = activeMinutes * 3.2 * (weightKg / 70);
  return Math.round(Math.max(stepCal, (stepCal + minuteCal) / 2));
}

export interface BmiInterpretation {
  bmi: number;
  category: string;
  guidance: string;
  isPediatric: boolean;
}

export function interpretBmi(weightKg: number, heightCm: number, age: number): BmiInterpretation {
  const hMeters = heightCm / 100;
  const bmi = Number((weightKg / (hMeters * hMeters)).toFixed(1));

  if (age < 18) {
    return {
      bmi,
      category: 'Pediatric Growth Reference',
      guidance:
        'For ages under 18, BMI is interpreted using age- and sex-specific pediatric growth percentiles (CDC/WHO) rather than adult thresholds. Focus on balanced nutrition, play, and consistent movement.',
      isPediatric: true,
    };
  }

  if (bmi < 18.5) {
    return {
      bmi,
      category: 'Below standard adult range',
      guidance:
        'Consider nourishing meals, strength-building habits, and consulting a healthcare professional if unintentional weight changes occur.',
      isPediatric: false,
    };
  }
  if (bmi < 25) {
    return {
      bmi,
      category: 'Balanced adult range',
      guidance:
        'Your BMI sits within the standard adult reference range. Keep prioritizing energy, strength, and sustainable daily habits.',
      isPediatric: false,
    };
  }
  if (bmi < 30) {
    return {
      bmi,
      category: 'Above standard adult range',
      guidance:
        'BMI does not distinguish muscle from fat mass. Pair weight trends with waist measurements, stamina, and daily energy levels.',
      isPediatric: false,
    };
  }
  return {
    bmi,
    category: 'Elevated adult range',
    guidance:
      'Focus on sustainable, compassionate steps like daily walking, hydration, and low-impact mobility alongside guidance from your care provider.',
    isPediatric: false,
  };
}

export function getPersonalizedGreeting(profile: UserProfile, completionPct: number): string {
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = profile.fullName.split(' ')[0] || 'there';

  if (completionPct >= 100) {
    return `${timeGreeting}, ${firstName}! You've reached 100% of your daily wellness targets. Take time to rest and celebrate your consistency.`;
  }
  if (completionPct >= 60) {
    return `${timeGreeting}, ${firstName}! You've completed ${completionPct}% of your daily activity goal. Just a little more to reach your target!`;
  }
  if (profile.pregnancyStatus === 'pregnant' || profile.pregnancyStatus === 'postpartum') {
    return `${timeGreeting}, ${firstName}. Listen to your body today—gentle hydration and comfortable movement are both wins.`;
  }
  return `${timeGreeting}, ${firstName}. Steady habits build lasting vitality. Let's take today one step and one glass at a time.`;
}

export interface PersonalizedInsight {
  title: string;
  body: string;
  focusTag: string;
}

export function getPersonalizationInsights(profile: UserProfile): PersonalizedInsight[] {
  const cohort = getAgeCohort(profile.age);
  const insights: PersonalizedInsight[] = [];

  if (cohort === 'youth') {
    insights.push({
      title: 'Youth Mobility & Active Play',
      body: 'Prioritize enjoyable sports, posture-building yoga, and steady hydration rather than restrictive fitness metrics.',
      focusTag: 'Age-Appropriate Plan',
    });
  } else if (cohort === 'senior') {
    insights.push({
      title: 'Balance, Joint Mobility & Chair Yoga',
      body: 'Low-impact movement, seated spinal twists, and supported balance work protect joint comfort and everyday stability.',
      focusTag: 'Healthy Aging',
    });
  } else {
    insights.push({
      title: `${profile.primaryGoal} Focus (${profile.fitnessLevel})`,
      body: `Your ${profile.dailyStepTarget.toLocaleString()} daily step goal and ${profile.dailyYogaTargetMin}-minute mobility plan are calibrated to your ${profile.activityLevel.toLowerCase()} baseline.`,
      focusTag: 'Goal Calibration',
    });
  }

  if (profile.pregnancyStatus !== 'none') {
    insights.push({
      title: profile.pregnancyStatus === 'pregnant' ? 'Prenatal Safety Mode Active' : 'Postpartum Recovery Mode Active',
      body: 'High-impact poses and deep abdominal compression are automatically filtered out. Confirm new exercise routines with your OB/GYN or midwife.',
      focusTag: 'Maternal Safety',
    });
  }

  if (profile.healthConditions && profile.healthConditions.length > 0) {
    insights.push({
      title: 'Adaptive Safety Adjustments',
      body: `Recommendations account for: ${profile.healthConditions.slice(0, 3).join(', ')}. Choose lower-impact variations whenever needed.`,
      focusTag: 'Limitation-Aware',
    });
  }

  return insights;
}

export interface YogaPose {
  id: string;
  name: string;
  sanskrit?: string;
  category:
    | 'Beginner Yoga'
    | 'Flexibility Yoga'
    | 'Stress Relief Yoga'
    | 'Senior Citizen Yoga'
    | 'Fitness and Strength Yoga';
  imageUrl: string;
  description: string;
  steps: string[];
  durationSec: number;
  difficulty: 'Gentle' | 'Beginner' | 'Intermediate';
  benefits: string[];
  precautions: string;
  recommendedFor: ('youth' | 'young_adult' | 'adult' | 'senior' | 'menstrual' | 'prenatal_safe')[];
}

export const YOGA_POSES: YogaPose[] = [
  // A. Beginner Yoga
  {
    id: 'tadasana',
    name: 'Tadasana (Mountain Pose)',
    sanskrit: 'Tadasana',
    category: 'Beginner Yoga',
    imageUrl: '/src/assets/images/yoga_beginner_mountain_1796303598003.jpg',
    description: 'Foundational standing posture that aligns the spine, grounds the feet, and calms breathing.',
    steps: [
      'Stand tall with feet hip-width apart and weight evenly balanced across both heels and toes.',
      'Engage your thighs gently, lengthen your tailbone toward the floor, and lift your chest.',
      'Relax shoulders down away from your ears with palms facing slightly forward.',
      'Breathe slowly in and out through the nose for 6 to 8 steady breaths.',
    ],
    durationSec: 120,
    difficulty: 'Gentle',
    benefits: ['Improves posture and spinal alignment', 'Builds foundational body awareness', 'Supports calm steady breathing'],
    precautions: 'Stand near a wall or sturdy chair if you experience dizziness or balance unsteadiness.',
    recommendedFor: ['youth', 'young_adult', 'adult', 'senior', 'menstrual', 'prenatal_safe'],
  },
  {
    id: 'vrikshasana',
    name: 'Vrikshasana (Tree Pose)',
    sanskrit: 'Vrikshasana',
    category: 'Beginner Yoga',
    imageUrl: '/src/assets/images/yoga_beginner_mountain_1796303598003.jpg',
    description: 'Single-leg standing balance pose strengthening ankles, calves, and mental focus.',
    steps: [
      'Begin in Mountain Pose and shift your weight steadily onto your left foot.',
      'Place the sole of your right foot gently against your left ankle or calf (avoid pressing directly onto the knee joint).',
      'Bring palms together at heart center or reach arms overhead like branches.',
      'Hold steady while fixing your gaze on a stationary point, then switch sides.',
    ],
    durationSec: 120,
    difficulty: 'Beginner',
    benefits: ['Strengthens legs and ankles', 'Improves balance and coordination', 'Sharpens concentration'],
    precautions: 'Keep a chair or wall within fingertip reach. Avoid placing the foot directly against the side of the knee.',
    recommendedFor: ['youth', 'young_adult', 'adult', 'prenatal_safe'],
  },
  {
    id: 'balasana',
    name: 'Balasana (Child’s Pose)',
    sanskrit: 'Balasana',
    category: 'Beginner Yoga',
    imageUrl: '/src/assets/images/yoga_restorative_calm_1796303598731.jpg',
    description: 'Resting floor posture that gently lengthens the lower back, hips, and shoulders.',
    steps: [
      'Kneel on your mat with big toes touching and knees comfortably wide.',
      'Exhale and slowly fold your torso forward over your thighs, resting your forehead on the mat or a folded blanket.',
      'Extend your arms forward or rest them softly alongside your legs.',
      'Breathe into your back ribs, letting tension release with every exhale.',
    ],
    durationSec: 180,
    difficulty: 'Gentle',
    benefits: ['Releases lower back and hip tension', 'Calms the nervous system', 'Helpful during gentle menstrual recovery'],
    precautions: 'Place a folded blanket under knees or ankles if sensitive. Widen knees generously during pregnancy.',
    recommendedFor: ['youth', 'young_adult', 'adult', 'menstrual', 'prenatal_safe'],
  },
  {
    id: 'bhujangasana',
    name: 'Bhujangasana (Cobra Pose)',
    sanskrit: 'Bhujangasana',
    category: 'Beginner Yoga',
    imageUrl: '/src/assets/images/yoga_flexibility_flow_1796303597512.jpg',
    description: 'Gentle prone backbend that opens the chest and strengthens the upper back.',
    steps: [
      'Lie comfortably on your stomach with tops of feet resting on the mat and hands placed beneath your shoulders.',
      'Press the tops of your feet and pelvis gently down while inhaling to lift your chest a few inches.',
      'Keep elbows close to your ribs and shoulders relaxed away from your ears.',
      'Hold for 3 to 5 breaths without straining the lower back, then slowly lower.',
    ],
    durationSec: 120,
    difficulty: 'Beginner',
    benefits: ['Counteracts desk posture', 'Strengthens spinal extensors', 'Opens chest and lungs'],
    precautions: 'Skip prone belly poses during pregnancy or acute lower-back pain; choose Cat-Cow instead.',
    recommendedFor: ['youth', 'young_adult', 'adult'],
  },
  {
    id: 'trikonasana',
    name: 'Trikonasana (Triangle Pose)',
    sanskrit: 'Trikonasana',
    category: 'Beginner Yoga',
    imageUrl: '/src/assets/images/yoga_strength_warrior_1796303598653.jpg',
    description: 'Standing side-body stretch that opens hamstrings, hips, and shoulders.',
    steps: [
      'Step feet wide apart; turn your front foot forward and back foot slightly inward.',
      'Extend arms out to shoulder height and reach forward over the front leg.',
      'Lower your front hand onto your shin, ankle, or a yoga block while lifting the top arm skyward.',
      'Keep both sides of your waist long and breathe steadily before switching sides.',
    ],
    durationSec: 150,
    difficulty: 'Beginner',
    benefits: ['Stretches hamstrings and side waist', 'Builds leg stability', 'Encourages open thoracic breathing'],
    precautions: 'Use a block under the lower hand to avoid rounding the spine. Micro-bend the front knee if tight.',
    recommendedFor: ['youth', 'young_adult', 'adult', 'prenatal_safe'],
  },
  {
    id: 'sukhasana',
    name: 'Sukhasana (Easy Seated Pose)',
    sanskrit: 'Sukhasana',
    category: 'Beginner Yoga',
    imageUrl: '/src/assets/images/yoga_restorative_calm_1796303598731.jpg',
    description: 'Comfortable cross-legged seated posture for mindfulness, posture, and breathwork.',
    steps: [
      'Sit on the edge of a folded blanket or cushion so your hips sit slightly higher than your knees.',
      'Cross your shins comfortably and let knees drop softly outward.',
      'Stack your head over your heart and heart over your pelvis with hands resting on your thighs.',
      'Maintain slow, even inhalations and exhalations.',
    ],
    durationSec: 180,
    difficulty: 'Gentle',
    benefits: ['Reduces mental fatigue', 'Encourages upright spinal posture', 'Prepares mind for focused breathing'],
    precautions: 'Elevate hips on a pillow or sit on a chair if knees or hips feel pinched.',
    recommendedFor: ['youth', 'young_adult', 'adult', 'senior', 'menstrual', 'prenatal_safe'],
  },

  // B. Flexibility Yoga
  {
    id: 'cat-cow',
    name: 'Cat-Cow Pose (Marjaryasana-Bitilasana)',
    category: 'Flexibility Yoga',
    imageUrl: '/src/assets/images/yoga_flexibility_flow_1796303597512.jpg',
    description: 'Synchronized spinal flexion and extension that warms up the spine and relieves stiffness.',
    steps: [
      'Start on hands and knees with wrists under shoulders and knees under hips.',
      'Inhale: gently drop your belly, broaden collarbones, and look slightly forward (Cow).',
      'Exhale: press into your palms, round your upper back toward the ceiling, and tuck chin gently (Cat).',
      'Flow smoothly with each breath for 8 to 12 cycles.',
    ],
    durationSec: 180,
    difficulty: 'Gentle',
    benefits: ['Increases spinal mobility', 'Eases lower-back and neck tension', 'Coordinates breath with movement'],
    precautions: 'Pad knees with a blanket if needed. Perform seated on a chair if wrist pressure is uncomfortable.',
    recommendedFor: ['youth', 'young_adult', 'adult', 'menstrual', 'prenatal_safe'],
  },
  {
    id: 'butterfly-pose',
    name: 'Butterfly Pose (Baddha Konasana)',
    category: 'Flexibility Yoga',
    imageUrl: '/src/assets/images/yoga_flexibility_flow_1796303597512.jpg',
    description: 'Seated hip-opener that gently stretches inner thighs, groin, and lower back.',
    steps: [
      'Sit upright with legs extended, then bend knees and bring the soles of your feet together.',
      'Hold your ankles or shins and lengthen upward through the crown of your head.',
      'Allow knees to relax gently toward the floor without forcing them down.',
      'Optional: hinge slightly forward from the hips with a long spine.',
    ],
    durationSec: 180,
    difficulty: 'Gentle',
    benefits: ['Opens tight hips', 'Relieves lower-body stiffness', 'Soothing during menstrual comfort routines'],
    precautions: 'Slide feet further away from your body or support outer thighs with cushions if knees feel strained.',
    recommendedFor: ['youth', 'young_adult', 'adult', 'menstrual', 'prenatal_safe'],
  },
  {
    id: 'downward-dog',
    name: 'Downward-Facing Dog (Adho Mukha Svanasana)',
    category: 'Flexibility Yoga',
    imageUrl: '/src/assets/images/yoga_flexibility_flow_1796303597512.jpg',
    description: 'Full-body stretch lengthening calves, hamstrings, and shoulders while energizing the body.',
    steps: [
      'From tabletop position, tuck your toes and lift your hips up and back into an inverted V shape.',
      'Spread fingers wide and press evenly through palms to lengthen your spine.',
      'Bend knees slightly and pedal one heel toward the floor at a time to ease calves.',
      'Keep your neck relaxed between upper arms and breathe steadily.',
    ],
    durationSec: 150,
    difficulty: 'Beginner',
    benefits: ['Stretches entire posterior chain', 'Builds upper-body endurance', 'Relieves stiffness from prolonged sitting'],
    precautions: 'Avoid prolonged holds with uncontrolled high blood pressure, wrist pain, or late-stage dizziness.',
    recommendedFor: ['youth', 'young_adult', 'adult'],
  },
  {
    id: 'seated-forward-bend',
    name: 'Seated Forward Bend (Paschimottanasana)',
    category: 'Flexibility Yoga',
    imageUrl: '/src/assets/images/yoga_flexibility_flow_1796303597512.jpg',
    description: 'Calm seated stretch targeting hamstrings and back muscles with mindful breath.',
    steps: [
      'Sit tall with both legs extended forward and toes gently flexed upward.',
      'Bend knees slightly if hamstrings feel tight so your lower back stays long.',
      'Inhale to lift your chest; exhale to hinge forward from your hip creases, resting hands on shins or thighs.',
      'Avoid pulling forcefully; let gravity deepen the stretch gradually.',
    ],
    durationSec: 180,
    difficulty: 'Beginner',
    benefits: ['Lengthens hamstrings and spine', 'Calms busy thoughts', 'Improves seated posture flexibility'],
    precautions: 'Keep knees bent with a rolled towel underneath if you have sciatica or disc sensitivity.',
    recommendedFor: ['youth', 'young_adult', 'adult', 'menstrual'],
  },

  // C. Stress Relief Yoga
  {
    id: 'childs-pose-restorative',
    name: 'Supported Child’s Pose',
    category: 'Stress Relief Yoga',
    imageUrl: '/src/assets/images/yoga_restorative_calm_1796303598731.jpg',
    description: 'Deeply restorative posture using pillows or blankets to quiet stress and soften breathing.',
    steps: [
      'Place a cushion or folded blanket lengthwise in front of your knees.',
      'Rest your torso and cheek comfortably on the support while hugging the cushion lightly.',
      'Close your eyes or soften your gaze, releasing jaw and shoulder tension.',
      'Rest here for 2 to 3 minutes, turning your head halfway through.',
    ],
    durationSec: 240,
    difficulty: 'Gentle',
    benefits: ['Activates relaxation response', 'Eases fatigue and tension', 'Supportive for low-energy days'],
    precautions: 'Adjust cushion height so there is zero discomfort in hips, knees, or neck.',
    recommendedFor: ['youth', 'young_adult', 'adult', 'senior', 'menstrual', 'prenatal_safe'],
  },
  {
    id: 'legs-up-wall',
    name: 'Legs-Up-the-Wall (Viparita Karani)',
    category: 'Stress Relief Yoga',
    imageUrl: '/src/assets/images/yoga_restorative_calm_1796303598731.jpg',
    description: 'Gentle restorative inversion that eases tired legs and supports evening relaxation.',
    steps: [
      'Sit sideways next to a clear wall, then gently swing your legs up the wall as you recline onto your back.',
      'Position hips a few inches away from the wall so your hamstrings remain relaxed.',
      'Rest arms out to the sides with palms facing upward.',
      'Stay for 3 to 5 minutes with slow belly breathing.',
    ],
    durationSec: 240,
    difficulty: 'Gentle',
    benefits: ['Relieves leg fatigue after walking', 'Encourages calm parasympathetic recovery', 'Eases lower-back pressure'],
    precautions: 'Place a pillow under your hips or bend knees onto a chair seat if flat-on-back feels uncomfortable (especially later in pregnancy).',
    recommendedFor: ['youth', 'young_adult', 'adult', 'senior', 'menstrual'],
  },
  {
    id: 'savasana',
    name: 'Corpse Pose (Savasana)',
    category: 'Stress Relief Yoga',
    imageUrl: '/src/assets/images/yoga_restorative_calm_1796303598731.jpg',
    description: 'Guided full-body relaxation pose designed to integrate your practice and restore focus.',
    steps: [
      'Lie comfortably on your back (or on your left side with a pillow between knees if preferred).',
      'Let feet fall open naturally and rest arms slightly away from your torso.',
      'Scan slowly from forehead to toes, consciously softening each muscle group.',
      'Remain still and breathe naturally for 3 to 5 minutes.',
    ],
    durationSec: 240,
    difficulty: 'Gentle',
    benefits: ['Reduces perceived stress', 'Lowers muscle tension', 'Supports sleep hygiene'],
    precautions: 'Use side-lying support during pregnancy or bolster under knees for lower-back comfort.',
    recommendedFor: ['youth', 'young_adult', 'adult', 'senior', 'menstrual', 'prenatal_safe'],
  },
  {
    id: 'alternate-nostril-breathing',
    name: 'Alternate Nostril Breathing (Nadi Shodhana)',
    category: 'Stress Relief Yoga',
    imageUrl: '/src/assets/images/yoga_restorative_calm_1796303598731.jpg',
    description: 'Balanced seated breathwork technique promoting steady focus and mental clarity.',
    steps: [
      'Sit upright in Easy Pose or on a supportive chair with relaxed shoulders.',
      'Gently close your right nostril with your right thumb and inhale smoothly through the left nostril (4 counts).',
      'Close the left nostril with your ring finger, release the thumb, and exhale gently through the right nostril (4 counts).',
      'Inhale right, switch, and exhale left to complete one gentle cycle without holding the breath.',
    ],
    durationSec: 180,
    difficulty: 'Gentle',
    benefits: ['Steadies breathing rhythm', 'Promotes calm alertness', 'Ideal before sleep or after stressful tasks'],
    precautions: 'Never force or retain breath if dizzy, congested, pregnant, or experiencing shortness of breath; breathe naturally instead.',
    recommendedFor: ['youth', 'young_adult', 'adult', 'senior', 'menstrual', 'prenatal_safe'],
  },

  // D. Senior Citizen Yoga
  {
    id: 'chair-yoga-flow',
    name: 'Chair Yoga Reach & Flow',
    category: 'Senior Citizen Yoga',
    imageUrl: '/src/assets/images/yoga_senior_chair_1796303597670.jpg',
    description: 'Accessible seated sequence opening shoulders, ribs, and upper back safely from a sturdy chair.',
    steps: [
      'Sit firmly toward the front half of a sturdy, armless chair with both feet flat on the floor.',
      'Inhale and sweep your right arm smoothly overhead for a gentle side stretch while holding the chair edge with your left hand.',
      'Exhale to return to center and repeat smoothly on the opposite side.',
      'Move only within a comfortable, pain-free range of motion.',
    ],
    durationSec: 180,
    difficulty: 'Gentle',
    benefits: ['Improves shoulder mobility', 'Safe without getting onto the floor', 'Enhances posture and rib expansion'],
    precautions: 'Use a non-rolling chair on a flat surface. Stop if you feel sharp joint pain or lightheadedness.',
    recommendedFor: ['senior', 'adult', 'prenatal_safe'],
  },
  {
    id: 'seated-mountain',
    name: 'Seated Mountain Pose',
    category: 'Senior Citizen Yoga',
    imageUrl: '/src/assets/images/yoga_senior_chair_1796303597670.jpg',
    description: 'Foundational chair posture strengthening core alignment and breathing capacity.',
    steps: [
      'Sit tall with feet hip-width apart and ankles stacked directly beneath your knees.',
      'Press feet lightly into the floor and lengthen upward through the spine.',
      'Roll shoulders gently back and down, resting hands on thighs or raising arms to comfortable height.',
      'Take 6 slow, deep breaths.',
    ],
    durationSec: 120,
    difficulty: 'Gentle',
    benefits: ['Builds postural endurance', 'Supports core stability', 'Safe baseline for every fitness level'],
    precautions: 'Keep a cushion behind your lower back if extra lumbar support is helpful.',
    recommendedFor: ['senior', 'adult', 'prenatal_safe'],
  },
  {
    id: 'gentle-neck-stretches',
    name: 'Gentle Neck Stretches',
    category: 'Senior Citizen Yoga',
    imageUrl: '/src/assets/images/yoga_senior_chair_1796303597670.jpg',
    description: 'Slow, controlled neck releases designed to ease upper-shoulder stiffness safely.',
    steps: [
      'Sit upright with shoulders relaxed away from your ears.',
      'Exhale and tilt your right ear softly toward your right shoulder without lifting the shoulder.',
      'Hold for 3 slow breaths, return gently to center, then switch to the left side.',
      'Finish by nodding chin slightly toward chest and lifting back to neutral.',
    ],
    durationSec: 120,
    difficulty: 'Gentle',
    benefits: ['Eases neck and upper-trapezius tightness', 'Improves comfortable range of motion', 'Supports tension relief'],
    precautions: 'Avoid rolling the head backward or forcing any stretch. Move slowly and stop if tingling occurs.',
    recommendedFor: ['senior', 'adult', 'youth', 'young_adult', 'prenatal_safe'],
  },
  {
    id: 'seated-spinal-twist',
    name: 'Seated Spinal Twist',
    category: 'Senior Citizen Yoga',
    imageUrl: '/src/assets/images/yoga_senior_chair_1796303597670.jpg',
    description: 'Supportive chair twist that gently mobilizes the mid-back and eases stiffness.',
    steps: [
      'Sit sideways or forward on your chair with feet planted evenly on the floor.',
      'Inhale to lengthen your spine tall.',
      'Exhale and rotate gently from your ribcage to the right, resting hands lightly on your outer thigh and chair back.',
      'Hold for 4 breaths, unwind slowly, and repeat to the left.',
    ],
    durationSec: 150,
    difficulty: 'Gentle',
    benefits: ['Promotes mid-back mobility', 'Aids postural comfort', 'Accessible without floor kneeling'],
    precautions: 'Keep twists gentle and avoid pulling sharply with your arms; avoid deep closed twists during pregnancy.',
    recommendedFor: ['senior', 'adult'],
  },
  {
    id: 'supported-standing-balance',
    name: 'Supported Standing Balance',
    category: 'Senior Citizen Yoga',
    imageUrl: '/src/assets/images/yoga_senior_chair_1796303597670.jpg',
    description: 'Fall-prevention balance drill using a sturdy chair back for confident lower-body control.',
    steps: [
      'Stand behind a sturdy chair with both hands resting lightly on the backrest.',
      'Practice slow heel raises onto the balls of your feet, lowering with control for 8 repetitions.',
      'Next, shift weight onto one leg and lift the opposite heel slightly off the floor for 10 seconds per side.',
      'Keep eyes focused ahead and knees soft.',
    ],
    durationSec: 180,
    difficulty: 'Gentle',
    benefits: ['Strengthens ankles and calves', 'Supports fall-prevention confidence', 'Improves daily walking stability'],
    precautions: 'Always keep a sturdy non-wheeled chair or counter directly in front of you.',
    recommendedFor: ['senior', 'adult', 'prenatal_safe'],
  },

  // E. Fitness and Strength Yoga
  {
    id: 'plank-pose',
    name: 'Plank Pose (Phalakasana)',
    category: 'Fitness and Strength Yoga',
    imageUrl: '/src/assets/images/yoga_strength_warrior_1796303598653.jpg',
    description: 'Core and upper-body strength posture building endurance across shoulders, back, and abdominals.',
    steps: [
      'Start on hands and knees with wrists directly beneath shoulders.',
      'Step feet back (or keep knees lowered for a supportive modification) to form a straight line from head to heels.',
      'Engage your core, press the floor gently away, and keep neck aligned with your spine.',
      'Hold for 20 to 45 seconds per set, resting briefly between rounds.',
    ],
    durationSec: 120,
    difficulty: 'Intermediate',
    benefits: ['Strengthens core stabilizers', 'Builds shoulder and arm endurance', 'Supports athletic posture'],
    precautions: 'Lower knees to the mat or practice incline plank against a wall/chair if wrists, back, or prenatal core comfort require modification.',
    recommendedFor: ['youth', 'young_adult', 'adult'],
  },
  {
    id: 'warrior-1',
    name: 'Warrior I (Virabhadrasana I)',
    category: 'Fitness and Strength Yoga',
    imageUrl: '/src/assets/images/yoga_strength_warrior_1796303598653.jpg',
    description: 'Grounding strength stance opening hip flexors while building leg power and chest lift.',
    steps: [
      'Step one foot back about 3 feet, angling the back heel down at 45 degrees.',
      'Bend your front knee directly over your front ankle while keeping hips squared forward.',
      'Inhale and reach arms overhead with relaxed shoulders.',
      'Hold for 5 steady breaths before stepping forward and switching legs.',
    ],
    durationSec: 150,
    difficulty: 'Beginner',
    benefits: ['Strengthens quadriceps and glutes', 'Stretches calves and hip flexors', 'Builds stamina'],
    precautions: 'Shorten your stance or keep hands on hips if lower back or shoulders feel strained.',
    recommendedFor: ['youth', 'young_adult', 'adult', 'prenatal_safe'],
  },
  {
    id: 'warrior-2',
    name: 'Warrior II (Virabhadrasana II)',
    category: 'Fitness and Strength Yoga',
    imageUrl: '/src/assets/images/yoga_strength_warrior_1796303598653.jpg',
    description: 'Strong open-hip standing pose cultivating leg stamina, shoulder tone, and steady focus.',
    steps: [
      'Step feet wide apart; point front toes straight forward and back foot slightly inward.',
      'Bend your front knee cleanly over your ankle while keeping the back leg strong and straight.',
      'Extend arms parallel to the floor and gaze softly over your front fingertips.',
      'Hold for 5 to 8 breaths, then switch sides.',
    ],
    durationSec: 150,
    difficulty: 'Beginner',
    benefits: ['Builds lower-body endurance', 'Opens hips and chest', 'Improves postural stamina'],
    precautions: 'Keep the front knee tracking toward the middle toes rather than collapsing inward.',
    recommendedFor: ['youth', 'young_adult', 'adult', 'prenatal_safe'],
  },
  {
    id: 'bridge-pose',
    name: 'Bridge Pose (Setu Bandhasana)',
    category: 'Fitness and Strength Yoga',
    imageUrl: '/src/assets/images/yoga_strength_warrior_1796303598653.jpg',
    description: 'Supine glute and posterior-chain strengthener that gently opens the front hips and chest.',
    steps: [
      'Lie on your back with knees bent and feet planted hip-width apart near your glutes.',
      'Press evenly through heels and feet to lift your hips slowly until thighs and torso align.',
      'Keep knees pointing straight ahead and gaze fixed toward the ceiling (do not turn your head side to side).',
      'Hold for 4 to 6 breaths, then lower vertebra by vertebra.',
    ],
    durationSec: 150,
    difficulty: 'Beginner',
    benefits: ['Strengthens glutes and hamstrings', 'Counteracts prolonged sitting', 'Supports lower-back stability'],
    precautions: 'Do not turn your neck while hips are lifted. Avoid prolonged supine holds later in pregnancy.',
    recommendedFor: ['youth', 'young_adult', 'adult', 'menstrual'],
  },
  {
    id: 'chair-pose',
    name: 'Chair Pose (Utkatasana)',
    category: 'Fitness and Strength Yoga',
    imageUrl: '/src/assets/images/yoga_strength_warrior_1796303598653.jpg',
    description: 'Energizing lower-body strength pose targeting thighs, glutes, and ankles.',
    steps: [
      'Stand with feet hip-width apart and weight grounded in your heels.',
      'Exhale, bend your knees, and sit hips back as if lowering toward an invisible chair.',
      'Reach arms forward or overhead with chest lifted and core gently engaged.',
      'Hold for 4 to 6 breaths, then press evenly through heels to stand tall.',
    ],
    durationSec: 120,
    difficulty: 'Intermediate',
    benefits: ['Strengthens quadriceps and glutes', 'Elevates heart rate gently', 'Builds ankle and knee stability'],
    precautions: 'Keep sit depth shallow or practice with your back supported against a wall if knees are sensitive.',
    recommendedFor: ['youth', 'young_adult', 'adult'],
  },
];

export function getRecommendedYogaPoses(profile: UserProfile): YogaPose[] {
  const cohort = getAgeCohort(profile.age);
  const hasKneeOrBack = (profile.healthConditions || []).some(
    (c) => c.toLowerCase().includes('knee') || c.toLowerCase().includes('back') || c.toLowerCase().includes('balance')
  );

  return YOGA_POSES.filter((pose) => {
    if (profile.pregnancyStatus === 'pregnant' && !pose.recommendedFor.includes('prenatal_safe')) {
      return false;
    }
    if (cohort === 'senior' || hasKneeOrBack) {
      return pose.difficulty === 'Gentle' || pose.category === 'Senior Citizen Yoga' || pose.category === 'Stress Relief Yoga';
    }
    if (cohort === 'youth') {
      return pose.category === 'Beginner Yoga' || pose.category === 'Flexibility Yoga' || pose.id === 'warrior-2';
    }
    if (profile.primaryGoal === 'Stress reduction') {
      return pose.category === 'Stress Relief Yoga' || pose.difficulty === 'Gentle';
    }
    if (profile.primaryGoal === 'Improving flexibility') {
      return pose.category === 'Flexibility Yoga' || pose.category === 'Beginner Yoga';
    }
    if (profile.primaryGoal === 'Muscle building' || profile.primaryGoal === 'Improving stamina') {
      return pose.category === 'Fitness and Strength Yoga' || pose.category === 'Flexibility Yoga';
    }
    return pose.recommendedFor.includes(cohort);
  }).slice(0, 6);
}

export interface CyclePhaseInfo {
  phaseName: 'Menstrual Phase' | 'Follicular Phase' | 'Ovulation Phase' | 'Luteal Phase';
  cycleDay: number;
  summary: string;
  colorClass: string;
  dotColor: string;
  wellnessTip: string;
}

export interface CyclePredictions {
  averageCycleLength: number;
  averagePeriodDuration: number;
  nextPeriodStart: string;
  estimatedOvulationDate: string;
  fertileWindowStart: string;
  fertileWindowEnd: string;
  currentPhase: CyclePhaseInfo | null;
}

function addDaysToIso(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function diffDaysIso(startStr: string, endStr: string): number {
  const [y1, m1, d1] = startStr.split('-').map(Number);
  const [y2, m2, d2] = endStr.split('-').map(Number);
  const t1 = new Date(y1, m1 - 1, d1).getTime();
  const t2 = new Date(y2, m2 - 1, d2).getTime();
  return Math.round((t2 - t1) / (1000 * 60 * 60 * 24));
}

export function computeCyclePredictions(cycles: MenstrualCycleRecord[]): CyclePredictions | null {
  if (!cycles.length) return null;
  const sorted = [...cycles].sort((a, b) => b.startDate.localeCompare(a.startDate));
  const latest = sorted[0];

  const avgCycle = Math.round(
    sorted.reduce((sum, c) => sum + (c.cycleLengthDays || 28), 0) / sorted.length
  );
  const avgPeriod = Math.round(
    sorted.reduce((sum, c) => sum + (c.periodDurationDays || 5), 0) / sorted.length
  );

  const nextPeriodStart = addDaysToIso(latest.startDate, avgCycle);
  const ovulationOffset = Math.max(10, avgCycle - 14);
  const estimatedOvulationDate = addDaysToIso(latest.startDate, ovulationOffset);
  const fertileWindowStart = addDaysToIso(estimatedOvulationDate, -4);
  const fertileWindowEnd = addDaysToIso(estimatedOvulationDate, 1);

  const today = getTodayDateStr();
  const rawDiff = diffDaysIso(latest.startDate, today);
  const cycleDay = rawDiff >= 0 ? (rawDiff % avgCycle) + 1 : 1;

  let currentPhase: CyclePhaseInfo;
  if (cycleDay <= avgPeriod) {
    currentPhase = {
      phaseName: 'Menstrual Phase',
      cycleDay,
      summary: 'Your body is shedding the uterine lining. Lower intensity and restorative care often feel best.',
      colorClass: 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40',
      dotColor: '#E11D48',
      wellnessTip: 'Try Child’s Pose, Butterfly Pose, warm hydration, and gentle walking as comfortable.',
    };
  } else if (cycleDay < ovulationOffset - 1) {
    currentPhase = {
      phaseName: 'Follicular Phase',
      cycleDay,
      summary: 'Energy often rises steadily after menstruation as the body prepares for ovulation.',
      colorClass: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40',
      dotColor: '#10B981',
      wellnessTip: 'Great time to enjoy strength yoga, brisk walks, and building consistent habits.',
    };
  } else if (cycleDay <= ovulationOffset + 1) {
    currentPhase = {
      phaseName: 'Ovulation Phase',
      cycleDay,
      summary: 'Estimated mid-cycle ovulation window. Individual ovulation timing naturally varies from cycle to cycle.',
      colorClass: 'text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/40',
      dotColor: '#0EA5E9',
      wellnessTip: 'Stay hydrated and balance energetic workouts with gentle mobility.',
    };
  } else {
    currentPhase = {
      phaseName: 'Luteal Phase',
      cycleDay,
      summary: 'Post-ovulation phase leading toward your next cycle. Rest, sleep consistency, and stress relief help.',
      colorClass: 'text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/40',
      dotColor: '#8B5CF6',
      wellnessTip: 'Prioritize Legs-Up-the-Wall, breathing exercises, and consistent hydration.',
    };
  }

  return {
    averageCycleLength: avgCycle,
    averagePeriodDuration: avgPeriod,
    nextPeriodStart,
    estimatedOvulationDate,
    fertileWindowStart,
    fertileWindowEnd,
    currentPhase,
  };
}

export function getCycleDayPhaseForCalendar(
  dateStr: string,
  cycles: MenstrualCycleRecord[],
  predictions: CyclePredictions | null
): 'menstrual' | 'follicular' | 'ovulation' | 'luteal' | null {
  if (!cycles.length || !predictions) return null;
  const sorted = [...cycles].sort((a, b) => b.startDate.localeCompare(a.startDate));
  const latest = sorted[0];

  // Check if date falls within any recorded period
  for (const c of sorted) {
    const pEnd = c.endDate || addDaysToIso(c.startDate, Math.max(1, c.periodDurationDays - 1));
    if (dateStr >= c.startDate && dateStr <= pEnd) {
      return 'menstrual';
    }
  }

  // Check predicted next period
  const nextEnd = addDaysToIso(predictions.nextPeriodStart, Math.max(1, predictions.averagePeriodDuration - 1));
  if (dateStr >= predictions.nextPeriodStart && dateStr <= nextEnd) {
    return 'menstrual';
  }

  if (dateStr >= predictions.fertileWindowStart && dateStr <= predictions.fertileWindowEnd) {
    return 'ovulation';
  }

  const diffFromLatest = diffDaysIso(latest.startDate, dateStr);
  if (diffFromLatest >= 0 && diffFromLatest < predictions.averageCycleLength) {
    const ovulationOffset = Math.max(10, predictions.averageCycleLength - 14);
    if (diffFromLatest < ovulationOffset - 4) return 'follicular';
    return 'luteal';
  }
  return null;
}

export interface BadgeDefinition {
  id: string;
  name: string;
  category: 'Steps' | 'Hydration' | 'Yoga' | 'Consistency' | 'General Wellness';
  rarity: BadgeRarity;
  criteria: string;
  target: number;
  getProgress: (ctx: AchievementContext) => number;
}

export interface AchievementContext {
  profile: UserProfile;
  todayLog: DailyLog;
  allDailyLogs: DailyLog[];
  yogaSessions: YogaSessionRecord[];
  healthMetrics: HealthMetric[];
  hydrationTotalToday: number;
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  // Step Achievements
  {
    id: 'step-100',
    name: 'First 100 Steps',
    category: 'Steps',
    rarity: 'Common',
    criteria: 'Log 100 steps in a day',
    target: 100,
    getProgress: (c) => Math.max(c.todayLog.steps, ...c.allDailyLogs.map((l) => l.steps), 0),
  },
  {
    id: 'step-500',
    name: '500 Step Spark',
    category: 'Steps',
    rarity: 'Common',
    criteria: 'Reach 500 steps in a day',
    target: 500,
    getProgress: (c) => Math.max(c.todayLog.steps, ...c.allDailyLogs.map((l) => l.steps), 0),
  },
  {
    id: 'step-1000',
    name: '1,000 Steps Explorer',
    category: 'Steps',
    rarity: 'Common',
    criteria: 'Reach 1,000 steps in a day',
    target: 1000,
    getProgress: (c) => Math.max(c.todayLog.steps, ...c.allDailyLogs.map((l) => l.steps), 0),
  },
  {
    id: 'step-5000',
    name: '5K Walker',
    category: 'Steps',
    rarity: 'Rare',
    criteria: 'Reach 5,000 steps in a day',
    target: 5000,
    getProgress: (c) => Math.max(c.todayLog.steps, ...c.allDailyLogs.map((l) => l.steps), 0),
  },
  {
    id: 'step-7500',
    name: '7.5K Strider',
    category: 'Steps',
    rarity: 'Rare',
    criteria: 'Reach 7,500 steps in a day',
    target: 7500,
    getProgress: (c) => Math.max(c.todayLog.steps, ...c.allDailyLogs.map((l) => l.steps), 0),
  },
  {
    id: 'step-10000',
    name: '10K Champion',
    category: 'Steps',
    rarity: 'Epic',
    criteria: 'Reach 10,000 steps in a day',
    target: 10000,
    getProgress: (c) => Math.max(c.todayLog.steps, ...c.allDailyLogs.map((l) => l.steps), 0),
  },
  {
    id: 'step-15000',
    name: 'Walking Legend',
    category: 'Steps',
    rarity: 'Legendary',
    criteria: 'Reach 15,000 steps in a day',
    target: 15000,
    getProgress: (c) => Math.max(c.todayLog.steps, ...c.allDailyLogs.map((l) => l.steps), 0),
  },

  // Hydration Achievements
  {
    id: 'water-first-glass',
    name: 'First Glass',
    category: 'Hydration',
    rarity: 'Common',
    criteria: 'Log at least 200 ml of water',
    target: 200,
    getProgress: (c) => Math.max(c.hydrationTotalToday, ...c.allDailyLogs.map((l) => l.waterMl), 0),
  },
  {
    id: 'water-beginner',
    name: 'Hydration Beginner',
    category: 'Hydration',
    rarity: 'Common',
    criteria: 'Reach 1,000 ml of water in a day',
    target: 1000,
    getProgress: (c) => Math.max(c.hydrationTotalToday, ...c.allDailyLogs.map((l) => l.waterMl), 0),
  },
  {
    id: 'water-warrior',
    name: 'Water Warrior',
    category: 'Hydration',
    rarity: 'Rare',
    criteria: 'Meet your daily water target',
    target: 1,
    getProgress: (c) =>
      c.allDailyLogs.some((l) => l.waterMl >= c.profile.dailyWaterTargetMl) ||
      c.hydrationTotalToday >= c.profile.dailyWaterTargetMl
        ? 1
        : 0,
  },
  {
    id: 'water-7-day',
    name: '7-Day Hydration Champion',
    category: 'Hydration',
    rarity: 'Epic',
    criteria: 'Meet your water goal on 7 days',
    target: 7,
    getProgress: (c) =>
      c.allDailyLogs.filter((l) => l.waterMl >= c.profile.dailyWaterTargetMl).length,
  },
  {
    id: 'water-30-day',
    name: '30-Day Hydration Master',
    category: 'Hydration',
    rarity: 'Legendary',
    criteria: 'Meet your water goal on 30 days',
    target: 30,
    getProgress: (c) =>
      c.allDailyLogs.filter((l) => l.waterMl >= c.profile.dailyWaterTargetMl).length,
  },

  // Yoga Achievements
  {
    id: 'yoga-first',
    name: 'First Yoga Session',
    category: 'Yoga',
    rarity: 'Common',
    criteria: 'Complete 1 guided yoga session',
    target: 1,
    getProgress: (c) => c.yogaSessions.filter((y) => y.completed).length,
  },
  {
    id: 'yoga-beginner',
    name: 'Yoga Beginner',
    category: 'Yoga',
    rarity: 'Common',
    criteria: 'Complete 3 guided yoga sessions',
    target: 3,
    getProgress: (c) => c.yogaSessions.filter((y) => y.completed).length,
  },
  {
    id: 'yoga-7-day',
    name: '7-Day Yoga Streak',
    category: 'Yoga',
    rarity: 'Rare',
    criteria: 'Log yoga on 7 separate days',
    target: 7,
    getProgress: (c) => new Set(c.yogaSessions.filter((y) => y.completed).map((y) => y.date)).size,
  },
  {
    id: 'yoga-explorer',
    name: 'Flexibility Explorer',
    category: 'Yoga',
    rarity: 'Epic',
    criteria: 'Try 5 different yoga poses',
    target: 5,
    getProgress: (c) => new Set(c.yogaSessions.filter((y) => y.completed).map((y) => y.poseId)).size,
  },
  {
    id: 'yoga-30-day',
    name: '30-Day Yoga Champion',
    category: 'Yoga',
    rarity: 'Legendary',
    criteria: 'Log yoga on 30 days',
    target: 30,
    getProgress: (c) => new Set(c.yogaSessions.filter((y) => y.completed).map((y) => y.date)).size,
  },

  // Consistency Achievements
  {
    id: 'streak-1',
    name: 'First Login',
    category: 'Consistency',
    rarity: 'Common',
    criteria: 'Start your VitaTrack wellness journey',
    target: 1,
    getProgress: (c) => Math.max(c.profile.longestLoginStreak, c.profile.loginStreak, 1),
  },
  {
    id: 'streak-3',
    name: '3-Day Streak',
    category: 'Consistency',
    rarity: 'Common',
    criteria: 'Maintain a 3-day habit or login streak',
    target: 3,
    getProgress: (c) => Math.max(c.profile.longestLoginStreak, c.profile.longestHabitStreak),
  },
  {
    id: 'streak-7',
    name: '7-Day Streak',
    category: 'Consistency',
    rarity: 'Rare',
    criteria: 'Reach a 7-day wellness streak',
    target: 7,
    getProgress: (c) => Math.max(c.profile.longestLoginStreak, c.profile.longestHabitStreak),
  },
  {
    id: 'streak-30',
    name: '30-Day Streak',
    category: 'Consistency',
    rarity: 'Epic',
    criteria: 'Reach a 30-day wellness streak',
    target: 30,
    getProgress: (c) => Math.max(c.profile.longestLoginStreak, c.profile.longestHabitStreak),
  },
  {
    id: 'streak-100',
    name: '100-Day Streak',
    category: 'Consistency',
    rarity: 'Legendary',
    criteria: 'Reach a 100-day wellness streak',
    target: 100,
    getProgress: (c) => Math.max(c.profile.longestLoginStreak, c.profile.longestHabitStreak),
  },
  {
    id: 'streak-365',
    name: '365-Day Wellness Legend',
    category: 'Consistency',
    rarity: 'Legendary',
    criteria: 'Reach a 365-day wellness streak',
    target: 365,
    getProgress: (c) => Math.max(c.profile.longestLoginStreak, c.profile.longestHabitStreak),
  },

  // General Wellness Achievements
  {
    id: 'wellness-first-metric',
    name: 'First Health Record',
    category: 'General Wellness',
    rarity: 'Common',
    criteria: 'Record any heart rate, pulse, SpO2, or weight metric',
    target: 1,
    getProgress: (c) => c.healthMetrics.length,
  },
  {
    id: 'wellness-first-weight',
    name: 'First Weight Log',
    category: 'General Wellness',
    rarity: 'Common',
    criteria: 'Log your weight in the Weight & Body Tracker',
    target: 1,
    getProgress: (c) => c.healthMetrics.filter((m) => typeof m.weightKg === 'number').length,
  },
  {
    id: 'wellness-100-active-min',
    name: '100 Active Minutes',
    category: 'General Wellness',
    rarity: 'Rare',
    criteria: 'Accumulate 100 total active minutes',
    target: 100,
    getProgress: (c) =>
      c.allDailyLogs.reduce((acc, l) => acc + l.activeMinutes, 0),
  },
  {
    id: 'wellness-all-daily-goals',
    name: 'Complete All Daily Goals',
    category: 'General Wellness',
    rarity: 'Epic',
    criteria: 'Complete all 5 core daily wellness goals in a day',
    target: 5,
    getProgress: (c) => Math.max(c.todayLog.goalsCompleted.length, ...c.allDailyLogs.map((l) => l.goalsCompleted.length), 0),
  },
];

export interface PersonalWellnessScore {
  totalScore: number;
  breakdown: {
    activity: number;
    hydration: number;
    yoga: number;
    sleep: number;
  };
  summary: string;
  disclaimer: string;
}

export function computePersonalWellnessScore(
  profile: UserProfile,
  todayLog: DailyLog,
  sleepLogs: SleepLog[]
): PersonalWellnessScore {
  const stepRatio = Math.min(1, todayLog.steps / Math.max(1, profile.dailyStepTarget));
  const activeRatio = Math.min(1, todayLog.activeMinutes / Math.max(1, profile.dailyActiveTargetMin));
  const activity = todayLog.isRestDay
    ? 22
    : Math.round(((stepRatio + activeRatio) / 2) * 25);

  const hydrationRatio = Math.min(1, todayLog.waterMl / Math.max(1, profile.dailyWaterTargetMl));
  const hydration = Math.round(hydrationRatio * 25);

  const yogaRatio = Math.min(1, todayLog.yogaMinutes / Math.max(1, profile.dailyYogaTargetMin));
  const yoga = Math.round(yogaRatio * 25);

  const sleepTarget = profile.dailySleepTargetHours || 8;
  const latestSleep = sleepLogs[0];
  let sleep = 0;
  if (latestSleep) {
    const durationRatio = Math.min(1, latestSleep.totalHours / Math.max(1, sleepTarget));
    const qualityRatio = Math.min(1, latestSleep.qualityRating / 5);
    sleep = Math.round((durationRatio * 0.7 + qualityRatio * 0.3) * 25);
  }

  const totalScore = Math.max(0, Math.min(100, activity + hydration + yoga + sleep));

  let summary = 'Log your movement, water, yoga, and sleep to build daily habit momentum.';
  if (totalScore >= 85) {
    summary = 'Strong daily habit consistency across movement, hydration, mindfulness, and sleep.';
  } else if (totalScore >= 60) {
    summary = 'Solid momentum today. Completing one more wellness pillar will boost your score.';
  } else if (totalScore >= 30) {
    summary = 'You have started building today’s habits—steady progress counts.';
  }

  return {
    totalScore,
    breakdown: { activity, hydration, yoga, sleep },
    summary,
    disclaimer:
      'Measures daily habit consistency only (25 pts each: Activity, Hydration, Yoga, Sleep). Not a medical assessment.',
  };
}

export interface DailyNutritionTargets {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
}

export function recommendDailyNutritionTargets(profile: UserProfile): DailyNutritionTargets {
  const weight = Math.max(30, profile.currentWeightKg || 68);
  const height = Math.max(110, profile.heightCm || 170);
  const age = Math.max(5, profile.age || 28);

  const sexOffset = profile.sexProfile === 'male' ? 5 : profile.sexProfile === 'female' ? -161 : -78;
  const bmr = 10 * weight + 6.25 * height - 5 * age + sexOffset;

  const activityMult =
    profile.activityLevel === 'Sedentary'
      ? 1.25
      : profile.activityLevel === 'Lightly Active'
      ? 1.4
      : profile.activityLevel === 'Moderately Active'
      ? 1.55
      : 1.72;

  let estimated = Math.round((bmr * activityMult) / 10) * 10;

  if (profile.pregnancyStatus === 'pregnant' || profile.pregnancyStatus === 'postpartum') {
    estimated += 300;
  } else if (age >= 18) {
    if (profile.primaryGoal === 'Weight loss') {
      estimated = Math.max(1500, estimated - 300);
    } else if (profile.primaryGoal === 'Weight gain' || profile.primaryGoal === 'Muscle building') {
      estimated += 250;
    }
  }

  const minSafeCalories = age < 18 ? 1600 : 1400;
  const calories =
    profile.dailyCalorieTarget && profile.dailyCalorieTarget >= minSafeCalories
      ? Math.round(profile.dailyCalorieTarget)
      : Math.max(minSafeCalories, Math.min(3800, estimated));

  const proteinRatio = profile.primaryGoal === 'Muscle building' ? 0.28 : 0.22;
  const fatsRatio = 0.28;
  const carbsRatio = 1 - proteinRatio - fatsRatio;

  return {
    calories,
    proteinG: Math.round((calories * proteinRatio) / 4),
    carbsG: Math.round((calories * carbsRatio) / 4),
    fatsG: Math.round((calories * fatsRatio) / 9),
  };
}

