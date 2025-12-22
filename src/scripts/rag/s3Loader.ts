// // src/rag/s3Loader.ts
// import {
//   S3Client,
//   GetObjectCommand,
//   ListObjectsV2Command,
// } from "@aws-sdk/client-s3";
// import { Readable } from "stream";
// import { TranscriptChunk } from "../../types/gemini";

// const s3 = new S3Client({ region: "eu-north-1" });

// function streamToString(stream: Readable): Promise<string> {
//   return new Promise((resolve, reject) => {
//     const chunks: any[] = [];
//     stream.on("data", (chunk) => chunks.push(chunk));
//     stream.on("error", reject);
//     stream.on("end", () => resolve(Buffer.concat(chunks).toString("utf-8")));
//   });
// }

// export async function loadAllTranscriptsFromS3(bucket: string, prefix: string) {
//   console.log("Loading transcripts from S3:", bucket, prefix);
//   const list = await s3.send(
//     new ListObjectsV2Command({
//       Bucket: bucket,
//       Prefix: prefix,
//     }),
//   );
//   // console.log("list", list);
//   if (!list.Contents) return [];

//   const transcripts = [];

//   for (const obj of list.Contents) {
//     if (!obj.Key || !obj.Key.endsWith(".json")) continue;

//     const file = await s3.send(
//       new GetObjectCommand({
//         Bucket: bucket,
//         Key: obj.Key,
//       }),
//     );

//     const body = await streamToString(file.Body as Readable);
//     const json = JSON.parse(body);

//     transcripts.push(json);
//   }

//   return transcripts;
// }

// export async function loadAllMetadataFromS3(bucket: string, prefix: string) {
//   const list = await s3.send(
//     new ListObjectsV2Command({
//       Bucket: bucket,
//       Prefix: prefix,
//     }),
//   );

//   if (!list.Contents) return [];

//   const metadataList = [];

//   for (const obj of list.Contents) {
//     if (!obj.Key || !obj.Key.endsWith(".json")) continue;

//     const file = await s3.send(
//       new GetObjectCommand({
//         Bucket: bucket,
//         Key: obj.Key,
//       }),
//     );

//     const body = await streamToString(file.Body as Readable);
//     metadataList.push(JSON.parse(body));
//   }

//   return metadataList;
// }
// src/rag/s3Loader.ts
import "dotenv/config";

import {
  S3Client,
  PutObjectCommand,
  ListObjectsV2Command,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import fs from "fs";
import path from "path";
import { Readable } from "stream";
/**
 * S3 client
 */
const s3 = new S3Client({
  region: process.env.AWS_REGION || "eu-north-1",
});

/**
 * Upload result returned to caller
 */
export interface S3UploadResult {
  fileName: string;
  fileId: string;
  s3Key: string;
  s3Url: string;
  uploadedAt: string;
}
/**
 * Metadata shape used by the API
 */
export interface RecordingMetadata {
  fileId: string;
  title: string;
  createdAt: string;
}

/**
 * List all MTB recordings stored in S3
 */
export async function listRecordingsFromS3(
  prefix = "mtb-recordings",
): Promise<S3UploadResult[]> {
  const bucket = process.env.VIDEO_BUCKET;

  const result = await s3.send(
    new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: prefix,
    }),
  );

  if (!result.Contents) return [];

  return result.Contents.map((obj) => {
    const fileName = path.basename(obj.Key!);
    const fileId = path.parse(fileName).name;

    return {
      fileName,
      fileId,
      s3Key: obj.Key!,
      s3Url: `s3://${bucket}/${obj.Key}`,
      uploadedAt: obj.LastModified?.toISOString() ?? "",
    };
  });
}
export async function loadAllTranscriptsFromS3(bucket: string, prefix: string) {
  console.log("Loading transcripts from S3:", bucket, prefix);
  const list = await s3.send(
    new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: prefix,
    }),
  );
  // console.log("list", list);
  if (!list.Contents) return [];

  const transcripts = [];

  for (const obj of list.Contents) {
    if (!obj.Key || !obj.Key.endsWith(".json")) continue;

    const file = await s3.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: obj.Key,
      }),
    );

    const body = await streamToString(file.Body as Readable);
    const json = JSON.parse(body);

    transcripts.push(json);
  }

  return transcripts;
}
/**
 * Load all metadata JSON files from S3
 */
export async function loadAllMetadata(): Promise<RecordingMetadata[]> {
  const list = await s3.send(
    new ListObjectsV2Command({
      Bucket: process.env.VIDEO_BUCKET,
      Prefix: process.env.METADATA_PREFIX,
    }),
  );

  if (!list.Contents) return [];

  const results: RecordingMetadata[] = [];

  for (const obj of list.Contents) {
    if (!obj.Key || !obj.Key.endsWith(".json")) continue;

    const file = await s3.send(
      new GetObjectCommand({
        Bucket: process.env.VIDEO_BUCKET,
        Key: obj.Key,
      }),
    );

    const raw = await streamToString(file.Body as Readable);
    const json = JSON.parse(raw);

    results.push({
      fileId: json.id,
      title: json.title ?? "Untitled MTB Recording",
      createdAt: json.created_at ?? "",
    });
  }

  return results;
}
function streamToString(stream: Readable): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: any[] = [];
    stream.on("data", (chunk) => chunks.push(chunk));
    stream.on("error", reject);
    stream.on("end", () => resolve(Buffer.concat(chunks).toString("utf-8")));
  });
}
