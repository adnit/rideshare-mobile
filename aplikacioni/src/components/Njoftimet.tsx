"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ListaENjoftimeve } from "@/lib/njoftimet";
import { abonohu, merrGjendjen, vendosGjendjen } from "@/components/njoftimetStore";

// I njëjti ritëm si leximi i gjendjes në javën 10.
const INTERVALI = 5000;

// Zilja e njoftimeve në krye të çdo faqeje. Rilexon listën nga serveri çdo 5 sekonda (si java 10),
// lexon menjëherë pas rikthimit të rrjetit, dhe tregon një toast vetëm për një ID të re.
// Historia që vjen në hapjen e parë ose pas Refresh nuk trajtohet si alarm i ri.
export function Njoftimet() {
  const { lista, lidhja } = useSyncExternalStore(abonohu, merrGjendjen, merrGjendjen);
  const [toast, setToast] = useState<{ id: string; teksti: string; kerkesaId: string } | null>(null);
  const teNjohura = useRef<Set<string> | null>(null); // ID-të e para gjatë këtij sesioni të hapur
  const nePritje = useRef(false);
  const kontrolli = useRef<AbortController | null>(null);
  const kohaToast = useRef<number | undefined>(undefined);

  const lexo = useCallback(async () => {
    if (nePritje.current) return;
    nePritje.current = true;
    const ctrl = new AbortController();
    kontrolli.current = ctrl;
    try {
      const res = await fetch("/api/njoftimet", { cache: "no-store", signal: ctrl.signal });
      if (res.status === 401) { vendosGjendjen({ lista: null, lidhja: "ok", ngarkuar: true }); return; }
      if (!res.ok) throw new Error(String(res.status));
      const e = (await res.json()) as ListaENjoftimeve;
      if (ctrl.signal.aborted) return;
      if (teNjohura.current === null) {
        // Leximi i parë: e gjithë historia bëhet "e njohur", pa toast.
        teNjohura.current = new Set(e.njoftimet.map((n) => n.id));
      } else {
        const iRi = e.njoftimet.find((n) => !teNjohura.current!.has(n.id));
        e.njoftimet.forEach((n) => teNjohura.current!.add(n.id));
        if (iRi) {
          setToast({ id: iRi.id, teksti: `${iRi.shoferi} e pranoi kërkesën`, kerkesaId: iRi.kerkesaId });
          window.clearTimeout(kohaToast.current);
          kohaToast.current = window.setTimeout(() => setToast(null), 6000);
        }
      }
      vendosGjendjen({ lista: e, lidhja: "ok", ngarkuar: true });
    } catch {
      // Mbajmë listën e fundit; numri nuk bëhet zero vetëm sepse ra rrjeti.
      if (!ctrl.signal.aborted) vendosGjendjen({ lidhja: "rilidhje" });
    } finally {
      nePritje.current = false;
    }
  }, []);

  useEffect(() => {
    void lexo();
    const id = window.setInterval(lexo, INTERVALI);
    const tani = () => { void lexo(); };
    window.addEventListener("online", tani);
    window.addEventListener("njoftimet:lexo", tani);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("online", tani);
      window.removeEventListener("njoftimet:lexo", tani);
      window.clearTimeout(kohaToast.current);
      kontrolli.current?.abort();
    };
  }, [lexo]);

  if (!lista) return null; // pa sesion: pa zile
  return (
    <>
      <Link href="/njoftimet" className="bell" aria-label={`Njoftimet: ${lista.palexuara} të palexuara`}>
        🔔 <span data-testid="palexuara">{lista.palexuara}</span>
        {lidhja === "rilidhje" && <span className="bell__offline"> · pa lidhje</span>}
      </Link>
      {toast && (
        <div className="toast" role="status" data-testid="toast">
          <span>N-{toast.id} · {toast.teksti}</span>
          <Link href={`/kerkesa/${toast.kerkesaId}?njoftimi=${toast.id}`} onClick={() => setToast(null)}>Hap kërkesën K-{toast.kerkesaId}</Link>
        </div>
      )}
    </>
  );
}
