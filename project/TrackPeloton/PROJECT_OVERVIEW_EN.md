# TrackPeloton - Project Overview

## 📱 About the Application

**TrackPeloton** is a cross-platform mobile fitness tracking application built with React Native and Expo. The app connects athletes and coaches, providing tools for workout tracking, team management, and real-time performance monitoring.

---

## 🚀 Key Features

### 👤 User Management

- **Dual Role System:** Support for Athlete and Coach roles with dedicated interfaces
- **Secure Authentication:** Google OAuth 2.0 via Firebase Authentication
- **User Profiles:** Avatars, personal information, and settings
- **Role Transition:** Athletes can upgrade to become coaches within the app

### 🏋️ Training & Performance

- **Live Session Tracking:** Real-time workout monitoring
- **Bluetooth Sensor Integration:**
  - Heart Rate Monitors (BLE UUID: 0x180D)
  - Power Meters (BLE UUID: 0x1818)
  - Speed & Cadence Sensors (BLE UUID: 0x1816)
- **Performance Metrics:**
  - Heart Rate (BPM)
  - Power Output (Watts)
  - Speed (km/h)
  - Cadence (RPM)
  - Distance, Duration, Calories
- **Route Visualization:** Google Maps integration for track display
- **Session History:** View and analyze past workouts

### 📅 Teams & Calendar

- **Team Management:** Create and manage multiple teams
- **Training Scheduling:** Sessions with date, time, location, and notes
- **Calendar Integration:**
  - Monthly/weekly views
  - Device calendar synchronization
  - Session filtering (today, next 7 days, all upcoming)
- **Real-time Sync:** Automatic updates via Firestore

### 💬 Communication

- **Team Messenger:** Real-time chat functionality
- **Multiple Conversations:** Create and manage chat rooms
- **Message Threading:** Organized conversation threads
- **Team Notifications:** Push notifications for team events

### ⚙️ Technical Capabilities

- **Cross-platform:** iOS, Android, Web support
- **Offline Support:** Local data storage and sync
- **Real-time Updates:** Firebase Firestore listeners
- **Secure Storage:** Encrypted storage for tokens
- **Performance Optimization:** Memoized hooks and efficient rendering
- **Error Monitoring:** Sentry for production tracking
- **Theme Support:** Light and dark themes

---

## 🛠️ Technology Stack

### Core Technologies

| Technology       | Version | Purpose                                   |
| ---------------- | ------- | ----------------------------------------- |
| **React Native** | 0.81.5  | Core mobile development framework         |
| **Expo SDK**     | 54.0    | Rapid development and deployment platform |
| **TypeScript**   | 5.9     | Type-safe development                     |
| **Expo Router**  | 6.0     | File-based navigation                     |
| **React**        | 19.1    | UI library                                |

### Backend & Services

| Service                | Purpose                           |
| ---------------------- | --------------------------------- |
| **Firebase Auth**      | Authentication (Google OAuth 2.0) |
| **Firebase Firestore** | Real-time NoSQL database          |
| **Firebase Storage**   | Media file storage                |
| **Firebase Functions** | Serverless backend                |
| **Expo Notifications** | Push notifications                |
| **Sentry**             | Error monitoring (v7.2)           |

### UI & Styling

| Technology                  | Version | Purpose                                           |
| --------------------------- | ------- | ------------------------------------------------- |
| **NativeWind**              | 4.2     | TailwindCSS for React Native                      |
| **TailwindCSS**             | 3.4     | Utility-first CSS framework                       |
| **Lucide React Native**     | -       | Icon library                                      |
| **@rn-primitives**          | -       | UI primitives (Accordion, Avatar, Dropdown, etc.) |
| **React Native Reanimated** | 4.1     | Animations                                        |

### Hardware & Sensors

| Technology               | Purpose                          |
| ------------------------ | -------------------------------- |
| **react-native-ble-plx** | Bluetooth Low Energy for sensors |
| **expo-maps**            | Google Maps integration          |
| **expo-location**        | GPS tracking                     |
| **expo-calendar**        | Calendar synchronization         |
| **expo-image-picker**    | Photo handling                   |

### State Management

| Approach              | Purpose                          |
| --------------------- | -------------------------------- |
| **React Context API** | Global state (auth, theme, chat) |
| **Custom Hooks**      | Reusable logic                   |
| **Async Storage**     | Persistent storage               |
| **Expo Secure Store** | Secure token storage             |

### Development Tools

| Tool                                | Version | Purpose              |
| ----------------------------------- | ------- | -------------------- |
| **EAS (Expo Application Services)** | -       | Build and deployment |
| **ESLint**                          | 9.25    | Code linting         |
| **Prettier**                        | 3.7     | Code formatting      |
| **Jest**                            | -       | Unit testing         |
| **@testing-library/react-native**   | 13.3    | Component testing    |

---

## 📁 Project Structure

```
TrackPeloton/
├── app/                          # Screens and routing (Expo Router)
│   ├── (app)/
│   │   ├── (app-athlete)/        # Athlete interface
│   │   │   ├── calendar.tsx      # Training calendar
│   │   │   ├── chat/             # Messenger
│   │   │   ├── connectDevice/    # BLE device connection
│   │   │   ├── home/             # Home screen
│   │   │   └── performance/      # Performance tracking
│   │   ├── (app-coach)/          # Coach interface
│   │   │   ├── calendar.tsx      # Session management
│   │   │   ├── chat/             # Team chat
│   │   │   ├── home/             # Coach dashboard
│   │   │   └── performance.tsx   # Team statistics
│   │   └── user-profile/         # User profile
│   └── sign-in.tsx               # Login screen
├── components/                   # Reusable components
│   ├── ui/                       # UI primitives
│   ├── live-tracking/            # Live tracking components
│   ├── weekly-goal/              # Weekly goals
│   └── ...                       # MetricCard, MapPanel, SessionCard, etc.
├── context/                      # React Context providers
│   ├── authContext.tsx           # Authentication
│   ├── chatContext.tsx           # Real-time chat
│   └── themeContext.tsx          # Theme management
├── firebase/                     # Firebase configuration
│   ├── firebaseConfig.ts         # Firebase initialization
│   ├── firestoreFunctions.ts     # Firestore operations
│   └── hooks/                    # Firebase hooks
├── hooks/                        # Custom React hooks
│   ├── useBluetooth.ts           # BLE device handling
│   ├── useAthleteCalendar.ts     # Athlete calendar
│   ├── useTeamSessions.ts        # Team sessions
│   └── useSessionTimer.ts        # Session timer
├── types/                        # TypeScript types
├── constants/                    # Constants and configuration
├── lib/                          # Utilities
├── styles/                       # Global styles
└── assets/                       # Static resources
```

---

## 🔑 Key Architectural Decisions

### 1. Role-Based Access Control

The app automatically routes users to their corresponding interface:

- **Athlete** → `(app-athlete)` focused on personal training
- **Coach** → `(app-coach)` with team management tools

### 2. Real-time Synchronization

Firebase Firestore listeners provide instant updates:

- Chat messages appear immediately
- Schedule changes sync across devices
- Training data updates in real-time

### 3. Bluetooth Integration

Support for standard BLE fitness device profiles:

- Heart Rate Service (0x180D)
- Cycling Power (0x1818)
- Cycling Speed and Cadence (0x1816)

### 4. Offline-First Approach

- Local data caching via AsyncStorage
- Sync on connection restore
- Continue working without internet

---

## 📊 Metrics & Monitoring

- **Sentry** — Production error tracking
- **Firebase Crashlytics** — Crash monitoring
- **Firestore Function Logging** — Function call logging

---

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Start development server
npx expo start

# Run on Android
npx expo run:android

# Run on iOS
npx expo run:ios

# Run in browser
npx expo start --web
```

---

## 📱 Supported Platforms

| Platform    | Status          | Notes                     |
| ----------- | --------------- | ------------------------- |
| **Android** | ✅ Full support | Android 8.0+              |
| **iOS**     | ✅ Full support | iOS 14+                   |
| **Web**     | ⚠️ Partial      | Limited Bluetooth support |

---

## 👥 Development Team

**Project:** CPSY-301 & PROJ-309  
**Version:** 1.0.0  
**Last Updated:** December 2025

---

_For detailed documentation, refer to the README.md files in the respective project directories._
