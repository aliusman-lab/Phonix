import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";

const OVERRIDE_KEY = "phonix:serverUrlOverride";
const DEFAULT_PORT = 8000;

export type ServerUrlSource = "override" | "auto" | "env" | "fallback";

export type CandidateUrl = {
  url: string;
  source: ServerUrlSource;
};

export type ProbeResult = {
  ok: boolean;
  version?: string;
  modelsLoaded?: boolean;
  wordsLoaded?: number;
};

export type ProbeFn = (url: string, timeoutMs: number) => Promise<ProbeResult>;

const TUNNEL_HOST_PATTERNS = [
  /\.exp\.direct$/i,
  /\.exp\.host$/i,
  /\.expo\.dev$/i,
  /\.ngrok/i,
  /\.trycloudflare\.com$/i,
];

let cachedUrl: CandidateUrl | null = null;

export function normalizeServerUrl(raw: string): string | null {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return null;
  }
}

export function isTunnelHost(host: string): boolean {
  return TUNNEL_HOST_PATTERNS.some((pattern) => pattern.test(host));
}

export function detectExpoHostUrl(port: number = DEFAULT_PORT): string | null {
  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as unknown as { manifest2?: { extra?: { expoClient?: { hostUri?: string } } } })
      .manifest2?.extra?.expoClient?.hostUri ??
    "";

  if (!hostUri) return null;
  const host = hostUri.split(":")[0]?.trim() ?? "";
  if (!host || isTunnelHost(host)) return null;
  return normalizeServerUrl(`http://${host}:${port}`);
}

export async function getServerUrlOverride(): Promise<string | null> {
  try {
    const value = await AsyncStorage.getItem(OVERRIDE_KEY);
    return value ? normalizeServerUrl(value) : null;
  } catch {
    return null;
  }
}

export async function setServerUrlOverride(url: string | null): Promise<void> {
  cachedUrl = null;
  if (!url) {
    await AsyncStorage.removeItem(OVERRIDE_KEY);
    return;
  }
  const normalized = normalizeServerUrl(url);
  if (!normalized) {
    throw new Error("Enter a valid URL starting with http:// or https://");
  }
  await AsyncStorage.setItem(OVERRIDE_KEY, normalized);
}

export function buildCandidateUrls(options: {
  override?: string | null;
  isDev?: boolean;
  expoAutoUrl?: string | null;
  envUrl?: string | null;
  fallbacksRaw?: string | null;
}): CandidateUrl[] {
  const seen = new Set<string>();
  const candidates: CandidateUrl[] = [];

  const push = (raw: string | null | undefined, source: ServerUrlSource) => {
    if (!raw) return;
    const normalized = normalizeServerUrl(raw);
    if (!normalized || seen.has(normalized)) return;
    seen.add(normalized);
    candidates.push({ url: normalized, source });
  };

  push(options.override, "override");
  if (options.isDev) {
    push(options.expoAutoUrl, "auto");
  }
  push(options.envUrl, "env");
  if (options.fallbacksRaw) {
    for (const part of options.fallbacksRaw.split(",")) {
      push(part, "fallback");
    }
  }

  return candidates;
}

export async function getCandidateUrls(): Promise<CandidateUrl[]> {
  const override = await getServerUrlOverride();
  const isDev = typeof __DEV__ !== "undefined" ? __DEV__ : false;
  return buildCandidateUrls({
    override,
    isDev,
    expoAutoUrl: isDev ? detectExpoHostUrl() : null,
    envUrl: process.env.EXPO_PUBLIC_API_URL ?? null,
    fallbacksRaw: process.env.EXPO_PUBLIC_API_FALLBACKS ?? null,
  });
}

export async function defaultProbeHealth(
  url: string,
  timeoutMs: number,
): Promise<ProbeResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${url}/health`, {
      method: "GET",
      signal: controller.signal,
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as {
      status?: string;
      version?: string;
      models_loaded?: boolean;
      words_loaded?: number;
    };
    return {
      ok: data.status === "ok",
      version: data.version,
      modelsLoaded: data.models_loaded,
      wordsLoaded: data.words_loaded,
    };
  } catch {
    return { ok: false };
  } finally {
    clearTimeout(timer);
  }
}

export async function selectHealthyCandidate(
  candidates: CandidateUrl[],
  probeFn: ProbeFn = defaultProbeHealth,
  timeoutMs = 3000,
): Promise<{ candidate: CandidateUrl; health: ProbeResult } | null> {
  if (candidates.length === 0) return null;

  const results = await Promise.all(
    candidates.map(async (candidate) => ({
      candidate,
      health: await probeFn(candidate.url, timeoutMs),
    })),
  );

  return results.find((item) => item.health.ok) ?? null;
}

export async function resolveServerUrl(
  forceRefresh = false,
  probeFn: ProbeFn = defaultProbeHealth,
): Promise<{ url: string; source: ServerUrlSource; healthy: boolean; health?: ProbeResult }> {
  if (cachedUrl && !forceRefresh) {
    return { ...cachedUrl, healthy: true };
  }

  const candidates = await getCandidateUrls();
  const winner = await selectHealthyCandidate(candidates, probeFn, 3000);
  if (winner) {
    cachedUrl = winner.candidate;
    return {
      url: winner.candidate.url,
      source: winner.candidate.source,
      healthy: true,
      health: winner.health,
    };
  }

  const fallback = candidates[0] ?? {
    url: "http://localhost:8000",
    source: "env" as ServerUrlSource,
  };
  return { url: fallback.url, source: fallback.source, healthy: false };
}

export function getCachedServerUrl(): CandidateUrl | null {
  return cachedUrl;
}

export function clearServerUrlCache(): void {
  cachedUrl = null;
}
