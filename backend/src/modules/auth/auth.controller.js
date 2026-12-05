import { loginUser } from "./auth.service.js";
import { authenticate } from "./auth.middleware.js";
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.validated.body;

    const result = await loginUser({
      email,
      password,
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const getCurrentUser = (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Authenticated Succesfully",
    data: {
      user: req.user,
    },
  });
};
