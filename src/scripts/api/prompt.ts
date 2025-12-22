import { TranscriptChunk } from "../../types/gemini";

export function buildGroundedPrompt(query: string, chunks: TranscriptChunk[]) {
  const context = chunks
    .map(
      (c, i) =>
        `Source ${i + 1} (${c.metadata.title}, ${c.metadata.date}):\n${c.text}`,
    )
    .join("\n\n");

  return `
You are an assistant answering questions ONLY from the provided transcript excerpts.

Rules:
- Use ONLY the provided sources
- If the answer is not present, say: "Not found in the provided MTB recordings"
- Do NOT add outside knowledge

Transcript excerpts:
${context}

Question:
${query}
`;
}
