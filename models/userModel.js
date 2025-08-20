const mongoose = require("mongoose");
const { Schema } = mongoose;

const UserSchema = new Schema({
  // timestamps: true,
  username: {
    type: String,
    required: true,
    unique: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
  },
  passwordResetToken: {
    token: String,
    expires: Date,
  },
  profileImage: {
    type: String,
    default:
      "https://t4.ftcdn.net/jpg/05/42/07/27/360_F_542072730_eT4Upgmwp5JlN1YnyBOtoKNm0N5mzIVO.jpg",
  },
  repositories: [
    {
      default: [],
      type: Schema.Types.ObjectId,
      ref: "Repository",
    },
  ],
  followedUsers: [
    {
      default: [],
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  ],
  followingUsers: [
    {
      default: [],
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  ],
  starRepos: [
    {
      default: [],
      type: Schema.Types.ObjectId,
      ref: "Repository",
    },
  ],
});

// Add a method to generate and save password reset token
UserSchema.methods.generatePasswordReset = function () {
  const crypto = require("crypto");
  const token = crypto.randomInt(100000, 999999).toString(); // 6-digit OTP

  // Token expires in 10 minutes
  this.passwordResetToken = {
    token,
    expires: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
  };

  return this.save().then(() => token);
};

// Add a method to clear password reset token
UserSchema.methods.clearPasswordResetToken = function () {
  this.passwordResetToken = undefined;
  return this.save();
};

const User = mongoose.model("User", UserSchema);

module.exports = User;
