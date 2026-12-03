"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { abonohu, merrGjendjen } from "@/components/njoftimetStore";

// Historia e njoftimeve: vjen nga i njëjti lexim periodik si zilja, pa Refresh manual.
// Njoftimi mbetet në listë edhe pasi lexohet; shënimi si i lexuar nuk e fshin.
export function ListaNjoftimeve() {
  const { lista, lidhja, ngarkuar } = useSyncExternalStore(abonohu, merrGjendjen, merrGjendjen);
  if (!ngarkuar) return <p>Po lexohen njoftimet…</p>;
  if (!lista) return <p><Link href="/panel">Hyr</Link> për të parë njoftimet.</p>;
  return (
    <>
      <p>Të palexuara: <strong data-testid="lista-palexuara">{lista.palexuara}</strong></p>
      {lista.njoftimet.length === 0 ? (
        <p data-testid="pa-njoftime">Ende pa njoftime.</p>
      ) : (
        <ul className="requests" data-testid="njoftimet">
          {lista.njoftimet.map((n) => (
            <li key={n.id} data-testid="njoftim" className={n.lexuar ? "njoftim njoftim--lexuar" : "njoftim"}>
              <span>
                <strong>N-{n.id} · {n.lexuar ? "I LEXUAR" : "I PALEXUAR"}</strong><br />
                {n.shoferi} e pranoi kërkesën<br />
                <small>Kërkesa K-{n.kerkesaId} · udhëtimi {n.udhetimId} · {n.krijuar}</small>
              </span>
              <Link className="action" href={`/kerkesa/${n.kerkesaId}?njoftimi=${n.id}`}>
                {n.lexuar ? `Hap sërish K-${n.kerkesaId}` : `Hap kërkesën K-${n.kerkesaId}`}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="live__state">
        {lidhja === "rilidhje"
          ? "Po rilidhemi · lista mund të jetë e vjetër."
          : "Lista u lexua nga serveri · përditësim automatik çdo 5 sekonda"}
      </p>
    </>
  );
}
