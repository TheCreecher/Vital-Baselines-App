import { requireOptionalNativeModule } from 'expo';

export interface OcrLine {
  text: string;
  /** 0-1. Apple Vision and ML Kit both report it; a missing value counts as 1. */
  confidence: number;
  /** Degrees the baseline tilts from level. */
  angle: number;
  /** Box in 0-1 of the photo, origin at the top left. */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface OcrResult {
  width: number;
  height: number;
  lines: OcrLine[];
}

interface LabelOcrNative {
  recognize(uri: string): Promise<OcrResult>;
}

const native = requireOptionalNativeModule<LabelOcrNative>('LabelOcr');

/** False on web and on an app build made before Phase 4. */
export const ocrAvailable = native !== null;

export function recognizeText(uri: string): Promise<OcrResult> {
  if (!native) return Promise.reject(new Error('Reading photos needs the latest app build.'));
  return native.recognize(uri);
}
