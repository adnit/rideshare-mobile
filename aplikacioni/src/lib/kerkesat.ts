import "server-only";
import { getSql } from "./db";
import { profiliIm } from "./lejet";

export type StatusiKerkeses = "ne_pritje" | "pranuar";

// Pamja që ky sesion ka të drejtë të shohë: shoferi pronar sheh kërkesat e udhëtimit të vet,
// udhëtari vetëm kërkesën e vet.
export type GjendjaEUdhetimit = {
  vende: number;
  roli: "pronar" | "udhetar" | "anonim";
  kerkesaIme: { id: string; statusi: StatusiKerkeses } | null;
  kerkesat: { id: string; emri: string; statusi: StatusiKerkeses }[];
};

export async function lexoGjendjen(udhetimId: string): Promise<GjendjaEUdhetimit | null> {
  const sql = getSql();
  const [u] = await sql`SELECT vende, shofer_id FROM udhetimet WHERE id = ${udhetimId}`;
  if (!u) return null;
  const p = await profiliIm();
  if (!p) return { vende: u.vende, roli: "anonim", kerkesaIme: null, kerkesat: [] };

  if (u.shofer_id === p.id) {
    const kerkesat = await sql`SELECT k.id::text AS id, pr.emri, k.statusi
      FROM kerkesat k JOIN profilet pr ON pr.github_id = k.udhetar_id
      WHERE k.udhetim_id = ${udhetimId} ORDER BY k.krijuar`;
    return { vende: u.vende, roli: "pronar", kerkesaIme: null, kerkesat: kerkesat as GjendjaEUdhetimit["kerkesat"] };
  }
  const [ime] = await sql`SELECT id::text AS id, statusi FROM kerkesat
    WHERE udhetim_id = ${udhetimId} AND udhetar_id = ${p.id}`;
  return { vende: u.vende, roli: "udhetar", kerkesaIme: (ime as GjendjaEUdhetimit["kerkesaIme"]) ?? null, kerkesat: [] };
}

// Udhëtari merret nga sesioni. UNIQUE (udhetim_id, udhetar_id) dhe ON CONFLICT bëjnë që
// një klikim i dytë të mos krijojë kërkesë të dytë. Shoferi nuk kërkon vend në udhëtimin e vet.
export async function dergoKerkesen(udhetimId: string): Promise<"ok" | "hyr" | "pa-vende" | "nuk-lejohet"> {
  const p = await profiliIm();
  if (!p) return "hyr";
  const sql = getSql();
  const [u] = await sql`SELECT vende, shofer_id FROM udhetimet WHERE id = ${udhetimId}`;
  if (!u || u.shofer_id === p.id) return "nuk-lejohet";
  if (u.vende <= 0) return "pa-vende";
  await sql`INSERT INTO kerkesat (udhetim_id, udhetar_id) VALUES (${udhetimId}, ${p.id})
    ON CONFLICT (udhetim_id, udhetar_id) DO NOTHING`;
  return "ok";
}

// Java 12 · Pranimi i mbrojtur. Rruga e kontrolleve: ID → sesion → rol → kërkesë → pronar → ndryshim.
// ID-ja duhet të jetë numër i plotë pozitiv (si BIGSERIAL i kerkesat); çdo gjë tjetër refuzohet para databazës.
// Përdoruesi vjen nga sesioni; pronari, statusi dhe vendet vijnë nga databaza, kurrë nga telefoni.
// Funksioni prano_kerkesen (schema-java10.sql, schema-java11.sql) bën në një transaksion, me rreshtat e bllokuar:
// kontrollin e pronarit, "vetëm një herë", "ka vend", statusin "pranuar", vendet -1 dhe njoftimin.
export type RezultatiIPranimit = "pranuar" | "id-e-pavlefshme" | "hyr" | "ndaluar" | "nuk-u-gjet" | "tashme" | "pa-vende";

export function idEVlefshme(kerkesaId: string) {
  return /^[1-9][0-9]{0,17}$/.test(kerkesaId);
}

export async function pranoKerkesen(kerkesaId: string): Promise<RezultatiIPranimit> {
  if (!idEVlefshme(kerkesaId)) return "id-e-pavlefshme";
  const p = await profiliIm();
  if (!p) return "hyr";
  if (p.roli !== "shofer") return "ndaluar";
  const sql = getSql();
  const [r] = await sql`SELECT prano_kerkesen(${kerkesaId}::bigint, ${p.id}) AS rezultati`;
  return r.rezultati as RezultatiIPranimit;
}
