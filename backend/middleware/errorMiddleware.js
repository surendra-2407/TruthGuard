function notFoundHandler(req, res) {
  res.status(404).json({
    message: `Route not found: ${req.originalUrl}`
  });
}

const { sendAdminErrorAlert } = require("../services/emailService");

function errorHandler(error, req, res, _next) {
  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;

  if (statusCode === 500) {
    // Fire and forget email alert to admin for server crashes
    sendAdminErrorAlert(error.message || "Unknown error", {
      route: req.originalUrl,
      method: req.method,
      stack: error.stack
    }).catch(console.error);
  }

  res.status(statusCode).json({
    message: error.message || "Unexpected server error",
    stack: process.env.NODE_ENV === "production" ? undefined : error.stack
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};
