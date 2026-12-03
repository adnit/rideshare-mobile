# RideShare — Java 12 · Validimi dhe siguria mobile

## Çfarë ndërtova
Pranimi i kërkesës nga java 10 tani kalon vetëm nga një Route Handler i mbrojtur: POST /api/kerkesat/[id]/prano. Serveri ndjek rrugën ID → sesion → rol → kërkesë → pronar → ndryshim: ID-ja duhet të jetë numër i plotë pozitiv (si BIGSERIAL i kerkesat), përndryshe refuzohet para databazës; përdoruesi merret nga sesioni; roli, pronari, statusi dhe vendet lexohen nga databaza, kurrë nga telefoni. Përgjigjja ka status të qartë: 200 vetëm pas ruajtjes, 400 për ID të pavlefshme, 401 pa sesion, 403 kur nuk je shoferi pronar, 404 kur kërkesa nuk ekziston, 409 kur kërkesa është pranuar më parë ose nuk ka vende, 503 kur dështon databaza. Butoni “Prano kërkesën” tani thërret këtë rrugë; Server Action-i i vjetër i pranimit u hoq, që të mos ketë një rrugë të dytë shkrimi.

Shkrimi i mbrojtur është funksioni prano_kerkesen në databazë (java 10, me njoftimin e javës 11): në një transaksion bllokon kërkesën dhe udhëtimin (FOR UPDATE), kontrollon pronarin, “jo e pranuar më parë” dhe “ka vend”, pastaj e bën kërkesën “pranuar”, ul vendet me 1 dhe ruan njoftimin, ose nuk ndryshon asgjë. Si mbrojtje shtesë, tabela udhetimet ka kufizimin CHECK (vende >= 0), që ekzistonte nga java 4.

Fshehja e butonit nuk mjafton, sepse kushdo mund ta dërgojë kërkesën POST vetë (nga konsola, curl ose një tjetër aplikacion). Butoni është vetëm pamje; vendimi dhe lejet duhet të jenë në server.

## Përgatitja
- Shoferi pronar fiktiv “Dritoni (provë)” dhe dy udhëtarë fiktivë “Arta (provë)” dhe “Blerta (provë)”, secili në kontekst të veçantë shfletuesi me sesionin e vet (si dritare normale dhe private), plus një kontekst pa sesion.
- Rasti 1: udhëtimi fiktiv 921 (Ferizaj → AAB, 2 vende), kërkesa K-15 e Artës në pritje.
- Rastet 2 dhe 3: udhëtimi 922 (Gjilan → AAB, 1 vend) me K-16 (Arta) dhe K-17 (Blerta) në pritje; për rendin e kundërt udhëtimi 923 (1 vend) me K-18 (Arta) dhe K-19 (Blerta).
- Pas provave i fshiva udhëtimet 921–923, kërkesat, njoftimet dhe llogaritë e provës; udhëtimi 2 mbeti me 1 vend si më parë.

## Provat që bëra
### Rasti 1 · Pranimi i vlefshëm
- ID e udhëtimit dhe kërkesës, vendet para/pas: udhëtimi 921, kërkesa K-15; vendet 2 → 1.
- Veprimi, përgjigjja reale dhe gjendja e ruajtur: Dritoni klikoi “Prano kërkesën”; POST /api/kerkesat/15/prano ktheu 200 {"rezultati":"pranuar","mesazhi":"Pranimi u ruajt."}. Në databazë K-15 u bë “pranuar” dhe vendet 1.
- Çfarë pa udhëtari pas rileximit: Arta pa “Kërkesa ime: U pranua” dhe 1 vend.
- Përsëritja me të njëjtën ID dhe numri i vendeve: e njëjta K-15 ktheu 409 “Kjo kërkesë është pranuar më parë.”; vendet mbetën 1 dhe mbeti vetëm 1 njoftim.

### Rasti 2 · Serveri refuzon veprimin e palejuar
- Si e thirre veprimin nga sesioni i udhëtarit në projektin tënd: nga faqja e hapur me sesionin e Artës, me fetch POST /api/kerkesat/16/prano direkt (pa buton, siç do ta bënte dikush nga konsola).
- Kodi/mesazhi real, statusi dhe vendet e pandryshuara: 403 “Vetëm shoferi pronar mund ta pranojë këtë kërkesë.” Para dhe pas: udhëtimi 922 me 1 vend, K-16 dhe K-17 në pritje, pa ndryshim.
- Prova pa sesion dhe me ID të pavlefshme; çfarë ndryshove: pa sesion 401 “Hyr për të pranuar kërkesën.”; ID “abc” dhe “-1” 400 “ID-ja e kërkesës nuk është e vlefshme.”; ID që nuk ekziston 404. Asnjë nuk ndryshoi të dhënat. Ndryshova: kontrollin e formatit të ID-së para databazës dhe kthimin e statuseve HTTP nga Route Handler-i.

### Rasti 3 · Vendi i fundit, vetëm një fitues
- Udhëtim i ri me 1 vend dhe dy ID kërkesash në pritje: udhëtimi 922 me 1 vend, K-16 (Arta) dhe K-17 (Blerta).
- Si nise dy thirrje pa pritur përfundimin e së parës dhe ku verifikove mbivendosjen: nga sesioni i shoferit, dy fetch POST me Promise.all; për secilën regjistrova kohën e nisjes dhe të përfundimit: K-16 0–146.6 ms, K-17 0.8–149.5 ms, pra të dyja ishin në rrugë njëkohësisht.
- Dy përgjigjet reale, kërkesat e pranuara dhe vendet e ruajtura: K-16 → 200 “Pranimi u ruajt.”, K-17 → 409 “Nuk ka më vende të lira.”. Në databazë: 1 kërkesë e pranuar (K-16), K-17 në pritje, vendet 0 (jo -1).
- Çfarë panë të dy udhëtarët pas rileximit; prova me rend të kundërt: Arta “U pranua”, Blerta “Në pritje”, të dy 0 vende. Me rend të kundërt në udhëtimin 923 (K-19 e Blertës e para, pastaj K-18): K-19 → 200, K-18 → 409, mbivendosje po, vendet 0, vetëm K-19 e pranuar.

Prova shtesë e kufizimit: në një udhëtim të përkohshëm me 0 vende, një UPDATE i drejtpërdrejtë vende - 1 u refuzua nga databaza (“violates check constraint udhetimet_vende_check”) dhe vendet mbetën 0.

## Ku gjendet puna
- Route Handler-i: aplikacioni/src/app/api/kerkesat/[id]/prano/route.ts (statuset HTTP dhe mesazhet)
- Validimi, sesioni dhe roli: aplikacioni/src/lib/kerkesat.ts (idEVlefshme, pranoKerkesen; sesioni lexohet me profiliIm në src/lib/lejet.ts)
- Kontrolli i pronarit dhe shkrimi atomik: funksioni prano_kerkesen në aplikacioni/schema-java11.sql (versioni i javës 10 në schema-java10.sql); statusi “pranuar”, vendet -1 dhe njoftimi ruhen në të njëjtin transaksion me rreshtat e bllokuar.
- Kufizimi CHECK (vende >= 0) në tabelën udhetimet (nga java 4; kjo javë nuk kërkoi migrim të ri).
- Ekrani: src/components/GjendjaUdhetimit.tsx thërret POST /api/kerkesat/[id]/prano dhe tregon mesazhin e serverit.
- Aplikacioni: https://rideshare-mobile-adnit.vercel.app

## Prova me kolegun
Nuk e kam bërë ende me kolegun. Do ta provoj në klasë: kolegu zgjedh një ID tjetër kërkese ose rendin e dy thirrjeve; unë parashikoj që njëra kthen 200 dhe tjetra 409 me 0 vende, dhe tregoj prano_kerkesen (FOR UPDATE dhe kontrolli i vendeve).

## Kufizimi dhe përmirësimi
- Provat e mësipërme u bënë lokalisht me serverin e ndërtuar dhe databazën Neon, jo në Vercel.
- Nuk e provova një gabim të vërtetë të databazës gjatë shkrimit; rruga kthen 503 dhe transaksioni nuk ruan gjysmë ndryshimi, por kjo nuk është provuar me një dështim real.
- Route Handler-i nuk ka kontroll të veçantë CSRF; mbështetet te cookie-ja e sesionit të NextAuth me SameSite=Lax, që nuk dërgohet nga një POST i një faqeje tjetër.
- Faqja kryesore ka ende një gabim lint nga kodi i javës 4 (një <a href="/"> në vend të Link), që nuk e prek ndërtimin.

## Ndihma nga AI (Artificial Intelligence – inteligjencë artificiale)
AI (Claude) shkroi Route Handler-in, validimin e ID-së dhe ndryshimin e ekranit, dhe unë i ekzekutova tri rastet në një shfletues, përfshirë dy thirrjet njëkohësisht me Promise.all dhe provën e kufizimit në databazë; të dhënat e provës u fshinë pas provës. Unë e kontrollova raportin.
