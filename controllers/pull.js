const fs = require("fs").promises;
const path = require("path");
const { s3, S3_BUCKET } = require("../config/aws_config.js");
const { writeFile } = require("fs");

async function pullRepo() {
  const repoPath = path.resolve(process.cwd(), ".apnaGit");
  const commitsPath = path.join(repoPath, "commits");

  // if S3_BUCKET is not exist
  if (!S3_BUCKET) {
    console.log("S3_BUCKET is not defined");
    return;
  }

  try {
    // list all the object from the S3_BUCKET with prefix /commits
    const data = await s3
      .listObjectsV2({
        Bucket: S3_BUCKET,
        Prefix: "commits/",
      })
      .promise();

    const objects = data.Contents;

    //  check if their is any commit exist to fetch on S3_BUCKET ?
    if (!objects.length) {
      console.log("No commits found on S3 to pull.");
      return;
    }

    for (const object of objects) {
      const key = object.Key;

      //   prepare the path so that the commits from S3_BUCKET can store in .apnaGit/commits/commitId
      const commitId = path.dirname(key).split("/").pop();
      const commitDir = path.join(commitsPath, commitId);
      await fs.mkdir(commitDir, { recursive: true }); // finally making directory for the commit

      const params = {
        Bucket: S3_BUCKET,
        Key: key,
      };

      //  fetch the content of the files from the S3_BUCKET so that we can copy these files in commitDirectory
      const fileContent = await s3.getObject(params).promise();

      await fs.writeFile(path.join(repoPath, key), fileContent.Body);

      console.log(`Pulled file: ${key}`);
    }
  } catch (err) {
    console.error("Error pulling commits from S3:", err.message);
  }
}

module.exports = { pullRepo };
