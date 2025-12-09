# CPSY-301 & PROJ-309: TrackPeloton - Fitness Tracking Mobile Application

This repository contains the **TrackPeloton** mobile application - a comprehensive fitness tracking platform developed as part of the CPSY-301 & PROJ-309 coursework. The application helps athletes and coaches track fitness goals, manage training sessions, and monitor performance metrics in real-time.

## About TrackPeloton

TrackPeloton is a cross-platform mobile application built with React Native and Expo that connects athletes and coaches through:

- **Real-time Performance Tracking:** Monitor heart rate, power, speed, cadence, and other fitness metrics via Bluetooth sensors
- **Team Management:** Organize training sessions and manage teams effectively
- **Calendar Integration:** Schedule and track training sessions with built-in calendar functionality
- **Live Communication:** Team messaging and chat features for seamless collaboration
- **Route Visualization:** Map-based workout route tracking and analysis
- **Role-Based Access:** Separate interfaces for athletes and coaches with appropriate permissions

## Contents

- **`project/TrackPeloton/`** - Main mobile application source code and documentation
- **`oldProjectSchemes/`** - Legacy project documentation and archived materials
- **Documentation** - Comprehensive guides for development, features, and API usage

## Getting Started

1. Clone the repository:
    ```bash
    git clone https://github.com/NikKonakov/CPSY-301-FinalDocs.git
    ```
2. Navigate to the project directory:
    ```bash
    cd project/TrackPeloton
    ```
3. Follow the README file inside the project for more detailed steps

## Technology Stack

TrackPeloton leverages modern mobile development technologies:

- **Framework:** React Native 0.81.5 with Expo ~54.0
- **Language:** TypeScript 5.9
- **Navigation:** Expo Router 6.0 (file-based routing)
- **Backend:** Firebase (Authentication, Firestore, Storage, Functions)
- **Styling:** NativeWind 4.2 (TailwindCSS for React Native)
- **State Management:** React Context API with custom hooks
- **Maps:** Expo Maps with Google Maps integration
- **Bluetooth:** react-native-ble-plx for sensor connectivity
- **Error Tracking:** Sentry for production monitoring

## Key Features

### For Athletes
- View and manage training schedules
- Track personal performance metrics
- Connect Bluetooth fitness sensors (heart rate monitors, power meters, cadence sensors)
- Communicate with coaches and team members
- Calendar integration for session planning
- Real-time session tracking with route visualization

### For Coaches
- Create and manage training sessions
- Organize multiple teams and athletes
- Monitor team performance and progress
- Schedule events with location and notes
- Access performance analytics
- Team communication tools

## Contributing

We welcome contributions to improve TrackPeloton! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

Please ensure your code follows the project's coding standards and includes appropriate tests.

## Project Structure

```
CPSY-301-FinalDocs/
├── project/
│   └── TrackPeloton/        # Main mobile application project
│       ├── app/             # Application screens and routes
│       ├── components/      # Reusable UI components
│       ├── firebase/        # Firebase configuration
│       ├── hooks/           # Custom React hooks
│       └── ...
├── oldProjectSchemes/       # Legacy project documentation
└── README.md               # This file
```

## Support and Contact

For questions, issues, or feature requests:

- **GitHub Issues:** Submit issues through the repository's issue tracker
- **Microsoft Teams:** Project communication channel (for course participants)
- **Documentation:** Refer to the comprehensive README files in the `project/TrackPeloton/` directory

## Project Status

**Current Version:** 1.0.0  
**Status:** Active Development  
**Last Updated:** December 8, 2025

The project is actively maintained as part of CPSY-301 & PROJ-309 coursework. Regular updates include feature enhancements, bug fixes, and documentation improvements.

## License

This repository is for educational purposes only. All rights reserved.

## Acknowledgments

- Course Instructors and Teaching Assistants
- Firebase and Expo teams for excellent development tools
- React Native community for comprehensive libraries and support
- All contributors and team members who have worked on this project

---

**Note:** This project requires specific Firebase configuration files (`google-services.json`, `GoogleService-Info.plist`, `.env`) which are not included in this repository for security reasons. Contact the project team for access if you're a course participant.
