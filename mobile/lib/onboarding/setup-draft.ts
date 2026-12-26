import { createId, todayDateString } from "@/lib/db/id";

export type SetupLineDraft = {
  id: string;
  included: boolean;
  name: string;
  quantity: number;
  lineTotal: number;
  source: "ocr" | "manual";
};

export type SetupDraft = {
  storeName: string;
  purchasedOn: string;
  lines: SetupLineDraft[];
  rawOcrText?: string;
};

const STORAGE_KEY = "grocery-run:setup-draft";

export function createEmptySetupDraft(): SetupDraft {
  return {
    storeName: "",
    purchasedOn: todayDateString(),
    lines: [],
  };
}

export function readSetupDraft(): SetupDraft | null {
  if (typeof sessionStorage === "undefined") {
    return null;
  }
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as SetupDraft;
  } catch {
    return null;
  }
}

export function writeSetupDraft(draft: SetupDraft): void {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
}

export function clearSetupDraft(): void {
  sessionStorage.removeItem(STORAGE_KEY);
}

export function newManualLine(): SetupLineDraft {
  return {
    id: createId(),
    included: true,
    name: "",
    quantity: 1,
    lineTotal: 0,
    source: "manual",
  };
}