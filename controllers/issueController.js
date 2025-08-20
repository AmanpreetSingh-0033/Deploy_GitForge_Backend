const mongoose = require("mongoose");
const Repository = require("../models/repoModel");
const User = require("../models/userModel");
const Issue = require("../models/issueModel");
async function createIssue(req, res) {
  const { title, description, owner } = req.body;
  const { id: repoId } = req.params;

  try {
    if (!mongoose.Types.ObjectId.isValid(repoId)) {
      return res.status(400).json({ error: "Invalid repository ID!" });
    }

    if (!owner || !mongoose.Types.ObjectId.isValid(owner)) {
      return res
        .status(400)
        .json({ error: "Invalid or missing owner (user) ID!" });
    }

    if (!title || title.length > 15) {
      return res
        .status(400)
        .json({ error: "Title must be at most 15 characters." });
    }

    if (!description || description.length > 150) {
      return res
        .status(400)
        .json({ error: "Description must be at most 150 characters." });
    }

    const repository = await Repository.findById(repoId);
    if (!repository) {
      return res.status(404).json({ error: "Repository not found!" });
    }

    const issue = new Issue({
      title,
      description,
      repository: repoId,
      owner,
    });

    await issue.save();

    repository.issues.push(issue._id);
    await repository.save();

    res.status(201).json({
      message: "Issue created and linked to repository.",
      issue,
    });
  } catch (err) {
    console.error("Error during issue creation:", err.message);
    res.status(500).json({ error: err.message || "Server error" });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

// get all issues
async function getAllIssues(req, res) {
  const { id } = req.params; // this is repo is for which we want to fetch all issues
  try {
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid repository ID!" });
    }

    // Ensure repository exists
    const repository = await Repository.findById(id);
    if (!repository) {
      return res.status(404).json({ error: "Repository not found!" });
    }

    // Fetch all issues linked to the given repository
    const issues = await Issue.find({ repository: id }).populate({
      path: "owner",
      select: "username",
    });

    if (issues.length === 0) {
      return res
        .status(404)
        .json({ error: "No issues found for this repository." });
    }

    res.status(200).json({ message: "Issues fetched successfully", issues });
  } catch (err) {
    console.error("Error during issue fetching:", err.message);
    res.status(500).json({ error: "Server error" });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

// get specific issue by id
async function getIssueById(req, res) {
  const { id } = req.params; // id of specific issue that you want to fetch
  try {
    // 1. Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid issue ID!" });
    }

    // 2. Fetch issue
    const issue = await Issue.findById(id).populate({
      path: "owner",
      select: "username",
    });

    // 3. If not found
    if (!issue) {
      return res.status(404).json({ error: "Issue not found!" });
    }

    // 4. Return found issue
    res.status(200).json(issue);
  } catch (err) {
    console.error("Error during issue fetching:", err.message);
    res.status(500).json({ error: "Server error" });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

// update issue
async function updateIssueById(req, res) {
  const { id } = req.params;
  const { title, description, status } = req.body;

  try {
    // 1. Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid issue ID!" });
    }

    // 2. Find the issue
    const issue = await Issue.findById(id);
    if (!issue) {
      return res.status(404).json({ error: "Issue not found!" });
    }

    // 3. Update fields if provided
    if (title !== undefined) {
      if (typeof title !== "string" || title.trim().length > 15) {
        return res
          .status(400)
          .json({ error: "Title must be at most 15 characters." });
      }
      issue.title = title.trim();
    }

    if (description !== undefined) {
      if (typeof description !== "string" || description.trim().length > 150) {
        return res
          .status(400)
          .json({ error: "Description must be at most 150 characters." });
      }
      issue.description = description.trim();
    }
    if (status !== undefined) {
      if (status == "closed" || status == "open") {
        issue.status = status;
      } else {
        return res
          .status(400)
          .json({ error: "status can be 'closed' or 'open' " });
      }
    }

    // 4. Save and return response
    const updated = await issue.save();

    res.status(200).json({
      message: "Issue updated successfully.",
      issue: updated,
    });
  } catch (err) {
    console.error("Error during issue update:", err.message);
    res.status(500).json({ error: "Server error" });
  }
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////

// delete issue
async function deleteIssueById(req, res) {
  const { id } = req.params;

  try {
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid issue ID!" });
    }

    // Delete issue by ID
    const issue = await Issue.findByIdAndDelete(id);

    // If issue doesn't exist
    if (!issue) {
      return res.status(404).json({ error: "Issue not found!" });
    }

    // Remove the issue reference from the related repository
    await Repository.updateOne(
      { _id: issue.repository },
      { $pull: { issues: issue._id } }
    );

    res.status(200).json({ message: "Issue deleted and repository updated." });
  } catch (err) {
    console.error("Error during issue deletion:", err.message);
    res.status(500).json({ error: "Server error" });
  }
}

module.exports = {
  createIssue,
  getAllIssues,
  getIssueById,
  updateIssueById,
  deleteIssueById,
};
