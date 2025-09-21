# This is Readme file for TrackPeloton project

## How to setup the environment?

1. Install Java 17 ORACLE SDK and add it to the PATH
2. Download from Microsoft Teams Chat:
   - google-services.json -> For `Android`
   - GoogleService-Info.plist -> For `IOS`
   - .env
3. Add `ANDROID_HOME` variable to the `environment variables`
4. Setup [`environment variables`](https://developer.android.com/tools/variables) for CLI tools

## Explanation of every folder for the project

- **\_utils/**: Utility functions and helpers used throughout the project.
- **android/**: `GENERATED AUTOMATICALLY` Native Android project files for building and configuring the app on Android devices.
- **app/**: Main application source code, including entry point and core logic.
- **assets/**: Static assets such as images, fonts, and other media files.
- **components/**: Reusable React Native components for UI and functionality.
- **constants/**: Project-wide constants and configuration values.
- **context/**: React context providers and related logic for state management.
- **firebase/**: Firebase configuration and service files.
- **hooks/**: Custom React hooks for encapsulating reusable logic.
- **ios/**: `GENERATED AUTOMATICALLY` Native iOS project files for building and configuring the app on iOS devices.
- **lib/**: Shared libraries and utility modules.
- **mock/**: Mock data and utilities for testing and development.
- **node_modules/**: Installed npm dependencies.
- **schemes/**: `Not Used` App configuration schemes for different environments or builds.
- **scripts/**: Automation and helper scripts for development tasks.
- **styles/**: Global and shared style definitions.
- **types/**: TypeScript type definitions and interfaces.
