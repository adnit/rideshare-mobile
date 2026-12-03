import "server-only";
import { getSql } from "./db";
import { profiliIm } from "./lejet";

// Njoftimi personal që sheh udhëtari: ID-ja e qëndrueshme, kërkesa që hap dhe gjendja e leximit.
export type Njoftim = {
  id: string;
  kerkesaId: string;
  udhetimId: string;
  shoferi: string;
  lloji: "pranuar";
  krijuar: string;
  lexuar: boolean;
};

export type ListaENjoftimeve = { palexuara: number; njoftimet: Njoftim[] };

// Vetëm lexim: marrësi merret nga sesioni dhe kthehen vetëm njoftimet e tij.
// Kjo rrugë nuk krijon dhe nuk shënon njoftime.
export async function lexoNjoftimet(): Promise<ListaENjoftimeve | null> {
  const p = await profiliIm();
  if (!p) return null;
  const sql = getSql();
  const rows = await sql`SELECT n.id::text AS id, n.kerkesa_id::text AS "kerkesaId", k.udhetim_id AS "udhetimId",
      sh.emri AS shoferi, n.lloji,
      to_char(n.created_at AT TIME ZONE 'Europe/Belgrade', 'DD.MM HH24:MI') AS krijuar,
      n.read_at IS NOT NULL AS lexuar
    FROM njoftimet n
    JOIN kerkesat k ON k.id = n.kerkesa_id
    JOIN udhetimet u ON u.id = k.udhetim_id
    JOIN profilet sh ON sh.github_id = u.shofer_id
    WHERE n.marres_id = ${p.id}
    ORDER BY n.created_at DESC, n.id DESC
    LIMIT 50`;
  const njoftimet = rows as Njoftim[];
  return { palexuara: njoftimet.filter((n) => !n.lexuar).length, njoftimet };
}

// Shënimi si i lexuar: vetëm për njoftimin e përdoruesit aktual. ID-ja e njoftimit nuk mjafton si autorizim,
// prandaj kushti përfshin marrësin nga sesioni. Nuk prek kërkesën dhe as vendet.
export async function shenoTeLexuar(njoftimId: string): Promise<"lexuar" | "hyr" | "nuk-u-gjet"> {
  const p = await profiliIm();
  if (!p) return "hyr";
  if (!/^\d+$/.test(njoftimId)) return "nuk-u-gjet";
  const sql = getSql();
  const rows = await sql`UPDATE njoftimet SET read_at = coalesce(read_at, now())
    WHERE id = ${njoftimId} AND marres_id = ${p.id} RETURNING id`;
  return rows.length === 1 ? "lexuar" : "nuk-u-gjet";
}

// Detajet e kërkesës që hap njoftimi. Serveri kontrollon sërish që ky sesion ka të drejtë ta shohë:
// udhëtari i kërkesës ose shoferi pronar i udhëtimit.
export type DetajetEKerkeses = {
  id: string; udhetimId: string; nisja: string; destinacioni: string; ora: string;
  statusi: "ne_pritje" | "pranuar"; vende: number; udhetari: string;
};

export async function lexoKerkesen(kerkesaId: string): Promise<DetajetEKerkeses | "hyr" | null> {
  const p = await profiliIm();
  if (!p) return "hyr";
  if (!/^\d+$/.test(kerkesaId)) return null;
  const sql = getSql();
  const [k] = await sql`SELECT k.id::text AS id, k.udhetim_id AS "udhetimId", u.nisja, u.destinacioni,
      u.ora, k.statusi, u.vende, pr.emri AS udhetari
    FROM kerkesat k
    JOIN udhetimet u ON u.id = k.udhetim_id
    JOIN profilet pr ON pr.github_id = k.udhetar_id
    WHERE k.id = ${kerkesaId} AND (k.udhetar_id = ${p.id} OR u.shofer_id = ${p.id})`;
  return (k as DetajetEKerkeses) ?? null;
}
