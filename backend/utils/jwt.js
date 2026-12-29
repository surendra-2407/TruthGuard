const jwt = require("jsonwebtoken");

function signToken(userOrId) {
  const payload =
    typeof userOrId === "object" && userOrId !== null
      ? {
          userId: userOrId._id || userOrId.id,
          role: userOrId.role || "user"
        }
      : { userId: userOrId };

  return jwt.sign(payload, process.env.JWT_SECRET || "truthguard-dev-secret", {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d"
  });
}

module.exports = {
  signToken
};
