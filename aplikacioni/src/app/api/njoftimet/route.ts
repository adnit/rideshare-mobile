import { lexoNjoftimet } from "@/lib/njoftimet";

export const dynamic = "force-dynamic";

// Leximi i njoftimeve të përdoruesit të kyçur. Përgjigjja varet nga sesioni, prandaj nuk ruhet në cache.
// Kjo rrugë GET vetëm lexon: nuk krijon njoftime dhe nuk i shënon si të lexuara.
export async function GET() {
  const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
  try {
    const lista = await lexoNjoftimet();
    if (!lista) return Response.json({ error: "Hyr për të parë njoftimet." }, { status: 401, headers });
    return Response.json(lista, { headers });
  } catch {
    return Response.json({ error: "Njoftimet nuk mund të lexohen tani." }, { status: 503, headers });
  }
}
