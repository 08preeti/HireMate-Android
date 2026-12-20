
# HireMate Android

A cross-platform job-finding application built with React Native, Expo, and TypeScript.

HireMate connects workers looking for job opportunities with employers who need skilled and reliable workers.

## Features

- Worker authentication and profile management
- Employer authentication and job management
- Job discovery and applications
- Application status tracking
- Job navigation
- AI-powered job suggestions
- Admin dashboard and management
- API integration with the HireMate backend

## Tech Stack

- React Native
- Expo
- Expo Router
- TypeScript
- REST API
- ESLint

## Getting Started

### 1. Clone the repository

```bash
git clone YOUR_REPOSITORY_URL
cd HireMate-Android
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start the development server

```bash
npx expo start
```

### 4. Run on Android

```bash
npx expo start --android
```

Make sure Android Studio and the required Android SDK are configured.

## Development Checks

Check TypeScript:

```bash
npx tsc --noEmit
```

Run lint:

```bash
npx expo lint
```

## Project Structure

```text
HireMate-Android/
├── assets/
├── src/
│   ├── app/
│   ├── components/
│   ├── constants/
│   └── services/
├── scripts/
├── package.json
└── README.md
```

## Application Roles

- Worker – Discover jobs and manage applications.
- Employer – Post jobs and manage applicants.
- Admin – Manage and monitor the platform.

## Project Status

Actively under development.

## License

Private project. All rights reserved.
