export function authErrorMessage(error: unknown): string {
  const value = error as { code?: string; message?: string; status?: number } | null;
  switch (value?.code) {
    case 'ERR_WEB_BROWSER_BLOCKED': return 'Your browser blocked the Google login window. Allow pop-ups for this site and try again.';
    case 'ERR_WEB_BROWSER_CRYPTO': return 'Open the web app on localhost or HTTPS to use Google login.';
    case 'provider_disabled': case 'unsupported_provider': return 'Google login is not enabled yet. Please use email and password for now.';
    case 'invalid_credentials': return 'That email and password don’t match. Please try again.';
    case 'email_not_confirmed': return 'Please confirm your email using the link in your inbox, then log in.';
    case 'user_already_exists': case 'email_exists': return 'An account with this email already exists. Try logging in.';
    case 'signup_disabled': return 'Sign-up is currently disabled. Please contact the app owner.';
    case 'weak_password': return 'Choose a stronger password. Use at least 6 characters and avoid common passwords.';
    case 'over_request_rate_limit': case 'over_email_send_rate_limit': return 'Too many attempts. Please wait a few minutes and try again.';
  }
  if (/network|fetch|timeout|timed out/i.test(value?.message ?? '')) return 'Couldn’t connect. Check your internet connection and try again.';
  if (value?.status && value.status >= 500) return 'The login service is temporarily unavailable. Please try again shortly.';
  return value?.message || 'Something went wrong. Please try again.';
}
