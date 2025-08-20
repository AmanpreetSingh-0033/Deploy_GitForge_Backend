const fs = require("fs").promises;
const path = require("path");

async function initRepo() {
  const repoPath = path.resolve(process.cwd(), ".apnaGit");
  const commitsPath = path.join(repoPath, "commits");
  const configPath = path.join(repoPath, "config.json");

  try {
    await fs.mkdir(repoPath, { recursive: true });
    await fs.mkdir(commitsPath, { recursive: true });
    await fs.writeFile(
      configPath,
      JSON.stringify({ bucket: process.env.S3_BUCKET })
    );
    console.log("Repository Initiliased Successfully :)");
  } catch (err) {
    console.error("got error in Initilizing the repo : ", err);
  }
}

module.exports = { initRepo };
