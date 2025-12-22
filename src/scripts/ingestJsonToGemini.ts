// import "dotenv/config";
// import { GoogleGenerativeAI } from "@google/generative-ai";

// export interface RecordingMetadata {
//   fileId: string;
//   fileName: string;
//   createdAt: string;
//   heading: string;
//   s3Url?: string;
//   body?: unknown;
// }

// const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

// /**
//  * Ingest metadata by generating embeddings
//  */
// export async function ingestJsonToGemini(
//   metadata: RecordingMetadata,
// ): Promise<void> {
//   validateMetadata(metadata);
//   //  DRY-RUN MODE (no external calls)
//   if (process.env.DRY_RUN === "true") {
//     console.log(" DRY RUN — metadata ready for Gemini ingestion");
//     console.log({
//       fileId: metadata.fileId,
//       title: metadata.heading,
//       body: metadata.body,
//     });
//     return;
//   }
//   const embeddingModel = genAI.getGenerativeModel({
//     const MODEL = "models/gemini-2.5-flash";

//   });

//   const text = `
// MTB RECORDING
// ID: ${metadata.fileId}
// Name: ${metadata.fileName}
// Created: ${metadata.createdAt}
// Title: ${metadata.heading}
// URL:${metadata.s3Url ?? ""}
// FULL JSON BODY:
// ${metadata.body ? JSON.stringify(metadata.body, null, 2) : "N/A"}
// `;

//   await embeddingModel.embedContent(text);

//   // At this point, the metadata is successfully embedded
//   // You would normally store the vector in a vector DB
//   console.log(` Embedded metadata for ${metadata.fileId}`);
// }

// function validateMetadata(m: RecordingMetadata) {
//   for (const k of ["fileId", "fileName", "createdAt", "heading"] as const) {
//     if (!m[k]) throw new Error(`Missing field: ${k}`);
//   }
// }
import "dotenv/config";
import { GoogleGenerativeAI } from "@google/generative-ai";

export interface RecordingMetadata {
  fileId: string;
  fileName: string;
  createdAt: string;
  heading: string;
  s3Url?: string;
  body?: unknown;
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

/**
 * Ingest metadata by generating embeddings
 * Returns the same metadata for pipeline chaining
 */
export async function ingestJsonToGemini(
  metadata: RecordingMetadata,
): Promise<RecordingMetadata> {
  validateMetadata(metadata);

  // 🟡 DRY-RUN MODE (no external calls)
  if (process.env.DRY_RUN === "true") {
    console.log("🟡 DRY RUN — metadata ready for Gemini ingestion");
    console.log({
      fileId: metadata.fileId,
      title: metadata.heading,
    });
    return metadata;
  }

  const embeddingModel = genAI.getGenerativeModel({
    model: "models/gemini-2.5-flash",
  });

  const text = `
MTB RECORDING
ID: ${metadata.fileId}
Name: ${metadata.fileName}
Created: ${metadata.createdAt}
Title: ${metadata.heading}
URL: ${metadata.s3Url ?? "N/A"}

FULL JSON BODY:
${metadata.body ? JSON.stringify(metadata.body, null, 2) : "N/A"}
`;

  await embeddingModel.embedContent(text);

  console.log(`Embedded metadata for ${metadata.fileId}`);

  //Return metadata so caller can continue pipeline
  return metadata;
}

function validateMetadata(m: RecordingMetadata) {
  for (const k of ["fileId", "fileName", "createdAt", "heading"] as const) {
    if (!m[k]) throw new Error(`Missing field: ${k}`);
  }
}
