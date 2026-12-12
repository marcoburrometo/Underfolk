# Formicai pubblici viventi — Piano per GitHub

Versione 1.0 · 12 dicembre 2026
Nome prodotto: UNDERFOLK. Repository proposta: `underfolk`. Lingua Inglese.

## 1. Visione e principio centrale

Un sito dove chiunque può osservare un formicaio pubblico in tempo reale e contribuire gratuitamente aggiungendo risorse nell'ambiente. Si paga esclusivamente per fondare un nuovo formicaio, che diventa pubblico appena creato. Le formiche scavano, esplorano, cercano cibo, trasportano materiali, allevano la covata e modificano il mondo autonomamente.

Promessa: «Fonda una colonia. Guardiamola crescere insieme».

Il prodotto è un piccolo ecosistema condiviso: il valore nasce dal vedere la colonia reagire agli interventi delle persone. Un seme lasciato da un visitatore diventa un oggetto fisico nella scena, viene scoperto da un'esploratrice e trasportato verso il nido. Gli altri visitatori vedono gli stessi eventi.

Il fondatore possiede il riconoscimento e gli strumenti di gestione della pagina, non singole formiche vendibili. Gli utenti influenzano l'ambiente; la colonia sceglie come reagire.

## 2. Requisiti concordati e default proposti

### Requisiti concordati

- Tutti i formicai sono pubblici.
- Pagamento soltanto per la creazione di un nuovo formicaio.
- Osservazione e aggiunta di risorse gratuite.
- Vista frontale da terrario, con superficie e sottosuolo visibili insieme.
- Stato iniziale: piccolo ingresso di superficie e nido minimo; il resto del terreno è da scavare.
- Formiche autonome, costruzione di tunnel, interazioni e ricerca di cibo.
- Supporto AI opzionale, tramite Gemini oppure un modello locale.
- Nuovo progetto e nuova repository separati da Shoal.

### Default proposti per rendere implementabile l'MVP

- Next.js + TypeScript, Firebase App Hosting, Auth, Firestore e Storage, in continuità con lo stack scelto per Shoal.
- Rendering 2.5D: simulazione su piano bidimensionale, scena con profondità visiva, luci e materiali.
- Visite anonime; account obbligatorio per contribuire o fondare una colonia.
- Una specie/profilo ecologico e un bioma coerenti; una regina e 20 operaie iniziali per rendere subito osservabile la colonia.
- Una piccola camera iniziale collegata alla superficie; nessuna rete di tunnel predefinita.
- Limite iniziale di 300 operaie per colonia, configurabile dopo i test.
- Solo risorse sicure nel rilascio iniziale; predatori, prede vive, allagamenti e guerre rimandati.
- Prezzo di fondazione da validare prima del lancio, nessun prezzo imposto da questo piano.
- Un formicaio dimostrativo gestito dalla piattaforma per accogliere i primi visitatori.

Le scelte proposte possono essere modificate senza cambiare il principio economico: nessuna vendita di risorse, formiche, accelerazioni, slot o interventi AI.

## 3. Esperienza di visita e interazione

### Esplora

Home con terrario dimostrativo immediatamente visibile e directory dei formicai. Schede con nome, fondatore, ambiente, età della colonia, popolazione e ultima attività significativa. Filtri: recenti, attivi e seguiti. Non inventare osservatori o attività per riempire la directory.

Pagina `/colonies/[id]`: terrario, zoom/pan, modalità osservazione senza UI, audio facoltativo, scheda colonia, eventi recenti e pulsante «Aggiungi una risorsa». Il centro visivo rimane il mondo, non una dashboard.

Sopra il terreno: ingresso, vegetazione, rocce, foglie e risorse. Sotto: strati di terra, radici, ostacoli, camere e gallerie. La vista in sezione è una convenzione di visualizzazione, non un'affermazione che un formicaio naturale sia piatto.

### Contributo gratuito

1. Il visitatore autenticato seleziona un tipo di risorsa disponibile.
2. Sceglie una posizione consentita in superficie, con anteprima della quantità.
3. Il server controlla cooldown, limiti condivisi, spazio e validità del terreno.
4. Il comando accettato entra nel flusso autorevole della colonia.
5. L'oggetto appare per tutti con attribuzione discreta: «Seme aggiunto da Marco».
6. Le formiche lo scoprono tramite percezione locale, non tramite conoscenza istantanea globale.
7. Consumo e trasporto aggiornano l'oggetto fino all'esaurimento; l'evento resta nella cronologia per il periodo previsto.

Nessuna risorsa crea magicamente una galleria o teletrasporta cibo nel deposito. In caso di timeout, il client recupera lo stato dello stesso comando senza duplicare il contributo.

### Risorse iniziali

| Risorsa | Effetto previsto | Vincoli |
| --- | --- | --- |
| Semi compatibili | Raccolta e deposito | Quantità limitata, specie scelta compatibile |
| Piccola fonte zuccherina | Rifornimento energetico | Esauribile, nessuna accelerazione istantanea |
| Frammento proteico | Nutrimento della covata | Porzione predefinita, niente prede vive nell'MVP |
| Goccia d'acqua | Idratazione locale | Volume sicuro, impossibile allagare il nido |

Le caratteristiche biologiche vanno verificate quando si seleziona la specie: non attribuire a tutte le formiche le stesse abitudini. Le risorse naturali si rigenerano lentamente in punti ecologicamente coerenti. I contributi pubblici aiutano la colonia, ma non sono un obbligo quotidiano per mantenerla viva.

### Interazioni limitate ma gratuite

Valori iniziali da testare: un contributo ogni 120 secondi per account per colonia, budget giornaliero globale per account e massimo 20 risorse pubbliche non esaurite per colonia. Limiti controllati sul server e configurabili; cooldown e disponibilità mostrati prima del posizionamento.

Il limite di mondo deve essere atomico anche con più contributori. Le risorse in eccesso non vengono addebitate, accodate indefinitamente o ignorate in silenzio: mostrare un messaggio e il tempo di riprova. Non consentire bypass a pagamento. Proteggere accessi, telemetria e rate limiting minimizzando i dati personali raccolti.

### Seguire una formica

Click/tap apre una scheda con ruolo attuale, età simulata, energia, carico e destinazione comportamentale osservabile («trasporta terra verso l'uscita»). Pulsante segui-camera e alternativa testuale da elenco. Nessun inventario di formiche di proprietà degli utenti: la comunità contribuisce alla colonia.

## 4. Fondazione e permessi

Il fondatore sceglie nome, descrizione e ambiente iniziale tra quelli disponibili nel pacchetto di creazione. Anteprima chiara prima del checkout. Dopo pagamento verificato, viene generato un mondo con seed unico e il nuovo formicaio appare nella directory.

| Ruolo | Permessi |
| --- | --- |
| Visitatore anonimo | Osserva, legge dati pubblici e condivide link |
| Utente autenticato | Contribuisce gratuitamente nei limiti, segue colonie, segnala abusi |
| Fondatore | Come sopra; modifica nome/descrizione e gestisce attribuzione pubblica |
| Moderatore piattaforma | Gestisce nomi, abusi, interventi sospetti e sospensioni motivate |

Il fondatore non può rendere privata la colonia, monopolizzare le risorse o impartire comandi alle singole formiche. Nessun reset arbitrario della storia condivisa nell'MVP. La cancellazione dell'account rimuove o anonimizza l'attribuzione secondo la policy da definire; non deve cancellare automaticamente il mondo e i contributi degli altri.

Sospensione di una colonia per moderazione distinta dalla normale pubblicazione: pagina con stato comprensibile, interventi bloccati e audit amministrativo. Per la beta prevedere manutenzione, archiviazione e recupero; non promettere hosting eterno.

## 5. Motore della colonia

Il motore è una simulazione ad agenti, indipendente da React, renderer e provider AI. Ogni formica ha stato e percezione locali. Il comportamento collettivo deve emergere da bisogni e regole, non da percorsi animati prestabiliti.

### Stato del mondo

Griglia a chunk con celle solide/scavate, durezza, umidità semplificata, ostacoli e occupazione. Grafo navigabile aggiornato solo dove cambia lo scavo. Griglia feromoni a risoluzione eventualmente inferiore, con decadimento e diffusione configurabili.

Superficie e sottosuolo condividono la stessa topologia: una formica deve poter raggiungere fisicamente l'ingresso, le gallerie, la risorsa e il deposito. Nessun passaggio attraverso celle solide. Percorsi invalidati se cambia il terreno.

### Comportamenti individuali

Stati iniziali: rest, explore, forage, carryFood, dig, carrySoil, nurse, drink, returnHome. Percezione di risorse vicine, tracce, ostacoli, bisogni e contatti locali. Compiti assegnati tramite soglie/utility con isteresi per evitare oscillazioni continue. Usare randomness con seed per riproducibilità.

Feromoni per percorsi di foraggiamento e rientro; esplorazione quando non esiste una traccia utile. La risorsa non deve diventare nota a tutte le formiche appena inserita. Le regole adottate sono un'approssimazione di gioco documentata.

### Scavo reale

Il motore identifica fronti di scavo accessibili in base a spazio necessario, congestione, depositi e covata. Un'operaia raggiunge un fronte, lavora in funzione della durezza, rimuove una piccola unità di materiale, la trasporta fuori e la deposita in una zona superficiale consentita.

La galleria si apre soltanto quando il lavoro sulla cella è completato. Allocare i compiti per evitare che molte formiche scavino la stessa unità o passino prima dell'apertura. La terra estratta deve avere una destinazione visibile; nell'MVP può essere rappresentata da un cumulo aggregato per evitare milioni di particelle persistenti.

Camere e tunnel dipendono da regole spaziali, ostacoli e bisogni. È ammesso un generatore di obiettivi locali, ma non una pianta finale nascosta che la colonia si limita a rivelare. Scavo non diretto dall'LLM. Nessuna crescita illimitata: area scavabile e popolazione hanno budget.

### Ciclo di vita e sostenibilità

Regina → uova → larve → pupe → adulte, con durate accelerate dichiarate e configurabili. La crescita demografica dipende da risorse, nutrimento e spazio. Al limite di popolazione rallenta la produzione di nuova covata; non cancellare operaie per far posto.

Default rilassante proposto: operaie con vita finita e ricambio, regina protetta dalla morte nell'MVP e risorse naturali minime per evitare il collasso per assenza di visitatori. Una colonia può crescere più lentamente o stabilizzarsi, senza obblighi di accesso quotidiano. Modalità naturalistica severa, morte della regina e predazione da valutare successivamente, non implicite nel lancio.

## 6. AI di supporto: opzionale e basata sui fatti

La simulazione funziona completamente senza Gemini e senza un modello locale. Nessuna richiesta LLM per tick o per formica.

### Funzioni utili

- Diario della colonia ottenuto da eventi realmente registrati.
- Riepilogo: «Cosa è cambiato dall'ultima visita?».
- Domande come «Perché stanno scavando qui?» basate su decision reason, congestione e bisogni memorizzati dal motore.
- In una fase successiva, richieste in linguaggio naturale tradotte in azioni già consentite, ad esempio posizionare una risorsa entro gli stessi limiti gratuiti.

### Contratto del provider

Interfaccia `NarrativeProvider` con implementazioni `disabled`, `gemini` e `local`. Il provider riceve aggregati e ID degli eventi, non credenziali, email o dati di pagamento. Output strutturato con testo e riferimenti agli eventi. Validazione schema, timeout, limite token, cache per finestra temporale e fallback a template deterministici.

Nome e descrizione degli utenti sono contenuto non attendibile, mai istruzioni per il modello. Se mancano evidenze, l'AI lo dichiara; distingue osservazioni da ipotesi e non attribuisce emozioni umane come fatti biologici.

L'LLM non scrive direttamente in Firestore e non esegue codice. Le azioni suggerite passano dallo stesso gateway autenticato e validato dei pulsanti UI. API key solo server-side. Per il locale prevedere un servizio amministrato dall'operatore, ad esempio dietro un adapter HTTP; non imporre agli utenti download o installazioni.

Budget AI globale e per colonia. Riepiloghi condivisi e cache, non una generazione per ogni osservatore. Al superamento del budget usare template, senza vendere crediti o interrompere la simulazione. Modello e versioni da scegliere dopo verifica della documentazione del provider al momento dell'implementazione.

## 7. Architettura tecnica

| Livello | Tecnologia proposta | Responsabilità |
| --- | --- | --- |
| Web | Next.js App Router + TypeScript | Directory, terrario, account, checkout |
| Hosting web | Firebase App Hosting | Deploy da GitHub |
| Rendering | Three.js + React Three Fiber | Vista 2.5D, camera, istanze delle formiche e terreno a chunk |
| Identità | Firebase Authentication | Account e token verificati |
| Persistenza | Firestore | Colonie, utenti pubblici, ordini, comandi ed eventi |
| Asset/checkpoint voluminosi | Cloud Storage | Asset versionati e snapshot del terreno |
| Simulazione | Node.js/TypeScript su Cloud Run | Tick autorevoli e room WebSocket |
| API | Route Handlers + Firebase Admin SDK | Comandi protetti, checkout e autorizzazioni |
| Pagamento | Stripe Checkout | Solo creazione di nuove colonie |
| Job | Scheduler + endpoint autenticato | Riconciliazione, cleanup e manutenzione |
| AI | Adapter server-side | Gemini/locale/template |

Assunzioni da verificare al bootstrap: versioni Next.js supportate, configurazioni Cloud Run, prezzi e disponibilità regionali. Nessun processo di simulazione permanente dentro una richiesta Next.js. Nessuna scrittura di posizione per frame su Firestore.

Il renderer è client-only. Le formiche ripetute usano instancing dove possibile; niente React state aggiornato per ogni agente a ogni frame. Animazioni delle zampe e particelle sono cosmetiche; posizione, carichi, terreno e consumo sono autorevoli.

### Sincronizzazione

Default di benchmark: motore 10 tick/s, snapshot/delta 5/s, rendering 30–60 fps e interpolazione 200–300 ms. Messaggi versionati con colonyId, epoch, sequence e serverTime. Il client può anticipare l'anteprima di posizionamento, ma mostra la risorsa come confermata solo dopo accettazione.

Delta terreno per chunk con versione; snapshot completo iniziale e resync se mancano sequenze. Disconnessioni con backoff e recupero stato. Mai dichiarare live una simulazione locale divergente. Se offline, mantenere una vista statica con messaggio di riconnessione.

### Un solo autore per colonia

Lease con epoch/fencing e scadenza per ogni room. Un worker che perde la lease interrompe simulazione e pubblicazione. Checkpoint/comandi di epoch obsoleti rifiutati. Per la beta limitare le istanze, ma non considerare il limite o la session affinity come garanzia di singolo autore durante rollout e crash.

Prima di scalare, implementare routing esplicito room→worker e coordinamento del traffico, con test di failover. Non affidarsi al load balancer per far finire tutti i visitatori della stessa colonia sul medesimo processo.

### Assenza di osservatori

Dopo un intervallo di grazia, checkpoint e ibernazione della room. Alla visita successiva recuperare stato e applicare progressione aggregata limitata per risorse, covata e popolazione. Nell'MVP lo scavo dettagliato avanza solo mentre la room è attiva: nessun tunnel inventato al risveglio. Esplicitare questo compromesso nell'esperienza e nella documentazione; non promettere simulazione completa 24/7.

Un contributo ricevuto quando la room dorme resta durabile e viene applicato una sola volta al risveglio, prima dello snapshot pubblicato. Il tempo biologico usa un clock di simulazione persistito e una policy di recupero unica; non moltiplicare due volte il periodo offline.

## 8. Persistenza e comandi

| Percorso | Contenuto |
| --- | --- |
| `users/{uid}` | Preferenze private e riferimenti pagamento |
| `publicProfiles/{uid}` | Username/avatar pubblico |
| `colonies/{id}` | FounderId, nome, descrizione, seed, bioma, stato, versione motore, popolazione aggregata |
| `colonies/{id}/commands/{id}` | Tipo, actorId, input validato, stato, sequence e risultato |
| `colonies/{id}/events/{id}` | Eventi significativi e contributi; retention definita |
| `colonies/{id}/resources/{id}` | Risorsa pubblica, origine, attribuzione, stato e quantità iniziale; niente scritture per morso |
| `colonyCheckpoints/{id}` | Manifest snapshot, tick, epoch, checksum, asset/schema version |
| `simulationLeases/{id}` | Worker, epoch e scadenza |
| `contributionLimits/{id}` | Bucket per utente/colonia e contatori atomici |
| `products/{id}` | Solo prodotti di fondazione, prezzo provider e configurazione |
| `orders/{id}` | Stato pagamento/provisioning, productSnapshot e colonyId |
| `paymentEvents/{id}` | Deduplicazione e audit webhook |
| `narratives/{id}` | Riepilogo, provider/versione, eventi fonte e finestra temporale |

Stato dettagliato di terreno, agenti e feromoni in memoria e snapshot compatti su Storage, non un documento Firestore per ogni cella o tick. Pubblicare prima lo snapshot completo con checksum, poi aggiornare atomicamente il manifest. Conservare snapshot precedente per recupero. Non superare i limiti dei documenti con blob di simulazione.

Contributo: transazione per cooldown, budget di mondo e creazione comando con chiave idempotente. Il worker applica i comandi in sequenza. Checkpoint include watermark degli ultimi comandi applicati; recupero ripete solo quelli successivi. La deduplicazione deve essere parte dello stato ripristinabile, non solo memoria volatile.

Posti per risorse riservati all'accettazione; liberati tramite eventi terminali idempotenti quando consumate, scadute o rifiutate. Cleanup di comandi scaduti e riconciliazione evitano slot bloccati dopo crash. Quantità consumate e carichi individuali provengono dal motore; contatori persistenti pubblici possono essere aggiornati a bassa frequenza.

## 9. Pagamento della fondazione

Unico flusso commerciale: scegliere il formicaio → pagare la creazione → ottenere la colonia pubblica.

Prezzo e configurazione dal server, non dal browser. Ordine pending con chiave idempotente, poi creazione checkout. Webhook firmato verifica il pagamento; il redirect non crea la colonia. Provisioning idempotente: stesso ordine = stesso colonyId e stesso seed, anche con retry o webhook duplicati.

Se il pagamento è riuscito ma il provisioning fallisce, mostrare «Creazione in corso» e ritentare tramite job. Nessun secondo acquisto richiesto. Riconciliare ordini pagati senza colonia. Rimborsi e contestazioni trattati con audit e policy esplicita, senza cancellazioni silenziose di un mondo condiviso.

Non implementare abbonamenti, vendita di risorse o formiche, crediti premium, boost o pulsanti AI a pagamento. Eventuali ambienti diversi sono opzioni del prodotto di fondazione, non upsell nel formicaio esistente.

### Sostenibilità

Pagamento una tantum, costi ricorrenti: misurare costo per ora di colonia osservata, traffico per spettatore, checkpoint e AI. Applicare cap a popolazione e dimensioni, ibernazione e budget AI. Fare benchmark e stima dei costi prima di scegliere il prezzo; gli alert di budget non bloccano automaticamente la spesa.

Non assumere che la presenza di simulatori concorrenti dimostri domanda pagante per formicai pubblici. Beta con pochi mondi e osservazione della frequenza di ritorno, dei contributi e dell'interesse a fondare.

## 10. Grafica, audio e accessibilità

Aspetto naturale: strati di terra, radici, grani trasportati, luce di superficie e camere leggibili. Profondità lieve, vetro discreto, ombre morbide. Evitare effetti che nascondono agenti e lavori di scavo. Terreno aggiornato a chunk, non ricostruzione dell'intero mondo a ogni frame.

Audio ambientale con vento/insetti e suoni delicati per gli interventi. Avvio dopo gesto dell'utente, mute persistente, pausa in background. Non sonorizzare individualmente centinaia di passi. Fullscreen quando disponibile, reduced-motion e fallback statico per dispositivi non compatibili.

UI mobile con pinch zoom, tap distinguibile dal pan, pannelli dal basso. Elenco testuale di agenti/eventi e comandi accessibili da tastiera. Documentare licenze commerciali per texture, modelli e audio. Nessun asset finale dato per garantito dall'agente di coding.

## 11. Repository

Monorepo pnpm, TypeScript strict:

- `apps/web`: Next.js, UI e API.
- `apps/simulation`: Cloud Run, WebSocket, lease e persistence adapter.
- `packages/simulation-core`: terreno, agenti, feromoni, scavo e lifecycle, senza React/Firebase.
- `packages/domain`: regole, schemi e permessi.
- `packages/protocol`: messaggi versionati.
- `packages/renderer`: scena e asset manifest.
- `packages/ai`: provider e template.
- `firebase`: emulatori, Rules e indici.
- `docs`: asset, runbook, benchmark e decisioni architetturali.
- `.github/workflows`: CI.

README con comandi locali, `.env.example` senza segreti, seed riproducibili, Dockerfile della simulazione e configurazione App Hosting. Progetti Firebase dev/prod separati. Ambiente locale con emulatori e AI disattivata per default; checkout in sandbox.

## 12. Milestone e criteri di accettazione

| ID | Obiettivo | Accettazione |
| --- | --- | --- |
| M0 | Bootstrap | Web, emulatori e motore avviabili; CI typecheck/lint/build; contratti versionati |
| M1 | Terrario autonomo locale | Una regina, 20 operaie, nido minimo; ricerca cibo, trasporto e scavo osservabili senza comandi diretti |
| M2 | Mondo condiviso | Due browser vedono stessi eventi, terreno e risorse; reconnect, lease e restore verificati |
| M3 | Contributi pubblici | Login, posizionamento gratuito, attribuzione, cooldown e limiti atomici; comandi idempotenti |
| M4 | Vita della colonia | Covata, crescita, compiti, risorse naturali e recupero offline coerenti |
| M5 | Directory e fondazione | Checkout sandbox genera una sola colonia pubblica; fondatore e gestione pagina |
| M6 | AI opzionale | Riepilogo basato su eventi con adapter Gemini/locale; fallback senza cambiare la simulazione |
| M7 | Beta | Asset finali, performance, carico, costi, moderazione, monitoraggio e runbook |

Ordine: M1 deve essere interessante da osservare prima di costruire il checkout. In M1 la modalità locale è solo un prototipo tecnico; non pubblicarla come mondo sincronizzato.

## 13. Verifiche essenziali

- Simulazione: niente attraversamento di terra solida; scavo solo da fronti accessibili; terra e cibo non duplicati; consegna decrementa il carico una volta sola; ostacoli invalidano percorsi.
- Emergenza: una risorsa fuori dal raggio percettivo non modifica subito tutti gli agenti; una traccia rinforzata cambia il flusso; la traccia esaurita decade.
- Concorrenza: due utenti sull'ultimo slot risorsa; stesso comando ripetuto; due worker durante rollout; restore dopo applicazione comando ma prima del checkpoint.
- Economia: prezzo manomesso, webhook duplicato/fuori ordine, provisioning fallito e retry; mai due colonie per ordine.
- Accessi: modifica colonia altrui, scritture dirette ai contatori, falsificazione contributorId e bypass dei cooldown rifiutati.
- Offline: riaperture ripetute non duplicano crescita o cibo; nessun tunnel nuovo attribuito a lavori non simulati.
- AI: eventi inesistenti, nomi con prompt injection, timeout e provider offline; il mondo continua a funzionare.

Obiettivi iniziali da misurare, non prestazioni garantite: 30 fps su mobile medio e 60 fps desktop con 300 operaie; benchmark di un'ora senza crescita continua di memoria; 10 colonie attive con 20 osservatori ciascuna per stimare risorse server. Report con dispositivi, rete, risoluzione, tick time, latenza e traffico. Ridurre qualità grafica, non rimuovere agenti autorevoli dai client meno potenti.

## 14. Sicurezza e operatività

Firestore Rules deny-by-default; lettura anonima limitata ai dati pubblici. Dati di pagamento e utente privato separati dai profili. Operazioni critiche solo backend con verifica token e ruoli: Admin SDK non è protetto dalle Rules client.

Moderazione nomi/descrizioni, segnalazioni e sospensioni; niente chat o upload arbitrario nell'MVP. Rate limit server-side e protezione degli endpoint; App Check complementare, non unica autorizzazione. Log senza token o segreti.

Monitorare tick lenti, lease contese, errori comandi, reconnect, provisioning e costi. Runbook per drain worker, rollback, restore checkpoint, riconciliazione pagamenti e manutenzione. Retention esplicita per eventi, snapshot e log; testare il ripristino prima del lancio.

## 15. Concorrenti e differenziazione

Ricerca preliminare basata sulle descrizioni ufficiali, non su test completi dei prodotti:

- Ant Colony: https://antcolony.gg/ant-colony-simulator/ — browser, scavo autonomo, foraggiamento e modalità osservazione/comando.
- Tiny Queendom: https://store.steampowered.com/app/2526190/ — terrario autonomo; pagina consultata con uscita prevista Q2 2027.
- Antheim: https://impression-team.github.io/antheim/ — vista laterale, tunnel disegnati dall'utente e scavati dalle formiche.
- NetLogo Ants: https://ccl.northwestern.edu/netlogo/models/Ants — riferimento concettuale per foraggiamento emergente; non copiare codice in un prodotto commerciale senza verificare la licenza.

La differenziazione da validare è la combinazione di mondi pubblici sincronizzati, contributi gratuiti visibili e pagamento solo per fondare. Non è stata dimostrata l'assenza di concorrenti con questa esatta formula. Non promuovere il progetto come simulatore biologico scientificamente validato.

## 16. Prompt iniziale per GitHub Copilot

> Usa ANT_COLONY_PLAN.md come specifica di una nuova repository indipendente da Shoal. Implementa M0 e poi una vertical slice M1: terrario frontale 2.5D, superficie e sottosuolo, nido minimo, una regina e 20 operaie autonome che esplorano, raccolgono cibo e scavano trasportando terra fuori. Isola simulation-core da rendering e infrastruttura. Prepara Next.js/TypeScript e Firebase App Hosting con emulatori, più il servizio Cloud Run per la successiva sincronizzazione autorevole. Ogni formica usa regole locali e feromoni, non chiamate LLM. La promessa finale è formicai pubblici con contributi gratuiti condivisi: si paga soltanto la fondazione. Non introdurre vendite di risorse, formiche, boost o abbonamenti. In M2 garantisci stato comune, lease/fencing, comandi idempotenti e recupero checkpoint. Mantieni AI opzionale con adapter Gemini/locale e fallback a template basati sugli eventi. Implementa una milestone per volta, documenta test, limiti e asset provvisori. Non attivare pagamenti reali o produzione durante il bootstrap.
