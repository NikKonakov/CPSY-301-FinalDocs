export const COOKIE_NAME = "auth_token";
export const REFRESH_COOKIE_NAME = "refresh_token";
export const COOKIE_MAX_AGE = 20; //20 Sec
export const JWT_EXPIRATION_TIME = "20s"; //20 sec
export const REFRESH_TOKEN_EXPIRY = "30d"; //30 days
export const REFRESH_TOKEN_MAX_AGE = 30 * 24 * 60 * 60; //30 days in seconds

//Environment Constants
export const BASE_URL = process.env.EXPO_PUBLIC_BASE_URL;
export const APP_SCHEME = process.env.EXPO_PUBLIC_SCHEME;
export const JWT_SECRET = process.env.JWT_SECRET;

//Refresh Token Constants
export const REFRESH_BEFORE_EXPIRY_SEC = 60; //Refresh token 1 minute before expiry

//Google OAuth Constants
export const GOOGLE_CLIENT_WEB_ID =
  process.env.EXPO_PUBLIC_GOOGLE_AUTH_CLIENT_ID;
export const GOOGLE_CLIENT_WEB_SECRET =
  process.env.EXPO_PUBLIC_GOOGLE_AUTH_CLIENT_SECRET;
export const GOOGLE_REDIRECT_URL = `${BASE_URL}/api/auth/callback`;
export const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_CLIENT_ANDROID_ID =
  process.env.EXPO_PUBLIC_GOOGLE_AUTH_ANDROID_CLIENT_ID;
export const GOOGLE_CLIENT_IOS_ID =
  process.env.EXPO_PUBLIC_GOOGLE_AUTH_IOS_CLIENT_I;

//Firebase Constants
export const FIREBASE_API_KEY = process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
export const FIREBASE_AUTH_DOMAIN =
  process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN;
export const FIREBASE_PROJECT_ID = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
export const FIREBASE_STORAGE_BUCKET =
  process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET;
export const FIREBASE_MESSAGING_SENDER_ID =
  process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
export const FIREBASE_APP_ID = process.env.EXPO_PUBLIC_FIREBASE_APP_ID;

//Cookie Settings
export const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSize: "Lax" as const,
  path: "/",
  maxAge: COOKIE_MAX_AGE,
};

export const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSize: "Lax" as const,
  path: "/",
  maxAge: REFRESH_TOKEN_MAX_AGE,
};

//Test Constants
export const IS_TEST_LOGGING_ENABLED = process.env.EXPO_PUBLIC_TEST_LOGS === "true";
