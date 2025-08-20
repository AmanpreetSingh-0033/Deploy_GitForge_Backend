const fs = require("fs").promises;
const path = require("path");
const { s3, S3_BUCKET } = require("../config/aws_config.js");
const { log } = require("console");
const { writeFile } = require("fs");

async function pushRepo() {
  const repoPath = path.resolve(process.cwd(), ".apnaGit");
  const commitsPath = path.join(repoPath, "commits");

  // make another json file which will keep track of already pushed commits so that same commits will not puched again and again to AWS-s3Bucket
  const pushedCommitsPath = path.join(repoPath, "puchedCommits.json");

  if (!S3_BUCKET) {
    console.log("S3_BUCKET not defined");
    return;
  }

  try {
    // read all the commit directories from commit folder
    const commitDirs = await fs.readdir(commitsPath);

    //  read already commit directories
    let pushedCommits = [];
    try {
      const logData = await fs.readFile(pushedCommitsPath, "utf-8");
      pushedCommits = JSON.parse(logData); //  store the id of the already commited commits in puchedCommits array
    } catch (err) {}

    let pushedCount = 0;

    for (const commitDir of commitDirs) {
      //  if commitDir is in puchedCommits array ....then skip it
      if (pushedCommits.includes(commitDir)) continue;

      console.log(`Puched commit : ${commitDir}`);

      const commitPath = path.join(commitsPath, commitDir);
      const files = await fs.readdir(commitPath);

      for (const file of files) {
        const filePath = path.join(commitPath, file);
        const fileContent = await fs.readFile(filePath);

        const params = {
          Bucket: S3_BUCKET,
          Key: `commits/${commitDir}/${file}`,
          Body: fileContent,
        };

        await s3.upload(params).promise();
        console.log(
          `uploading : " commits/${commitDir}/${file} " on s3 ..... done`
        );

        // store commitDir in puchedCommits.json file
      }
      pushedCommits.push(commitDir);
      pushedCount++;
    }

    await fs.writeFile(
      pushedCommitsPath,
      JSON.stringify(pushedCommits, null, 2)
    );

    if (pushedCount > 0) {
      console.log(
        `${pushedCount} new commits are pushed to s3 ..successfully :)`
      );
    } else {
      console.log("All commits are already pushed");
    }
  } catch (err) {
    console.log("error in Pushing the commits to AWS-S3 : ", err);
  }
}

module.exports = { pushRepo };
