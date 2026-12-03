import Link from "next/link";
import { notFound } from "next/navigation";
import { ShenoLexuar } from "@/components/ShenoLexuar";
import { lexoKerkesen, type DetajetEKerkeses } from "@/lib/njoftimet";

export const dynamic = "force-dynamic";

const statusiTekst = { ne_pritje: "Në pritje", pranuar: "U pranua" } as const;

// Java 11: njoftimi hap këtë faqe sipas ID-së së kërkesës së ruajtur.
// Serveri kontrollon që kërkesa i përket këtij sesioni; leximi i njoftimit ruhet veçmas (ShenoLexuar).
export default async function Kerkesa({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ njoftimi?: string }>;
}) {
  const { id } = await params;
  const { njoftimi } = await searchParams;
  let k: DetajetEKerkeses | "hyr" | null;
  try {
    k = await lexoKerkesen(id);
  } catch {
    return (
      <main>
        <h1>RideShare</h1>
        <p role="alert">Nuk u lidhëm me databazën. Provo përsëri.</p>
        <Link href="/njoftimet">← Kthehu te njoftimet</Link>
      </main>
    );
  }
  if (k === "hyr") {
    return (
      <main>
        <h1>Kërkesa K-{id}</h1>
        <p><Link href="/panel">Hyr</Link> për ta hapur kërkesën.</p>
      </main>
    );
  }
  if (!k) notFound();

  return (
    <main>
      <Link href="/njoftimet">← Kthehu te njoftimet</Link>
      <p className="live__state">KËRKESA K-{k.id} · UDHËTIMI {k.udhetimId}</p>
      <h1>Kërkesa e {k.udhetari}</h1>
      <p>{k.nisja} → {k.destinacioni} · {k.ora}</p>
      <p>Statusi: <strong data-testid="statusi-kerkeses">{statusiTekst[k.statusi]}</strong></p>
      <p>Vende të lira: <strong>{k.vende}</strong></p>
      {njoftimi && /^\d+$/.test(njoftimi) && <ShenoLexuar njoftimId={njoftimi} />}
      <p><Link href={`/udhetimi/${k.udhetimId}`}>Hap udhëtimin {k.udhetimId}</Link></p>
    </main>
  );
}
