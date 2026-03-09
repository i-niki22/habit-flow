import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://eihzdngtneauqpdxpkud.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVpaHpkbmd0bmVhdXFwZHhwa3VkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI5MzY3ODcsImV4cCI6MjA4ODUxMjc4N30.Rf08Nmk_SRoUU4dxPwchUWS54b3zegmq0KAqQgLNmOg";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
