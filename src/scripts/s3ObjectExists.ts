import "dotenv/config";
import { S3Client, HeadObjectCommand } from "@aws-sdk/client-s3";

const s3 = new S3Client({
  region: process.env.AWS_REGION || "eu-north-1",
});

/**
 * Check if an object exists in S3
 */
export async function s3ObjectExists(
  bucket: string,
  key: string,
): Promise<boolean> {
  try {
    await s3.send(
      new HeadObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
    );
    return true;
  } catch (err: any) {
    console.error("S3 HEAD failed for:", key, err.name);

    if (err.name === "NotFound") return false;
    if (err.$metadata?.httpStatusCode === 404) return false;
    throw err;
  }
}
