const fs = require("fs").promises;
const path = require("path");
const { v4: uuidv4 } = require("uuid");

async function commitRepo(message) {

  const repoPath = path.resolve(process.cwd(), ".apnaGit");
  const commitsPath = path.join(repoPath, "commits");
  const stagedPath = path.join(repoPath, "staging");

  try {
    //  read all the files from staging area
    const files = await fs.readdir(stagedPath);

    // check that if their is any file to staged ir not ?
    if (files.length == 0) {
      console.log(
        "you are upToDate....all files from staging area are already commited !"
      );
      return;
    }

    /// making the folder for the commit with name as its commitId
    const commit_Id = uuidv4();
    const commitDir = path.join(commitsPath, commit_Id);
    await fs.mkdir(commitDir); 

    ////   transfer all the files from staging area into commits
    for (const file of files) {
      const src = path.join(stagedPath, file);
      const dest = path.join(commitDir, file);
      await fs.copyFile(src, dest);
      console.log(`File ${file} commeted succussfully :) `);
    }

    // making congif file which has message and date of that perticular commit in commits/commitId
    await fs.writeFile(
      path.join(commitDir, "commit.json"),
      JSON.stringify({
        message: message,
        date: new Date().toISOString(),
      })
    );

    //   clearing the staging area
    for (const file of files) {
      await fs.unlink(path.join(stagedPath, file));
    }
    console.log(
      `clearing....  staging area is empty now \n All files get commited  and are stored in -> .apnaGit/commits/${commit_Id} with message -> ${message}`
    );

    console.log("All file get commited successfully :)");
    console.log("you are upToDate");
  } catch (err) {
    console.error("get error in commiting the staged files : ", err);
  }
}

module.exports = { commitRepo };
