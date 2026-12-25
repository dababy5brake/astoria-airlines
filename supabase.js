
import { createClient } from
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL =
  "https://aigabegjxosbzgezxvkt.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_3lj4-fu_IgBZMlXf7kNTpA_HI11_OpJ";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);
