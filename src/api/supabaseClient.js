import { createClient } from '@supabase/supabase-js';
import { createDeviceSessionStorage, memoryStorage } from '@/lib/deviceSessionStorage';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

function browserStorage(name) {
  try {
    return window[name];
  } catch {
    return memoryStorage();
  }
}

export const deviceSession = createDeviceSessionStorage(supabaseUrl, browserStorage('localStorage'), browserStorage('sessionStorage'));
export const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: deviceSession.options });
