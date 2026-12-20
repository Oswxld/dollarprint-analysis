import { validateSupabasePublicConfig } from './supabasePublicConfig';

declare const __SUPABASE_PUBLIC_CONFIG__: { url: string; anonKey: string };

// Public configuration only. Authentication and database access are added in subsequent phases.
export const supabasePublicConfig = validateSupabasePublicConfig(__SUPABASE_PUBLIC_CONFIG__);
