import path from "path";
import { listAllVideos } from "../s3Bucket/listVideos";
import { getS3ReadStream } from "../s3Bucket/streamVideoFromS3";
import { uploadJsonToS3, jsonExistsInS3 } from "../s3Bucket/uploadJsonToS3";

import { uploadStreamToAssemblyAI } from "../assemblyai/uploadStreamToAssemblyAI";
import { startTranscription } from "../assemblyai/startTranscription";
import { waitForTranscription } from "../assemblyai/waitForTranscription";

import { uploadJsonToGeminiFileSearch } from "../gemini/uploadToFileSearch";
import { documentExistsInGemini } from "../gemini/documentExistsInGemini";
import { videoKeyToJsonKey } from "../../utils/fileName";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { Readable } from "stream";
import { ingestJsonFromS3 } from "../ingestJsonFromS3";

const VIDEO_BUCKET = process.env.VIDEO_BUCKET!;
const VIDEO_PREFIX = process.env.VIDEO_PREFIX!;
const METADATA_PREFIX = process.env.METADATA_PREFIX!;
const FILE_SEARCH_STORE = process.env.GEMINI_FILE_SEARCH_STORE!;
const REGION = process.env.AWS_REGION || "eu-north-1";
const s3 = new S3Client({ region: REGION });

function streamToBuffer(stream: Readable): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on("data", (chunk) => chunks.push(chunk));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}
export async function runVideoToGeminiPipeline() {
  console.log("Listing videos from S3...");
  const videos = await listAllVideos();

  console.log(`Found ${videos.length} videos`);

  for (const videoKey of videos) {
    const baseName = path.basename(videoKey, ".mp4");
    const jsonKey = videoKeyToJsonKey(videoKey, METADATA_PREFIX);

    console.log(`\n Processing: ${baseName}`);

    // STEP 1: Check if JSON already exists in S3

    let transcriptJson;

    if (await jsonExistsInS3(jsonKey)) {
      console.log("JSON already exists in S3, skipping AssemblyAI");

      transcriptJson = await jsonExistsInS3(jsonKey, true);
    } else {
      // STEP 2: Transcribe via AssemblyAI

      console.log("Streaming video from S3...");
      const stream = await getS3ReadStream(VIDEO_BUCKET, videoKey);

      console.log("Uploading audio to AssemblyAI...");
      const audioUrl = await uploadStreamToAssemblyAI(stream);

      console.log("Starting transcription...");
      const transcriptId = await startTranscription(audioUrl);

      console.log("Waiting for transcription...");
      const result = await waitForTranscription(transcriptId);

      transcriptJson = {
        transcript_id: transcriptId,
        video_file: videoKey,
        title: baseName,
        created_at: new Date().toISOString(),
        transcript: {
          text: result.text,
        },
      };

      // STEP 3: Save JSON to S3
      console.log("Saving JSON to S3...");
      await uploadJsonToS3(jsonKey, transcriptJson);
    }

    // STEP 4: Upload JSON to Gemini File Search
    if (await documentExistsInGemini(FILE_SEARCH_STORE, baseName)) {
      console.log("Document already exists in Gemini File Search");
      continue;
    }
    // const metadataFiles = await ingestJsonFromS3();

    // if (metadataFiles.length === 0) {
    //   console.log("No metadata files found. Exiting.");
    //   return;
    // }
    // for (const item of metadataFiles) {
    //   const { s3Key, body } = item;

    //   const fileName = path.basename(s3Key);
    //   const fileId = fileName.replace(".json", "");

    //   console.log(`Uploading ${fileName}`);

    //   //  Download JSON from S3
    //   const s3Response = await s3.send(
    //     new GetObjectCommand({
    //       Bucket: process.env.VIDEO_BUCKET!,
    //       Key: s3Key,
    //     }),
    //   );

    // console.log("Uploading JSON to Gemini File Search...");
    // const buffer = await streamToBuffer(s3Response.Body as Readable);

    //  Upload JSON to Gemini File Search
    // const result = await uploadJsonToGeminiFileSearch(
    //   FILE_SEARCH_STORE,
    //   buffer,
    //   "application/json",
    //   {
    //     displayName: fileId,
    //     customMetadata: [
    //       { key: "type", stringValue: "MTB" },
    //       { key: "created_at", stringValue: body.created_at ?? "" },
    //       { key: "source", stringValue: "assemblyai" },
    //     ],
    //     chunkingConfig: {
    //       whiteSpaceConfig: {
    //         maxTokensPerChunk: 512,
    //         maxOverlapTokens: 50,
    //       },
    //     },
    //   },
    // );

    // console.log(`Uploaded: ${fileName}`);
    // console.log(result, "\n");
    //}
    await uploadJsonToGeminiFileSearch({
      storeName: FILE_SEARCH_STORE,
      documentId: baseName,
      json: transcriptJson,
    });

    console.log("Completed:", baseName);
  }
  console.log("\n Video → Gemini pipeline completed");
}
