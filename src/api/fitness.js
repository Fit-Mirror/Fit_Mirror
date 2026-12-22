import { supabase } from '@/api/supabaseClient';
import { createFitnessApi } from '@/lib/fitnessApi';

export const fitness = createFitnessApi(supabase, import.meta.env.VITE_FIT_MIRROR_API_URL);
