import Link from "next/link";

// Kërkesa nuk ekziston ose nuk i përket këtij sesioni: e njëjta përgjigje, pa treguar cila nga të dyja.
export default function KerkesaNukUGjet() {
  return (
    <main>
      <h1>Kërkesa nuk u gjet</h1>
      <p>Kjo kërkesë nuk ekziston ose nuk është e jotja.</p>
      <Link className="action" href="/njoftimet">Kthehu te njoftimet</Link>
    </main>
  );
}
