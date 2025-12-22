// import "dotenv/config";
// import { Elysia } from "elysia";
// import { cors } from "@elysiajs/cors";
// import { node } from "@elysiajs/node";

// import {
//   loadAllTranscriptsFromS3,
//   loadAllMetadataFromS3,
// } from "../rag/s3Loader";
// import { chunkTranscript } from "../rag/chunker";
// import { retrieveRelevantChunks } from "../rag/retriever";
// import { buildGroundedPrompt } from "./prompt";
// import { Recording } from "../../types/gemini";
// import { model } from "../gemini/client";

// const app = new Elysia({ adapter: node() }).use(cors());

// let cachedChunks: any[] = [];

// /**
//  * Load & chunk transcripts ONCE at startup
//  */
// async function initializeRAG() {
//   const transcripts = await loadAllTranscriptsFromS3(
//     process.env.VIDEO_BUCKET!,
//     "metadata/",
//   );

//   cachedChunks = transcripts.flatMap((t) => {
//     const text = t.transcript?.full_text || t.transcript?.text || t.text || "";

//     if (!text) return [];

//     return chunkTranscript(text, {
//       recordingId: t.id,
//       title: t.title,
//       date: t.created_at,
//       tags: t.tags || [],
//     });
//   });

//   console.log(`RAG initialized with ${cachedChunks.length} chunks`);
// }

// initializeRAG();

// /**
//  * POST /query
//  */
// app.post("/query", async ({ body }) => {
//   const { query } = body as { query: string };

//   if (!query || query.length < 3) {
//     return { error: "Query too short" };
//   }

//   const relevantChunks = retrieveRelevantChunks(query, cachedChunks, 5);

//   if (relevantChunks.length === 0) {
//     return {
//       answer: "Not found in the provided MTB recordings",
//       sources: [],
//     };
//   }

//   const prompt = buildGroundedPrompt(query, relevantChunks);

//   const result = await model.generateContent(prompt);
//   const candidates = result.response.candidates ?? [];

//   let answer = "No answer found.";

//   const firstCandidate = candidates[0];

//   if (firstCandidate?.content?.parts?.length) {
//     answer = firstCandidate.content.parts
//       .map((p: any) => (typeof p.text === "string" ? p.text : ""))
//       .join("")
//       .trim();
//   }

//   return {
//     answer,
//     sources: relevantChunks.map((c) => ({
//       recordingId: c.metadata.recordingId,
//       title: c.metadata.title,
//       date: c.metadata.date,
//     })),
//   };
// });

// /**
//  * GET /recordings
//  */
// app.get("/recordings", async ({ query }) => {
//   try {
//     const metadata = await loadAllMetadataFromS3(
//       process.env.VIDEO_BUCKET!,
//       "metadata/",
//     );

//     let recordings: Recording[] = metadata.map((m: any) => ({
//       id: m.id,
//       title: m.title,
//       date: m.date,
//       tags: m.tags || [],
//       duration_seconds: m.duration_seconds ?? null,
//       source: m.source || "MTB",
//     }));

//     // Optional filters
//     if (query?.tag) {
//       recordings = recordings.filter((r) =>
//         r.tags.includes(query.tag as string),
//       );
//     }

//     if (query?.date) {
//       recordings = recordings.filter((r) =>
//         r.date.startsWith(query.date as string),
//       );
//     }

//     return {
//       count: recordings.length,
//       recordings,
//     };
//   } catch (err) {
//     console.error("Failed to load recordings", err);
//     return {
//       error: "Failed to load recordings",
//     };
//   }
// });

// app.listen(3000);

// console.log(" Elysia Inference API running on http://localhost:3000");
// src/server.ts
// import "dotenv/config";

// import { Elysia, t } from "elysia";
// import { node } from "@elysiajs/node";
// import { ingestJsonToGemini } from "../../scripts/ingestJsonToGemini";
// import { queryGemini } from "../gemini/queryGemini";
// import { listAllVideos } from "../../scripts/listVideos";
// import { loadAllMetadata, loadAllTranscriptsFromS3 } from "../rag/s3Loader";
// import { groundedInference } from "../services/inferenceService";
// import { ingestJsonFromS3 } from "../ingestJsonFromS3";
// import path from "path";
// import { retrieveRelevantChunks } from "../rag/retriever";
// import { buildGroundedPrompt } from "./prompt";
// import { model } from "../gemini/client";
// import { chunkTranscript } from "../rag/chunker";

// /**
//  * Elysia API Server
//  * Handles:
//  *  - Ingestion of MTB recordings metadata into Gemini File Search
//  *  - Querying over all indexed recordings
//  *  - Listing available recordings
//  */

// //const app = new Elysia({ name: "mtb-recordings-api" })
// let cachedChunks: any[] = [];
// const app = new Elysia({ adapter: node() });
// async function initializeRAG() {
//   const transcripts = await loadAllTranscriptsFromS3(
//     process.env.VIDEO_BUCKET!,
//     "metadata/",
//   );

//   console.log("🚀 Ingesting metadata into Gemini...");

//   cachedChunks = transcripts.flatMap((t) => {
//     const text = t.transcript?.full_text || t.transcript?.text || t.text || "";

//     if (!text) return [];

//     return chunkTranscript(text, {
//       recordingId: t.id,
//       title: t.title,
//       date: t.created_at,
//       tags: t.tags || [],
//     });
//   });

//   console.log(`RAG initialized with ${cachedChunks.length} chunks`);
// }
// initializeRAG();
// /**
//  * Health Check
//  */
// app.get("/health", () => ({
//   status: "ok",
//   service: "MTB Recordings API",
// }));

// /**
//  * Ingest a single recording metadata JSON into Gemini File Search
//  * (Task requirement: take 1 file at a time)
//  */
// app.get("/ingest", async () => {
//   const metadataFiles = await ingestJsonFromS3();
//   // const result = await ingestJsonToGemini(body || s3Data);
//   for (const item of metadataFiles) {
//     const { s3Key, body } = item;

//     // derive from filename
//     const fileName = path.basename(s3Key);
//     const fileId = fileName.replace(".json", "");

//     const result = await ingestJsonToGemini({
//       fileId,
//       fileName,
//       createdAt: body.created_at ?? new Date().toISOString(),
//       heading: body.title ?? "MTB Recording",
//       ...(body.s3_video_url && { s3Url: body.s3_video_url }),
//     });
//   }
//   return {
//     success: true,
//     message: "Recording ingested successfully",
//   };
// });

// /**
//  * Query across all MTB recordings (15 recordings as listening)
//  */

// app.post("/query", async ({ body }) => {
//   const { query } = body as { query: string };

//   if (!query || query.length < 3) {
//     return { error: "Query too short" };
//   }

//   const relevantChunks = retrieveRelevantChunks(query, cachedChunks, 5);

//   if (relevantChunks.length === 0) {
//     return {
//       answer: "Not found in the provided MTB recordings",
//       sources: [],
//     };
//   }

//   const prompt = buildGroundedPrompt(query, relevantChunks);

//   const result = await model.generateContent(prompt);
//   const candidates = result.response.candidates ?? [];

//   let answer = "No answer found.";

//   const firstCandidate = candidates[0];

//   if (firstCandidate?.content?.parts?.length) {
//     answer = firstCandidate.content.parts
//       .map((p: any) => (typeof p.text === "string" ? p.text : ""))
//       .join("")
//       .trim();
//   }

//   return {
//     answer,
//     sources: relevantChunks.map((c) => ({
//       recordingId: c.metadata.recordingId,
//       title: c.metadata.title,
//       date: c.metadata.date,
//     })),
//   };
// });

// /**
//  * List all available MTB recordings (from S3 / metadata store)
//  */
// app.get("/recordings", async () => {
//   const recordings = await listAllVideos();
//   return {
//     count: recordings.length,
//     recordings,
//   };
// });

// /**
//  * Global error handler
//  */
// app.onError(({ error }) => {
//   const message =
//     error instanceof Error ? error.message : "Internal Server Error";

//   return {
//     success: false,
//     message,
//   };
// });

// /**
//  * Start server
//  */
// const PORT = Number(process.env.PORT) || 3000;

// app.listen(PORT);

// console.log(`MTB API running at http://localhost:${PORT}`);
import "dotenv/config";

import { Elysia, t } from "elysia";
import { node } from "@elysiajs/node";
import path from "path";

import { ingestJsonToGemini } from "../../scripts/ingestJsonToGemini";
import { listAllVideos } from "../../scripts/listVideos";
import { ingestJsonFromS3 } from "../ingestJsonFromS3";
import { loadAllTranscriptsFromS3 } from "../rag/s3Loader";
import { retrieveRelevantChunks } from "../rag/retriever";
import { buildGroundedPrompt } from "./prompt";
import { model } from "../gemini/client";
import { chunkTranscript } from "../rag/chunker";
import { TranscriptChunk } from "../../types/gemini";
import { queryGeminiFileSearch } from "../gemini/queryGeminiFileSearch";

/* ------------------ App ------------------ */

const app = new Elysia({ adapter: node() });
let cachedChunks: TranscriptChunk[] = [];

/* ------------------ Init RAG ------------------ */

// async function initializeRAG() {
//   console.log("🔄 Loading transcripts from S3...");

//   const transcripts = await loadAllTranscriptsFromS3(
//     process.env.VIDEO_BUCKET!,
//     process.env.METADATA_PREFIX || "metadata/",
//   );

//   cachedChunks = transcripts.flatMap((t) => {
//     const text = t.transcript?.full_text || t.transcript?.text || t.text || "";

//     if (!text) return [];

//     return chunkTranscript(text, {
//       recordingId: t.id,
//       title: t.title,
//       date: t.created_at,
//       tags: t.tags || [],
//     });
//   });

//   console.log(`✅ RAG initialized with ${cachedChunks.length} chunks`);
// }

// initializeRAG();

/* ------------------ Routes ------------------ */

app.get("/health", () => ({
  status: "ok",
  chunksLoaded: cachedChunks.length,
}));

/**
 * Ingest JSON metadata from S3 → Gemini (embeddings only)
 */
app.post("/ingest", async () => {
  const metadataFiles = await ingestJsonFromS3();

  for (const { s3Key, body } of metadataFiles) {
    const fileName = path.basename(s3Key);
    const fileId = fileName.replace(".json", "");

    await ingestJsonToGemini({
      fileId,
      fileName,
      createdAt: body.created_at ?? new Date().toISOString(),
      heading: body.title ?? "MTB Recording",
      ...(body.s3_video_url && { s3Url: body.s3_video_url }),
      body,
    });
  }

  return {
    success: true,
    ingested: metadataFiles.length,
  };
});

/**
 * RAG Query endpoint
 */
// app.post(
//   "/query",
//   async ({ body, set }) => {
//     const { query } = body as { query: string };

//     if (!query || query.trim().length < 3) {
//       set.status = 400;
//       return { error: "Query must be at least 3 characters" };
//     }

//     const relevantChunks = retrieveRelevantChunks(query, cachedChunks, 5);

//     if (relevantChunks.length === 0) {
//       return {
//         answer: "Not found in the provided MTB recordings.",
//         sources: [],
//       };
//     }

//     const prompt = buildGroundedPrompt(query, relevantChunks);
//     const result = await model.generateContent(prompt);

//     const text =
//       result.response.candidates?.[0]?.content?.parts
//         ?.map((p: any) => p.text || "")
//         .join("")
//         .trim() || "Not found in the provided MTB recordings.";

//     return {
//       answer: text,
//       sources: relevantChunks.map((c) => ({
//         recordingId: c.metadata.recordingId,
//         title: c.metadata.title,
//         date: c.metadata.date,
//       })),
//     };
//   },
//   {
//     body: t.Object({
//       query: t.String(),
//     }),
//   },
// );
app.post("/query", async ({ body }) => {
  const { query } = body as { query: string };

  if (!query || query.length < 3) {
    return { error: "Query too short" };
  }

  const response = (await queryGeminiFileSearch(query)) as any;

  const candidate = response.candidates?.[0];

  const answer =
    candidate?.content?.parts
      ?.map((p: any) => p.text ?? "")
      .join("")
      .trim() || "Not found in the provided MTB recordings";

  return {
    grounded: true,
    answer,
    sources: candidate?.groundingMetadata?.groundingChunks ?? [],
  };
});

/**
 * List recordings
 */
app.get("/recordings", async () => {
  const recordings = await listAllVideos();
  return {
    count: recordings.length,
    recordings,
  };
});

/* ------------------ Errors ------------------ */

app.onError(({ error }) => ({
  success: false,
  message: error instanceof Error ? error.message : "Internal error",
}));

/* ------------------ Start ------------------ */

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT);

console.log(`🚀 MTB API running at http://localhost:${PORT}`);
