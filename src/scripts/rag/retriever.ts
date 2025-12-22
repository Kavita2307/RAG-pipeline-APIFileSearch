import { TranscriptChunk } from "../../types/gemini";

export function retrieveRelevantChunks(
  query: string,
  chunks: TranscriptChunk[],
  limit = 5,
): TranscriptChunk[] {
  const queryTerms = query.toLowerCase().split(/\s+/);

  const scored = chunks.map((chunk) => {
    const text = chunk.text.toLowerCase();
    const score = queryTerms.reduce(
      (sum, term) => sum + (text.includes(term) ? 1 : 0),
      0,
    );

    return { chunk, score };
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.chunk);
}
