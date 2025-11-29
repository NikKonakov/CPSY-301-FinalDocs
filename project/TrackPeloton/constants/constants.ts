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
// Web Client ID (client_type 3) - required for offlineAccess
// Fallback to value from google-services.json if env var is not set
const WEB_CLIENT_ID_FROM_CONFIG =
  "43200367894-np93n4o4muur3lgtt70kat994seipf0i.apps.googleusercontent.com";
export const GOOGLE_CLIENT_WEB_ID =
  process.env.EXPO_PUBLIC_GOOGLE_AUTH_CLIENT_ID || WEB_CLIENT_ID_FROM_CONFIG;

// Warn if using fallback value
if (!process.env.EXPO_PUBLIC_GOOGLE_AUTH_CLIENT_ID) {
  console.warn(
    "[Constants] EXPO_PUBLIC_GOOGLE_AUTH_CLIENT_ID not set, using fallback from google-services.json"
  );
}
export const GOOGLE_CLIENT_WEB_SECRET = process.env.GOOGLE_AUTH_CLIENT_SECRET;
export const GOOGLE_REDIRECT_URL = `${BASE_URL}/api/auth/callback`;
export const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_CLIENT_ANDROID_ID =
  process.env.GOOGLE_AUTH_ANDROID_CLIENT_ID;
export const GOOGLE_CLIENT_IOS_ID = process.env.GOOGLE_AUTH_IOS_CLIENT_ID;

//Test Constants
export const IS_TEST_LOGGING_ENABLED =
  process.env.EXPO_PUBLIC_TEST_LOGS === "true";

//Sentry Consts
export const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;
// console.log("Google Client Web ID:", GOOGLE_CLIENT_WEB_ID);
// console.log("Google Client Android ID:", GOOGLE_CLIENT_ANDROID_ID);
// console.log("Google Client iOS ID:", GOOGLE_CLIENT_IOS_ID);
// console.log("Google Client Web Secret: ", GOOGLE_CLIENT_WEB_SECRET);
