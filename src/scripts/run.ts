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

async function run() {
  const bucket = process.env.VIDEO_BUCKET!;
  const metadataPrefix = process.env.METADATA_PREFIX!;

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
  const metadataFiles = await ingestJsonFromS3();

  console.log("🚀 Ingesting metadata into Gemini...");

  for (const item of metadataFiles) {
    const { s3Key, body } = item;

    // ✅ derive from filename
    const fileName = path.basename(s3Key);
    const fileId = fileName.replace(".json", "");

    await ingestJsonToGemini({
      fileId,
      fileName,
      createdAt: body.created_at ?? new Date().toISOString(),
      heading: body.title ?? "MTB Recording",
      ...(body.s3_video_url && { s3Url: body.s3_video_url }),
      body: body,
    });
  }

  // await ingestJsonToGemini({
  //   fileName: jsonFromS3.file_name,
  //   fileId: jsonFromS3.id,
  //   createdAt: jsonFromS3.created_at ?? new Date().toISOString(),
  //   heading: jsonFromS3.title ?? "MTB Recording",
  // });
  console.log("\n Video-to-JSON pipeline completed");
}

run().catch(console.error);
