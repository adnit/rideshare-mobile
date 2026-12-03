import { pranoKerkesen, type RezultatiIPranimit } from "@/lib/kerkesat";

export const dynamic = "force-dynamic";

// Java 12 · Pranimi i kërkesës nga shoferi pronar. Statusi HTTP tregon arsyen; suksesi kthehet vetëm pas ruajtjes.
const pergjigjet: Record<RezultatiIPranimit, [number, string]> = {
  "pranuar": [200, "Pranimi u ruajt."],
  "id-e-pavlefshme": [400, "ID-ja e kërkesës nuk është e vlefshme."],
  "hyr": [401, "Hyr për të pranuar kërkesën."],
  "ndaluar": [403, "Vetëm shoferi pronar mund ta pranojë këtë kërkesë."],
  "nuk-u-gjet": [404, "Kërkesa nuk u gjet."],
  "tashme": [409, "Kjo kërkesë është pranuar më parë."],
  "pa-vende": [409, "Nuk ka më vende të lira."],
};

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const headers = { "Cache-Control": "private, no-store" };
  try {
    const rezultati = await pranoKerkesen(id);
    const [statusi, mesazhi] = pergjigjet[rezultati];
    return Response.json({ rezultati, mesazhi }, { status: statusi, headers });
  } catch {
    // Gabimi i databazës nuk paraqitet si sukses; transaksioni nuk ruan asgjë përgjysmë.
    return Response.json({ rezultati: "gabim", mesazhi: "Pranimi nuk u ruajt. Provo përsëri." }, { status: 503, headers });
  }
}
