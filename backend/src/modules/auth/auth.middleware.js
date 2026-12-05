import { createSupabaseClient } from "../../config/supabase.js";
import { fetchProfile } from "./auth.service.js";

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res
        .status(401)
        .json({ success: false, message: "Access token is required" });
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid authorization header" });
    }

    const supabase = createSupabaseClient(token); // ← pass token
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data?.user) {
      // ← check
      return res
        .status(401)
        .json({ success: false, message: "Invalid or expired access token" });
    }

    const profile = await fetchProfile(supabase, data.user.id); // ← (supabase, userId)

    req.supabase = supabase;
    req.user = { id: data.user.id, email: data.user.email, role: profile.role };

    return next();
  } catch (error) {
    return next(error);
  }
};

export const authorize =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user.role)
      ? next()
      : res.status(403).json({ success: false, message: "Forbidden" });
