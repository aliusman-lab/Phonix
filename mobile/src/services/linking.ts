import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  updateDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "@/services/firebase";
import type { SoundId, UserRole } from "@/types";
import {
  generateInviteCode,
  INVITE_CODE_TTL_MS,
  isInviteCodeExpired,
  normalizeInviteCode,
} from "@/utils/roles";

export type LinkStatus = "pending" | "approved" | "rejected";

export type LearnerLink = {
  id: string;
  parentUid: string;
  learnerUid: string;
  parentRole: "parent" | "therapist";
  parentName?: string;
  learnerName?: string;
  status: LinkStatus;
};

export type FocusConfig = {
  soundId: SoundId;
  setByUid: string;
};

export async function createOrRotateInviteCode(
  learnerUid: string,
  learnerName: string,
  previousCode?: string | null,
): Promise<{ code: string; expiresAt: string }> {
  if (previousCode) {
    await deleteDoc(doc(db, "inviteCodes", previousCode)).catch(() => undefined);
  }
  const code = generateInviteCode();
  const expiresAt = new Date(Date.now() + INVITE_CODE_TTL_MS).toISOString();
  await setDoc(doc(db, "inviteCodes", code), {
    code,
    learnerUid,
    learnerName,
    expiresAt,
    createdAt: serverTimestamp(),
  });
  await updateDoc(doc(db, "users", learnerUid), {
    activeInviteCode: code,
    inviteCodeExpiresAt: expiresAt,
  });
  return { code, expiresAt };
}

export async function deleteInviteCode(
  learnerUid: string,
  code: string | null,
): Promise<void> {
  if (code) {
    await deleteDoc(doc(db, "inviteCodes", code)).catch(() => undefined);
  }
  await updateDoc(doc(db, "users", learnerUid), {
    activeInviteCode: null,
    inviteCodeExpiresAt: null,
  });
}

export async function requestLinkWithCode(params: {
  code: string;
  parentUid: string;
  parentName: string;
  parentRole: UserRole;
}): Promise<void> {
  if (params.parentRole !== "parent" && params.parentRole !== "therapist") {
    throw new Error("Only parents or therapists can link to a learner.");
  }

  const normalized = normalizeInviteCode(params.code);
  if (normalized.length !== 6) {
    throw new Error("Please enter a valid 6-character invite code.");
  }

  const codeSnap = await getDoc(doc(db, "inviteCodes", normalized));
  if (!codeSnap.exists()) {
    throw new Error("Invite code not found. Double-check the code and try again.");
  }

  const data = codeSnap.data() as {
    learnerUid?: string;
    learnerName?: string;
    expiresAt?: string;
  };
  if (isInviteCodeExpired(data.expiresAt)) {
    throw new Error("This invite code has expired. Ask the learner for a new code.");
  }
  if (!data.learnerUid) {
    throw new Error("This invite code is invalid.");
  }
  if (data.learnerUid === params.parentUid) {
    throw new Error("You cannot link your own account.");
  }

  const linkId = `${params.parentUid}_${data.learnerUid}`;
  const existing = await getDoc(doc(db, "links", linkId));
  if (existing.exists()) {
    throw new Error("A link request already exists for this learner.");
  }

  await setDoc(doc(db, "links", linkId), {
    parentUid: params.parentUid,
    learnerUid: data.learnerUid,
    parentRole: params.parentRole,
    parentName: params.parentName,
    learnerName: data.learnerName ?? "Learner",
    status: "pending",
    createdAt: serverTimestamp(),
  });
}

export function mapLinkingError(error: unknown): string {
  if (error instanceof Error) {
    const code = "code" in error && typeof error.code === "string" ? error.code : "";
    if (code.includes("permission-denied")) {
      return "You are not allowed to do that.";
    }
    if (code.includes("unavailable") || code.includes("network-request-failed")) {
      return "You appear to be offline. Check your connection and try again.";
    }
    if (code.includes("failed-precondition") || code.includes("index")) {
      return `${error.message}${__DEV__ ? " (Firestore index required)" : ""}`;
    }
  }
  return error instanceof Error ? error.message : "Could not complete the request.";
}

export async function respondToLinkRequest(
  linkId: string,
  status: "approved" | "rejected",
): Promise<void> {
  await updateDoc(doc(db, "links", linkId), { status });
}

export async function removeLink(linkId: string): Promise<void> {
  await deleteDoc(doc(db, "links", linkId));
}

export function subscribeLearnerLinks(
  learnerUid: string,
  onData: (links: LearnerLink[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, "links"),
    where("learnerUid", "==", learnerUid),
  );
  return onSnapshot(q, (snap) => {
    onData(
      snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<LearnerLink, "id">),
      })),
    );
  });
}

export function subscribeSupervisorLinks(
  parentUid: string,
  onData: (links: LearnerLink[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, "links"),
    where("parentUid", "==", parentUid),
  );
  return onSnapshot(q, (snap) => {
    onData(
      snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<LearnerLink, "id">),
      })),
    );
  });
}

export function subscribeFocusSound(
  learnerUid: string,
  onData: (focus: FocusConfig | null) => void,
): Unsubscribe {
  return onSnapshot(doc(db, "focus", learnerUid), (snap) => {
    if (!snap.exists()) {
      onData(null);
      return;
    }
    const data = snap.data() as { soundId?: SoundId; setByUid?: string };
    onData(
      data.soundId && data.setByUid
        ? { soundId: data.soundId, setByUid: data.setByUid }
        : null,
    );
  });
}

export async function setFocusSound(
  learnerUid: string,
  therapistUid: string,
  soundId: SoundId,
): Promise<void> {
  await setDoc(doc(db, "focus", learnerUid), {
    soundId,
    setByUid: therapistUid,
    updatedAt: serverTimestamp(),
  });
}

export async function getCoachNote(
  learnerUid: string,
  therapistUid: string,
): Promise<string> {
  const snap = await getDoc(
    doc(db, "coachNotes", `${learnerUid}_${therapistUid}`),
  );
  if (!snap.exists()) return "";
  return String((snap.data() as { text?: string }).text ?? "");
}

export async function saveCoachNote(
  learnerUid: string,
  therapistUid: string,
  text: string,
): Promise<void> {
  await setDoc(doc(db, "coachNotes", `${learnerUid}_${therapistUid}`), {
    learnerUid,
    therapistUid,
    text,
    updatedAt: serverTimestamp(),
  });
}
