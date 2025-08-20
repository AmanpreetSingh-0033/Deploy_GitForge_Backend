///   this is the policy that we add in

// {
//   "Version": "2012-10-17",
//   "Statement": [
//     {
//       "Effect": "Allow",
//       "Principal": {
//         "AWS": "arn:aws:iam::043976678426:user/AmanpreetSingh"
//       },
//       "Action": "s3:*",
//       "Resource": [
//         "arn:aws:s3:::apnagitbucketofamanpreetsingh",
//         "arn:aws:s3:::apnagitbucketofamanpreetsingh/*"
//       ]
//     }
//   ]
// }

const AWS = require("aws-sdk");

AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
});

const s3 = new AWS.S3();
const S3_BUCKET = process.env.S3_BUCKET;

module.exports = { s3, S3_BUCKET };
