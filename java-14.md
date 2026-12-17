# RideShare — Java 14

## Çfarë ndërtova
Shtova tri teste automatike për pranimin e kërkesës, skriptin `npm test` dhe udhëzimet në README. Kodin e aplikacionit nuk e ndryshova. E bëra që para publikimit ta di me një komandë se pranimi, numri i vendeve dhe leja e shoferit ende punojnë.

## Prova 1 — Testet dhe ndërtimi
Skedari: `aplikacioni/tests/pranim.test.mjs`. Komanda: `npm test` nga `aplikacioni/`, rezultati 3/3. `npm run build` kaloi.
Commit-i i testuar: https://github.com/adnit/rideshare-mobile/commit/5b3059ca4c327ca44d9fe7258337db9d48cd8bc5

| Rasti | Gjendja dhe veprimi | Pritshmëria | Rezultati real pas rileximit | Niveli i provës |
| --- | --- | --- | --- | --- |
| 1 · Pranimi i vlefshëm | U7 me 1 vend, Dritoni pranon K2 të Artës | 200, K2 e pranuar, 0 vende | 200, K2 `pranuar`, 0 vende | Integrim lokal (Route Handler + PGlite, sesion i simuluar) |
| 2 · Vendi i fundit është zënë | U7 me 1 vend, Dritoni pranon K1 dhe pastaj provon K2 | 409, K2 në pritje, 0 vende | 409, K2 `ne_pritje`, 0 vende | Integrim lokal (Route Handler + PGlite, sesion i simuluar) |
| 3 · Shoferi tjetër nuk ka leje | U7 i Dritonit me 1 vend, Beni (shofer i U9) provon K2 | 403, K2 në pritje, 1 vend | 403, K2 `ne_pritje`, 1 vend | Integrim lokal (Route Handler + PGlite, sesion i simuluar) |

Si gabim të përkohshëm e ndryshova `vende = vende - 1` në `vende = vende` te `prano_kerkesen`, pa i prekur testet. E kapi testi 1: pritej 0 vende, mbeti 1, edhe pse kërkesa u bë `pranuar`. Dështoi edhe testi 2: pritej 409 dhe u kthye 200, sepse vendi nuk ishte konsumuar. Testi 3 kaloi. Pas rikthimit të rreshtit, ritestimi dha 3/3.

## Prova 2 — Demonstrimi publik
Adresa publike: https://rideshare-mobile-adnit.vercel.app
https://github.com/adnit/rideshare-mobile/commit/5b3059ca4c327ca44d9fe7258337db9d48cd8bc5

## Prova 3 — Udhëzimet në README
Rruga: `aplikacioni/README.md`. Instalimi: `npm ci`. Nisja: `npm run dev`. Prova: `npm test`.
Variablat: `DATABASE_URL`, `GITHUB_ID`, `GITHUB_SECRET`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`.

## Kufizimet dhe hapi i ardhshëm
- Testet përdorin PGlite dhe sesion të simuluar: nuk provojnë Neon-in, hyrjen me GitHub as Vercel-in. Këto i provoj me dorë në adresën publike me dy sesione.
- Testet i ekzekutojnë pranimet njëri pas tjetrit, prandaj nuk provojnë dy pranime njëkohësisht. Do ta provoja me dy lidhje paralele në një Postgres të vërtetë.
- Nuk kam CI. Hapi i ardhshëm është një GitHub Actions që nis `npm ci`, `npm test` dhe `npm run build` në çdo push.

## Përdorimi i AI
AI (Claude) formatoi testet, README-në dhe draftin e këtij raporti, dhe une ekzekutova testet, gabimin e përkohshëm dhe build-in.
