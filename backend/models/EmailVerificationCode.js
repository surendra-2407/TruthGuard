const mongoose = require("mongoose");

const emailVerificationCodeSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true
    },
    purpose: {
      type: String,
      default: "signup",
      index: true
    },
    codeHash: {
      type: String,
      required: true
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }
    },
    sentAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

emailVerificationCodeSchema.index({ email: 1, purpose: 1 }, { unique: true });

module.exports =
  mongoose.models.EmailVerificationCode ||
  mongoose.model("EmailVerificationCode", emailVerificationCodeSchema);
