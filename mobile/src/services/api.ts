import { create as createAxios, isAxiosError } from "axios";
import { API_URL } from "@/constants/config";
import type {
  HealthStatus,
  Mistake,
  ScoreLabel,
  ScoreResult,
  SoundId,
  TwisterScoreResult,
  WordLevel,
  WordListResult,
} from "@/types";

type RawHealthResponse = {
  status: string;
  version: string;
  models_loaded: boolean;
  words_loaded: number;
  scoring_mode: "real" | "mock";
};

type RawScoreResponse = {
  word: string;
  transcript: string;
  target_phonemes: string[];
  spoken_phonemes: string[];
  score: number;
  label: ScoreLabel;
  mistakes: Mistake[];
  processing_ms: number;
  mock: boolean;
  warnings?: string[];
  details?: {
    audio_duration_ms?: number;
    transcript_confidence?: number;
    timings_ms?: Record<string, number>;
    expected_ipa?: string[];
    spoken_ipa?: string[];
  };
};

type RawApiErrorResponse = {
  error?: {
    code?: string;
    message?: string;
  };
};

type ReactNativeFilePart = {
  uri: string;
  name: string;
  type: string;
};

const NETWORK_ERROR_MESSAGE =
  "Cannot reach the server. Check your internet and server address.";

const EXTENSION_MIME_MAP: Record<string, string> = {
  wav: "audio/wav",
  m4a: "audio/m4a",
  mp4: "audio/mp4",
  aac: "audio/aac",
  "3gp": "audio/3gpp",
  caf: "audio/x-caf",
  webm: "audio/webm",
  ogg: "audio/ogg",
  mp3: "audio/mpeg",
};

export const apiClient = createAxios({
  baseURL: API_URL,
  timeout: 15000,
});

function toFriendlyApiError(error: unknown): Error {
  if (isAxiosError<RawApiErrorResponse>(error)) {
    if (error.code === "ECONNABORTED") {
      return new Error(
        "The request timed out. The server may still be waking up—please tap Retry.",
      );
    }

    const serverMessage = error.response?.data?.error?.message;
    if (error.response?.status === 503) {
      return new Error(
        "The server is busy, try again in a moment.",
      );
    }
    if (error.response?.status === 425) {
      return new Error("Server is loading models, please wait.");
    }
    if (serverMessage) {
      return new Error(serverMessage);
    }

    if (!error.response) {
      return new Error(NETWORK_ERROR_MESSAGE);
    }

    const status = error.response.status;
    if (status === 404) {
      return new Error("This word was not found on the server.");
    }
    if (status === 413) {
      return new Error(
        "Audio file is too large. Please keep recordings under 5 seconds.",
      );
    }
    if (status === 400 || status === 415) {
      return new Error(
        "Audio could not be processed. Please record again.",
      );
    }

    return new Error(`Server returned an unexpected error (${status}).`);
  }

  if (error instanceof Error && error.message) {
    return error;
  }

  return new Error(NETWORK_ERROR_MESSAGE);
}

function mapScoreResponse(raw: RawScoreResponse): ScoreResult {
  return {
    word: raw.word,
    transcript: raw.transcript,
    targetPhonemes: raw.target_phonemes,
    spokenPhonemes: raw.spoken_phonemes,
    score: raw.score,
    label: raw.label,
    mistakes: raw.mistakes,
    processingMs: raw.processing_ms,
    mock: raw.mock,
    warnings: raw.warnings ?? [],
    details: {
      audioDurationMs: raw.details?.audio_duration_ms ?? 0,
      transcriptConfidence: raw.details?.transcript_confidence ?? 0,
      timingsMs: raw.details?.timings_ms ?? {},
      expectedIpa: raw.details?.expected_ipa ?? [],
      spokenIpa: raw.details?.spoken_ipa ?? [],
    },
  };
}

function buildAudioFilePart(audioUri: string): ReactNativeFilePart {
  const cleanUri = audioUri.split("?")[0] ?? audioUri;
  const ext = cleanUri.split(".").pop()?.toLowerCase() ?? "m4a";
  const safeExt = ext in EXTENSION_MIME_MAP ? ext : "m4a";
  return {
    uri: audioUri,
    name: `recording.${safeExt}`,
    type: EXTENSION_MIME_MAP[safeExt],
  };
}

export async function getHealth(options?: {
  timeoutMs?: number;
}): Promise<HealthStatus> {
  try {
    const response = await apiClient.get<RawHealthResponse>("/health", {
      timeout: options?.timeoutMs ?? 15000,
    });
    return {
      status: response.data.status,
      version: response.data.version,
      modelsLoaded: response.data.models_loaded,
      wordsLoaded: response.data.words_loaded,
      scoringMode: response.data.scoring_mode,
    };
  } catch (error) {
    throw toFriendlyApiError(error);
  }
}

export async function getWords(params?: {
  sound?: SoundId;
  level?: WordLevel;
}): Promise<WordListResult> {
  try {
    const response = await apiClient.get<WordListResult>("/words", {
      params,
    });
    return response.data;
  } catch (error) {
    throw toFriendlyApiError(error);
  }
}

export async function scoreAttempt(
  audioUri: string,
  wordId: string,
  options?: { timeoutMs?: number },
): Promise<ScoreResult> {
  try {
    const formData = new FormData();
    const audioFile = buildAudioFilePart(audioUri);
    formData.append("audio", audioFile as unknown as Blob);
    formData.append("word_id", wordId);

    const response = await apiClient.post<RawScoreResponse>("/score", formData, {
      timeout: options?.timeoutMs ?? 30000,
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return mapScoreResponse(response.data);
  } catch (error) {
    throw toFriendlyApiError(error);
  }
}

type RawTwisterWordResult = {
  word: string;
  status: "clear" | "unclear" | "missing";
  wrong_sounds?: string[];
};

type RawTwisterScoreResponse = {
  twister_id: string;
  transcript: string;
  score: number;
  label: ScoreLabel;
  words: RawTwisterWordResult[];
  processing_ms: number;
  mock: boolean;
  warnings?: string[];
};

export async function scoreTwister(
  audioUri: string,
  twisterId: string,
  options?: { timeoutMs?: number },
): Promise<TwisterScoreResult> {
  try {
    const formData = new FormData();
    formData.append("audio", buildAudioFilePart(audioUri) as unknown as Blob);
    formData.append("twister_id", twisterId);
    const response = await apiClient.post<RawTwisterScoreResponse>(
      "/score/twister",
      formData,
      {
        timeout: options?.timeoutMs ?? 30000,
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    return {
      twisterId: response.data.twister_id,
      transcript: response.data.transcript,
      score: response.data.score,
      label: response.data.label,
      words: response.data.words.map((word) => ({
        word: word.word,
        status: word.status,
        wrongSounds: word.wrong_sounds ?? [],
      })),
      processingMs: response.data.processing_ms,
      mock: response.data.mock,
      warnings: response.data.warnings ?? [],
    };
  } catch (error) {
    throw toFriendlyApiError(error);
  }
}
