// import "dotenv/config";

// import {
//   S3Client,
//   ListObjectsV2Command,
//   GetObjectCommand,
// } from "@aws-sdk/client-s3";
// import { ingestJsonToGemini } from "./ingestJsonToGemini";

// /**
//  * S3 client
//  */
// const s3 = new S3Client({
//   region: process.env.AWS_REGION || "eu-north-1",
// });

// export interface S3MetadataJson {
//   id: string;
//   file_name: string;
//   created_at?: string;
//   title?: string;
//   s3_video_url?: string;
// }

// /**
//  * Convert S3 stream → string
//  */
// async function streamToString(stream: any): Promise<string> {
//   return new Promise((resolve, reject) => {
//     const chunks: any[] = [];
//     stream.on("data", (chunk: any) => chunks.push(chunk));
//     stream.on("error", reject);
//     stream.on("end", () => resolve(Buffer.concat(chunks).toString("utf-8")));
//   });
// }

// /**
//  * Main ingestion runner
//  */
// export async function ingestJsonFromS3() {
//   console.log("Listing JSON metadata from S3...");

//   const list = await s3.send(
//     new ListObjectsV2Command({
//       Bucket: process.env.VIDEO_BUCKET,
//       Prefix: process.env.METADATA_PREFIX,
//     }),
//   );
//   console.log("list", process.env.VIDEO_BUCKET, process.env.METADATA_PREFIX);
//   if (!list.Contents || list.Contents.length === 0) {
//     console.log("No JSON files found in S3");
//     return;
//   }

//   for (const obj of list.Contents) {
//     if (!obj.Key || !obj.Key.endsWith(".json")) continue;

//     console.log(`Processing ${obj.Key}`);

//     const response = await s3.send(
//       new GetObjectCommand({
//         Bucket: process.env.VIDEO_BUCKET,
//         Key: obj.Key,
//       }),
//     );

//     const raw = await streamToString(response.Body);
//     const json = JSON.parse(raw);
//     return json;
//     /**
//      * Map AssemblyAI JSON → Gemini metadata
//      * Adjust field names ONLY if your JSON differs
//      */
//     // await ingestJsonToGemini({
//     //   fileName: json.file_name,
//     //   fileId: json.id,
//     //   createdAt: json.created_at ?? new Date().toISOString(),
//     //   heading: json.title ?? "MTB Recording",
//     // });
//     // console.log(`Ingested into Gemini: ${obj.Key}`);
//   }

//   console.log("All metadata ingested successfully");
// }
import "dotenv/config";

import {
  S3Client,
  ListObjectsV2Command,
  GetObjectCommand,
} from "@aws-sdk/client-s3";

/**
 * S3 client
 */
const s3 = new S3Client({
  region: process.env.AWS_REGION || "eu-north-1",
});

/**
 * Shape of metadata JSON stored in S3
 */
// export interface S3MetadataJson {
//   id: string;
//   file_name: string;
//   created_at?: string;
//   title?: string;
//   s3_video_url?: string;
// }
export interface S3MetadataJson {
  s3Key: string;
  body: {
    transcript_id?: string;
    video_file?: string;
    created_at?: string;
    title?: string;
    s3_video_url?: string;
  };
}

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
