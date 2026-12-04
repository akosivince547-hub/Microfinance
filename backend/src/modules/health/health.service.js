import { createSupabaseClient } from "../../config/supabase.js";
export const checkSupabaseConnection = async () => {
  const supabase = createSupabaseClient();
  const { error } = await supabase.auth.getSession();

  if (error) {
    throw new Error("Supabase authentication service unavailable");
  }

  return {
    status: "OK",
    message: "Supabase client initialized successfully",
  };
};
