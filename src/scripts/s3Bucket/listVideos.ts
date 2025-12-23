import "dotenv/config";

import { S3Client, ListObjectsV2Command } from "@aws-sdk/client-s3";

const s3 = new S3Client({ region: process.env.AWS_REGION || "eu-north-1" });

export async function listAllVideos(): Promise<string[]> {
  const command = new ListObjectsV2Command({
    Bucket: process.env.VIDEO_BUCKET,
    Prefix: process.env.VIDEO_PREFIX,
  });

  const response = await s3.send(command);

  return (
    response.Contents?.map((obj) => obj.Key!).filter((key) =>
      key.endsWith(".mp4"),
    ) || []
  );
}
