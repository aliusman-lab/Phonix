const SIMPLE_PHONEME_MAP: Record<string, string> = {
  AA: "ah",
  AE: "a",
  AH: "uh",
  AO: "aw",
  AW: "ow",
  AY: "eye",
  B: "b",
  CH: "ch",
  D: "d",
  DH: "th",
  EH: "eh",
  ER: "er",
  EY: "ay",
  F: "f",
  G: "g",
  HH: "h",
  IH: "ih",
  IY: "ee",
  JH: "j",
  K: "k",
  L: "l",
  M: "m",
  N: "n",
  NG: "ng",
  OW: "oh",
  OY: "oy",
  P: "p",
  R: "r",
  S: "s",
  SH: "sh",
  T: "t",
  TH: "th",
  UH: "oo",
  UW: "oo",
  V: "v",
  W: "w",
  Y: "y",
  Z: "z",
  ZH: "zh",
};

export function simplifyPhoneme(arpabet: string): string {
  const clean = arpabet.trim().toUpperCase();
  return SIMPLE_PHONEME_MAP[clean] ?? clean.toLowerCase();
}

export function formatWordPhonemes(phonemes: string[]): string {
  return phonemes.map(simplifyPhoneme).join(" · ");
}

export function formatPhonemeLabel(arpabet: string): string {
  const clean = arpabet.trim().toUpperCase();
  const simple = simplifyPhoneme(clean);
  return simple.toUpperCase() === clean ? clean : `${clean} (${simple})`;
}
