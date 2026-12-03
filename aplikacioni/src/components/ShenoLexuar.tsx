"use client";

import { useEffect, useRef, useState } from "react";
import { shenoNjoftimin } from "@/app/kerkesa/actions";
import { kerkoLexim } from "@/components/njoftimetStore";

// Pas hapjes së kërkesës, njoftimi shënohet si i lexuar në server. Numri ulet vetëm pas konfirmimit;
// nëse ruajtja dështon, njoftimi mbetet i palexuar dhe ofrohet provë tjetër.
export function ShenoLexuar({ njoftimId }: { njoftimId: string }) {
  const [gjendja, setGjendja] = useState<"duke" | "lexuar" | "deshtoi">("duke");
  const nisur = useRef(false);

  async function sheno() {
    setGjendja("duke");
    const r = await shenoNjoftimin(njoftimId).catch(() => "gabim" as const);
    setGjendja(r === "lexuar" ? "lexuar" : "deshtoi");
    kerkoLexim(); // zilja rilexon menjëherë numrin nga serveri
  }

  useEffect(() => {
    if (nisur.current) return;
    nisur.current = true;
    const id = window.setTimeout(() => { void sheno(); }, 0);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (gjendja === "duke") return <p role="status">Po shënohet njoftimi N-{njoftimId} si i lexuar…</p>;
  if (gjendja === "lexuar") return <p role="status" data-testid="shenimi">Njoftimi N-{njoftimId} u shënua si i lexuar.</p>;
  return (
    <div role="alert" data-testid="shenimi">
      <p>Shënimi dështoi; njoftimi mbetet i palexuar.</p>
      <button className="action" onClick={sheno}>Provo shënimin përsëri</button>
    </div>
  );
}
