import { demoStorage } from "./storage-demo";
import { supabaseStorage } from "./storage-supabase";
import type { Storage } from "./storage-types";
import { supabase } from "./supabase";

export const storage: Storage = supabase ? supabaseStorage : demoStorage;
