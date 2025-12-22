import fs from "fs";
import path from "path";
import "dotenv/config";

const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com";
const API_VERSION = "v1beta";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { Readable } from "stream";

interface UploadMetadata {
  displayName: string;
  customMetadata?: Array<{
    key: string;
    stringValue?: string;
    numericValue?: number;
  }>;
  chunkingConfig?: {
    whiteSpaceConfig?: {
      maxTokensPerChunk?: number;
      maxOverlapTokens?: number;
    };
  };
}

/**
 * Uploads a file to a Gemini File Search Store (resumable upload)
 */
export async function uploadBufferToGeminiFileSearch(
  storeName: string,
  fileBuffer: Buffer,
  mimeType: string,
  metadata: UploadMetadata,
) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Missing GEMINI_API_KEY");

  const fileSize = fileBuffer.length;

  const uploadStartUrl =
    `https://generativelanguage.googleapis.com/upload/v1beta/` +
    `${storeName}:uploadToFileSearchStore?key=${apiKey}`;

  // 1️⃣ Start resumable upload
  const startRes = await fetch(uploadStartUrl, {
    method: "POST",
    headers: {
      "X-Goog-Upload-Protocol": "resumable",
      "X-Goog-Upload-Command": "start",
      "X-Goog-Upload-Header-Content-Length": fileSize.toString(),
      "X-Goog-Upload-Header-Content-Type": mimeType,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(metadata),
  });

  if (!startRes.ok) {
    throw new Error(await startRes.text());
  }

  const uploadUrl = startRes.headers.get("x-goog-upload-url");
  if (!uploadUrl) throw new Error("Missing upload URL");

  // 2️⃣ Upload + finalize
  const uploadRes = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      "Content-Length": fileSize.toString(),
      "X-Goog-Upload-Offset": "0",
      "X-Goog-Upload-Command": "upload, finalize",
    },
    body: fileBuffer,
  });

  if (!uploadRes.ok) {
    throw new Error(await uploadRes.text());
  }

  return uploadRes.json();
}
