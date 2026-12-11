# 🌿 VitaTrack – Your Personal Health & Fitness Companion

<p align="center">
  <b>Track Your Health. Build Healthy Habits. Celebrate Every Step.</b>
</p>

<p align="center">
  An intelligent, personalized wellness platform designed to make fitness, health monitoring, yoga, and everyday self-care easier and more engaging.
</p>

---

## 📌 About The Project

**VitaTrack** is an all-in-one health and fitness application that helps users monitor their physical activities, maintain healthy habits, track important health metrics, and achieve their wellness goals.

The platform provides a personalized experience based on the user's age, fitness level, activity level, health requirements, and individual goals.

From tracking daily steps and water intake to monitoring weight, practicing yoga, tracking menstrual cycles, and earning achievement badges, VitaTrack brings essential wellness features together in one platform.

It also incorporates an AI-powered wellness assistant, AI-based yoga pose analysis, nutrition suggestions, sleep tracking, and personalized fitness recommendations.

**Our mission is to make healthy living accessible, personalized, and motivating for everyone.**

## ✨ Key Features

### 🏃 1. Activity & Step Tracking
- Track daily steps and physical activity.
- Monitor distance travelled and estimated calories burned.
- Track active minutes and daily activity goals.
- Maintain daily, weekly, and monthly activity records.
- Support manual activity logging and health-data integration options.

### 💧 2. Smart Hydration Tracker
- Record daily water consumption.
- Add different beverage types.
- Set personalized hydration targets.
- View hydration progress through interactive charts.
- Monitor daily and historical water intake.

### ⚖️ 3. Weight & Body Monitoring
- Record current weight and body measurements.
- Set personal fitness and weight goals.
- Monitor changes over time.
- Visualize progress using interactive charts.
- Track important body measurements.

### ❤️ 4. Health Metrics Monitoring
Keep track of important health indicators:
- Heart rate (BPM).
- Resting heart rate.
- Exercise heart rate.
- Pulse rate.
- Blood oxygen saturation (SpO2).
- Weight and body measurements.

Supports manual health metric entries and records with measurement-source information.

### 🧘 5. Personalized Yoga & Fitness

Explore yoga routines designed around individual fitness requirements.

**Available categories include:**
- Beginner Yoga
- Flexibility Yoga
- Stress Relief Yoga
- Senior Citizen Chair Yoga
- Strength & Fitness Yoga

Features:
- Guided yoga sessions.
- Yoga pose illustrations.
- Exercise instructions.
- Session timers.
- Progress tracking.
- Personalized wellness recommendations.

### 🤖 6. AI-Powered Yoga Pose Detection

Use camera-based pose analysis to receive feedback on yoga posture.

- Analyze uploaded or captured yoga images.
- Identify the target yoga pose.
- Generate an alignment score.
- Highlight posture strengths.
- Provide suggestions for improving alignment.

### 🌸 7. Women's Health & Ovulation Tracker

A dedicated reproductive wellness module for users who enable this feature.

**Menstrual Cycle Tracking**
- Record period start and end dates.
- Monitor cycle length and duration.
- Track symptoms, mood, energy, and cramps.
- Maintain menstrual history.

**Ovulation Tracking**
- Estimate ovulation dates.
- Identify predicted fertile windows.
- Display menstrual cycle phases.
- Record basal body temperature.
- Track cervical mucus observations.
- Record ovulation test results.

Provides a monthly calendar for understanding menstrual health patterns.

*Note: Cycle and ovulation dates are estimates and should not be treated as guaranteed predictions or contraception.*

### 😴 8. Sleep Tracker
- Record bedtime and wake-up time.
- Monitor total sleep duration.
- Track sleep stages where available.
- Record sleep quality.
- Maintain sleep history and progress.

### 🥗 9. Nutrition Tracker
- Record daily meals.
- Monitor calorie intake.
- Track protein, carbohydrates, and fats.
- Organize meals by breakfast, lunch, dinner, and snacks.
- Get AI-powered meal suggestions.

### 🏆 10. Achievements, Badges & Streaks

Stay motivated through an engaging gamification system.

**Features:**
- Daily login streaks.
- Habit completion streaks.
- Longest streak tracking.
- Automatic achievement unlocking.
- Badge rarity levels.
- Achievement gallery.
- Progress-based rewards.

Earn achievements for reaching milestones, completing activities, maintaining consistency, and building healthy habits.

### 🎯 11. Fitness Challenges
- Participate in fitness challenges.
- Create or join challenge groups.
- Track challenge progress.
- Compete through activity-based goals.
- Encourage consistency through friendly competition.

### 📊 12. Reports & Analytics
- Weekly and monthly wellness reports.
- Activity progress charts.
- Hydration analytics.
- Weight progress visualization.
- Yoga and sleep statistics.
- Health metric history.
- Exportable PDF reports.

### 📅 13. Smart Wellness Calendar
A centralized calendar to organize and review wellness activities, health logs, and menstrual cycle information.

### 💬 14. AI Wellness Assistant
An intelligent assistant that helps users:
- Understand general fitness concepts.
- Discover personalized wellness routines.
- Get yoga recommendations.
- Receive meal suggestions.
- Understand fitness progress.
- Build healthier daily habits.

### 🎨 15. Personalized User Experience
- User registration and authentication.
- Personalized onboarding.
- Fitness profile management.
- Custom fitness goals.
- Light and dark themes.
- Multiple accent color options.
- Customizable notification preferences.
- Responsive interface.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React 19 | Frontend development |
| TypeScript | Type safety |
| Vite | Development server and build tool |
| Tailwind CSS 4 | Styling and responsive design |
| Node.js | Backend runtime |
| Express.js | Backend API |
| Firebase Authentication | User authentication |
| Cloud Firestore | Database and real-time data |
| Google Gemini API | AI-powered features |
| Recharts | Data visualization |
| Lucide React | Icons |
| Motion | Animations |
| jsPDF | PDF report generation |

---

## 📂 Project Structure

```text
VitaTrack/
│
├── public/
│   └── assets/
│
├── src/
│   ├── assets/
│   │   └── images/
│   │
│   ├── components/
│   │   ├── AuthAndOnboarding.tsx
│   │   ├── DashboardHome.tsx
│   │   ├── ActivityTracker.tsx
│   │   ├── HydrationTracker.tsx
│   │   ├── HealthMetricsModule.tsx
│   │   ├── YogaModule.tsx
│   │   ├── YogaPoseDetector.tsx
│   │   ├── WomensHealthModule.tsx
│   │   ├── NutritionTracker.tsx
│   │   ├── SleepTracker.tsx
│   │   ├── AchievementsAndStreaks.tsx
│   │   ├── ChallengesModule.tsx
│   │   ├── SmartCalendar.tsx
│   │   ├── ReportsModule.tsx
│   │   ├── AssistantPanel.tsx
│   │   ├── ProfileSettingsModule.tsx
│   │   └── ErrorBoundary.tsx
│   │
│   ├── lib/
│   │   ├── firebase.ts
│   │   ├── firestoreService.ts
│   │   ├── personalization.ts
│   │   └── reportExport.ts
│   │
│   ├── types/
│   │   └── wellness.ts
│   │
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
│
├── server.ts
├── firestore.rules
├── firestore.rules.test.ts
├── security_spec.md
├── firebase-applet-config.json
├── .env.example
├── package.json
├── bun.lock
├── tsconfig.json
└── vite.config.ts
```

---

## ⚙️ Installation & Setup

Follow these instructions to run VitaTrack locally.

### Prerequisites

Make sure you have installed:

- Node.js (LTS recommended)
- npm or Bun
- A Firebase project
- A Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/VitaTrack.git
```

### 2. Navigate to the Project Directory

```bash
cd VitaTrack
```

### 3. Install Dependencies

Using npm:

```bash
npm install
```

Or using Bun:

```bash
bun install
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory.

Copy the contents of `.env.example`:

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:3000
```

Replace the placeholder with your actual Gemini API key.

### 5. Configure Firebase

Create or select a Firebase project.

Enable:
- Firebase Authentication.
- Cloud Firestore.

Configure your Firebase project credentials in `firebase-applet-config.json`.

Deploy the Firestore security rules from `firestore.rules` after reviewing them for your Firebase project.

### 6. Start the Development Server

```bash
npm run dev
```

Or:

```bash
bun run dev
```

Open your browser and visit:

```text
http://localhost:3000
```

---

## 🔑 Environment Variables

| Variable | Description |
|---|---|
| GEMINI_API_KEY | API key for Google Gemini AI features |
| APP_URL | Application's hosted URL |

Keep private API keys in environment variables. Never commit your `.env` file to GitHub.

---

## 🏗️ Build & Production

Create a production build:

```bash
npm run build
```

Run the production server:

```bash
NODE_ENV=production npm start
```

TypeScript validation:

```bash
npm run lint
```

---

## 🔐 Security & Privacy

VitaTrack handles personal wellness and reproductive health information, making privacy an important part of the application.

Security considerations include:

- Firebase-based authentication.
- Firestore security rules.
- User-specific data access.
- Protected backend API routes.
- Environment-based API credentials.
- Consent-based reproductive health features.
- Configurable notifications.
- Secure handling of sensitive user information.

Health readings and AI-generated recommendations are intended for general wellness purposes and are not substitutes for professional medical advice.

---

## 🚀 Future Enhancements

Potential improvements for future versions include:

- Direct smartwatch integration.
- Native Google Health Connect integration.
- Apple Health integration.
- More advanced AI posture correction.
- Personalized workout video guides.
- Advanced sleep analytics.
- Wearable-based heart rate and SpO2 synchronization.
- Community fitness competitions.
- Advanced nutrition and meal planning.
- Additional accessibility features.
- Enhanced predictive wellness analytics.

---

## 🎯 Project Vision

VitaTrack aims to make personal wellness easier, smarter, and more engaging by bringing fitness tracking, yoga, nutrition, women's health, sleep monitoring, and AI-powered assistance into one unified platform.

Whether someone wants to improve their daily activity, develop a consistent yoga routine, monitor their health metrics, or understand their menstrual cycle, VitaTrack provides tools to support their wellness journey.

**Small Steps. Healthy Habits. Stronger You.**

---

## 👩‍💻 Author

**Developed with ❤️ as a personal health and fitness technology project.**

## 📜 License

This project is currently available for educational and personal development purposes. Add a LICENSE file to specify the terms of distribution and reuse.

---

<p align="center">
  <b>🌿 VitaTrack – Your Health, Your Goals, Your Journey.</b>
</p>
