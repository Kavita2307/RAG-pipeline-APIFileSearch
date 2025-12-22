import "dotenv/config";

import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { Readable } from "stream";

const s3 = new S3Client({
  region: process.env.AWS_REGION || "eu-north-1",
});

export async function getS3ReadStream(
  bucket: string,
  key: string,
): Promise<Readable> {
  const res = await s3.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
  );

  if (!res.Body) {
    throw new Error("S3 object has no body");
  }

  // Normalize to Node.js Readable
  if (res.Body instanceof Readable) {
    return res.Body;
  }

  return Readable.from(res.Body as any);
}
