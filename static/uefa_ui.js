/**
 * UEFA Avrupa Kupaları (UCL, UEL, UECL — 36 Takımlı İsviçre Modeli + Eleme Turları)
 * ve Ziraat Türkiye Kupası İstemci Motoru & Arayüzü
 */

const UEFA_PRIZES = {
  UCL:  { leagueEntry: 18.6, win: 2.1, draw: 0.7, koPlayoff: 1.0, r16: 11.0, qf: 12.5, sf: 15.0, finalWin: 25.0, finalLose: 15.0 },
  UEL:  { leagueEntry: 4.3,  win: 0.6, draw: 0.2, koPlayoff: 0.5, r16: 1.8,  qf: 2.5,  sf: 4.2,  finalWin: 13.0, finalLose: 7.0 },
  UECL: { leagueEntry: 3.2,  win: 0.4, draw: 0.15,koPlayoff: 0.3, r16: 1.0,  qf: 1.4,  sf: 2.5,  finalWin: 7.0,  finalLose: 4.0 },
};

// Süper Lig haftalarına göre UEFA maç günleri takvimi
const UEFA_CALENDAR = [
  { week: 2,  stage: "po_leg1",   label: "Play-Off Eleme • 1. Maç" },
  { week: 3,  stage: "po_leg2",   label: "Play-Off Eleme • Rövanş" },
  { week: 5,  stage: "md_1",      md: 1, label: "Lig Aşaması • 1. Hafta" },
  { week: 7,  stage: "md_2",      md: 2, label: "Lig Aşaması • 2. Hafta" },
  { week: 9,  stage: "md_3",      md: 3, label: "Lig Aşaması • 3. Hafta" },
  { week: 12, stage: "md_4",      md: 4, label: "Lig Aşaması • 4. Hafta" },
  { week: 15, stage: "md_5",      md: 5, label: "Lig Aşaması • 5. Hafta" },
  { week: 17, stage: "md_6",      md: 6, label: "Lig Aşaması • 6. Hafta" },
  { week: 19, stage: "md_7",      md: 7, label: "Lig Aşaması • 7. Hafta" },
  { week: 21, stage: "md_8",      md: 8, label: "Lig Aşaması • 8. Hafta" },
  { week: 23, stage: "kopo_leg1", round: "koPlayoff", leg: 1, label: "Son 16 Play-Off • 1. Maç" },
  { week: 24, stage: "kopo_leg2", round: "koPlayoff", leg: 2, label: "Son 16 Play-Off • Rövanş" },
  { week: 26, stage: "r16_leg1",  round: "r16",       leg: 1, label: "Son 16 Turu • 1. Maç" },
  { week: 27, stage: "r16_leg2",  round: "r16",       leg: 2, label: "Son 16 Turu • Rövanş" },
  { week: 29, stage: "qf_leg1",   round: "qf",        leg: 1, label: "Çeyrek Final • 1. Maç" },
  { week: 30, stage: "qf_leg2",   round: "qf",        leg: 2, label: "Çeyrek Final • Rövanş" },
  { week: 31, stage: "sf_leg1",   round: "sf",        leg: 1, label: "Yarı Final • 1. Maç" },
  { week: 32, stage: "sf_leg2",   round: "sf",        leg: 2, label: "Yarı Final • Rövanş" },
  { week: 35, stage: "final",     round: "final",     leg: 1, label: "🏆 UEFA BÜYÜK FİNALİ" },
];

const ZTK_CALENDAR = [
  { week: 11, round: "r16",   label: "Ziraat Türkiye Kupası • Son 16" },
  { week: 18, round: "qf",    label: "Ziraat Türkiye Kupası • Çeyrek Final" },
  { week: 25, round: "sf",    label: "Ziraat Türkiye Kupası • Yarı Final" },
  { week: 33, round: "final", label: "🏆 Ziraat Türkiye Kupası • FİNAL" },
];

const UEFAManager = {
  activeCupTab: "UCL",

  bindTabs() {
    document.querySelectorAll(".uefa-subtab").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".uefa-subtab").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.activeCupTab = btn.dataset.ucup;
        this.renderCupView();
      });
    });
  },

  defaultSeason1Qualifiers() {
    return {
      ucl_direct: ["GS"],
      ucl_playoff: ["FB"],
      uel_direct: ["BJK"],
      uel_playoff: ["TS"],
      uecl_playoff: ["IBFK"],
    };
  },

  computeNextSeasonQualifiers(sortedTable, ztkWinner) {
    // Süper Lig sıralamasına ve Türkiye Kupası şampiyonuna göre yeni sezon UEFA biletleri:
    // 1. -> UCL Doğrudan Lig Aşaması
    // 2. -> UCL Play-Off
    // 3. -> UEL Doğrudan Lig Aşaması
    // ZTK Şampiyonu (ilk 3 dışındaysa) -> UEL Play-Off; ilk 3 içindeyse 4. -> UEL Play-Off
    // Sıradaki en yüksek takım (4. veya 5.) -> UECL Play-Off
    const codes = sortedTable.map((r) => r.club);
    const ucl_direct = [codes[0]];
    const ucl_playoff = [codes[1]];
    const uel_direct = [codes[2]];
    const top3 = new Set([codes[0], codes[1], codes[2]]);

    let uel_po_club = null;
    let uecl_po_club = null;
    if (ztkWinner && !top3.has(ztkWinner)) {
      uel_po_club = ztkWinner;
      uecl_po_club = codes.find((c) => !top3.has(c) && c !== ztkWinner);
    } else {
      uel_po_club = codes[3];
      uecl_po_club = codes[4];
    }

    return {
      ucl_direct,
      ucl_playoff,
      uel_direct,
      uel_playoff: uel_po_club ? [uel_po_club] : [],
      uecl_playoff: uecl_po_club ? [uecl_po_club] : [],
    };
  },

  initTurkishCup(turClubCodes) {
    const pool = [...turClubCodes].sort(() => Math.random() - 0.5).slice(0, 16);
    const makeSingleTies = (teams) => {
      const ties = [];
      for (let i = 0; i < teams.length - 1; i += 2) {
        ties.push({ home: teams[i], away: teams[i + 1], score: null, winner: null });
      }
      return ties;
    };
    return {
      completedStages: [],
      rounds: {
        r16: makeSingleTies(pool),
        qf: [],
        sf: [],
        final: [],
      },
      winner: null,
    };
  },

  async initSeason(careerData, qualifiers = null) {
    const turQuals = qualifiers || this.defaultSeason1Qualifiers();
    const res = await fetch("/api/uefa/init-season", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ turQualifiers: turQuals }),
    });
    const payload = await res.json();

    const cupsState = {};
    ["UCL", "UEL", "UECL"].forEach((cid) => {
      const c = payload.cups[cid];
      cupsState[cid] = {
        id: cid,
        name: c.name,
        matchdays: c.matchdays,
        directTeams: c.directTeams,
        playoffTies: c.playoffTies,
        leagueTeams: [],
        swissRounds: [], // [ [ [home, away, hs, as], ... ], ... ]
        table: {},       // code -> { club, p, w, d, l, gf, ga, pts }
        seededTop8: [],
        knockouts: {
          koPlayoff: [],
          r16: [],
          qf: [],
          sf: [],
          final: [],
        },
        winner: null,
      };
    });

    careerData.uefa = {
      qualifiers: turQuals,
      clubs: payload.clubs,
      completedStages: [],
      cups: cupsState,
    };

    const turCodes = Object.keys(careerData.table || {});
    careerData.ztk = this.initTurkishCup(turCodes);

    // Kullanıcının takımı hangi kupada başlıyor, sekmesini ona göre seç
    const myClub = careerData.club;
    const myCup = this.findClubActiveCup(careerData, myClub);
    if (myCup) this.activeCupTab = myCup;
  },

  clubName(careerData, code) {
    return (
      careerData.uefa?.clubs?.[code]?.name ||
      state.meta.clubs?.[code]?.name ||
      code
    );
  },

  clubOvr(careerData, code) {
    if (careerData.rosters && careerData.rosters[code]) {
      return CareerMode.clubTeamMetrics(code).ovr;
    }
    return careerData.uefa?.clubs?.[code]?.ovr || 76;
  },

  findClubActiveCup(careerData, clubCode) {
    if (!careerData.uefa) return null;
    for (const cid of ["UCL", "UEL", "UECL"]) {
      const cup = careerData.uefa.cups[cid];
      if (cup.winner) continue;
      // Check active knockouts, swiss, or playoff
      if (cup.directTeams.includes(clubCode) && cup.leagueTeams.length === 0) return cid;
      if (cup.playoffTies.some((t) => !t.winner && (t.home === clubCode || t.away === clubCode))) return cid;
      if (cup.leagueTeams.includes(clubCode)) return cid;
    }
    return null;
  },

  simScore(ovrA, ovrB, homeAdv = 1.6) {
    const diff = ovrA + homeAdv - ovrB;
    const lH = Math.max(0.35, 1.38 + diff * 0.085);
    const lA = Math.max(0.35, 1.12 - diff * 0.075);
    let hs = 0, as_ = 0;
    for (let i = 0; i < 6; i++) {
      if (Math.random() < lH / 6) hs++;
      if (Math.random() < lA / 6) as_++;
    }
    return [hs, as_];
  },

  resolveTwoLegWinner(tie, careerData) {
    const [h1, a1] = tie.leg1; // home vs away
    const [h2, a2] = tie.leg2; // away (ev sahibi) vs home (deplasman)
    const teamA = tie.home;
    const teamB = tie.away;
    const aggA = h1 + a2;
    const aggB = a1 + h2;
    if (aggA > aggB) {
      tie.winner = teamA; tie.loser = teamB;
    } else if (aggB > aggA) {
      tie.winner = teamB; tie.loser = teamA;
    } else {
      // Penaltılar (OVR hafif ağırlıklı)
      const pA = 0.5 + (this.clubOvr(careerData, teamA) - this.clubOvr(careerData, teamB)) * 0.015;
      const aWins = Math.random() < Math.max(0.3, Math.min(0.7, pA));
      tie.winner = aWins ? teamA : teamB;
      tie.loser = aWins ? teamB : teamA;
      tie.penalties = true;
    }
  },

  // Bu haftada oynanması gereken ZTK veya UEFA etabı var mı?
  getPendingCupEvent(careerData) {
    const week = careerData.week;

    // 1. Ziraat Türkiye Kupası kontrolü
    if (careerData.ztk) {
      const zEvent = ZTK_CALENDAR.find((e) => e.week === week && !careerData.ztk.completedStages.includes(e.round));
      if (zEvent) {
        const ties = careerData.ztk.rounds[zEvent.round] || [];
        const myTie = ties.find((t) => !t.winner && (t.home === careerData.club || t.away === careerData.club));
        return { kind: "ZTK", cal: zEvent, myTie };
      }
    }

    // 2. UEFA kontrolü
    if (careerData.uefa) {
      const uEvent = UEFA_CALENDAR.find((e) => e.week === week && !careerData.uefa.completedStages.includes(e.stage));
      if (uEvent) {
        const myMatch = this.findMyMatchInStage(careerData, uEvent);
        return { kind: "UEFA", cal: uEvent, myMatch };
      }
    }
    return null;
  },

  findMyMatchInStage(careerData, uEvent) {
    const my = careerData.club;
    for (const cid of ["UCL", "UEL", "UECL"]) {
      const cup = careerData.uefa.cups[cid];
      if (uEvent.stage === "po_leg1" || uEvent.stage === "po_leg2") {
        const leg = uEvent.stage === "po_leg1" ? 1 : 2;
        const tie = cup.playoffTies.find((t) => t.home === my || t.away === my);
        if (tie) {
          const home = leg === 1 ? tie.home : tie.away;
          const away = leg === 1 ? tie.away : tie.home;
          return { cupId: cid, cupName: cup.name, stage: uEvent.stage, label: uEvent.label, home, away, tieId: tie.id, leg };
        }
      } else if (uEvent.stage.startsWith("md_")) {
        const md = uEvent.md;
        if (md > cup.matchdays) continue;
        const roundArr = cup.swissRounds[md - 1] || [];
        const m = roundArr.find((row) => row[0] === my || row[1] === my);
        if (m && m[2] === null) {
          return { cupId: cid, cupName: cup.name, stage: uEvent.stage, label: uEvent.label, home: m[0], away: m[1], md };
        }
      } else if (uEvent.round) {
        const ties = cup.knockouts[uEvent.round] || [];
        const tie = ties.find((t) => t.home === my || t.away === my);
        if (tie && !tie.winner) {
          const isSingle = uEvent.round === "final";
          const home = isSingle || uEvent.leg === 1 ? tie.home : tie.away;
          const away = isSingle || uEvent.leg === 1 ? tie.away : tie.home;
          return { cupId: cid, cupName: cup.name, stage: uEvent.stage, label: uEvent.label, home, away, round: uEvent.round, leg: uEvent.leg };
        }
      }
    }
    return null;
  },

  // Kullanıcının kupa maçı yoksa arka planda sessizce o haftanın tüm AI kupa maçlarını ilerletir
  async autoAdvanceBackgroundCups(careerData) {
    let guard = 0;
    while (guard < 4) {
      guard++;
      const ev = this.getPendingCupEvent(careerData);
      if (!ev) break;
      if (ev.kind === "ZTK" && ev.myTie) break;
      if (ev.kind === "UEFA" && ev.myMatch) break;
      if (ev.kind === "ZTK") this.completeZTKStage(careerData, ev.cal, null);
      else await this.completeUEFAStage(careerData, ev.cal, null);
    }
  },

  completeZTKStage(careerData, zCal, myResult) {
    const ztk = careerData.ztk;
    const ties = ztk.rounds[zCal.round] || [];
    const winners = [];

    ties.forEach((t) => {
      let hs, as_;
      if (myResult && (t.home === careerData.club || t.away === careerData.club)) {
        hs = myResult.hs; as_ = myResult.as_;
      } else {
        [hs, as_] = this.simScore(this.clubOvr(careerData, t.home), this.clubOvr(careerData, t.away), 1.2);
      }
      t.score = [hs, as_];
      if (hs > as_) t.winner = t.home;
      else if (as_ > hs) t.winner = t.away;
      else {
        t.winner = Math.random() < 0.5 ? t.home : t.away;
        t.penalties = true;
      }
      winners.push(t.winner);

      if (t.home === careerData.club || t.away === careerData.club) {
        const won = t.winner === careerData.club;
        const prize = won ? (zCal.round === "final" ? 6.0 : 1.2) : 0.3;
        careerData.budget = Number((careerData.budget + prize).toFixed(1));
        careerData.news.unshift(
          `🇹🇷 ${zCal.label}: ${this.clubName(careerData, t.home)} ${hs}-${as_} ${this.clubName(careerData, t.away)} (${won ? "Tur Atladın! +€" + prize + "M" : "Kupaya Veda"})`
        );
      }
    });

    ztk.completedStages.push(zCal.round);

    const nextMap = { r16: "qf", qf: "sf", sf: "final" };
    const nextRound = nextMap[zCal.round];
    if (nextRound) {
      const shuffled = [...winners].sort(() => Math.random() - 0.5);
      const nextTies = [];
      for (let i = 0; i < shuffled.length - 1; i += 2) {
        nextTies.push({ home: shuffled[i], away: shuffled[i + 1], score: null, winner: null });
      }
      ztk.rounds[nextRound] = nextTies;
    } else if (zCal.round === "final" && winners[0]) {
      ztk.winner = winners[0];
      careerData.news.unshift(`🏆 ZİRAAT TÜRKİYE KUPASI ŞAMPİYONU: ${this.clubName(careerData, ztk.winner)}!`);
    }
  },

  async buildAllSwissSchedules(careerData) {
    const cups = careerData.uefa.cups;
    const uclWinners = cups.UCL.playoffTies.map((t) => t.winner).filter(Boolean);
    const uclLosers  = cups.UCL.playoffTies.map((t) => t.loser).filter(Boolean);
    const uelWinners = cups.UEL.playoffTies.map((t) => t.winner).filter(Boolean);
    const uelLosers  = cups.UEL.playoffTies.map((t) => t.loser).filter(Boolean);
    const ueclWinners = cups.UECL.playoffTies.map((t) => t.winner).filter(Boolean);

    cups.UCL.leagueTeams = [...new Set([...cups.UCL.directTeams, ...uclWinners])].slice(0, 36);
    cups.UEL.leagueTeams = [...new Set([...cups.UEL.directTeams, ...uclLosers, ...uelWinners])].slice(0, 36);
    cups.UECL.leagueTeams = [...new Set([...cups.UECL.directTeams, ...uelLosers, ...ueclWinners])].slice(0, 36);

    for (const cid of ["UCL", "UEL", "UECL"]) {
      const cup = cups[cid];
      cup.table = {};
      cup.leagueTeams.forEach((code) => {
        cup.table[code] = { club: code, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
      });

      const res = await fetch("/api/uefa/swiss-schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamCodes: cup.leagueTeams, matchdays: cup.matchdays }),
      });
      const data = await res.json();
      cup.swissRounds = data.rounds.map((pairs) => pairs.map(([h, a]) => [h, a, null, null]));

      // Kullanıcının takımı Lig Aşaması'na katılmaya hak kazandıysa ayakbastı ödülü ver!
      if (cup.leagueTeams.includes(careerData.club)) {
        const bonus = UEFA_PRIZES[cid].leagueEntry;
        careerData.budget = Number((careerData.budget + bonus).toFixed(1));
        careerData.news.unshift(`🌍 ${cup.name} 36 takımlı Lig Aşaması'na katıldın! (+€${bonus.toFixed(1)}M UEFA katılım geliri)`);
        this.activeCupTab = cid;
      }
    }
  },

  sortedSwissTable(cup) {
    return Object.values(cup.table).sort((a, b) => {
      if (b.pts !== a.pts) return b.pts - a.pts;
      const avB = b.gf - b.ga;
      const avA = a.gf - a.ga;
      if (avB !== avA) return avB - avA;
      return b.gf - a.gf;
    });
  },

  seedKnockoutPlayoffs(cup, careerData) {
    const sorted = this.sortedSwissTable(cup).map((r) => r.club);
    cup.seededTop8 = sorted.slice(0, 8);
    const seeded9_16 = sorted.slice(8, 16);
    const unseeded17_24 = sorted.slice(16, 24).reverse();

    cup.knockouts.koPlayoff = seeded9_16.map((sClub, idx) => ({
      id: `kopo_${idx + 1}`,
      // İlk maç seri başı olmayan (17-24) evinde, rövanş seri başı (9-16) evinde
      home: unseeded17_24[idx] || sClub,
      away: sClub,
      leg1: null,
      leg2: null,
      winner: null,
      loser: null,
    }));

    const myRank = sorted.indexOf(careerData.club) + 1;
    if (myRank >= 1 && myRank <= 8) {
      const bonus = UEFA_PRIZES[cup.id].r16;
      careerData.budget = Number((careerData.budget + bonus).toFixed(1));
      careerData.news.unshift(`🌟 ${cup.name} Lig Aşaması'nı ${myRank}. bitirerek doğrudan SON 16'ya yükseldin! (+€${bonus.toFixed(1)}M)`);
    } else if (myRank >= 9 && myRank <= 24) {
      const bonus = UEFA_PRIZES[cup.id].koPlayoff;
      careerData.budget = Number((careerData.budget + bonus).toFixed(1));
      careerData.news.unshift(`⚔️ ${cup.name} Lig Aşaması'nı ${myRank}. bitirdin ve Son 16 Play-Off turuna kaldın! (+€${bonus.toFixed(1)}M)`);
    } else if (myRank >= 25) {
      careerData.news.unshift(`😔 ${cup.name} Lig Aşaması'nı ${myRank}. sırada tamamlayarak Avrupa'ya veda ettin.`);
    }
  },

  buildNextKnockoutRound(cup, finishedRound, careerData) {
    const winners = cup.knockouts[finishedRound].map((t) => t.winner).filter(Boolean);
    let nextKey = null;
    let pool = [];

    if (finishedRound === "koPlayoff") {
      nextKey = "r16";
      // 8 Play-off kazananı vs İlk 8 seri başı
      const top8 = [...cup.seededTop8];
      const poWins = [...winners].sort(() => Math.random() - 0.5);
      cup.knockouts.r16 = top8.map((seedClub, idx) => ({
        id: `r16_${idx + 1}`,
        home: poWins[idx] || seedClub,
        away: seedClub,
        leg1: null,
        leg2: null,
        winner: null,
        loser: null,
      }));
      return;
    } else if (finishedRound === "r16") {
      nextKey = "qf";
      pool = [...winners].sort(() => Math.random() - 0.5);
    } else if (finishedRound === "qf") {
      nextKey = "sf";
      pool = [...winners].sort(() => Math.random() - 0.5);
    } else if (finishedRound === "sf") {
      nextKey = "final";
      pool = [...winners];
    }

    if (nextKey) {
      const ties = [];
      for (let i = 0; i < pool.length - 1; i += 2) {
        ties.push({
          id: `${nextKey}_${i / 2 + 1}`,
          home: pool[i],
          away: pool[i + 1],
          leg1: null,
          leg2: null,
          winner: null,
          loser: null,
        });
      }
      cup.knockouts[nextKey] = ties;
    }
  },

  async completeUEFAStage(careerData, uCal, myResult) {
    const cups = careerData.uefa.cups;

    if (uCal.stage === "po_leg1" || uCal.stage === "po_leg2") {
      const leg = uCal.stage === "po_leg1" ? 1 : 2;
      for (const cid of ["UCL", "UEL", "UECL"]) {
        const cup = cups[cid];
        cup.playoffTies.forEach((tie) => {
          const h = leg === 1 ? tie.home : tie.away;
          const a = leg === 1 ? tie.away : tie.home;
          let hs, as_;
          if (myResult && myResult.cupId === cid && (tie.home === careerData.club || tie.away === careerData.club)) {
            hs = myResult.hs; as_ = myResult.as_;
          } else {
            [hs, as_] = this.simScore(this.clubOvr(careerData, h), this.clubOvr(careerData, a));
          }
          if (leg === 1) tie.leg1 = [hs, as_];
          else {
            tie.leg2 = [hs, as_];
            this.resolveTwoLegWinner(tie, careerData);
            if (tie.home === careerData.club || tie.away === careerData.club) {
              const won = tie.winner === careerData.club;
              careerData.news.unshift(
                won
                  ? `🎉 ${cup.name} Play-Off turunu geçtin ve 36 takımlı Lig Aşaması'na yükseldin!`
                  : cid === "UECL"
                  ? `😔 ${cup.name} Play-Off turunda elenerek Avrupa'ya veda ettin.`
                  : `🔄 ${cup.name} Play-Off turunda elendin; yoluna alt kupanın 36 takımlı Lig Aşaması'nda devam edeceksin!`
              );
            }
          }
        });
      }
      careerData.uefa.completedStages.push(uCal.stage);
      if (uCal.stage === "po_leg2") {
        await this.buildAllSwissSchedules(careerData);
      }
      return;
    }

    if (uCal.stage.startsWith("md_")) {
      const md = uCal.md;
      for (const cid of ["UCL", "UEL", "UECL"]) {
        const cup = cups[cid];
        if (md > cup.matchdays) continue;
        const matches = cup.swissRounds[md - 1] || [];
        matches.forEach((row) => {
          const [h, a] = row;
          let hs, as_;
          if (myResult && myResult.cupId === cid && (h === careerData.club || a === careerData.club)) {
            hs = myResult.hs; as_ = myResult.as_;
          } else {
            [hs, as_] = this.simScore(this.clubOvr(careerData, h), this.clubOvr(careerData, a));
          }
          row[2] = hs; row[3] = as_;

          const th = cup.table[h];
          const ta = cup.table[a];
          if (th && ta) {
            th.p++; ta.p++;
            th.gf += hs; th.ga += as_;
            ta.gf += as_; ta.ga += hs;
            if (hs > as_) { th.w++; th.pts += 3; ta.l++; }
            else if (as_ > hs) { ta.w++; ta.pts += 3; th.l++; }
            else { th.d++; ta.d++; th.pts++; ta.pts++; }
          }

          if (h === careerData.club || a === careerData.club) {
            const myScore = h === careerData.club ? hs : as_;
            const oppScore = h === careerData.club ? as_ : hs;
            let prize = 0;
            if (myScore > oppScore) prize = UEFA_PRIZES[cid].win;
            else if (myScore === oppScore) prize = UEFA_PRIZES[cid].draw;
            if (prize > 0) careerData.budget = Number((careerData.budget + prize).toFixed(1));
            careerData.news.unshift(
              `🌍 ${cup.name} Hafta ${md}: ${this.clubName(careerData, h)} ${hs}-${as_} ${this.clubName(careerData, a)}${prize ? ` (+€${prize.toFixed(2)}M)` : ""}`
            );
          }
        });

        // O kupanın son Lig Aşaması haftası bittiyse (UECL 6. hafta, UCL/UEL 8. hafta) eleme eşleşmelerini kur!
        if (md === cup.matchdays) {
          this.seedKnockoutPlayoffs(cup, careerData);
        }
      }
      careerData.uefa.completedStages.push(uCal.stage);
      return;
    }

    // Knockout rounds (koPlayoff, r16, qf, sf, final)
    const roundKey = uCal.round;
    const leg = uCal.leg;
    for (const cid of ["UCL", "UEL", "UECL"]) {
      const cup = cups[cid];
      const ties = cup.knockouts[roundKey] || [];
      ties.forEach((tie) => {
        const isFinal = roundKey === "final";
        const h = isFinal || leg === 1 ? tie.home : tie.away;
        const a = isFinal || leg === 1 ? tie.away : tie.home;
        let hs, as_;
        if (myResult && myResult.cupId === cid && (tie.home === careerData.club || tie.away === careerData.club)) {
          hs = myResult.hs; as_ = myResult.as_;
        } else {
          [hs, as_] = this.simScore(this.clubOvr(careerData, h), this.clubOvr(careerData, a), isFinal ? 0.0 : 1.5);
        }

        if (isFinal) {
          tie.leg1 = [hs, as_];
          if (hs > as_) { tie.winner = tie.home; tie.loser = tie.away; }
          else if (as_ > hs) { tie.winner = tie.away; tie.loser = tie.home; }
          else {
            const hWins = Math.random() < 0.5;
            tie.winner = hWins ? tie.home : tie.away;
            tie.loser = hWins ? tie.away : tie.home;
            tie.penalties = true;
          }
          cup.winner = tie.winner;
          careerData.news.unshift(`🏆 ${cup.name.toUpperCase()} ŞAMPİYONU: ${this.clubName(careerData, cup.winner)}!`);
          if (tie.winner === careerData.club) {
            const p = UEFA_PRIZES[cid].finalWin;
            careerData.budget = Number((careerData.budget + p).toFixed(1));
            careerData.news.unshift(`🌟 TARİH YAZDIN! ${cup.name} KUPASINI KAZANDIN! (+€${p.toFixed(1)}M Şampiyonluk Ödülü)`);
          } else if (tie.loser === careerData.club) {
            const p = UEFA_PRIZES[cid].finalLose;
            careerData.budget = Number((careerData.budget + p).toFixed(1));
          }
        } else if (leg === 1) {
          tie.leg1 = [hs, as_];
        } else {
          tie.leg2 = [hs, as_];
          this.resolveTwoLegWinner(tie, careerData);
          if (tie.winner === careerData.club) {
            const nextPrizeMap = { koPlayoff: "r16", r16: "qf", qf: "sf", sf: "finalLose" };
            const pk = nextPrizeMap[roundKey];
            const bonus = pk ? (UEFA_PRIZES[cid][pk] || 2.0) : 2.0;
            careerData.budget = Number((careerData.budget + bonus).toFixed(1));
            careerData.news.unshift(`🔥 ${cup.name}: ${uCal.label} turunu geçtin! (+€${bonus.toFixed(1)}M tur ödülü)`);
          } else if (tie.loser === careerData.club) {
            careerData.news.unshift(`😔 ${cup.name}: ${uCal.label} sonunda elendin.`);
          }
        }
      });

      if (! roundKey.includes("final") && leg === 2) {
        this.buildNextKnockoutRound(cup, roundKey, careerData);
      }
    }
    careerData.uefa.completedStages.push(uCal.stage);
  },

  renderCupView() {
    const d = CareerMode.data;
    const container = document.getElementById("cr-uefa-content");
    if (!d || !container) return;

    if (this.activeCupTab === "ZTK") {
      this.renderZTK(d, container);
      return;
    }

    const cup = d.uefa?.cups?.[this.activeCupTab];
    if (!cup) {
      container.innerHTML = `<p class="muted">Avrupa kupası verisi yükleniyor...</p>`;
      return;
    }

    let html = "";
    if (cup.winner) {
      html += `<div class="motm-box" style="margin-bottom:14px;font-size:1.05rem;">🏆 <strong>${cup.name} Şampiyonu:</strong> ${escapeHtml(this.clubName(d, cup.winner))}</div>`;
    }

    // 1. Knockout Turları (varsa)
    const koLabels = [
      ["final", "🏆 Büyük Final"],
      ["sf", "⚔️ Yarı Final"],
      ["qf", "🔥 Çeyrek Final"],
      ["r16", "🌟 Son 16 Turu"],
      ["koPlayoff", "🎯 Son 16 Play-Off (9–24)"],
    ];
    let koHtml = "";
    koLabels.forEach(([rk, title]) => {
      const ties = cup.knockouts[rk] || [];
      if (!ties.length) return;
      koHtml += `<h4 style="margin:12px 0 8px;color:var(--gold);">${title}</h4><div class="uefa-ties-grid">`;
      ties.forEach((t) => {
        const isMe = t.home === d.club || t.away === d.club;
        const s1 = t.leg1 ? `${t.leg1[0]}-${t.leg1[1]}` : "vs";
        const s2 = rk !== "final" && t.leg2 ? ` (Röv: ${t.leg2[0]}-${t.leg2[1]})` : "";
        const winTxt = t.winner ? ` • ✅ ${escapeHtml(this.clubName(d, t.winner))}` : "";
        koHtml += `
          <div class="uefa-tie-card ${isMe ? "my-tie" : ""}">
            <span>${escapeHtml(this.clubName(d, t.home))} <strong>${s1}</strong> ${escapeHtml(this.clubName(d, t.away))}${s2}</span>
            <span class="muted" style="font-size:0.78rem;">${winTxt}</span>
          </div>`;
      });
      koHtml += `</div>`;
    });

    if (koHtml) {
      html += `<div style="margin-bottom:18px;">${koHtml}</div>`;
    }

    // 2. 36 Takımlı İsviçre Lig Aşaması Tablosu
    if (cup.leagueTeams && cup.leagueTeams.length) {
      const rows = this.sortedSwissTable(cup);
      html += `
        <h3 style="margin-bottom:8px;">📊 ${cup.name} — 36 Takımlı Lig Aşaması (${cup.matchdays} Hafta)</h3>
        <div class="muted" style="margin-bottom:10px;font-size:0.82rem;">
          🟢 <strong>1–8:</strong> Doğrudan Son 16 &nbsp;|&nbsp; 🟡 <strong>9–24:</strong> Son 16 Play-Off &nbsp;|&nbsp; 🔴 <strong>25–36:</strong> Elendi
        </div>
        <div class="roster-table-wrap">
          <table class="standings-table">
            <thead>
              <tr><th>#</th><th style="text-align:left;">Kulüp</th><th>Ülke</th><th>O</th><th>G</th><th>B</th><th>M</th><th>AV</th><th>P</th></tr>
            </thead>
            <tbody>
              ${rows
                .map((r, i) => {
                  const rank = i + 1;
                  const av = r.gf - r.ga;
                  const isMe = r.club === d.club;
                  const zoneStyle =
                    rank <= 8
                      ? "border-left:3px solid var(--emerald);"
                      : rank <= 24
                      ? "border-left:3px solid var(--gold);"
                      : "border-left:3px solid var(--danger);opacity:0.75;";
                  const country = d.uefa.clubs[r.club]?.country || state.meta.clubs[r.club]?.country || "";
                  return `<tr class="${isMe ? "my-club-row" : ""}" style="${zoneStyle}">
                    <td>${rank}</td>
                    <td style="text-align:left;">${escapeHtml(this.clubName(d, r.club))}</td>
                    <td>${country}</td>
                    <td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td>
                    <td>${av >= 0 ? "+" + av : av}</td>
                    <td><strong>${r.pts}</strong></td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    } else if (cup.playoffTies && cup.playoffTies.length) {
      html += `<h3 style="margin-bottom:8px;">⚔️ ${cup.name} — Eleme Play-Off Eşleşmeleri</h3><div class="uefa-ties-grid">`;
      cup.playoffTies.forEach((t) => {
        const isMe = t.home === d.club || t.away === d.club;
        const s1 = t.leg1 ? `${t.leg1[0]}-${t.leg1[1]}` : "vs";
        const s2 = t.leg2 ? ` (Röv: ${t.leg2[0]}-${t.leg2[1]})` : "";
        html += `<div class="uefa-tie-card ${isMe ? "my-tie" : ""}">${escapeHtml(this.clubName(d, t.home))} <strong>${s1}</strong> ${escapeHtml(this.clubName(d, t.away))}${s2}</div>`;
      });
      html += `</div>`;
    }

    container.innerHTML = html;
  },

  renderZTK(d, container) {
    const ztk = d.ztk;
    if (!ztk) {
      container.innerHTML = `<p class="muted">Türkiye Kupası verisi yok.</p>`;
      return;
    }
    let html = "";
    if (ztk.winner) {
      html += `<div class="motm-box" style="margin-bottom:14px;">🏆 <strong>Ziraat Türkiye Kupası Şampiyonu:</strong> ${escapeHtml(this.clubName(d, ztk.winner))} (UEFA Avrupa Ligi Bileti!)</div>`;
    }
    const labels = [
      ["final", "🏆 Kupa Finali"],
      ["sf", "⚔️ Yarı Final"],
      ["qf", "🔥 Çeyrek Final"],
      ["r16", "🇹🇷 Son 16 Turu"],
    ];
    labels.forEach(([rk, title]) => {
      const ties = ztk.rounds[rk] || [];
      if (!ties.length) return;
      html += `<h4 style="margin:12px 0 8px;color:var(--emerald);">${title}</h4><div class="uefa-ties-grid">`;
      ties.forEach((t) => {
        const isMe = t.home === d.club || t.away === d.club;
        const sc = t.score ? `${t.score[0]}-${t.score[1]}${t.penalties ? " (P)" : ""}` : "vs";
        html += `<div class="uefa-tie-card ${isMe ? "my-tie" : ""}">${escapeHtml(this.clubName(d, t.home))} <strong>${sc}</strong> ${escapeHtml(this.clubName(d, t.away))}</div>`;
      });
      html += `</div>`;
    });
    container.innerHTML = html;
  },
};

window.UEFAManager = UEFAManager;
