"use server";

import { shenoTeLexuar } from "@/lib/njoftimet";

// Shënimi si i lexuar pas hapjes së kërkesës. Gabimi kthehet si "gabim", jo si sukses.
export async function shenoNjoftimin(njoftimId: string) {
  try {
    return await shenoTeLexuar(njoftimId);
  } catch {
    return "gabim" as const;
  }
}
