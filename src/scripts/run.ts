// import "dotenv/config";

// import { getS3ReadStream } from "./streamVideoFromS3";
// import { uploadStreamToAssemblyAI } from "./assemblyUpload";
// import { createTranscription } from "./assemblyTranscribe";
// import { waitForTranscript } from "./getTranscriptionResult";
// import { uploadMetadata } from "./uploadMetadata";
// import { listAllVideos } from "./listVideos";

// async function run() {
//   // S3 info
//   const videos = await listAllVideos();

//   const bucket = "s3bucketforvideo-8428-3323-4339";
//   const key =
//     "MTB-videos/1Cell.Ai Regional iMTB - India South-20250829_145943UTC-Meeting Recording.mp4";

//   console.log("Streaming video from S3...");
//   const s3Stream = await getS3ReadStream(bucket, key);

//   console.log("Uploading stream to AssemblyAI...");
//   const audioUrl = await uploadStreamToAssemblyAI(s3Stream);

//   console.log("Creating transcription job...");
//   const transcriptId = await createTranscription(audioUrl);

//   console.log("Waiting for transcription...");
//   const result = await waitForTranscript(transcriptId);

//   // Final JSON structure (ready for RAG)
//   const transcriptJson = {
//     id: transcriptId,
//     title: "iMTB - 1Cell.Ai",
//     s3_video_url: `s3://${bucket}/${key}`,
//     transcript: {
//       full_text: result.text,
//       //words: result.words,
//     },
//     confidence: result.confidence,
//     created_at: new Date().toISOString(),
//   };

//   console.log("Uploading transcript JSON to S3");
//   await uploadMetadata(transcriptJson);

//   console.log(" Transcript JSON successfully saved to S3");
// }

// run().catch(console.error);
import "dotenv/config";

import { getS3ReadStream } from "./streamVideoFromS3";
import { uploadStreamToAssemblyAI } from "./assemblyUpload";
import { createTranscription } from "./assemblyTranscribe";
import { waitForTranscript } from "./getTranscriptionResult";
import { uploadMetadata } from "./uploadMetadata";
import { listAllVideos } from "./listVideos";

import { videoKeyToJsonKey } from "../utils/fileName";
import { s3ObjectExists } from "./s3ObjectExists";
import { ingestJsonFromS3 } from "./ingestJsonFromS3";
import { ingestJsonToGemini } from "./ingestJsonToGemini";
import path from "path/win32";
import { uploadBufferToGeminiFileSearch } from "./gemini/uploadToFileSearch";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { Readable } from "stream";

const REGION = process.env.AWS_REGION || "eu-north-1";
const BUCKET = process.env.VIDEO_BUCKET!;
const STORE_NAME = "fileSearchStores/mtb-recordings-store";

if (!BUCKET) throw new Error("Missing VIDEO_BUCKET");
if (!process.env.GEMINI_API_KEY) throw new Error("Missing GEMINI_API_KEY");
const s3 = new S3Client({ region: REGION });

function streamToBuffer(stream: Readable): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on("data", (chunk) => chunks.push(chunk));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}
async function run() {
  const bucket = process.env.VIDEO_BUCKET!;
  const metadataPrefix = process.env.METADATA_PREFIX!;
  const storeName = "fileSearchStores/mtbrecordingsstore-8fn42mil47ro";

  const videos = await listAllVideos();
  console.log(`Found ${videos.length} videos`);

  // for (const videoKey of videos) {

  //   const jsonKey = videoKeyToJsonKey(videoKey, metadataPrefix);

  //   //SKIP if JSON already exists
  //   const exists = await s3ObjectExists(bucket, jsonKey);
  //   if (exists) {
  //     console.log(`Skipping (already converted): ${jsonKey}`);
  //     continue;
  //   }

  //   console.log(`Processing video: ${videoKey}`);

  //   // Stream video from S3
  //   console.log(" Streaming video from S3...", bucket, videoKey);
  //   const s3Stream = await getS3ReadStream(bucket, videoKey);

  //   // Upload to AssemblyAI
  //   console.log(" Uploading stream to AssemblyAI...");
  //   const audioUrl = await uploadStreamToAssemblyAI(s3Stream);

  //   // Create transcription
  //   console.log(" Creating transcription job...");
  //   const transcriptId = await createTranscription(audioUrl);

  //   // Wait for transcription
  //   console.log(" Waiting for transcription...");
  //   const result = await waitForTranscript(transcriptId);

  //   // Build JSON metadata
  //   const transcriptJson = {
  //     video_file: videoKey,
  //     transcript_id: transcriptId,
  //     title: result.title ?? "MTB Recording",
  //     created_at: new Date().toISOString(),
  //     transcript: {
  //       full_text: result.text,
  //     },
  //     confidence: result.confidence,
  //   };

  //   // Upload JSON
  //   console.log(" Uploading transcript JSON to S3...", bucket, jsonKey);
  //   await uploadMetadata(bucket, jsonKey, transcriptJson);

  //   console.log(`Converted & saved: ${jsonKey}`);
  // }
  // const metadataFiles = await ingestJsonFromS3();

  // console.log("🚀 Ingesting metadata into Gemini...");

  // for (const item of metadataFiles) {
  //   const { s3Key, body } = item;

  //   // ✅ derive from filename
  //   const fileName = path.basename(s3Key);
  //   const fileId = fileName.replace(".json", "");
  // await ingestJsonToGemini({
  //   fileId,
  //   fileName,
  //   createdAt: body.created_at ?? new Date().toISOString(),
  //   heading: body.title ?? "MTB Recording",
  //   ...(body.s3_video_url && { s3Url: body.s3_video_url }),
  //   body: body,
  // });

  //   console.log("✅ Uploaded to Gemini File Search");
  //   console.log(result);
  // }
  const metadataFiles = await ingestJsonFromS3();

  if (metadataFiles.length === 0) {
    console.log("⚠️ No metadata files found. Exiting.");
    return;
  }
  console.log("🚀 Ingesting metadata into Gemini File Search...");

  for (const item of metadataFiles) {
    const { s3Key, body } = item;

    const fileName = path.basename(s3Key);
    const fileId = fileName.replace(".json", "");

    console.log(`➡️ Uploading ${fileName}`);

    // 1️⃣ Download JSON from S3
    const s3Response = await s3.send(
      new GetObjectCommand({
        Bucket: process.env.VIDEO_BUCKET!,
        Key: s3Key,
      }),
    );

    const buffer = await streamToBuffer(s3Response.Body as Readable);

    // 2️⃣ Upload JSON to Gemini File Search
    const result = await uploadBufferToGeminiFileSearch(
      storeName,
      buffer,
      "application/json",
      {
        displayName: fileId,
        customMetadata: [
          { key: "type", stringValue: "MTB" },
          { key: "created_at", stringValue: body.created_at ?? "" },
          { key: "source", stringValue: "assemblyai" },
        ],
        chunkingConfig: {
          whiteSpaceConfig: {
            maxTokensPerChunk: 512,
            maxOverlapTokens: 50,
          },
        },
      },
    );

    console.log(`✅ Uploaded: ${fileName}`);
    console.log(result, "\n");
  }

  console.log("🎉 Video-to-JSON → Gemini File Search pipeline completed");
}

run().catch(console.error);
