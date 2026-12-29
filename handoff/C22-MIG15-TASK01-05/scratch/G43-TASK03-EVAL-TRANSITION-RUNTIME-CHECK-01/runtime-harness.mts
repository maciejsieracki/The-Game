
type Relation = { status: 'wojna'|'pokoj'|'NAP'|'sojusz'; zaufanie: number; respekt: number };
type TruceEndOffer = { inboxId: string; fromOwnerId: number; toOwnerId: number; turn: number };
type DiploPairMeta = { truceEndOffer?: TruceEndOffer; [k: string]: any };
type TruceEndPorts = { getMeta(a:number,b:number):DiploPairMeta; setMeta(a:number,b:number,m:DiploPairMeta):void; getStatus(a:number,b:number):Relation['status']; getArmyM(id:number):number; isHuman(id:number):boolean; declareWarAfterTruce(a:number,b:number):void; enqueueOffer(ownerId:number,reason:string,recipientOwnerId:number):string; removeOffer(id:string,from:number,to:number):void; settlePeacePrice(a:number,b:number,c:number):boolean; quotePn(a:number,b:number):number; finalizePeace(a:number,b:number):void };
type DiplomaticEvent = 'wojna_wypowiedziana'|'trybut_odmowa';
type DiplomacyParams = any;
const diplomacyRelations = new Map<string, Relation>();
const diplomacyPairMeta = new Map<string, DiploPairMeta>();
const pendingDiplomacyInbox: any[] = [];
const warEventLog: any[] = [];
let turn = 0;
const ME = () => 1;
const relationKey = (a:number,b:number) => a < b ? String(a)+'_'+String(b) : String(b)+'_'+String(a);
const isHuman = (id:number) => id === 1;
const isBarbarian = (_id:number) => false;
const isMe = (id:number) => id === 1;
const getWiarygodnosc = (_id:number) => 0;
const DIPLOMACY_PARAMS = {};
const recordDiploFactor = (..._args:any[]) => {};
const resetWarBattlePoints = (m:any) => m;
const recordAiAiWarPeaceNews = (..._args:any[]) => {};
const refreshCityMapOutlines = () => {};
const refreshTerritoryBorderOverlay = () => {};
const pruneStaleAllianceConflictPending = () => {};
const breakTreatiesOnWar = (..._args:any[]) => {};
const ownerDiploLabel = (id:number) => 'Owner ' + id;
const trimWarEventLog = () => { if (warEventLog.length > 200) warEventLog.length = 200; };
const refreshD1bHud = () => {};
const validateActiveSieges = () => {};
const allianceConflictGameScope = {};
const diploWarReasonCtx:any = null;
const allianceConflictChoiceInProgress = new Set<string>();
const activeDeals:any[] = [];
const allianceFormalKindBetween = (..._args:any[]) => null;
const pendingDiplomacyRecipientOwnerId = (p:any) => p.recipientOwnerId;
const enqueueTruceEndOffer = (..._args:any[]) => 'unused';
const settleTruceEndPrice = (..._args:any[]) => false;
const aiAiPeacePriceFor = (..._args:any[]) => ({ requiredPn: 0 });
const finalizePeaceTreatyBetween = (..._args:any[]) => {};

function diploPairKey(a: number, b: number): string {
  return a < b ? `${a}_${b}` : `${b}_${a}`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function clampRelationForWar(rel: Relation): Relation {
  if (rel.status !== 'wojna') return rel;
  if (rel.zaufanie === 0) return rel;
  return { ...rel, zaufanie: 0 };
}

function applyDiplomaticEvent(
  rel:    Relation,
  event:  DiplomaticEvent,
  params: Partial<DiplomacyParams> = {},
  wiarygodnosc?: number,
): Relation {
  const p = { ...DIPLOMACY_PARAMS, ...params };

  let dZ = 0;              // delta Zaufanie
  let dR = 0;              // delta Respekt
  let newStatus = rel.status;

  switch (event) {

    // ---- war / peace ----

    case 'wojna_wypowiedziana':
      // C-WIAR-N1-UX: deklaracja z karencją N1 (bez ataku w tej turze) nie obniża Zaufania.
      // Kara za złamanie traktatu → breakTreatiesOnWar ('zlamana_obietnica').
      // Kara za atak w tej samej turze → chargeCombatCredibilityPenalties (N1, Wiarygodność).
      newStatus = 'wojna';
      break;

    case 'pokoj':
      dZ = scaleBonusForWarLevel(5);
      newStatus = 'pokoj';
      break;

    // ---- commerce & treaties ----

    case 'handel':
      // D3-W1-A: brak stałego bonusu zawarcia — Zaufanie tylko z nadmiaru PN (silnik).
      dZ = 0;
      break;

    case 'wspolny_wrog':
      // "Wspolny wrog -- nawiazanie kooperacji" +5 Zaufanie + +10 Respekt jednorazowo
      dZ = p.wspolnyWrogNawiazanie_zaufanie;
      dR = p.wspolnyWrogAkceptacja_respekt;
      break;

    // ---- trust penalties ----

    case 'zlamana_obietnica':
      // "Zlamany pakt przez gracza" -40 Zaufanie jednorazowo
      dZ = p.zlamanaPaktGracz_zaufanie;
      break;

    case 'zlamana_obietnica_ai':
      // "Zlamany pakt przez AI" -20 Zaufanie jednorazowo
      dZ = p.zlamanaPaktAI_zaufanie;
      break;

    case 'zdrada':
      // "Zdrada / atak z zaskoczenia" -50 Zaufanie jednorazowo
      dZ = p.zdrada_zaufanie;
      newStatus = 'wojna';
      break;

    case 'tarcia_graniczne':
      // R-DYPLO-PAKT-WETO-EKSPANSJA-Q1 — SPROSTOWANIE komentarza (bez zmiany zachowania).
      // Poprzednie brzmienie ("Ekspansja przy granicy" -- modelled as one-shot -2 Zaufanie)
      // sugerowało, że czynnik jest karą JEDNORAZOWĄ, i przez to stało w sprzeczności z UI
      // („−2/turę"). Pomiar rozstrzyga: to są DWA różne mechanizmy, nie jeden opisany dwa
      // razy.
      //   • TU: dyskretne ZDARZENIE `tarcia_graniczne` — jednorazowe, wołane przez
      //     `applyDiplomaticEvent`; pożycza tylko WARTOŚĆ parametru per-turowego, żeby nie
      //     mnożyć stałych. Dowód: `tools/diplomacy-test.cjs:158` (20 → 18, raz).
      //   • STAN CIĄGŁY „Kara za wspólną granicę" (do R-DYPLO-NAP-KARA-GRANICA-
      //     REDEFINICJA-Q1: „Ekspansja przy granicy" — nazwa myląco sugerowała ekspansję
      //     zamiast sąsiedztwa) żyje osobno, w `computeTickZaufanieDelta`
      //     (`if (ctx.karaWspolnaGranica) dZ += ...`), i jest naliczany KAŻDEJ tury.
      //     Pomiar (historyczny, przy −2/turę): Zaufanie 50 → 48/46/44/42/40 w 5 turach.
      //     Aktualne wartości: −3/−4/−5 wg epoki (`ekspansjaGranica*_zaufanie_perTura`).
      // UI (`diplomacy-factors.ts` `perTurn: true`) opisuje ten drugi mechanizm
      // (specyfikacja: `Dyplomacja/Dyplomacja-zasady.md` §3.2). Wartość liczbowa w tym
      // komentarzu nie jest źródłem prawdy — źródłem są parametry.
      dZ = p.ekspansjaGranica_zaufanie_perTura;
      break;

    // ---- trust bonuses ----

    case 'dar':
      // D4-WYMIANA-PN: Zaufanie z wartości PN (diplomacyGiftTrustFromPn w silniku), nie flat +6.
      dZ = 0;
      break;

    case 'pomoc_sojusznikowi':
      // "Pomoc w wojnie sojusznikowi" +10 Zaufanie jednorazowo
      dZ = p.pomocSojusznikowi_zaufanie;
      break;

    // ---- respect events ----

    case 'wygrana_bitwa':
      // "Wygrana bitwa (historia bojowa)" +5 Respekt jednorazowo
      dR = p.wygraBitwa_respekt;
      break;

    case 'przewaga_militarna':
      // "Znaczaca przewaga militarna gracza" +15 Respekt jednorazowo
      dR = p.przewagaMilitarna_respekt;
      break;

    case 'slabszy_militarnie':
      // "Gracz slabszy militarnie od partnera" -10 Respekt jednorazowo
      dR = p.slabszyMilitarnie_respekt;
      break;

    case 'trybut_zaakceptowany':
      // "Akceptacja zadania trybutu" +10 Respekt jednorazowo
      dR = p.trybut_respekt;
      break;

    // ---- additional spec-faithful events (Dyplomacja-szablon.md section 1) ----

    case 'wojna_casus_belli':
      // 1.11 war WITH casus belli: -10 Relacja u wszystkich.
      // (Czysta deklaracja z karencją N1 — 'wojna_wypowiedziana' — nie obniża Zaufania.)
      dZ = scalePenaltyForWarLevel(-10);
      newStatus = 'wojna';
      break;

    case 'ultimatum_bezpodstawne':
      // 1.9 baseless ultimatum (Respekt too low): -20 Relacja, -10 Zaufanie.
      // Split -10 Zaufanie + -10 Respekt ("smiech AI" = loss of respect) = -20 Relacja.
      dZ = scalePenaltyForWarLevel(-10);
      dR = scalePenaltyForWarLevel(-10);
      break;

    case 'trybut_odmowa':
      // 1.8 tribute demand refused: -10 Relacja (possible casus belli; status left to engine).
      dZ = scalePenaltyForWarLevel(-10);
      break;

    case 'trybut_oferta_przyjeta':
      // 1.8 tribute OFFER accepted -- payer avoids attack: +5 Relacja -> +5 Zaufanie.
      dZ = scaleBonusForWarLevel(5);
      break;

    case 'wymiana_tech_gratis':
      // 1.6 free technology exchange (no payment): +5 Zaufanie.
      dZ = scaleBonusForWarLevel(5);
      break;

    case 'zerwanie_handlu':
      // Dyplomacja-szablon.md §1.5: zerwanie umowy handlowej.
      // Szablon podaje: −15 Relacja / −10 Zaufanie; modelujemy −10 Zaufanie
      // (Relacja = Zaufanie + Respekt, więc −10 Z = −10 Relacja bez dotykania R).
      dZ = scalePenaltyForWarLevel(-10);
      break;

    case 'zerwanie_handlu_bez_kary':
      // R-WEB-TREATY-TRADE-FREE-BREAK-AFTER-10-Q1: umowa handlowa zerwana po ≥10 turach od
      // zawarcia — brak kary Zaufania (decyzja właściciela 2026-11-05).
      dZ = 0;
      break;

    case 'zerwanie_traktatu':
      // Dobrowolne zerwanie traktatu (przycisk „Zerwij" — Makieta DYPLOMACJA v1.1):
      // -15 Zaufanie jednorazowo. Mniejsze niż 'zlamana_obietnica' (-40), bo to
      // świadoma decyzja BEZ złamania w trakcie wojny/ataku.
      dZ = scalePenaltyForWarLevel(-15);
      break;
  }

  dZ = applyWiarygodnoscTempoDoDelty(dZ, wiarygodnosc);

  const newZ = clamp(rel.zaufanie + dZ, 0, 100);
  const newR = clamp(rel.respekt  + dR, 0, 100);

  return clampRelationForWar({
    zaufanie: newZ,
    respekt:  newR,
    status:   newStatus,
  });
}

function applyWiarygodnoscTempoDoDelty(dZ: number, w: number | undefined): number {
  if (w === undefined || dZ === 0) return dZ;
  if (dZ > 0) return dZ * wiarygodnoscWzrostMult(w);
  return dZ * wiarygodnoscSpadekMult(w);
}

function truceEndOfferExpired(offerTurn: number, currentTurn: number): boolean {
  return Number.isFinite(offerTurn) && currentTurn > offerTurn;
}

function clearTruceEndOfferCore(ports: TruceEndPorts, a: number, b: number): void {
  const meta = ports.getMeta(a, b);
  const offer = meta.truceEndOffer;
  if (offer == null) return;
  if (offer.inboxId) ports.removeOffer(offer.inboxId, offer.fromOwnerId, offer.toOwnerId);
  ports.setMeta(a, b, { ...ports.getMeta(a, b), truceEndOffer: undefined });
}

function truceEndToWarCore(ports: TruceEndPorts, a: number, b: number): void {
  if (ports.getStatus(a, b) === 'pokoj') ports.declareWarAfterTruce(a, b);
  clearTruceEndOfferCore(ports, a, b);
}

function truceEndTickPair(ports: TruceEndPorts, a: number, b: number, turn: number): void {
  const meta = ports.getMeta(a, b);
  if (meta.truceEndOffer != null) {
    if (truceEndOfferExpired(meta.truceEndOffer.turn, turn)) truceEndToWarCore(ports, a, b);
    return;
  }
  if (meta.truceUntilTurn == null) return;
  if (truceExpiryAction(meta.truceUntilTurn, turn) !== 'revert_to_war') return;
  const initiator = meta.truceInitiatorId;
  const target = truceEndOfferTarget(initiator, a, b);
  // R-WEB-DIPLO-TRUCE-END-PEACE-PRICE-2-Q1 (r2): tura końca rozejmu otwiera okno propozycji pokoju (truceEndWindowOpen).
  ports.setMeta(a, b, { ...meta, truceUntilTurn: undefined, truceEndTurn: turn });
  if (ports.getStatus(a, b) !== 'pokoj') return;
  if (initiator == null || target == null) {
    truceEndToWarCore(ports, a, b);
    return;
  }
  if (ports.isHuman(target) || ports.isHuman(initiator)) {
    // AI składa propozycję: stroną składającą jest ta, która NIE jest człowiekiem.
    const ai = ports.isHuman(target) ? initiator : target;
    const human = ai === target ? initiator : target;
    const rule = truceEndPriceFor(ports, a, b);
    // R-WEB-DIPLO-TRUCE-END-PRICE-3-Q1 (10B): cena 0 = symboliczna opłata (truceEndDuePn), oferta nadal składana.
    // Brak ceny (NaN / brak wyceny) = brak oferty w skrzynce gracza; zwykły powrót do wojny (declareWarAfterTruce).
    // Port quotePn opcjonalny (stare atrapy bez wyceny): bez niego treść bez kwoty, reguła i tak liczona w chwili zgody.
    const quote = rule != null && ports.quotePn ? truceEndDuePn(ports.quotePn(rule.payerId, rule.payeeId)) : null;
    if (rule != null && quote != null && !(quote > 0)) {
      truceEndToWarCore(ports, a, b);
      return;
    }
    const reason = rule != null && quote != null
      ? truceEndOfferReason(rule, ports.isHuman(rule.payerId), quote)
      : 'Rozejm wygasł — propozycja pokoju stałego z ceną (odmowa = wojna)';
    const inboxId = ports.enqueueOffer(ai, reason, human);
    ports.setMeta(a, b, {
      ...ports.getMeta(a, b),
      truceEndOffer: {
        turn, fromOwnerId: ai, toOwnerId: human, inboxId,
        termsPayerId: rule?.payerId,
        termsCurrency: rule?.currency,
        termsAmount: quote == null ? undefined : Math.round(quote),
        termsRevision: 1,
      },
    });
    return;
  }
  if (truceEndSettleCore(ports, a, b)) {
    ports.finalizePeace(initiator, target);
  } else {
    truceEndToWarCore(ports, a, b);
  }
}

function getDiploRelation(a: number, b: number): Relation {
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      // C-BARB-Q1 (Maciej 2026-07-26, decyzja B): barbarzyńcy są w REALNEJ relacji
      // "wojna" ze WSZYSTKIMI niebarbarzyńcami -- ustawiana (i utrzymywana) tu, w
      // tej samej mapie diplomacyRelations co reszta ownerów, nie jako osobny
      // wyjątek w bramce ataku (patrz decideBarbarianMoves/decideSeaPeoplesRaids
      // canEngageOwner niżej). Wymuszone defensywnie na każdym odczycie -- nic w
      // silniku nie powinno móc "wynegocjować" barbarzyńcom pokoju.
      if (isBarbarian(a) || isBarbarian(b)) {
        const existing = diplomacyRelations.get(key);
        if (!existing || existing.status !== 'wojna') {
          diplomacyRelations.set(key, barbarianWarRelation());
        }
        return diplomacyRelations.get(key)!;
      }
      if (!diplomacyRelations.has(key)) {
        const base = defaultNeutralRelation();
        diplomacyRelations.set(
          key,
          applyWiarygodnoscD4ToRelation(base, getWiarygodnosc(a), getWiarygodnosc(b)),
        );
      }
      return diplomacyRelations.get(key)!;
    }

function getDiploPairMeta(a: number, b: number): DiploPairMeta {
      const key = diploPairKey(a, b);
      if (!diplomacyPairMeta.has(key)) {
        diplomacyPairMeta.set(key, freshDiploPairMeta());
      }
      return diplomacyPairMeta.get(key)!;
    }

function setDiploPairMeta(a: number, b: number, meta: DiploPairMeta): void {
      diplomacyPairMeta.set(diploPairKey(a, b), meta);
    }

function setDiploRelation(
      a: number,
      b: number,
      rel: Relation,
      newsOpts?: { truce?: boolean; warDirection?: { attackerId: number; victimId: number } },
    ): void {
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      const prevStatus = diplomacyRelations.get(key)?.status;
      if (rel.status === 'wojna' && prevStatus !== 'wojna' && newsOpts?.warDirection
          && diploPairKey(newsOpts.warDirection.attackerId, newsOpts.warDirection.victimId) !== key) {
        throw new TypeError(`war direction does not match relation pair ${key}`);
      }
      // R-WEB-WAR-END-REASON-LOG-Q1: start bieżącej wojny sprzed zmiany (czyszczony niżej) — do turyWojny.
      const prevWojnaStartTura = (diplomacyPairMeta.get(diploPairKey(a, b)) as (DiploPairMeta & { wojnaStartTura?: number }) | undefined)?.wojnaStartTura;
      diplomacyRelations.set(key, rel);
      // Stamp every transition at its sole status mutation point. This captures declarations,
      // forced wars, and truce expiry on the exact turn, and preserves the start through save/load.
      if (rel.status === 'wojna' && prevStatus !== 'wojna') {
        const meta = getDiploPairMeta(a, b) as DiploPairMeta & { wojnaStartTura?: number };
        let nextMeta = meta as DiploPairMeta & { wojnaStartTura?: number };
        if (newsOpts?.warDirection) {
          const direction = newsOpts.warDirection;
          nextMeta = recordNewWarEpisode(
            meta, allianceConflictGameScope, turn, direction.attackerId, direction.victimId,
          ) as DiploPairMeta & { wojnaStartTura?: number };
        } else if (meta.allianceConflictWarDirection?.state === 'truce-suspended') {
          nextMeta = resumeWarEpisode(meta) as DiploPairMeta & { wojnaStartTura?: number };
        }
        // R-WEB-DIPLO-WAR-BATTLE-COUNTER-Q1: nowa wojna = licznik punktów bitew od zera.
        const base = resetWarBattlePoints(nextMeta);
        if (meta.wojnaStartTura === undefined) setDiploPairMeta(a, b, { ...base, wojnaStartTura: turn } as DiploPairMeta);
        else setDiploPairMeta(a, b, base as DiploPairMeta);
      } else if (prevStatus === 'wojna' && rel.status !== 'wojna') {
        const meta = getDiploPairMeta(a, b) as DiploPairMeta & { wojnaStartTura?: number };
        const transitioned = newsOpts?.truce ? suspendWarEpisode(meta) : endWarEpisode(meta);
        const withWarStartCleared = meta.wojnaStartTura === undefined
          ? transitioned
          : { ...transitioned, wojnaStartTura: undefined };
        setDiploPairMeta(a, b, resetWarBattlePoints(withWarStartCleared) as DiploPairMeta);
        // R-WEB-DIPLO-WAR-BATTLE-COUNTER-Q1: koniec wojny — licznik nieczytelny (zerowany).
        if (meta.wojnaBitwyPkt !== undefined) setDiploPairMeta(a, b, resetWarBattlePoints(getDiploPairMeta(a, b)) as DiploPairMeta);
      }
      // R-WEB-DIPLO-WORLD-WAR-PEACE-NEWS-Q1: wojna/pokój między dwiema odkrytymi cywilizacjami AI
      // (bez gracza) → wpis w dzienniku Wydarzeń. Jedno miejsce dla wszystkich ścieżek zmiany statusu.
      if (prevStatus !== undefined && prevStatus !== rel.status) {
        const powodPary = diploWarReasonCtx !== null && diploWarReasonCtx.pairKey === key ? diploWarReasonCtx : null;
        recordAiAiWarPeaceNews(a, b, prevStatus, rel.status, newsOpts?.truce === true, powodPary, prevWojnaStartTura);
      }
      refreshCityMapOutlines();
      // R-GRANICE-RELACJA-DYPLOMATYCZNA-Q1: wewnętrzna obwódka granicy koduje relację
      // gracz↔właściciel, więc musi się przemalować natychmiast po wypowiedzeniu wojny /
      // zawarciu sojuszu, a nie dopiero na końcu tury (tam odświeża ją tick tury) ani po
      // ruchu jednostki (tam odświeża ją mgła). Tą samą drogą co obrysy miast wyżej —
      // setDiploRelation jest JEDYNYM miejscem zmiany statusu pary w silniku.
      // Dwa filtry, bo przebudowa obwodu jest O(heksy × miasta) i leci przez WSZYSTKICH
      // właścicieli: (1) pary bez gracza (AI↔AI) nie zmieniają koloru ŻADNEJ obwódki;
      // (2) tura AI przepisuje relację z graczem co turę dla każdego rywala (zaufanie /
      // respekt) — bez zmiany STATUSU kolor obwódki jest ten sam, więc nie ma czego
      // przemalowywać. Porównanie po WARTOŚCI statusu, nie po referencji: w silniku nie ma
      // dziś mutacji `rel.status` w miejscu (każda zmiana idzie przez nowy obiekt), więc
      // stary status realnie odczytuje się tu sprzed zapisu.
      // / EN: the inner border band encodes the player↔owner relation, so it must repaint
      // the moment war is declared / an alliance is signed, not at end of turn. Same hook
      // as the city outlines above — setDiploRelation is the ONLY status mutation point.
      // Two filters, since the rebuild is O(hexes × cities) over every owner: AI↔AI pairs
      // change no band color, and the AI turn rewrites the player relation every turn for
      // trust/respect without touching the status.
      if ((isMe(a) || isMe(b)) && prevStatus !== rel.status) refreshTerritoryBorderOverlay();
      // R-WEB-AI-NO-SIEGE-WITHOUT-WAR-Q1 (R2): koniec wojny (pokój/rozejm/NAP/sojusz) zdejmuje oblężenia
      // NATYCHMIAST, a nie dopiero przy następnym ruchu jednostki / końcu tury AI / bitwie. Bez tego plakietka
      // „OBLĘŻENIE” i blokada rekrutacji wisiały po zawarciu pokoju przez resztę tury gracza (okno widoczne w UI).
      // Wspólny punkt dla gracza, AI i państw-miast (setDiploRelation = jedyny punkt zmiany statusu pary).
      if (prevStatus === 'wojna' && rel.status !== 'wojna') validateActiveSieges();
      if (prevStatus !== rel.status) pruneStaleAllianceConflictPending();
    }

function applyDiploEventTracked(
      a: number,
      b: number,
      cur: Relation,
      event: DiplomaticEvent,
      params?: Partial<DiplomacyParams>,
    ): Relation {
      const playerInPair = isHuman(a) || isHuman(b);
      const wiarygodnosc =
        cur.status === 'wojna' || !playerInPair ? undefined : getWiarygodnosc(isHuman(a) ? a : b);
      const next = applyDiplomaticEvent(cur, event, params, wiarygodnosc);
      const dZ = next.zaufanie - cur.zaufanie;
      const dR = next.respekt - cur.respekt;
      if (dZ !== 0) recordDiploFactor(a, b, event, dZ);
      if (dR !== 0) recordDiploFactor(a, b, event + '_respekt', dR);
      return next;
    }

function truceEndToWar(a: number, b: number): void {
      truceEndToWarCore(truceEndPorts(), a, b);
    }

function truceEndPorts(): TruceEndPorts {
      return {
        getMeta: (a, b) => getDiploPairMeta(a, b),
        setMeta: (a, b, m) => setDiploPairMeta(a, b, m),
        getStatus: (a, b) => getDiploRelation(a, b).status,
        // R-WEB-DIPLO-TRUCE-IMPL-Q1 (runda 5): akceptacja pokoju przez AI wg SIŁY wojskowej (nie Zaufania).
        getArmyM: ownerId => sumArmyMForOwner(ownerId),
        isHuman: id => isHuman(id),
        declareWarAfterTruce: (a, b) => {
          const cur = getDiploRelation(a, b);
          setDiploRelation(a, b, applyDiploEventTracked(a, b, cur, 'wojna_wypowiedziana'));
          // Automatyczny powrót do wojny zrywa kontrakty tej pary jak zwykła wojna,
          // bez kary za dobrowolne złamanie umowy. Działa wyłącznie po przejściu pokoj→wojna.
          breakTreatiesOnWar(a, b, false, { bezKary: true });
          // R-WEB-TRUCE-END-SILENT-WAR-Q1 (L4): powrót do wojny po rozejmie bez oferty (odmowa AI, brak zgody
          // wojskowej, brak inicjatora, timeout oferty) był dla gracza cichy. Wpis „Ważne” (jak logPeaceVazne),
          // tylko gdy gracz jest stroną pary; AI↔AI bez zmian. Dedup: tura + para.
          if (a === ME() || b === ME()) {
            const other = a === ME() ? b : a;
            const evId = `truce-war-${turn}-${diploPairKey(a, b)}`;
            if (!warEventLog.some(e => e.id === evId)) {
              warEventLog.unshift({
                id: evId, icon: '⚔', title: 'Rozejm wygasł, wojna wraca: ' + ownerDiploLabel(other),
                subtitle: 'Bez pokoju stałego po końcu rozejmu (odmowa lub brak zgody)', kind: 'enemy', turnCreated: turn,
              });
              trimWarEventLog();
            }
          }
        },
        enqueueOffer: (ownerId, reason, recipientOwnerId) => enqueueTruceEndOffer(ownerId, reason, recipientOwnerId),
        removeOffer: (inboxId, fromOwnerId, toOwnerId) => {
          for (let k = pendingDiplomacyInbox.length - 1; k >= 0; k--) {
            const pending = pendingDiplomacyInbox[k]!;
            if (pending.id === inboxId || pending.supersededByTruceEndOfferId === inboxId) {
              pendingDiplomacyInbox.splice(k, 1);
            } else if (fromOwnerId != null && toOwnerId != null
                && pending.ownerId === fromOwnerId && pending.cmdType === 'zaproponuj_pokoj') {
              const recipientOwnerId = pendingDiplomacyRecipientOwnerId(pending);
              if (recipientOwnerId === toOwnerId) {
                pendingDiplomacyInbox.splice(k, 1);
              } else if (recipientOwnerId === undefined) {
                // Ambiguous legacy sibling: keep its data, but do not expose a free room after this paid offer closes.
                pending.supersededByTruceEndOfferId = inboxId;
              }
            }
          }
        },
        settlePeacePrice: (payerId, payeeId, currency) => settleTruceEndPrice(payerId, payeeId, currency),
        quotePn: (payerId, payeeId) => aiAiPeacePriceFor(payeeId, payerId, 'pokoj').requiredPn,
        finalizePeace: (proposerId, responderId) => {
          finalizePeaceTreatyBetween(proposerId, responderId);
          // DIPLO-PEACE-AUTO-NO-CITIES-STALE-OFFER-DIAG-Q1 (Z7): pokój po końcu rozejmu (AI przyjęła pokój stały) nie może
          // być "cichy" - gracz dostaje wpis w "Ważne" (jak pokój wymuszony, bez okna: sam go zainicjował rozejmem).
          if (proposerId === ME() || responderId === ME()) {
            const other = proposerId === ME() ? responderId : proposerId;
            const evId = `truce-peace-${turn}-${diploPairKey(proposerId, responderId)}`;
            if (!warEventLog.some(e => e.id === evId)) {
              warEventLog.unshift({
                id: evId, icon: '⚔', title: 'Rozejm przeszedł w pokój: ' + ownerDiploLabel(other),
                subtitle: 'Strona przyjęła pokój stały po końcu rozejmu (bez wymiany miast)', kind: 'enemy', turnCreated: turn,
              });
              trimWarEventLog();
            }
          }
        },
      };
    }

function recordTruceOfferReceipt(
      inboxId: string,
      fromOwnerId: number,
      toOwnerId: number,
      cause: 'refusal' | 'expiry',
    ): void {
      if (!inboxId || !Number.isSafeInteger(fromOwnerId) || !Number.isSafeInteger(toOwnerId) || fromOwnerId === toOwnerId) return;
      const eventId = `truce-offer-receipt-${cause}-${inboxId}`;
      if (warEventLog.some(event => event.id === eventId)) return;
      const relation = getDiploRelation(fromOwnerId, toOwnerId);
      warEventLog.unshift({
        id: eventId,
        icon: '\u2694',
        title: `Oferta ${inboxId}: ${ownerDiploLabel(fromOwnerId)} -> ${ownerDiploLabel(toOwnerId)}`,
        subtitle: `${cause === 'refusal' ? 'Odmowa' : 'Wygasniecie'} w turze ${turn}; stan relacji: ${relation.status}`,
        kind: 'diplo',
        turnCreated: turn,
      });
      trimWarEventLog();
      refreshD1bHud();
    }

function tickTrucePairAndRecordOfferExpiry(ports: TruceEndPorts, a: number, b: number): void {
      const pairKey = diploPairKey(a, b);
      const priorOffer = diplomacyPairMeta.get(pairKey)?.truceEndOffer;
      truceEndTickPair(ports, a, b, turn);
      if (!priorOffer?.inboxId || !Number.isSafeInteger(priorOffer.turn)
          || !truceEndOfferExpiredForReceipt(priorOffer.turn, turn)) return;
      const liveOffer = diplomacyPairMeta.get(pairKey)?.truceEndOffer;
      if (liveOffer?.inboxId === priorOffer.inboxId) return;
      recordTruceOfferReceipt(priorOffer.inboxId, priorOffer.fromOwnerId, priorOffer.toOwnerId, 'expiry');
    }

const truceEndOfferExpiredForReceipt = truceEndOfferExpired;
function assert(ok:boolean, msg:string) { if (!ok) throw new Error(msg); }
function runActualRefusalBranch(p:any,truceOffer:any,isTruceEndInbox:boolean) { if (p.cmdType === 'zaproponuj_pokoj' && isTruceEndInbox) {
          truceEndToWar(ME(), p.ownerId);
          if (truceOffer?.inboxId === p.id) {
            recordTruceOfferReceipt(truceOffer.inboxId, truceOffer.fromOwnerId, truceOffer.toOwnerId, 'refusal');
          }
        } }
function seedOffer(id:string, from:number, to:number, offerTurn:number) {
  const key = diploPairKey(from,to);
  diplomacyRelations.set(key, {status:'pokoj',zaufanie:0,respekt:0});
  diplomacyPairMeta.set(key, {truceEndOffer:{inboxId:id,fromOwnerId:from,toOwnerId:to,turn:offerTurn}});
  pendingDiplomacyInbox.push({id,ownerId:from,cmdType:'zaproponuj_pokoj',recipientOwnerId:to});
}
function receipt(id:string) { return warEventLog.filter(e => typeof e.id === 'string' && e.id.startsWith('truce-offer-receipt-') && e.id.endsWith('-'+id)); }
function validateReceipt(id:string,cause:string,from:number,to:number,atTurn:number) {
  const got=receipt(id); assert(got.length===1, 'expected exactly one receipt '+id+', got '+got.length);
  const e=got[0]; assert(e.id==='truce-offer-receipt-'+cause+'-'+id, 'wrong event ID');
  assert(e.title.includes('Owner '+from) && e.title.includes('Owner '+to), 'receipt parties missing');
  assert(e.subtitle.includes(cause==='expiry'?'Wygasniecie':'Odmowa') && e.subtitle.includes('turze '+atTurn) && e.subtitle.includes('wojna'), 'cause/turn/war status missing: '+JSON.stringify(e));
  assert(!/gold|currency|payer|terms|third party/i.test(JSON.stringify(e)), 'receipt leaks unrelated data');
}
// Two independent expiry offers establish the exact boundary: expiry is offerTurn+1.
seedOffer('offer-A',7,1,17); seedOffer('offer-B',8,1,40);
const ports=truceEndPorts();
turn=17; tickTrucePairAndRecordOfferExpiry(ports,7,1); assert(receipt('offer-A').length===0,'offer A expired on offer turn');
turn=18; tickTrucePairAndRecordOfferExpiry(ports,7,1); validateReceipt('offer-A','expiry',7,1,18);
assert(getDiploRelation(7,1).status==='wojna','offer A did not return to war');
assert(!pendingDiplomacyInbox.some(p=>p.id==='offer-A'),'offer A exact inbox ID not removed');
turn=19; tickTrucePairAndRecordOfferExpiry(ports,7,1); assert(receipt('offer-A').length===1,'offer A duplicate receipt');
turn=40; tickTrucePairAndRecordOfferExpiry(ports,8,1); assert(receipt('offer-B').length===0,'offer B expired on offer turn');
turn=41; tickTrucePairAndRecordOfferExpiry(ports,8,1); validateReceipt('offer-B','expiry',8,1,41);
assert(getDiploRelation(8,1).status==='wojna','offer B did not return to war');
assert(!pendingDiplomacyInbox.some(p=>p.id==='offer-B'),'offer B exact inbox ID not removed');
turn=42; tickTrucePairAndRecordOfferExpiry(ports,8,1); assert(receipt('offer-B').length===1,'offer B duplicate receipt');
// Exercise the real refusal transition core and receipt writer on a separate offer.
seedOffer('offer-R',9,1,60); turn=60; const refusalOffer={inboxId:'offer-R',fromOwnerId:9,toOwnerId:1,turn:60}; runActualRefusalBranch({id:'offer-R',cmdType:'zaproponuj_pokoj',ownerId:9},refusalOffer,true);
validateReceipt('offer-R','refusal',9,1,60); assert(getDiploRelation(9,1).status==='wojna','refusal did not return to war');
assert(!pendingDiplomacyInbox.some(p=>p.id==='offer-R'),'refusal exact inbox ID not removed');
runActualRefusalBranch({id:'offer-R',cmdType:'zaproponuj_pokoj',ownerId:9},refusalOffer,true); assert(receipt('offer-R').length===1,'refusal duplicate receipt');
assert(warEventLog.some(e=>e.id==='truce-offer-receipt-expiry-offer-A'),'receipt was not retained in event journal');
console.log(JSON.stringify({ok:true, scenarios:['expiry offer-A at 18 after 17','expiry offer-B at 41 after 40','refusal offer-R at 60','exact removal','war transition','receipt dedupe','journal retention'], sourcePins:{"main":{"bytes":3120181,"sha256":"bfe79cbb55c7bb3d0ca7f2708be0b5c743c6f38fe842fc4038b8fe120dcb7998"},"lock":{"bytes":18510,"sha256":"d200e2dee64f41cf9aa99086b08c299cc9d2fb4b0513eea31e68e744813ab04d"},"pn":{"bytes":23638,"sha256":"1bdb06d8fe2028fedc23c0ab0f70a9c807d020b3605d24fa8baaa14923a52b5c"},"diplo":{"bytes":95230,"sha256":"b3ec94769d471e7b26b67b87cb3bc3042a8d6615ff55df79c500ea87520f01ee"},"cred":{"bytes":28268,"sha256":"f336f2138e7a4a5c1d9dd71b56743875a07468b565e3c322440f73e075591c0e"}}, extractedFunctionPins:[{"i":0,"bytes":99,"sha256":"8b56c2d09d4b1f12d6538acbd3e223831f554be5fb2154d9382fc396f7079440"},{"i":1,"bytes":113,"sha256":"581c3941f291544d66ff1ef3e8a0a1a3e66aa4645b2c02040c61289048407208"},{"i":2,"bytes":171,"sha256":"0e810572a18f14d8511d9f7b8d9b74af1f6c99bdb6763eb3118314882a02a55e"},{"i":3,"bytes":6478,"sha256":"cedefad8ede2386ce6155d95d1c0a78cd256cfc34318d1784b561bce1b3e1d2d"},{"i":4,"bytes":225,"sha256":"40c54984aba2122e818ae9e50b51b6e654d2c5202b0521155074b0c602df01ee"},{"i":5,"bytes":146,"sha256":"cd18f9c04c4f6d1812b228366e6e02ac9d074440ea3dd5fb39e2e2fbcfb407a1"},{"i":6,"bytes":354,"sha256":"927644ae2e0b76b8b0e647568a9e43eaf68358a1b8cffd84024ff6b1696eb518"},{"i":7,"bytes":194,"sha256":"f68432ca651a5b72266421edb5710f1d9f29b740afc2e49077ee9175ebe7c575"},{"i":8,"bytes":2486,"sha256":"c57f6acb4b6ae57ab019155ca8bbb38d7ef18d664ac7a46e5833f170ea4919de"},{"i":9,"bytes":1174,"sha256":"ca4976b8f139ffdd647ef8bfe78baedb8f79dc2536101ec57ed537b1ebcc65d5"},{"i":10,"bytes":257,"sha256":"d18894a4948cda8b343603beff6020611e3aab0616562dbdf7c072eb970b653c"},{"i":11,"bytes":137,"sha256":"ae8d3df61c1cc710861d23c142d22c7df9f624cf1747e32c112ed7ac01248bc0"},{"i":12,"bytes":5708,"sha256":"fde0efeaffc61a5753584dea2bb61cc9cf692e7e8bd1519b12e1e546c66e37ab"},{"i":13,"bytes":672,"sha256":"88b65e1e860afd5f44886437c9b58aea05b2062004f864fd6c593befdc7861d3"},{"i":14,"bytes":106,"sha256":"a91e2ca99fcf4b22c26dd0be474449f588f45dc78791e5e56a04eedb78ed150c"},{"i":15,"bytes":4059,"sha256":"a06b5c4bca00e86e7c23fd73725b0c7f9abde25a77dcb25ead4f6221a3c126a8"},{"i":16,"bytes":895,"sha256":"69cfeb5e59a57b817ec2036849a4151a98b25ebdc9bc8038a40f39c65e4ab13b"},{"i":17,"bytes":646,"sha256":"41b4572db6f4c9807fe4de07e53743169efaf5cc0d152b1107ad870f10634307"}], refusalBranchPin:{bytes:282,sha256:'1c0a3adcdbeb8298bdf19c9491ef8e75dd5ec03716d35f879abc1617d87bf138'}},null,2));
