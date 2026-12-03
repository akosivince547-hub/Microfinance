export const errorHandler = (err, req, res, next) => {
  // Log the actual error on the server
  console.error("Server Error:", err);

  // Use the provided status code when valid
  const statusCode =
    Number.isInteger(err.statusCode) &&
    err.statusCode >= 400 &&
    err.statusCode <= 599
      ? err.statusCode
      : 500;

  // Send a safe response to the client
  return res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500
        ? "Internal server error"
        : err.message || "Request failed",
  });
};
