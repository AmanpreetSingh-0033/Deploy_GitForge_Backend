const express = require("express");
const userController = require("../controllers/userController");
const userRouter = express.Router();

const { upload } = require("../config/cloudinary.js");

const UserActivity = require("../models/userActivityModel");

// User activity routes
userRouter.get("/user-activity/:userId", async (req, res) => {
  try {
    const activity = await UserActivity.find({ userId: req.params.userId });
    res.json(activity);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Authentication routes
userRouter.post("/signup", userController.signUp);
userRouter.post("/login", userController.login);

// Password reset routes
userRouter.post("/auth/send-otp", userController.sendOtp);
userRouter.post("/auth/verify-otp", userController.verifyOtp);
userRouter.post("/auth/reset-password", userController.resetPassword);

// User profile routes
userRouter.get("/allUsers", userController.getAllUsers);
userRouter.get("/userProfile/:id", userController.getUserProfile);
userRouter.get("/user/name/:username", userController.fetch_Users_By_Username);
userRouter.put(
  "/updateProfile/:id",
  upload.single("profileImage"),
  userController.updateUserProfile
);

// Repository interaction routes
userRouter.patch("/starrepo/:userId/:repoId", userController.toggleStarRepo);

// Account management routes
userRouter.delete("/deleteProfile/:id", userController.deleteUserProfile);

module.exports = userRouter;
