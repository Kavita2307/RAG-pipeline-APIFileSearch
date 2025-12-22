import { TranscriptChunk } from "../../types/gemini";

const CHUNK_SIZE = 800; // characters
const CHUNK_OVERLAP = 200;

export function chunkTranscript(
  fullText: string,
  metadata: any,
): TranscriptChunk[] {
  const chunks: TranscriptChunk[] = [];
  let index = 0;

  while (index < fullText.length) {
    const chunkText = fullText.slice(index, index + CHUNK_SIZE);

    chunks.push({
      id: `${metadata.recordingId}-${index}`,
      text: chunkText,
      metadata,
    });

    index += CHUNK_SIZE - CHUNK_OVERLAP;
  }

  return chunks;
}
