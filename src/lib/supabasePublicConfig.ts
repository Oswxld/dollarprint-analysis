export type SupabasePublicConfig = { url: string; anonKey: string };
export type ConfigResult = { ok: true; config: SupabasePublicConfig } | { ok: false; error: string };

export function validateSupabasePublicConfig(input: SupabasePublicConfig): ConfigResult {
  const url = input.url.trim().replace(/\/+$/, '');
  const anonKey = input.anonKey.trim();
  if (!url || !anonKey) return { ok: false, error: 'Supabase URL and public key are required.' };
  try {
    const parsed = new URL(url);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
    if ((parsed.protocol !== 'https:' && !(local && parsed.protocol === 'http:')) ||
        parsed.username || parsed.password || parsed.search || parsed.hash || parsed.pathname !== '/') {
      return { ok: false, error: 'Supabase URL must be an HTTPS project origin or local HTTP origin.' };
    }
  } catch {
    return { ok: false, error: 'Supabase URL is invalid.' };
  }
  let publicKey = /^sb_publishable_[A-Za-z0-9_-]+$/.test(anonKey);
  if (!publicKey) {
    try {
      const parts = anonKey.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
        publicKey = payload.role === 'anon';
      }
    } catch { /* Reject unrecognized keys. */ }
  }
  if (!publicKey) return { ok: false, error: 'Use a publishable or legacy anon key. Secret and service-role keys are forbidden here.' };
  return { ok: true, config: { url, anonKey } };
}
