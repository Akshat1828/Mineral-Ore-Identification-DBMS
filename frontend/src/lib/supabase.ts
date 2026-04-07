/*
Core file role:
- Purpose: Creates and exports the shared Supabase client.
- Behavior: Reads public env vars and initializes client once per module load.
- Cross references: src/context/MineralContext.tsx, src/app/page.tsx.
*/

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseKey);
