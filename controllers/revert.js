const fs = require("fs").promises;
const path = require("path");

async function revertRepo(commitId, reStore_In_SubFolder = false) {
  // check that we got commitId or not ?
  if (!commitId || typeof commitId !== "string") {
    console.error("Invalid or missing commit ID.");
    return;
  }

  const repoPath = path.resolve(process.cwd(), ".apnaGit");
  const commitsPath = path.join(repoPath, "commits");

  const commitDir = path.join(commitsPath, commitId);
  // check if commitId that we have in parameter is exist or not
  try {
    await fs.access(commitDir);
    console.log(`Path "${commitDir}" found!`);
  } catch (err) {
    console.error("Incorrect commitId.....check path id again");
    return;
  }

  try {
    // read file from the commitDir
    const files = await fs.readdir(commitDir);

    // go to the root path
    const parentDir = path.join(repoPath, "..");

    //  if user set --subfolder or -s then revert files will store in reStoreCommits folder(in root directory) , else all files will copy in root directory
    const restorePath = reStore_In_SubFolder
      ? path.join(repoPath, "restoredCommits", commitId)
      : parentDir;

    console.log(`your commit will revert in path : ${restorePath}`);

    // ensure reStorePath - where user will get the revert commit
    await fs.mkdir(restorePath, { recursive: true });

    for (const file of files) {
      if (file == "commit.json") continue;

      const src = path.join(commitDir, file);
      const dest = path.join(restorePath, file);

      // if file already exist at destination....we will skip it
      try {
        await fs.access(dest);
        console.warn(`File already exist : ${file} ---- Skipping `);
        continue;
      } catch {
        await fs.copyFile(src, dest);
        console.log(`Restored file : "${file}" successfully `);
      }
    }
    console.log(
      `Commit ${commitId} revert ${
        reStore_In_SubFolder
          ? `to path ".apnaGit/restoredCommits/${commitId}"`
          : "root_Directory"
      }  `
    );
  } catch (err) {
    console.error(`Failed to revert commit "${commitId}"`, err.message);
  }
}

module.exports = { revertRepo };
