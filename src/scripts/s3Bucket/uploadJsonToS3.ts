import {
  S3Client,
  HeadObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import "dotenv/config";

const region = process.env.AWS_REGION!;
const s3 = new S3Client({ region });

/**
 * Check if JSON exists in S3.
 * If `loadBody=true`, returns parsed JSON.
 */
export async function jsonExistsInS3(
  key: string,
  loadBody: boolean = false,
): Promise<boolean | any> {
  try {
    await s3.send(
      new HeadObjectCommand({
        Bucket: process.env.VIDEO_BUCKET,
        Key: key,
      }),
    );

    if (!loadBody) return true;

    const res = await s3.send(
      new GetObjectCommand({
        Bucket: process.env.VIDEO_BUCKET,
        Key: key,
      }),
    );

    const body = await streamToString(res.Body as any);
    return JSON.parse(body);
  } catch (err: any) {
    if (err?.$metadata?.httpStatusCode === 404) {
      return false;
    }
    throw err;
  }
}

// Upload JSON to S3

export async function uploadJsonToS3(key: string, json: unknown) {
  await s3.send(
    new PutObjectCommand({
      Bucket: process.env.VIDEO_BUCKET,
      Key: key,
      Body: JSON.stringify(json, null, 2),
      ContentType: "application/json",
    }),
  );
}

function streamToString(stream: any): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on("data", (chunk: Buffer) => chunks.push(chunk));
    stream.on("error", reject);
    stream.on("end", () => resolve(Buffer.concat(chunks).toString("utf-8")));
  });
}
