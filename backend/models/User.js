const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      default() {
        return this.email ? this.email.split("@")[0] : "truthguard-user";
      }
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: true
    },
    provider: {
      type: String,
      enum: ["credentials", "google"],
      default: "credentials"
    },
    avatarUrl: {
      type: String,
      default: ""
    },
    googleId: {
      type: String,
      default: ""
    },
    role: {
      type: String,
      enum: ["user", "admin", "pro"],
      default: "user"
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
