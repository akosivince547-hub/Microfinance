import { createSupabaseClient } from "../../config/supabase.js";

const ALLOWED_ROLES = ["manager", "secretary"];

export const fetchProfile = async (supabase, userId) => {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("user_id, full_name, role, is_active")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("Profile query failed:", {
      message: error.message,
      code: error.code,
      details: error.details,
      hint: error.hint,
    });

    const dbError = new Error("Unable to verify user profile");
    dbError.statusCode = 500;
    throw dbError;
  }

  if (!profile) {
    const notFoundError = new Error("User profile not found");
    notFoundError.statusCode = 403;
    throw notFoundError;
  }

  if (!profile.is_active) {
    const inactiveError = new Error("Your account is inactive");
    inactiveError.statusCode = 403;
    throw inactiveError;
  }

  if (!ALLOWED_ROLES.includes(profile.role)) {
    const roleError = new Error("Unauthorized role");
    roleError.statusCode = 403;
    throw roleError;
  }

  return profile;
};

export const loginUser = async ({ email, password }) => {
  // una gyud ni parts
  const supabase = createSupabaseClient();

  //authenticate using supabase auth
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  //Check Auth Errors
  if (error) {
    console.error("Supabase sign-in failed:", error.message);

    const authError = new Error("Invalid Email or Password");
    authError.statusCode = 401;

    throw authError;
  }

  //Check auth the result
  if (!data.user || !data.session) {
    const authError = new Error("Authentication failed");
    authError.statusCode = 401;
    throw authError;
  }

  const profile = await fetchProfile(supabase, data.user.id);

  return {
    user: {
      id: data.user.id,
      email: data.user.email,
      full_name: profile.full_name,
      role: profile.role,
    },
    session: {
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_at: data.session.expires_at,
      expires_in: data.session.expires_in,
      token_type: data.session.token_type,
    },
  };
};
