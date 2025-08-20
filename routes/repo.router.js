// Import required modules
const express = require("express");
const repoController = require("../controllers/repoController");
const { model } = require("mongoose");
const repoRouter = express.Router();
const fileUpload = require("express-fileupload");

const { s3, S3_BUCKET } = require("../config/aws_config.js");
const path = require("path");

// Route to create a new repository
repoRouter.post("/repo/create", repoController.createRepository);

// Route to get all repositories
repoRouter.get("/repo/all", repoController.get_All_Repositories);

// Route to get a repository by its unique ID
repoRouter.get("/repo/:id", repoController.fetch_Repositories_By_Id);

// Route to get repositories by their name
repoRouter.get("/repo/name/:name", repoController.fetch_Repositories_By_Name);

// Route to get all repositories for a specific user by user ID
repoRouter.get(
  "/repo/user/:id",
  repoController.fetch_Repositories_For_CurrentUser
);

// Route to update a repository by its ID
repoRouter.put("/repo/update/:id", repoController.update_Repositiory_By_Id);

// Route to toggle repository status (e.g., active/inactive) by ID
repoRouter.patch("/repo/toggle/:id", repoController.toggle_Repository_By_Id);

// Route to delete a repository by its ID
repoRouter.delete("/repo/delete/:id", repoController.delete_Repository_By_Id);

// Route to upload files/folders to S3
repoRouter.post(
  "/repo/upload/:userId/:repoId",
  fileUpload({ createParentPath: true, useTempFiles: false }),
  repoController.uploadRepoFiles
);

// Route to list uploaded files/folders from S3
repoRouter.get(
  "/repo/list-upload/:userId/:repoId",
  repoController.listUploadedFolder
);

// Route to get a single file's content from S3
repoRouter.get(
  "/repo/get-uploaded-file/:userId/:repoId",
  repoController.getUploadedFile
);

// Export the router to be used in the main app
module.exports = repoRouter;
