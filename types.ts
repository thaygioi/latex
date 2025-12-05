
export enum ProcessingStatus {
  IDLE = 'IDLE',
  READING = 'READING',
  ANALYZING = 'ANALYZING',
  CONVERTING = 'CONVERTING',
  REBUILDING = 'REBUILDING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
  LEGACY_DOC_DETECTED = 'LEGACY_DOC_DETECTED'
}

export interface LatexMatch {
  id: string;
  original: string;
  converted?: string;
}

export interface ProcessingState {
  status: ProcessingStatus;
  progress: number;
  fileName: string | null;
  fileSize: number | null;
  totalMatches: number;
  processedCount: number;
  downloadUrl: string | null;
  errorMessage: string | null;
}
