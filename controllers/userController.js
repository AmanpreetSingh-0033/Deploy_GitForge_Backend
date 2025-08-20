const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const { MongoClient } = require("mongodb");
const { ObjectId } = require("mongodb");

const mongoose = require("mongoose");
const Repository = require("../models/repoModel");
const Issue = require("../models/issueModel");
const UserActivity = require("../models/userActivityModel");
const User = require("../models/userModel");

const { cloudinary } = require("../config/cloudinary");
const DEFAULT_PROFILE_IMAGE =
  "https://t4.ftcdn.net/jpg/05/42/07/27/360_F_542072730_eT4Upgmwp5JlN1YnyBOtoKNm0N5mzIVO.jpg";

const dotenv = require("dotenv");
dotenv.config();

const uri = process.env.MONGODB_URI;

let client;

async function connectClient() {
  if (!client) {
    client = new MongoClient(uri);
    await client.connect();
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

//  SignUp
async function signUp(req, res) {
  const { username, password, email } = req.body;
  try {
    // connect to MongoDB client
    await connectClient();
    const db = client.db("apnaGitDB");
    const usersCollection = db.collection("users");

    // Check if user already exists (by username or email)
    const user = await usersCollection.findOne({
      $or: [{ username }, { email }],
    });

    if (user) {
      return res.status(400).json({ message: "User already exists!" });
    }

    // Hash the password using bcrypt
    const salt = await bcrypt.genSalt(10);
    const hashedPass = await bcrypt.hash(password, salt);

    // Create new user object
    const newUser = {
      username,
      email,
      password: hashedPass,
      repositories: [],
      followedUsers: [],
      followingUsers: [],
      starRepos: [],
      profileImage:
        "https://t4.ftcdn.net/jpg/05/42/07/27/360_F_542072730_eT4Upgmwp5JlN1YnyBOtoKNm0N5mzIVO.jpg",
    };

    // Insert the new user into the database

    const result = await usersCollection.insertOne(newUser);

    const today = new Date().toLocaleDateString("en-CA"); // → YYYY-MM-DD (correct local date)

    await UserActivity.findOneAndUpdate(
      { userId: result.insertedId, date: today },
      { $inc: { count: 1 } },
      { upsert: true, new: true }
    );

    // Generate JWT token using inserted user's ID
    const token = jwt.sign(
      { id: result.insertedId },
      process.env.JWT_SECRET_KEY,
      { expiresIn: "1h" }
    );

    // Send welcome email
    await sendWelcomeEmail(email, username);

    // Send success response with token and user ID
    res.status(201).json({
      message: "User registered successfully!",
      token,
      userId: result.insertedId,
    });
  } catch (err) {
    console.error("Error during signup:", err.message);
    res.status(500).json({ message: "Internal server error." });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

//  Login
async function login(req, res) {
  const { email, password } = req.body;

  try {
    // Connect to MongoDB client
    await connectClient();
    const db = client.db("apnaGitDB");
    const usersCollection = db.collection("users");

    // Check if a user exists with the provided email
    const user = await usersCollection.findOne({ email });

    if (!user) {
      return res.status(400).json({ message: "Invalid email or password." });
    }

    // Compare entered password with the hashed password from DB
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password." });
    }

    const today = new Date().toLocaleDateString("en-CA"); // → YYYY-MM-DD (correct local date)

    await UserActivity.findOneAndUpdate(
      { userId: user._id, date: today },
      { $inc: { count: 1 } },
      { upsert: true, new: true }
    );

    // Create a JWT token with user ID
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET_KEY, {
      expiresIn: "1h",
    });

    // Respond with token and user ID
    res.status(200).json({
      message: "Login successful.",
      token,
      userId: user._id,
    });
  } catch (err) {
    console.error("Error during login:", err.message);
    res.status(500).json({ message: "Internal server error." });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

//  get data of all users
async function getAllUsers(req, res) {
  try {
    // connect to mongoDb
    await connectClient();
    const db = client.db("apnaGitDB");
    const usersCollection = db.collection("users");

    // Fetch all users, excluding passwords from the result
    const users = await usersCollection
      .find({}, { projection: { password: 0 } })
      .toArray();

    // return users
    res.status(200).json({
      message: "Users fetched successfully.",
      users,
    });
  } catch (err) {
    console.error("Error fetching users:", err.message);
    res.status(500).json({ message: "Internal server error." });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function getUserProfile(req, res) {
  const currentID = req.params.id;

  if (!mongoose.Types.ObjectId.isValid(currentID)) {
    return res.status(400).json({ error: "Invalid User ID!" });
  }

  try {
    await connectClient();
    const db = client.db("apnaGitDB");
    const usersCollection = db.collection("users");
    const reposCollection = db.collection("repositories");

    // Find the user by ID and exclude the password field
    const user = await usersCollection.findOne(
      { _id: new ObjectId(currentID) },
      { projection: { password: 0 } }
    );

    if (!user) {
      return res.status(404).json({ message: "User not found!" });
    }

    // Populate starRepos with repo objects and owner usernames
    if (user.starRepos && user.starRepos.length > 0) {
      // Convert all repo IDs to ObjectId
      const repoIds = user.starRepos.map((id) => new ObjectId(id));
      // Fetch all repositories with those IDs
      const starredRepos = await reposCollection
        .find({ _id: { $in: repoIds } })
        .toArray();

      // Get all unique owner IDs from these repos
      const ownerIds = [
        ...new Set(
          starredRepos.map((repo) => repo.owner?.toString()).filter(Boolean)
        ),
      ].map((id) => new ObjectId(id));

      // Fetch all owners (users) for these repos
      let owners = [];
      if (ownerIds.length > 0) {
        owners = await usersCollection
          .find({ _id: { $in: ownerIds } })
          .project({ username: 1 })
          .toArray();
      }
      // Map ownerId to username for quick lookup
      const ownerMap = {};
      owners.forEach((owner) => {
        ownerMap[owner._id.toString()] = owner.username;
      });

      // Attach username to each repo's owner
      starredRepos.forEach((repo) => {
        if (repo.owner && ownerMap[repo.owner.toString()]) {
          repo.owner = {
            _id: repo.owner,
            username: ownerMap[repo.owner.toString()],
          };
        } else {
          repo.owner = { username: "Unknown" };
        }
      });

      user.starRepos = starredRepos;
    } else {
      user.starRepos = [];
    }

    res.status(200).json({
      message: "User profile fetched successfully.",
      user,
    });
  } catch (err) {
    console.error("Error during fetching:", err.message);
    res
      .status(500)
      .json({ message: "Internal server error : Check your Id again" });
  }
}
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

// Get users by username (partial/case-insensitive match)
async function fetch_Users_By_Username(req, res) {
  const { username } = req.params;
  if (!username || typeof username !== "string") {
    return res.status(400).json({ error: "Username parameter required." });
  }
  try {
    const users = await User.find({
      username: { $regex: username, $options: "i" },
    }).select("username _id profileImage email"); // Only needed fields

    if (!users.length) {
      return res
        .status(404)
        .json({ error: "No users found with that username." });
    }

    res.status(200).json({
      message: `${users.length} user(s) found.`,
      users,
    });
  } catch (err) {
    console.error("Error during fetching users by username:", err.message);
    res.status(500).json({ error: "Internal server error" });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

async function updateUserProfile(req, res) {
  const currentID = req.params.id;

  if (!mongoose.Types.ObjectId.isValid(currentID)) {
    return res.status(400).json({ error: "Invalid User ID!" });
  }

  const { username, email, password, followingUsers, followedUsers } = req.body;

  try {
    await connectClient();
    const db = client.db("apnaGitDB");
    const usersCollection = db.collection("users");

    // Check if email already exists for another user
    if (email) {
      const emailExists = await usersCollection.findOne({
        email,
        _id: { $ne: new ObjectId(currentID) },
      });
      if (emailExists) {
        return res.status(409).json({ error: "Email already in use!" });
      }
    }

    // Check if username already exists for another user
    if (username) {
      const usernameExists = await usersCollection.findOne({
        username,
        _id: { $ne: new ObjectId(currentID) },
      });
      if (usernameExists) {
        return res.status(409).json({ error: "Username already in use!" });
      }
    }

    // Prepare fields to update
    const updateFields = {};
    if (username) updateFields.username = username;
    if (email) updateFields.email = email;
    if (password) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      updateFields.password = hashedPassword;
    }
    if (followedUsers) updateFields.followedUsers = followedUsers;
    if (followingUsers) updateFields.followingUsers = followingUsers;

    // --- Profile Image Replacement Logic ---
    if (req.file && req.file.path) {
      // Get current user to check for old image
      const user = await usersCollection.findOne({
        _id: new ObjectId(currentID),
      });
      if (
        user &&
        user.profileImage &&
        user.profileImage !== DEFAULT_PROFILE_IMAGE
      ) {
        // Extract public_id from Cloudinary URL
        const publicIdMatch = user.profileImage.match(
          /gitforge_profiles\/([^./]+)(?:\.[a-zA-Z]+)?$/
        );
        if (publicIdMatch && publicIdMatch[1]) {
          try {
            await cloudinary.uploader.destroy(
              `gitforge_profiles/${publicIdMatch[1]}`
            );
          } catch (err) {
            console.error("Cloudinary deletion error:", err.message);
          }
        }
      }
      updateFields.profileImage = req.file.path;
    }

    // If user removes image (not uploading new one), revert to default
    if (!req.file && req.body.removeImage === "true") {
      // Optionally, delete old image from Cloudinary here as well
      const user = await usersCollection.findOne({
        _id: new ObjectId(currentID),
      });
      if (
        user &&
        user.profileImage &&
        user.profileImage !== DEFAULT_PROFILE_IMAGE
      ) {
        const publicIdMatch = user.profileImage.match(
          /gitforge_profiles\/([^./]+)(?:\.[a-zA-Z]+)?$/
        );
        if (publicIdMatch && publicIdMatch[1]) {
          try {
            await cloudinary.uploader.destroy(
              `gitforge_profiles/${publicIdMatch[1]}`
            );
          } catch (err) {
            console.error("Cloudinary deletion error:", err.message);
          }
        }
      }
      updateFields.profileImage = DEFAULT_PROFILE_IMAGE;
    }

    // Perform update
    const result = await usersCollection.findOneAndUpdate(
      { _id: new ObjectId(currentID) },
      { $set: updateFields },
      { returnDocument: "after" }
    );

    if (!result) {
      return res.status(404).json({ message: "User not found!" });
    }

    // Send profile update email
    // await sendProfileUpdateEmail(result.value.email, result.value.username);

    res.status(200).json({
      message: "User profile updated successfully.",
      user: result.value,
    });
  } catch (err) {
    console.error("Error during updating:", err.message);
    res.status(500).json({ message: "Internal server error." });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

// PATCH   starrepo/:userId/:repoId
async function toggleStarRepo(req, res) {
  const { userId, repoId } = req.params;
  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    const repoIndex = user.starRepos.findIndex(
      (id) => id.toString() === repoId
    );

    let action;
    if (repoIndex === -1) {
      // Add repo to starRepos
      user.starRepos.push(repoId);
      action = "starred";
    } else {
      // Remove repo from starRepos
      user.starRepos.splice(repoIndex, 1);
      action = "unstarred";
    }
    await user.save();
    res.status(200).json({
      message: `Repository ${action} successfully`,
      starRepos: user.starRepos,
      action,
    });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

//  delete data of user [by ID]
async function deleteUserProfile(req, res) {
  const currentID = req.params.id;

  if (!mongoose.Types.ObjectId.isValid(currentID)) {
    return res.status(400).json({ error: "Invalid User ID!" });
  }

  try {
    // Connect to MongoDB
    await connectClient();
    const db = client.db("apnaGitDB");
    const usersCollection = db.collection("users");

    const user = await usersCollection.findOne({
      _id: new ObjectId(currentID),
    });

    // If user has a custom Cloudinary image, delete it
    if (
      user &&
      user.profileImage &&
      user.profileImage !== DEFAULT_PROFILE_IMAGE
    ) {
      const publicIdMatch = user.profileImage.match(
        /gitforge_profiles\/([^./]+)(?:\.[a-zA-Z]+)?$/
      );
      if (publicIdMatch && publicIdMatch[1]) {
        try {
          await cloudinary.uploader.destroy(
            `gitforge_profiles/${publicIdMatch[1]}`
          );
        } catch (err) {
          console.error("Cloudinary deletion error:", err.message);
        }
      }
    }

    // Attempt to delete the user by ID
    const result = await usersCollection.deleteOne({
      _id: new ObjectId(currentID),
    });

    // Check if a document was deleted
    if (result.deletedCount === 0) {
      return res.status(404).json({ message: "User not found!" });
    }

    // Remove deletedUser from all users's followersUsers`
    await usersCollection.updateMany(
      { followedUsers: currentID },
      { $pull: { followedUsers: currentID } }
    );

    //  Remove deletedUser from all users’ `followingUsers`
    await usersCollection.updateMany(
      { followingUsers: currentID },
      { $pull: { followingUsers: currentID } }
    );

    // find all those repos that the currect user has
    const userRepos = await Repository.find({ owner: currentID });

    // Extract repo IDs
    const repoIDs = userRepos.map((repo) => repo._id);

    //  Delete all related issues
    const issueDeletionResult = await Issue.deleteMany({
      repository: { $in: repoIDs },
    });

    //  Delete all repositories owned by user
    const repoDeletionResult = await Repository.deleteMany({
      owner: currentID,
    });

    // Delete all user activities for this user
    const userActivityDeletionResult = await UserActivity.deleteMany({
      userId: currentID,
    });

    // Send account deletion email
    await sendAccountDeletionEmail(user.email, user.username);

    // Respond with success
    res.status(200).json({
      message:
        "User and all associated repositories, issues, and activities deleted successfully.",
      deletedRepositories: repoDeletionResult.deletedCount,
      deletedIssues: issueDeletionResult.deletedCount,
      deletedActivities: userActivityDeletionResult.deletedCount,
    });
  } catch (err) {
    console.error("Error during deletion:", err.message);
    res.status(500).json({ message: "Internal server error." });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

const {
  sendPasswordResetEmail,
  sendPasswordResetConfirmation,
  sendWelcomeEmail,
  sendProfileUpdateEmail,
  sendAccountDeletionEmail,
  sendRepoCreationEmail,
  sendRepoUpdateEmail,
  sendRepoDeletionEmail,
  sendIssueCreationEmail,
  sendIssueDeletionEmail,
} = require("../utils/emailService");

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// PASSWORD RESET FLOW
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

/**
 * @route   POST /auth/send-otp
 * @desc    Send OTP to user's email for password reset
 * @access  Public
 */
const sendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .json({ message: "User not found with this email" });
    }

    // Generate and save OTP
    const otp = await user.generatePasswordReset();

    // Send OTP to user's email
    const emailSent = await sendPasswordResetEmail(user.email, otp);

    if (!emailSent) {
      return res.status(500).json({ message: "Failed to send OTP email" });
    }

    res.status(200).json({
      success: true,
      message: "OTP sent to your email",
      // In production, you might not want to send the OTP in the response
      // otp: process.env.NODE_ENV === 'development' ? otp : undefined
    });
  } catch (error) {
    console.error("Error in sendOtp:", error);
    res.status(500).json({ message: "Server error while sending OTP" });
  }
};

/**
 * @route   POST /auth/verify-otp
 * @desc    Verify OTP for password reset
 * @access  Public
 */
const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check if OTP exists and is not expired
    if (
      !user.passwordResetToken ||
      user.passwordResetToken.token !== otp ||
      new Date() > new Date(user.passwordResetToken.expires)
    ) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    // OTP is valid
    res.status(200).json({
      success: true,
      message: "OTP verified successfully",
    });
  } catch (error) {
    console.error("Error in verifyOtp:", error);
    res.status(500).json({ message: "Server error while verifying OTP" });
  }
};

/**
 * @route   POST /auth/reset-password
 * @desc    Reset user's password after OTP verification
 * @access  Public
 */
const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Verify OTP again for security
    if (
      !user.passwordResetToken ||
      user.passwordResetToken.token !== otp ||
      new Date() > new Date(user.passwordResetToken.expires)
    ) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    // Hash the new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update user's password and clear reset token
    user.password = hashedPassword;
    await user.save();

    // Send confirmation email
    await sendPasswordResetConfirmation(user.email);

    res.status(200).json({
      success: true,
      message: "Password reset successful",
    });
  } catch (error) {
    console.error("Error in resetPassword:", error);
    res.status(500).json({ message: "Server error while resetting password" });
  }
};

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

// Add the new controller methods to the exports
module.exports = {
  signUp,
  login,
  getAllUsers,
  getUserProfile,
  fetch_Users_By_Username,
  updateUserProfile,
  toggleStarRepo,
  deleteUserProfile,
  sendOtp,
  verifyOtp,
  resetPassword,
};
