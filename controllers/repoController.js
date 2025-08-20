const mongoose = require("mongoose");
const Repository = require("../models/repoModel");
const User = require("../models/userModel");
const Issue = require("../models/issueModel");
const { s3, S3_BUCKET } = require("../config/aws_config.js");
const path = require("path");
const {
  sendRepoCreationEmail,
  sendRepoDeletionEmail,
} = require("../utils/emailService");

// create repository
async function createRepository(req, res) {
  try {
    const {
      owner = req.user?.userId, // Get from authenticated user
      name,
      description = "",
      visibility = true,
    } = req.body;

    // Validate repository name
    if (!name || name.trim() === "") {
      return res.status(400).json({ error: "Repository name is required!" });
    }

    // Validate owner ID
    if (!mongoose.Types.ObjectId.isValid(owner)) {
      return res.status(400).json({ error: "Invalid User ID!" });
    }

    // Check if owner (user) actually exists
    const existingUser = await User.findById(owner);
    if (!existingUser) {
      return res.status(404).json({ error: "Owner user not found!" });
    }

    // Check if repo with the same name exists for this user
    const repoExists = await Repository.findOne({ name, owner });
    if (repoExists) {
      return res
        .status(409)
        .json({ error: "Repository name already exists for this user!" });
    }

    // Create new repository
    const newRepository = new Repository({
      name,
      description,
      visibility,
      owner,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Save to database
    const savedRepo = await newRepository.save();

    // Add repository to user's repositories
    await User.findByIdAndUpdate(owner, {
      $push: { repositories: savedRepo._id },
    });

    // Send repository creation email to owner
    try {
      await sendRepoCreationEmail(
        existingUser.email,
        existingUser.username,
        savedRepo.name,
        savedRepo._id
      );
    } catch (emailError) {
      console.error("Failed to send creation email:", emailError);
      // Don't fail the request if email fails
    }

    res.status(201).json({
      message: "Repository created successfully!",
      repository: savedRepo,
    });
  } catch (error) {
    console.error("Error in createRepository:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

//  get all repositories
async function get_All_Repositories(req, res) {
  try {
    // Fetch all repositories and populate related data
    const repositories = await Repository.find({})
      .populate({
        path: "owner",
        select: "-password", // Don't include password
      })
      .populate({
        path: "issues",
      });

    // Respond with all repositories
    res.status(200).json({
      message: "All repositories fetched successfully.",
      repositories,
    });
  } catch (err) {
    console.error("Error fetching repositories:", err.message);
    res.status(500).json({ error: "Internal server error" });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

// get repo when search by id
async function fetch_Repositories_By_Id(req, res) {
  const { id } = req.params;

  try {
    // Validate ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid repository ID!" });
    }

    // Fetch repository by ID and populate related fields
    const repository = await Repository.findById(id)
      .populate({
        path: "owner",
        select: "-password",
      })
      .populate({
        path: "issues",
      });

    if (!repository) {
      return res.status(404).json({ error: "Repository not found!" });
    }

    // Return repository data
    res.status(200).json(repository);
  } catch (err) {
    console.error("Error fetching repository by ID:", err.message);
    res.status(500).json({ error: "Server error" });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

async function fetch_Repositories_By_Name(req, res) {
  const { name } = req.params;
  if (!name || typeof name !== "string") {
    return res.status(400).json({ error: "Name parameter required." });
  }
  try {
    const repositories = await Repository.find({
      name: { $regex: name, $options: "i" },
    })
      .populate({
        path: "owner",
        select: "username _id profileImage",
      })
      .populate({
        path: "issues",
        select: "_id title status",
      });

    if (!repositories.length) {
      return res
        .status(404)
        .json({ error: "No repositories found with that name." });
    }

    res.status(200).json({
      message: `${repositories.length} repository(s) found.`,
      repositories,
    });
  } catch (err) {
    console.error("Error during fetching repository by name:", err.message);
    res.status(500).json({ error: "Internal server error" });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

// get all repos of current user
async function fetch_Repositories_For_CurrentUser(req, res) {
  const { id: userID } = req.params;

  try {
    // Validate MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(userID)) {
      return res.status(400).json({ error: "Invalid User ID!" });
    }

    // check this the user exist with the entered user id ?
    const existingUser = await User.findById(userID);
    if (!existingUser) {
      return res.status(404).json({ error: "Owner user not found!" });
    }

    // Fetch all repositories for the current user
    const repositories = await Repository.find({
      owner: new mongoose.Types.ObjectId(userID),
    }).populate({
      path: "issues",
    });

    res.status(200).json({
      message: "User repositories fetched successfully.",
      repositories: repositories || [], // return [] if null
    });
  } catch (err) {
    console.error("Error fetching user repositories:", err.message);
    res.status(500).json({ error: "Server error" });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

// update repo
async function update_Repositiory_By_Id(req, res) {
  const { id } = req.params;
  const { name, content, description } = req.body;

  try {
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid repository ID!" });
    }

    // Fetch the repository
    const repository = await Repository.findById(id);
    if (!repository) {
      return res.status(404).json({ error: "Repository not found!" });
    }

    // Only push name if it’s provided and not empty
    if (name) {
      repository.name = name;
    }

    // Only push content if it’s provided and not empty
    if (content) {
      repository.content = content;
    }

    // Update description if provided
    if (description !== undefined) {
      repository.description = description;
    }

    // Save changes
    const updatedRepository = await repository.save();

    // Respond with updated repo
    res.status(200).json({
      message: "Repository updated successfully!",
      repository: updatedRepository,
    });
  } catch (err) {
    console.error("Error during updating repository:", err.message);
    res.status(500).json({ error: "Server error" });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

// toggle repo i.e.  private/public
async function toggle_Repository_By_Id(req, res) {
  const { id } = req.params;

  try {
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid repository ID!" });
    }

    // Find the repository by ID
    const repository = await Repository.findById(id);
    if (!repository) {
      return res.status(404).json({ error: "Repository not found!" });
    }

    // Toggle the visibility flag
    repository.visibility = !repository.visibility;

    // Save updated repository
    const updatedRepository = await repository.save();

    // Respond with success
    res.status(200).json({
      message: `Repository visibility set to ${
        updatedRepository.visibility ? "public" : "private"
      }.`,
      repository: updatedRepository,
    });
  } catch (err) {
    console.error("Error during toggling visibility:", err.message);
    res.status(500).json({ error: "Internal server error" });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

// delete repo
async function delete_Repository_By_Id(req, res) {
  const { id } = req.params;

  try {
    // Validate MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid repository ID!" });
    }

    // Delete repository
    const repository = await Repository.findById(id);
    if (!repository) {
      return res.status(404).json({ error: "Repository not found!" });
    }

    // Get user data for email before deletion
    const user = await User.findById(repository.owner);

    // Delete all issues associated with this repository
    await Issue.deleteMany({ repository: id });

    // Delete all files from S3
    const prefix = `${repository.owner}/${id}/`;
    const listedObjects = await s3
      .listObjectsV2({
        Bucket: S3_BUCKET,
        Prefix: prefix,
      })
      .promise();

    if (listedObjects.Contents.length > 0) {
      const deleteParams = {
        Bucket: S3_BUCKET,
        Delete: {
          Objects: listedObjects.Contents.map(({ Key }) => ({ Key })),
        },
      };
      await s3.deleteObjects(deleteParams).promise();
    }

    // Delete the repository
    await Repository.findByIdAndDelete(id);

    // Remove repository from user's repositories
    await User.findByIdAndUpdate(repository.owner, {
      $pull: { repositories: id },
    });

    // Send repository deletion email to owner
    if (user) {
      try {
        await sendRepoDeletionEmail(user.email, user.username, repository.name);
      } catch (emailError) {
        console.error("Failed to send deletion email:", emailError);
        // Don't fail the request if email fails
      }
    }

    res.status(200).json({
      message: "Repository deleted successfully!",
    });
  } catch (err) {
    console.error("Error during deleting repository:", err.message);
    res.status(500).json({ error: "Internal server error" });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////
// Upload files/folders to S3 under userId/repoId/uploaded/
async function uploadRepoFiles(req, res) {
  try {
    const { userId, repoId } = req.params;
    if (!req.files || Object.keys(req.files).length === 0) {
      return res.status(400).json({ error: "No files were uploaded." });
    }

    // req.files.files may be an array or a single file
    const files = Array.isArray(req.files.files)
      ? req.files.files
      : [req.files.files];

    // 1. Delete all existing files under the prefix BEFORE uploading new ones
    const prefix = `${userId}/${repoId}/uploaded/`;
    const listParams = {
      Bucket: S3_BUCKET,
      Prefix: prefix,
    };
    const listedObjects = await s3.listObjectsV2(listParams).promise();
    if (listedObjects.Contents.length > 0) {
      const deleteParams = {
        Bucket: S3_BUCKET,
        Delete: {
          Objects: listedObjects.Contents.map((obj) => ({ Key: obj.Key })),
        },
      };
      await s3.deleteObjects(deleteParams).promise();
      console.log(
        `Deleted ${listedObjects.Contents.length} old files from S3 under ${prefix}`
      );
    }

    // 2. Upload all new files
    const uploadResults = [];
    for (const file of files) {
      // file.name may include folder structure if sent from frontend as such
      const s3Key = `${userId}/${repoId}/uploaded/${file.name}`;
      const params = {
        Bucket: S3_BUCKET,
        Key: s3Key,
        Body: file.data,
      };
      console.log("Uploading file to S3:", s3Key);
      await s3.upload(params).promise();
      uploadResults.push(s3Key);
    }

    res.status(200).json({
      message: "Files uploaded successfully!",
      files: uploadResults,
    });
  } catch (err) {
    console.error("Error uploading files to S3:", err);
    res.status(500).json({ error: "Failed to upload files to S3." });
  }
}
/////////////////////////////////////////////////////////////////////////////////////////////

// --------- List uploaded files/folders for a user/repo from S3 ---------
async function listUploadedFolder(req, res) {
  const { userId, repoId } = req.params;
  const prefix = `${userId}/${repoId}/uploaded/`;
  try {
    const data = await s3
      .listObjectsV2({ Bucket: S3_BUCKET, Prefix: prefix })
      .promise();
    // Convert S3 flat list to a tree structure for frontend
    function buildTree(paths) {
      const root = {};
      for (const pathStr of paths) {
        const parts = pathStr.split("/").filter(Boolean);
        let node = root;
        for (let i = 0; i < parts.length; i++) {
          const part = parts[i];
          if (i === parts.length - 1) {
            node[part] = { file: true };
          } else {
            node[part] = node[part] || {};
            node = node[part];
          }
        }
      }
      return root;
    }
    const fileKeys = data.Contents.map((obj) =>
      obj.Key.slice(prefix.length)
    ).filter(Boolean);
    const tree = buildTree(fileKeys);
    res.json({ tree });
  } catch (err) {
    console.error("Failed to list uploaded folder:", err);
    res.status(500).json({ error: "Failed to list uploaded folder." });
  }
}

// Fetch a single file's content from S3
async function getUploadedFile(req, res) {
  const { userId, repoId } = req.params;
  const filePath = req.query.filePath;
  const key = `${userId}/${repoId}/uploaded/${filePath}`;
  try {
    const data = await s3.getObject({ Bucket: S3_BUCKET, Key: key }).promise();
    res.send(data.Body.toString("utf-8"));
  } catch (err) {
    res.status(404).json({ error: "File not found" });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////

module.exports = {
  createRepository,
  get_All_Repositories,
  fetch_Repositories_By_Id,
  fetch_Repositories_By_Name,
  fetch_Repositories_For_CurrentUser,
  update_Repositiory_By_Id,
  toggle_Repository_By_Id,
  delete_Repository_By_Id,
  uploadRepoFiles,
  listUploadedFolder,
  getUploadedFile,
};
