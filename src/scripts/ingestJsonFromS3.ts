import "dotenv/config";

import {
  S3Client,
  ListObjectsV2Command,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { S3MetadataJson } from "../types/metadata";

/**
 * S3 client
 */
const s3 = new S3Client({
  region: process.env.AWS_REGION || "eu-north-1",
});

/**
 * Convert S3 stream → string
 */
async function streamToString(stream: any): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: any[] = [];
    stream.on("data", (chunk: any) => chunks.push(chunk));
    stream.on("error", reject);
    stream.on("end", () => resolve(Buffer.concat(chunks).toString("utf-8")));
  });
}

/**
 * Load ALL metadata JSON files from S3
 * (No Gemini calls here)
 */
export async function ingestJsonFromS3(): Promise<S3MetadataJson[]> {
  console.log("Listing JSON metadata from S3...");

  const list = await s3.send(
    new ListObjectsV2Command({
      Bucket: process.env.VIDEO_BUCKET,
      Prefix: process.env.METADATA_PREFIX,
    }),
  );

  if (!list.Contents || list.Contents.length === 0) {
    console.log(" No JSON files found in S3");
    return [];
  }

  const results: S3MetadataJson[] = [];

  for (const obj of list.Contents) {
    if (!obj.Key || !obj.Key.endsWith(".json")) continue;

    console.log(`Reading ${obj.Key}`);

    const response = await s3.send(
      new GetObjectCommand({
        Bucket: process.env.VIDEO_BUCKET,
        Key: obj.Key,
      }),
    );

    const raw = await streamToString(response.Body);
    const json = JSON.parse(raw);

    //results.push(json as S3MetadataJson);
    results.push({
      s3Key: obj.Key,
      body: json,
    });
    // console.log(` Loaded metadata: `, json);
  }

  console.log(`Loaded ${results.length} metadata files`);
  return results;
}
