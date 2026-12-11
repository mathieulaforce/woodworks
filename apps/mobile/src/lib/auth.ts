import { supabase } from './backend';

/**
 * Sign in with a 6-digit code instead of a link: links would open the browser,
 * not the app. The Supabase "Magic Link" email template must include {{ .Token }}.
 */
export async function sendCode(email: string) {
  const { error } = await supabase!.auth.signInWithOtp({ email });
  if (error) throw error;
}

export async function verifyCode(email: string, token: string) {
  const { error } = await supabase!.auth.verifyOtp({ email, token, type: 'email' });
  if (error) throw error;
}
