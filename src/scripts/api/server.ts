import "dotenv/config";

import { Elysia, t } from "elysia";
import { node } from "@elysiajs/node";

import { listAllVideos } from "../s3Bucket/listVideos";

import { queryGeminiFileSearch } from "../gemini/queryGeminiFileSearch";

const app = new Elysia({ adapter: node() });

app.get("/health", () => ({
  status: "ok",
}));

// RAG Query endpoint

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
    // sources: candidate?.groundingMetadata?.groundingChunks ?? [],
  };
});

// List recordings

app.get("/recordings", async () => {
  const recordings = await listAllVideos();
  return {
    count: recordings.length,
    recordings,
  };
});

// Errors

app.onError(({ error }) => ({
  success: false,
  message: error instanceof Error ? error.message : "Internal error",
}));

// Start

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT);

console.log(`MTB API running at http://localhost:${PORT}`);
