export const GOOGLE_AUTH_ERRORS = {
  google_denied: 'Google sign-in was cancelled.',
  google_state: 'Sign-in expired. Please try again.',
  google_token: 'Google could not confirm this sign-in. Try again.',
  google_email: 'Google did not share a verified email. Use email and password, or a verified Google account.',
  google_not_configured: 'Google sign-in is not set up yet. Use email and password.',
  google_conflict: 'This Google account is linked to a different user.',
  google_inactive: 'This account is disabled.',
  google_failed: 'Google sign-in failed. Try again or use email.',
} as const;

export type GoogleAuthErrorCode = keyof typeof GOOGLE_AUTH_ERRORS;

export function googleAuthErrorMessage(code: string | null): string | null {
  if (!code || !Object.prototype.hasOwnProperty.call(GOOGLE_AUTH_ERRORS, code)) return null;
  return GOOGLE_AUTH_ERRORS[code as GoogleAuthErrorCode];
}
