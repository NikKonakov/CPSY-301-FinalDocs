# TrackPeloton - Mobile Application

TrackPeloton is a React Native mobile application built with Expo that helps athletes and coaches track fitness goals, manage training sessions, and monitor progress.

## Prerequisites

### Required Software

- **Node.js** (v18 or higher) - [Download here](https://nodejs.org/)
- **npm** (comes with Node.js) or **yarn** - Package manager
- **Git** - Version control system
- **Java 17 ORACLE SDK** - Required for Android builds ([Download JDK](https://www.oracle.com/java/technologies/downloads/))
- **Android Studio** - For Android development and emulator ([Download](https://developer.android.com/studio))
- **Xcode** (macOS only) - For iOS development and simulator ([Download from App Store](https://apps.apple.com/us/app/xcode/id497799835))

### Optional but Recommended

- **Expo CLI** - Install globally: `npm install -g expo-cli`
- **EAS CLI** - For production builds: `npm install -g eas-cli`
- **React Native Debugger** - Enhanced debugging experience
- **Android Emulator** or physical Android device
- **iOS Simulator** (macOS) or physical iOS device

### System Requirements

- **macOS:** Version 12 (Monterey) or later for iOS development
- **Windows:** Windows 10/11 for Android development
- **Linux:** Ubuntu 20.04 or later for Android development
- **RAM:** Minimum 8GB, recommended 16GB for optimal performance
- **Storage:** At least 20GB free space for dependencies and build tools

## Environment Setup

1. **Install Java 17 ORACLE SDK** and add it to the PATH
2. **Download required files** from Microsoft Teams Chat:
   - `google-services.json` → Place in Android configuration (for Android)
   - `GoogleService-Info.plist` → Place in iOS configuration (for iOS)
   - `.env` → Place in project root
3. **Set up Android environment variables:**
   - Add `ANDROID_HOME` variable to the environment variables
   - Setup [environment variables for CLI tools](https://developer.android.com/tools/variables)

## Installation

```bash
# Install dependencies
npm install

# For iOS (macOS only)
cd ios && pod install && cd ..
```

## Running the Application

```bash
# Start the development server
npx expo start

# Run on Android emulator or device
npx expo start --android

# Run on iOS simulator or device (macOS only)
npx expo start --ios

# Run on web browser
npx expo start --web
```

## Available Scripts

### Development Commands

- `npx expo start` - Start the Expo development server
- `npx expo start --android` - Start development server and run on Android
- `npx expo start --ios` - Start development server and run on iOS
- `npx expo start --web` - Start development server and run in web browser
- `npx expo start -c` - Start with cache cleared

### Build Commands

- `npx expo prebuild` - Generate native Android and iOS directories
- `npx expo prebuild --platform android` - Generate native Android directory
- `npx expo prebuild --platform ios` - Generate native iOS directory
- `npx expo run:android` - Build and run native Android app
- `npx expo run:ios` - Build and run native iOS app

### Production Builds (EAS)

- `eas build --platform android` - Create production build for Android
- `eas build --platform ios` - Create production build for iOS
- `eas build --platform all` - Create production builds for all platforms

### Other Commands

- `npm run lint` - Run ESLint to check code quality
- `npm run reset-project` - Reset project to blank state (development tool)

## Build Process

### Development Builds

For development, use the Expo Go app or create a development build:

```bash
# Using Expo Go (no native code modifications)
npx expo start
```

### Native Development Builds

If you need to modify native code or add custom native modules:

```bash
# Generate native directories
npx expo prebuild

# Build and run on Android
npx expo run:android

# Build and run on iOS
npx expo run:ios
```

### Production Builds with EAS

For production-ready builds, use Expo Application Services (EAS):

```bash
# Install EAS CLI (first time only)
npm install -g eas-cli

# Login to your Expo account
eas login

# Configure EAS Build
eas build:configure

# Create production build
eas build --platform android
eas build --platform ios
eas build --platform all
```

## Technology Stack

### Core Technologies

- **Framework:** React Native 0.81.5 with Expo SDK 54
- **Language:** TypeScript 5.9 for type-safe development
- **Navigation:** Expo Router 6.0 (file-based routing system)
- **State Management:** React Context API with custom hooks
- **UI Library:** Custom components with NativeWind styling

### Backend & Services

- **Authentication:** Firebase Authentication with Google OAuth 2.0
- **Database:** Firebase Firestore (NoSQL real-time database)
- **Storage:** Firebase Storage for media files
- **Cloud Functions:** Firebase Functions for serverless backend
- **Push Notifications:** Expo Notifications
- **Error Tracking:** Sentry 7.2 for production monitoring

### UI & Styling

- **Styling Framework:** NativeWind 4.2 (TailwindCSS for React Native)
- **CSS Framework:** TailwindCSS 3.4 with custom animations
- **Icons:** Lucide React Native, Expo Vector Icons
- **Components:** Custom UI primitives (@rn-primitives)
- **Animations:** React Native Reanimated 4.1

### Hardware & Sensors

- **Bluetooth:** react-native-ble-plx 3.5 for BLE device connectivity
- **Maps:** Expo Maps 0.12 with Google Maps integration
- **Location:** Expo Location for GPS tracking
- **Camera:** Expo Image Picker for photo uploads
- **Calendar:** Expo Calendar for device calendar integration

### Development Tools

- **Build System:** Expo Application Services (EAS)
- **Linting:** ESLint 9.25 with TypeScript support
- **Code Formatting:** Prettier 3.7 with Tailwind plugin
- **Type Checking:** TypeScript with strict mode enabled
- **Testing:** React Native testing framework (configured)

## Project Structure

### Main Directories

- **`app/`** - Application screens and routing (Expo Router file-based routing)
  - `(app)/(app-athlete)/` - Athlete-specific screens and features
  - `(app)/(app-coach)/` - Coach-specific screens and features
- **`components/`** - Reusable React Native UI components
- **`constants/`** - Project-wide constants and configuration values
- **`context/`** - React Context providers for state management
- **`firebase/`** - Firebase configuration and service files
- **`hooks/`** - Custom React hooks for reusable logic
- **`lib/`** - Shared libraries and utility modules
- **`styles/`** - Global and shared style definitions
- **`types/`** - TypeScript type definitions and interfaces
- **`assets/`** - Static assets (images, fonts, media files)
- **`scripts/`** - Automation and helper scripts for development
- **`mock/`** - Mock data for testing and development
- **`_utils/`** - Utility functions and helper methods

### Generated Directories (Do Not Edit)

- **`android/`** - Native Android project files (auto-generated by Expo)
- **`ios/`** - Native iOS project files (auto-generated by Expo)
- **`node_modules/`** - Installed npm dependencies

## Features

### User Management
- **Dual Role System:** Support for both Athletes and Coaches with role-specific interfaces
- **Secure Authentication:** Google OAuth 2.0 integration via Firebase
- **Profile Management:** User profiles with avatars and personal information
- **Role Transition:** Athletes can sign up to become coaches

### Training & Performance
- **Live Session Tracking:** Real-time monitoring of workout sessions
- **Bluetooth Sensor Integration:**
  - Heart Rate Monitors (BLE Service UUID: 0x180D)
  - Power Meters (BLE Service UUID: 0x1818)
  - Speed & Cadence Sensors (BLE Service UUID: 0x1816)
- **Performance Metrics:**
  - Heart Rate (BPM)
  - Power Output (Watts)
  - Speed (km/h)
  - Cadence (RPM)
  - Distance, Duration, Calories
- **Route Visualization:** Map-based workout route tracking with Google Maps
- **Session History:** View and analyze past training sessions

### Team & Calendar Management
- **Team Organization:** Create and manage multiple teams
- **Training Sessions:** Schedule sessions with date, time, location, and notes
- **Calendar Integration:**
  - Monthly/weekly calendar views
  - Device calendar synchronization
  - Session filtering (today, next 7 days, all upcoming)
  - Multi-team session management
- **Real-time Synchronization:** Automatic updates across all users via Firestore

### Communication
- **Team Messenger:** Real-time chat functionality
- **Multiple Conversations:** Create and manage multiple chat rooms
- **Message Threading:** Organized conversation threads
- **Team Notifications:** Stay updated with team activities

### Technical Features
- **Cross-platform:** Runs on iOS, Android, and Web browsers
- **Offline Support:** Data persistence and sync when connection restored
- **Real-time Updates:** Firebase Firestore listeners for instant data updates
- **Secure Storage:** Encrypted storage for sensitive data (tokens, preferences)
- **Performance Optimization:** Memoized hooks and efficient rendering
- **Error Tracking:** Comprehensive error logging with Sentry
- **Accessibility:** Support for light and dark themes

## Configuration

The application requires the following environment variables in your `.env` file:

```env
EXPO_PUBLIC_BASE_URL=your_base_url
EXPO_PUBLIC_SCHEME=your_app_scheme
EXPO_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id
EXPO_PUBLIC_GOOGLE_AUTH_CLIENT_ID=your_google_client_id
EXPO_PUBLIC_GOOGLE_AUTH_ANDROID_CLIENT_ID=your_android_client_id
```

## Development Guidelines

1. Follow the existing code structure and naming conventions
2. Use TypeScript for type safety
3. Run `npm run lint` before committing
4. Test on both iOS and Android platforms when possible
5. Keep components reusable and well-documented

## Troubleshooting

### Common Issues and Solutions

#### Metro Bundler Issues
- **Problem:** Metro bundler fails to start or shows caching errors
- **Solution:** 
  ```bash
  npx expo start -c  # Clear cache and restart
  # OR
  rm -rf node_modules
  npm install
  npx expo start -c
  ```

#### Android Build Failures
- **Problem:** Android build fails with SDK errors
- **Solution:**
  1. Verify `ANDROID_HOME` environment variable is set correctly
  2. Ensure Android SDK is installed via Android Studio
  3. Check that Android SDK Platform-Tools are up to date
  4. Run: `npx expo doctor` to diagnose issues
  ```bash
  # Set ANDROID_HOME (example paths)
  # Windows: C:\Users\YourName\AppData\Local\Android\Sdk
  # macOS/Linux: ~/Library/Android/sdk
  export ANDROID_HOME=$HOME/Library/Android/sdk
  export PATH=$PATH:$ANDROID_HOME/emulator
  export PATH=$PATH:$ANDROID_HOME/platform-tools
  ```

#### iOS Build Failures
- **Problem:** iOS build fails or CocoaPods issues
- **Solution:**
  ```bash
  cd ios
  pod install
  cd ..
  npx expo run:ios
  # If still failing, clean build:
  cd ios
  rm -rf Pods Podfile.lock
  pod install
  cd ..
  ```
  - Ensure Xcode is up to date (latest stable version)
  - Check that Xcode Command Line Tools are installed: `xcode-select --install`

#### Firebase Authentication Errors
- **Problem:** "Firebase: Error (auth/invalid-credential)" or similar errors
- **Solution:**
  1. Verify all Firebase configuration files are in place:
     - `.env` file in project root
     - `google-services.json` for Android
     - `GoogleService-Info.plist` for iOS
  2. Check that Firebase API keys in `.env` match your Firebase project
  3. Ensure Google Sign-In is enabled in Firebase Console
  4. Verify SHA-1/SHA-256 fingerprints are registered (Android)

#### Bluetooth Connection Issues
- **Problem:** Cannot connect to Bluetooth sensors
- **Solution:**
  1. Ensure Bluetooth permissions are granted in app settings
  2. Enable Location Services (required for BLE on Android)
  3. Put sensor in pairing mode before scanning
  4. Check sensor battery level
  5. Restart Bluetooth on device if multiple connection attempts fail

#### App Crashes on Startup
- **Problem:** App crashes immediately after launching
- **Solution:**
  1. Check Sentry logs for error details
  2. Clear app data and reinstall:
     ```bash
     # Android
     adb uninstall com.yourcompany.trackpeloton
     npx expo run:android
     
     # iOS
     npx expo run:ios --clean
     ```
  3. Verify all required environment variables are set

#### Slow Performance
- **Problem:** App feels sluggish or laggy
- **Solution:**
  1. Check Firestore call counts (see FIRESTORE_LOGGING.md)
  2. Ensure Firestore indexes are created
  3. Verify no memory leaks from uncleaned listeners
  4. Use React DevTools Profiler to identify bottlenecks
  5. Check for excessive re-renders

#### Map Not Displaying
- **Problem:** Google Maps shows blank or gray screen
- **Solution:**
  1. Verify Google Maps API key is configured in app.config.js
  2. Enable Maps SDK for Android/iOS in Google Cloud Console
  3. Check API key restrictions and billing status
  4. Ensure location permissions are granted

### Getting Help

For additional support:

1. **Check Documentation:** Review relevant README files in subdirectories
2. **GitHub Issues:** Search existing issues or create a new one
3. **Microsoft Teams:** Project communication channel (for course participants)
4. **Firebase Console:** Check logs and error messages
5. **Sentry Dashboard:** View production error reports
6. **Expo Documentation:** https://docs.expo.dev
7. **React Native Docs:** https://reactnative.dev/docs

### Debug Commands

```bash
# Check system and project configuration
npx expo doctor

# View detailed logs
npx expo start --no-dev --minify

# Check for outdated dependencies
npm outdated

# Verify TypeScript types
npx tsc --noEmit

# Run linter
npm run lint

# Check bundle size
npx expo export --dump-sourcemap
```

## Support

For questions or issues:

- **Course Participants:** Use the project's Microsoft Teams channel
- **GitHub Issues:** Submit detailed bug reports or feature requests
- **Documentation:** Refer to specialized README files in subdirectories:
  - `/hooks/README.md` - Custom React hooks
  - `/app/(app)/(app-coach)/README.md` - Coach features
  - `/app/(app)/(app-athlete)/README.md` - Athlete features
  - `/firebase/FIRESTORE_LOGGING.md` - Database performance monitoring
  - `/_examples/README.md` - Code examples and patterns

## Project Roadmap

### Planned Features
- Enhanced analytics and performance insights
- Video coaching and session recordings
- Social features and athlete leaderboards
- Advanced workout planning tools
- Wearable device integration (Apple Watch, Garmin)
- Multi-language support

### Known Limitations
- Web version has limited Bluetooth support
- Some features require active internet connection
- Maximum 10 teams per "in" query (handled automatically)
- Push notifications require Expo configuration

---

**Project Version:** 1.0.0  
**Last Updated:** December 8, 2025  
**Maintained By:** CPSY-301 & PROJ-309 Development Team
