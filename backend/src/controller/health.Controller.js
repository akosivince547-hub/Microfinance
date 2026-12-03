import { checkSupabaseConnection } from "../service/health.service.js";

export const checkHealth = async (req, res, next) => {
  try {
    const result = await checkSupabaseConnection();

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};
