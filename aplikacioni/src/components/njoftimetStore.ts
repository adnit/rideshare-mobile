"use client";

import type { ListaENjoftimeve } from "@/lib/njoftimet";

// Gjendja e njoftimeve e përbashkët për ziljen në krye dhe listën te /njoftimet.
// E mbush komponenti Njoftimet me leximin periodik; të tjerët vetëm e lexojnë.
export type GjendjaENjoftimeve = { lista: ListaENjoftimeve | null; lidhja: "ok" | "rilidhje"; ngarkuar: boolean };

let gjendja: GjendjaENjoftimeve = { lista: null, lidhja: "ok", ngarkuar: false };
const degjuesit = new Set<() => void>();

export function merrGjendjen() { return gjendja; }
export function vendosGjendjen(e: Partial<GjendjaENjoftimeve>) {
  gjendja = { ...gjendja, ...e };
  degjuesit.forEach((d) => d());
}
export function abonohu(d: () => void) {
  degjuesit.add(d);
  return () => { degjuesit.delete(d); };
}

// Kërkesë për lexim të menjëhershëm (p.sh. pasi serveri konfirmon shënimin si të lexuar).
export function kerkoLexim() { window.dispatchEvent(new Event("njoftimet:lexo")); }
