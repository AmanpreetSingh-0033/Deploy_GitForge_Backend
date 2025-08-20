const fs = require("fs").promises;
const { copyFile } = require("fs");
const path = require("path");

async function addRepo(filePath) {

  const repoPath = path.resolve(process.cwd(), ".apnaGit");
  const stagingPath = path.join(repoPath, "staging");
  
  const fullPath = path.resolve(process.cwd(), filePath); // fullPath from where we will copy the file and add it in stagging area
  const fileName = path.basename(filePath); //  extract the fileName from path ... e.g. index.html , hello.txt

  // fetch the name of the file e.g. hello.txt , index.html , app.js from filePath the enter user when specify the filePath from terminal
  try {
    await fs.access(fullPath);

    // Ensure staging directory exists
    await fs.mkdir(stagingPath, { recursive: true });

    const src = fullPath; // from where we will pick the file to copy
    const dest = path.join(stagingPath, fileName); //  where we paste the file i.e. in staging area

    await fs.copyFile(src, dest);

    console.log(`file ${fileName} is adding successfully in staging area`);
  } catch (err) {
    if (err.code === "ENOENT") {
      console.error(`File ${fileName} not found!  check path again`);
    } else {
      console.error("get error in adding the files in staging area   ", err);
    }
  }
}

module.exports = { addRepo };
