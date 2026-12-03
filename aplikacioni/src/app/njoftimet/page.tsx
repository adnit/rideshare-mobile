import Link from "next/link";
import { ListaNjoftimeve } from "@/components/ListaNjoftimeve";

// Java 11: historia e njoftimeve personale të përdoruesit të kyçur.
export default function FaqjaNjoftimeve() {
  return (
    <main>
      <Link href="/">← Kthehu te lista</Link>
      <h1>Njoftimet</h1>
      <ListaNjoftimeve />
    </main>
  );
}
