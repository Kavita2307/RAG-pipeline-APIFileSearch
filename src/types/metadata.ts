export interface GeminiFileSearchStore {
  name: string;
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

export interface UploadMetadata {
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
export interface S3MetadataJson {
  s3Key: string;
  body: {
    transcript_id?: string;
    video_file?: string;
    created_at?: string;
    title?: string;
    s3_video_url?: string;
  };
}
