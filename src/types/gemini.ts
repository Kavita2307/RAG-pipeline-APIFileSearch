export interface GeminiFileSearchStore {
  name: string; // e.g. "fileSearchStores/123456"
  displayName: string;
  createTime?: string;
}
export interface TranscriptMetadata {
  recordingId: string;
  title: string;
  date: string;
  tags: string[];
}

export interface TranscriptChunk {
  id: string;
  text: string;
  metadata: TranscriptMetadata;
}
export interface Recording {
  id: string;
  title: string;
  date: string;
  tags: string[];
  duration_seconds: number | null;
  source: string;
}
