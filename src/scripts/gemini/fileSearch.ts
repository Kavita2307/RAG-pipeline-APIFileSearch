import "dotenv/config";

import { GeminiFileSearchStore } from "../../types/gemini";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY!;
const BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

export async function createFileSearchStore(
  name: string,
): Promise<GeminiFileSearchStore> {
  const res = await fetch(
    `${BASE_URL}/fileSearchStores?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName: name,
      }),
    },
  );

  if (!res.ok) {
    throw new Error(await res.text());
  }

  return (await res.json()) as GeminiFileSearchStore;
}

export async function uploadJsonToFileSearchStore(
  storeName: string,
  filename: string,
  textContent: string,
) {
  const res = await fetch(
    `${BASE_URL}/${storeName}:upload?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        file: {
          displayName: filename,
          mimeType: "application/json",
          text: textContent,
        },
        chunkingConfig: {
          chunkSize: 1024,
          chunkOverlap: 200,
        },
      }),
    },
  );

  if (!res.ok) {
    throw new Error(await res.text());
  }

  return res.json();
}

// import { geminiClient } from "./client";

// const COLLECTION = process.env.GEMINI_FILE_SEARCH_BUCKET_OR_COLLECTION!;
// import axios from "axios";
// import FormData from "form-data";

// const GEMINI_API_KEY = process.env.GEMINI_API_KEY!;
// const STORE_ID = "mtbtranscriptsstore-l8id4d914i59";

// export async function uploadTranscript({
//   content,
//   metadata,
// }: {
//   content: string;
//   metadata: Record<string, any>;
// }) {
//   const form = new FormData();

//   // REQUIRED: file field
//   form.append("file", Buffer.from(content, "utf-8"), {
//     filename: "transcript.txt",
//     contentType: "text/plain",
//   });

//   // OPTIONAL: metadata (stringified JSON)
//   form.append("metadata", JSON.stringify(metadata));

//   const response = await axios.post(
//     `https://generativelanguage.googleapis.com/v1beta/fileSearchStores/${STORE_ID}:upload`,
//     form,
//     {
//       headers: {
//         ...form.getHeaders(),
//       },
//       params: {
//         key: GEMINI_API_KEY,
//       },
//       maxBodyLength: Infinity,
//     },
//   );

//   return response.data.name;
// }

// // export async function uploadTranscript({
// //   content,
// //   metadata,
// // }: {
// //   content: string;
// //   metadata: Record<string, any>;
// // }) {
// //   const res = await geminiClient.post("/files:upload", {
// //     mimeType: "text/plain",
// //     content,
// //     metadata,
// //     collection: COLLECTION,
// //   });

// //   return res.data.file.name; // gemini fileId
// // }

// export async function searchFiles(query: string, filters?: any) {
//   const res = await geminiClient.post("/files:search", {
//     query,
//     filter: filters,
//     collection: COLLECTION,
//   });

//   return res.data.files;
// }
