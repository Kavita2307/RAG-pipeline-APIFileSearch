import "dotenv/config";
import { UploadMetadata } from "../../types/metadata";

// Uploads a file to a Gemini File Search Store

// export async function uploadJsonToGeminiFileSearch(
//   storeName: string,
//   fileBuffer: Buffer,
//   mimeType: string,
//   metadata: UploadMetadata,
// ) {
//   const apiKey = process.env.GEMINI_API_KEY;
//   if (!apiKey) throw new Error("Missing GEMINI_API_KEY");

//   const fileSize = fileBuffer.length;

//   const uploadStartUrl =
//     `https://generativelanguage.googleapis.com/upload/v1beta/` +
//     `${storeName}:uploadToFileSearchStore?key=${apiKey}`;

//   // Start resumable upload
//   const startRes = await fetch(uploadStartUrl, {
//     method: "POST",
//     headers: {
//       "X-Goog-Upload-Protocol": "resumable",
//       "X-Goog-Upload-Command": "start",
//       "X-Goog-Upload-Header-Content-Length": fileSize.toString(),
//       "X-Goog-Upload-Header-Content-Type": mimeType,
//       "Content-Type": "application/json",
//     },
//     body: JSON.stringify(metadata),
//   });

//   if (!startRes.ok) {
//     throw new Error(await startRes.text());
//   }

//   const uploadUrl = startRes.headers.get("x-goog-upload-url");
//   if (!uploadUrl) throw new Error("Missing upload URL");

//   // Upload and finalize
//   const uploadRes = await fetch(uploadUrl, {
//     method: "POST",
//     headers: {
//       "Content-Length": fileSize.toString(),
//       "X-Goog-Upload-Offset": "0",
//       "X-Goog-Upload-Command": "upload, finalize",
//     },
//     body: fileBuffer,
//   });

//   if (!uploadRes.ok) {
//     throw new Error(await uploadRes.text());
//   }

//   return uploadRes.json();
// }
import fetch from "node-fetch";
interface UploadOptions {
  storeName: string;
  documentId: string;
  json: unknown;
}

export async function uploadJsonToGeminiFileSearch({
  storeName,
  documentId,
  json,
}: UploadOptions) {
  const buffer = Buffer.from(JSON.stringify(json, null, 2));
  const startUrl = `https://generativelanguage.googleapis.com/upload/v1beta/${storeName}:uploadToFileSearchStore?key=${process.env.GEMINI_API_KEY}`;

  // STEP 1: Start resumable upload
  const startRes = await fetch(startUrl, {
    method: "POST",
    headers: {
      "X-Goog-Upload-Protocol": "resumable",
      "X-Goog-Upload-Command": "start",
      "X-Goog-Upload-Header-Content-Length": buffer.length.toString(),
      "X-Goog-Upload-Header-Content-Type": "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      displayName: documentId,
      chunkingConfig: {
        whiteSpaceConfig: {
          maxTokensPerChunk: 512,
          maxOverlapTokens: 50,
        },
      },
    }),
  });

  if (!startRes.ok) {
    const err = await startRes.text();
    throw new Error(`Failed to start Gemini upload:\n${err}`);
  }

  const uploadUrl = startRes.headers.get("x-goog-upload-url");
  if (!uploadUrl) {
    throw new Error("Missing x-goog-upload-url header");
  }

  // STEP 2: Upload file content
  const uploadRes = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      "X-Goog-Upload-Command": "upload, finalize",
      "X-Goog-Upload-Offset": "0",
      "Content-Length": buffer.length.toString(),
    },
    body: buffer,
  });

  if (!uploadRes.ok) {
    const err = await uploadRes.text();
    throw new Error(`Failed to upload JSON to Gemini:\n${err}`);
  }

  return await uploadRes.json();
}
