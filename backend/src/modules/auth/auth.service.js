import { createSupabaseClient } from "../../config/supabase.js";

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

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("user_id, full_name, role, is_active")
    .eq("user_id", data.user.id)
    .maybeSingle();

  //Check db Errors
  if (profileError) {
    const dbError = new Error("Unable to verify user profile");
    dbError.statusCode = 500;
    throw dbError;
  }
  //   Check if profile Exists
  if (!profile) {
    const profileError = new Error("User Profile is not Found");
    profileError.statusCode = 403;
    throw profileError;
  }
  // Check Account is active
  if (!profile.is_active) {
    const inactiveError = new Error("Your account is inactive");
    inactiveError.statusCode = 403;
    throw inactiveError;
  }
  // Check Role
  if (!["manager", "secretary"].includes(profile.role)) {
    const roleError = new Error("UnAuthorized Role");
    roleError.statusCode = 403;
    throw roleError;
  }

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
