// import "dotenv/config";

// import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// const s3 = new S3Client({ region: process.env.AWS_REGION || "eu-north-1" });

// export async function uploadMetadata(metadata: any) {
//   const command = new PutObjectCommand({
//     Bucket: process.env.METADATA_BUCKET,
//     Key: `${process.env.METADATA_PREFIX}${metadata.id}.json`,
//     Body: JSON.stringify(metadata, null, 2),
//     ContentType: "application/json",
//   });
//   // console.log("Uploading metadata to S3:", command);
//   await s3.send(command);
// }
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

const s3 = new S3Client({
  region: process.env.AWS_REGION || "eu-north-1",
});

export async function uploadMetadata(
  bucket: string,
  jsonKey: string,
  data: any,
) {
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: jsonKey,
      Body: JSON.stringify(data, null, 2),
      ContentType: "application/json",
    }),
  );

  console.log(`✅ Metadata uploaded: s3://${bucket}/${jsonKey}`);
}
