/**
 * Süper Lig FC 27 Menajer Kariyer Modu
 * - 18 güncel 2026-27 Süper Lig takımı, 34 haftalık fikstür ve puan durumu
 * - Oyuncu satın alma (Transfer Pazarı), oyuncu satma, gelen transfer teklifleri
 * - 2D Canlı Maç motoruyla tam entegrasyon + otomatik localStorage kaydı
 */
const CAREER_STORAGE_KEY = "sl_fc27_career_v2";

const TRAINING_PROGRAMS = [
  {
    id: "finishing",
    title: "🎯 Bitiricilik & Hücum",
    desc: "Ceza sahası organizasyonları ve şut idmanı.",
    bonusLabel: "Maçta +4 Hücum (ATT)",
    bonus: { att: 4, mid: 0, def: 0, gk: 0, poss: 0 },
  },
  {
    id: "defense",
    title: "🧱 Savunma Blok & Duran Top",
    desc: "Savunma hattı uyumu, adam paylaşımı ve kaleci refleksi.",
    bonusLabel: "Maçta +4 Savunma (DEF) • +2 GK",
    bonus: { att: 0, mid: 0, def: 4, gk: 2, poss: 0 },
  },
  {
    id: "tactical_pass",
    title: "🧠 Tiki-Taka & Pas Provası",
    desc: "Dar alanda üçgen paslaşma ve topa sahip olma çalışması.",
    bonusLabel: "Maçta +4 Orta Saha • +6% Topa Sahip Olma",
    bonus: { att: 1, mid: 4, def: 0, gk: 0, poss: 6 },
  },
  {
    id: "fitness",
    title: "⚡ Kondisyon & Gegenpress",
    desc: "Yüksek tempo pres ve 90 dakika fiziksel dayanıklılık.",
    bonusLabel: "Maçta +2 ATT / +2 MID / +2 DEF",
    bonus: { att: 2, mid: 2, def: 2, gk: 0, poss: 2 },
  },
  {
    id: "youth",
    title: "🌱 Genç Yıldız Gelişimi",
    desc: "24 yaş altı genç bir oyuncuya özel bireysel antrenman.",
    bonusLabel: "Genç oyuncuya kalıcı +1 OVR şansı & +6 Moral",
    bonus: { att: 1, mid: 1, def: 1, gk: 0, poss: 0 },
  },
];

const CareerMode = {
  data: null,
  swapIdx: null,
  neg: null, // active negotiation session

  hasSave() {
    try {
      return !!localStorage.getItem(CAREER_STORAGE_KEY);
    } catch {
      return false;
    }
  },

  save() {
    if (!this.data) return;
    try {
      localStorage.setItem(CAREER_STORAGE_KEY, JSON.stringify(this.data));
    } catch {}
    this.updateHomeButton();
  },

  load() {
    try {
      const raw = localStorage.getItem(CAREER_STORAGE_KEY);
      if (!raw) return false;
      this.data = JSON.parse(raw);
      return true;
    } catch {
      return false;
    }
  },

  updateHomeButton() {
    const btn = document.getElementById("btn-career-continue");
    if (!btn) return;
    if (this.hasSave()) {
      btn.classList.remove("hidden");
      try {
        const saved = JSON.parse(localStorage.getItem(CAREER_STORAGE_KEY));
        btn.textContent = `▶️ Devam Et: ${saved.clubName} (Sezon ${saved.season} • Hafta ${saved.week}/34)`;
      } catch {}
    } else {
      btn.classList.add("hidden");
    }
  },

  initUI() {
    this.updateHomeButton();

    document.querySelectorAll(".ctab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".ctab-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".ctab-content").forEach((c) => c.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(`ctab-${btn.dataset.ctab}`).classList.add("active");
        if (btn.dataset.ctab === "market") this.renderMarket();
        if (btn.dataset.ctab === "squad") this.renderSquad();
        if (btn.dataset.ctab === "table") this.renderTable();
        if (btn.dataset.ctab === "training") this.renderTraining();
        if (btn.dataset.ctab === "uefa" && typeof UEFAManager !== "undefined") UEFAManager.renderCupView();
      });
    });

    if (typeof UEFAManager !== "undefined") UEFAManager.bindTabs();

    // Default FM game style selector
    document.querySelectorAll(".cr-style-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!this.data) return;
        this.data.defaultStyle = btn.dataset.style;
        this.save();
        this.renderTraining();
        showToast(`Varsayılan oyun felsefen güncellendi: ${btn.textContent}`);
      });
    });

    // Negotiation Modal bindings
    const closeNeg = () => this.closeNegotiation();
    const negCloseBtn = document.getElementById("btn-close-neg");
    const negBack = document.getElementById("neg-backdrop");
    if (negCloseBtn) negCloseBtn.addEventListener("click", closeNeg);
    if (negBack) negBack.addEventListener("click", closeNeg);

    const negRange = document.getElementById("neg-offer-range");
    if (negRange) {
      negRange.addEventListener("input", (e) => {
        document.getElementById("neg-offer-display").textContent = `€${Number(e.target.value).toFixed(1)}M`;
      });
    }
    const negDealType = document.getElementById("neg-deal-type");
    if (negDealType) {
      negDealType.addEventListener("change", () => this.updateNegotiationMode());
    }
    const negSubmit = document.getElementById("btn-neg-submit");
    if (negSubmit) negSubmit.addEventListener("click", () => this.submitNegotiationOffer());
    const negAccept = document.getElementById("btn-neg-accept-counter");
    if (negAccept) negAccept.addEventListener("click", () => this.acceptCounterOffer());

    ["mk-search", "mk-pos", "mk-league", "mk-max-price"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("input", () => this.renderMarket());
      if (el) el.addEventListener("change", () => this.renderMarket());
    });

    document.getElementById("btn-career-play-2d").addEventListener("click", () => this.playNextMatch2D());
    document.getElementById("btn-career-sim-week").addEventListener("click", () => this.simCurrentWeek());
    document.getElementById("btn-career-new-season").addEventListener("click", () => this.startNextSeason());
    document.getElementById("btn-career-return").addEventListener("click", () => {
      this.renderAll();
      showView("career");
    });

    const formSel = document.getElementById("cr-formation-select");
    if (formSel) {
      formSel.addEventListener("change", (e) => {
        if (!this.data) return;
        this.data.formation = e.target.value;
        this.save();
        this.renderPitchBoard();
      });
    }
  },

  startingBudget(clubCode) {
    if (clubCode === "GS" || clubCode === "FB") return 45.0;
    if (clubCode === "BJK") return 35.0;
    if (clubCode === "TS") return 30.0;
    if (["IBFK", "GOZ", "AMD", "COR", "SAM"].includes(clubCode)) return 18.0;
    return 13.0;
  },

  generateSchedule(clubCodes) {
    // 18 takım için 17 + 17 = 34 haftalık rövanşlı lig fikstürü (circle method)
    const teams = [...clubCodes].sort(() => Math.random() - 0.5);
    const n = teams.length;
    const firstHalf = [];
    const arr = [...teams];

    for (let round = 0; round < n - 1; round++) {
      const pairs = [];
      for (let i = 0; i < n / 2; i++) {
        const h = arr[i];
        const a = arr[n - 1 - i];
        pairs.push(round % 2 === 0 ? [h, a] : [a, h]);
      }
      firstHalf.push(pairs);
      const last = arr.pop();
      arr.splice(1, 0, last);
    }

    const secondHalf = firstHalf.map((pairs) => pairs.map(([h, a]) => [a, h]));
    return [...firstHalf, ...secondHalf];
  },

  async startNewCareer(clubCode) {
    const clubMeta = state.meta.clubs[clubCode];
    const allBase = JSON.parse(JSON.stringify(state.meta.basePlayers));

    // Kulüplerin güncel kadrolarını oluştur (İlk 11 mevkiye göre 1 kez yerleştirilir, sonra sadece sen değiştirirsin)
    const slots433 = state.meta.formations["4-3-3"].slots;
    const arrangeByFormation = (list) => {
      const sorted = [...list].sort((a, b) => b.ovr - a.ovr);
      const chosen = new Array(11).fill(null);
      const used = new Set();
      // 1. tur: tam mevki eşleşmesi
      slots433.forEach((sl, idx) => {
        const m = sorted.find((p) => !used.has(p.id) && (p.pos === sl.pos || (p.alt || []).includes(sl.pos)));
        if (m) { chosen[idx] = m; used.add(m.id); }
      });
      // 2. tur: boş kalan slotlara kalan en yüksek reytingliler
      slots433.forEach((sl, idx) => {
        if (!chosen[idx]) {
          const m = sorted.find((p) => !used.has(p.id));
          if (m) { chosen[idx] = m; used.add(m.id); }
        }
      });
      const bench = sorted.filter((p) => !used.has(p.id));
      return [...chosen.filter(Boolean), ...bench];
    };

    const turClubs = Object.keys(state.meta.clubs).filter((cc) => state.meta.clubs[cc].league === "TUR_1");
    const rosters = {};
    turClubs.forEach((cc) => {
      rosters[cc] = arrangeByFormation(allBase.filter((p) => p.club === cc));
    });

    const table = {};
    turClubs.forEach((cc) => {
      table[cc] = { club: cc, name: state.meta.clubs[cc].name, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
    });

    this.data = {
      club: clubCode,
      clubName: clubMeta.name,
      colors: [clubMeta.primary, clubMeta.secondary],
      budget: this.startingBudget(clubCode),
      formation: "4-3-3",
      defaultStyle: "balanced",
      morale: 80,
      weeklyTraining: null,
      rejectedPlayersThisWeek: [],
      boughtIds: [],
      removedFromClub: {},
      addedToClub: {},
      falloutPlayer: null, // { id, name, club, clubName, ovr, reason } — kadro dışı kalan yıldız (kiralığa açık!)
      season: 1,
      week: 1,
      rosters,
      schedule: this.generateSchedule(turClubs),
      table,
      news: [`💼 ${clubMeta.name} teknik direktörlüğüne hoş geldin! Başlangıç bütçen €${this.startingBudget(clubCode).toFixed(1)}M.`],
      pendingOffer: null,
      uefa: null,
      ztk: null,
    };

    if (typeof UEFAManager !== "undefined") {
      await UEFAManager.initSeason(this.data);
    }

    this.swapIdx = null;
    this.save();
    this.populateMarketLeagues();
    this.renderAll();
    showView("career");
  },

  async continueCareer() {
    if (!this.load()) return showToast("Kayıtlı kariyer bulunamadı.", true);
    if (!this.data.uefa && typeof UEFAManager !== "undefined") {
      await UEFAManager.initSeason(this.data);
      this.save();
    }
    this.swapIdx = null;
    this.populateMarketLeagues();
    this.renderAll();
    showView("career");
  },

  populateMarketLeagues() {
    const sel = document.getElementById("mk-league");
    if (!sel) return;
    sel.innerHTML =
      `<option value="ALL">🌍 Tüm Avrupa Ligleri (${(state.meta.leagues || []).length} Lig)</option>` +
      (state.meta.leagues || [])
        .map((lg) => `<option value="${lg.id}">${lg.name} (${lg.clubCount} Takım)</option>`)
        .join("");
  },

  ensureFitness(p) {
    if (typeof p.stamina !== "number") p.stamina = 100;
    if (typeof p.injuredWeeks !== "number") p.injuredWeeks = 0;
    return p;
  },

  staminaClass(val) {
    if (val >= 75) return "high";
    if (val >= 50) return "mid";
    return "low";
  },

  clubTeamMetrics(clubCode) {
    const roster = (this.data.rosters[clubCode] || []).map((p) => this.ensureFitness(p));
    const startersArr = roster.slice(0, 11);
    const effectiveOvr = (p) => {
      let o = p.ovr;
      if (p.injuredWeeks > 0) o -= 12;
      else if (p.stamina < 50) o -= 4;
      else if (p.stamina < 65) o -= 2;
      return Math.max(55, o);
    };
    const avgOvr = startersArr.length
      ? Math.round(startersArr.reduce((s, p) => s + effectiveOvr(p), 0) / startersArr.length)
      : 72;
    const chem = Math.min(33, startersArr.length * 3);
    const att = avgOvr;
    const mid = avgOvr;
    const def = avgOvr;
    const gk = startersArr.find((p) => p.pos === "GK")?.ovr || avgOvr;
    return { ovr: avgOvr, chem, att, mid, def, gk };
  },

  buildMatchPayload(clubCode) {
    const roster = this.data.rosters[clubCode] || [];
    const fkey = (clubCode === this.data.club && this.data.formation) ? this.data.formation : "4-3-3";
    const slots = (state.meta.formations[fkey] || state.meta.formations["4-3-3"]).slots;
    const starters = {};
    slots.forEach((sl, idx) => {
      if (roster[idx]) starters[sl.id] = roster[idx];
    });
    const subs = {};
    roster.slice(11, 18).forEach((p, idx) => {
      subs[`sub${idx + 1}`] = p;
    });
    return {
      name: state.meta.clubs[clubCode].name,
      formation: fkey,
      starters,
      subs,
      metrics: this.clubTeamMetrics(clubCode),
      trainingBonus: clubCode === this.data.club && this.data.weeklyTraining ? this.data.weeklyTraining.bonus : null,
      defaultStyle: clubCode === this.data.club ? (this.data.defaultStyle || "balanced") : "balanced",
    };
  },

  getMyNextFixture() {
    if (!this.data || this.data.week > 34) return null;
    const pairs = this.data.schedule[this.data.week - 1];
    const match = pairs.find(([h, a]) => h === this.data.club || a === this.data.club);
    if (!match) return null;
    const isHome = match[0] === this.data.club;
    const oppCode = isHome ? match[1] : match[0];
    return { home: match[0], away: match[1], isHome, oppCode };
  },

  getSortedTable() {
    return Object.values(this.data.table).sort((a, b) => {
      if (b.pts !== a.pts) return b.pts - a.pts;
      const avB = b.gf - b.ga;
      const avA = a.gf - a.ga;
      if (avB !== avA) return avB - avA;
      return b.gf - a.gf;
    });
  },

  renderAll() {
    if (!this.data) return;
    const d = this.data;
    const m = this.clubTeamMetrics(d.club);
    const sorted = this.getSortedTable();
    const myRank = sorted.findIndex((r) => r.club === d.club) + 1;

    const crest = document.getElementById("cr-crest");
    crest.textContent = state.meta.clubs[d.club].short;
    crest.style.background = d.colors[0];
    crest.style.color = d.colors[1];

    document.getElementById("cr-club-name").textContent = d.clubName;
    document.getElementById("cr-season-meta").textContent =
      d.week <= 34
        ? `Sezon ${d.season} • Hafta ${d.week} / 34 • ${myRank}. Sıra`
        : `Sezon ${d.season} Tamamlandı! • Lig Sıran: ${myRank}.`;

    document.getElementById("cr-budget").textContent = `€${d.budget.toFixed(1)}M`;
    document.getElementById("cr-ovr").textContent = m.ovr;
    document.getElementById("cr-chem").textContent = `${m.chem} / 33`;
    const moraleEl = document.getElementById("cr-morale");
    if (moraleEl) moraleEl.textContent = `${d.morale ?? 80}%`;
    document.getElementById("cr-size").textContent = (d.rosters[d.club] || []).length;

    const fix = this.getMyNextFixture();
    const cupEv = typeof UEFAManager !== "undefined" ? UEFAManager.getPendingCupEvent(d) : null;
    const playBtn = document.getElementById("btn-career-play-2d");
    const simBtn = document.getElementById("btn-career-sim-week");
    const nextSeasBtn = document.getElementById("btn-career-new-season");
    const badgeEl = document.getElementById("cr-next-match-badge");

    if (cupEv && ((cupEv.kind === "ZTK" && cupEv.myTie) || (cupEv.kind === "UEFA" && cupEv.myMatch))) {
      const m = cupEv.kind === "ZTK" ? cupEv.myTie : cupEv.myMatch;
      const isHome = m.home === d.club;
      const oppCode = isHome ? m.away : m.home;
      const oppName = UEFAManager.clubName(d, oppCode);
      const oppOvr = UEFAManager.clubOvr(d, oppCode);
      if (badgeEl) {
        badgeEl.textContent = cupEv.kind === "ZTK" ? "🇹🇷 ZİRAAT TÜRKİYE KUPASI" : `🌍 ${m.cupName.toUpperCase()}`;
      }
      document.getElementById("cr-next-match-title").textContent =
        `${cupEv.cal.label}: ${UEFAManager.clubName(d, m.home)} vs ${UEFAManager.clubName(d, m.away)}`;
      document.getElementById("cr-next-match-meta").textContent =
        `${isHome ? "🏠 Ev Sahibi" : "✈️ Deplasman"} • Rakip (${oppName}) OVR: ${oppOvr}`;
      playBtn.classList.remove("hidden");
      simBtn.classList.remove("hidden");
      nextSeasBtn.classList.add("hidden");
    } else if (fix) {
      const oppName = state.meta.clubs[fix.oppCode].name;
      const oppOvr = this.clubTeamMetrics(fix.oppCode).ovr;
      if (badgeEl) badgeEl.textContent = "SIRADAKİ SÜPER LİG MAÇI";
      document.getElementById("cr-next-match-title").textContent =
        `Hafta ${d.week}: ${state.meta.clubs[fix.home].name} vs ${state.meta.clubs[fix.away].name}`;
      document.getElementById("cr-next-match-meta").textContent =
        `${fix.isHome ? "🏠 Ev Sahibi" : "✈️ Deplasman"} • Rakip (${oppName}) OVR: ${oppOvr}`;
      playBtn.classList.remove("hidden");
      simBtn.classList.remove("hidden");
      nextSeasBtn.classList.add("hidden");
    } else {
      const champ = sorted[0];
      if (badgeEl) badgeEl.textContent = "🏆 SEZON SONU • AVRUPA KUPALARI KATILIMI";
      const nextQ = typeof UEFAManager !== "undefined"
        ? UEFAManager.computeNextSeasonQualifiers(sorted, d.ztk?.winner)
        : null;
      let myTicket = "Avrupa Bileti Yok";
      if (nextQ) {
        if (nextQ.ucl_direct.includes(d.club)) myTicket = "🏆 UEFA Şampiyonlar Ligi (Doğrudan Lig Aşaması)";
        else if (nextQ.ucl_playoff.includes(d.club)) myTicket = "🏆 UEFA Şampiyonlar Ligi (Play-Off)";
        else if (nextQ.uel_direct.includes(d.club) || nextQ.uel_playoff.includes(d.club)) myTicket = "🟠 UEFA Avrupa Ligi";
        else if (nextQ.uecl_playoff.includes(d.club)) myTicket = "🟢 UEFA Konferans Ligi";
      }
      document.getElementById("cr-next-match-title").textContent =
        `🏆 Sezon ${d.season} Bitti! Şampiyon: ${champ.name}`;
      document.getElementById("cr-next-match-meta").textContent =
        `Sıran: ${myRank}. (${d.table[d.club].pts} Puan) • Gelecek Sezon Avrupa Bileti: ${myTicket}`;
      playBtn.classList.add("hidden");
      simBtn.classList.add("hidden");
      nextSeasBtn.classList.remove("hidden");
    }

    this.renderOfferBox();
    this.renderNews();
    this.renderTraining();
    this.renderSquad();
    this.renderTable();
    if (typeof UEFAManager !== "undefined") UEFAManager.renderCupView();
  },

  renderTraining() {
    if (!this.data) return;
    const d = this.data;
    const statusEl = document.getElementById("cr-training-status");
    const grid = document.getElementById("cr-training-grid");
    if (!grid) return;

    const done = !!d.weeklyTraining;
    statusEl.textContent = done
      ? `✅ Tamamlandı: ${d.weeklyTraining.title}`
      : "Bu hafta antrenman hakkın hazır (1/1)";

    grid.innerHTML = "";
    TRAINING_PROGRAMS.forEach((prog) => {
      const isSelected = d.weeklyTraining && d.weeklyTraining.id === prog.id;
      const card = document.createElement("div");
      card.className = "training-card" + (isSelected ? " done" : "");
      card.innerHTML = `
        <div>
          <h4>${prog.title}</h4>
          <p class="muted" style="margin:6px 0 8px;">${prog.desc}</p>
          <span class="training-bonus-pill">${prog.bonusLabel}</span>
        </div>
        <button class="btn ${isSelected ? "btn-primary" : "btn-outline"} btn-sm" ${done ? "disabled" : ""}>
          ${isSelected ? "✅ Uygulandı" : "Antrenmanı Başlat"}
        </button>
      `;
      card.querySelector("button").addEventListener("click", () => this.runTraining(prog));
      grid.appendChild(card);
    });

    const defStyle = d.defaultStyle || "balanced";
    document.querySelectorAll(".cr-style-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.style === defStyle);
    });
  },

  runTraining(prog) {
    if (!this.data || this.data.weeklyTraining) return;
    this.data.weeklyTraining = { id: prog.id, title: prog.title, bonus: prog.bonus };
    this.data.morale = Math.min(100, (this.data.morale ?? 80) + (prog.id === "youth" ? 6 : 3));

    if (prog.id === "fitness") {
      (this.data.rosters[this.data.club] || []).forEach((p) => {
        this.ensureFitness(p);
        p.stamina = Math.min(100, p.stamina + 15);
      });
      this.data.news.unshift(`⚡ Kondisyon antrenmanı tamamlandı: Tüm kadro +15% kondisyon kazandı!`);
      showToast(`⚡ Tüm kadro +15% kondisyon kazandı!`);
    } else if (prog.id === "youth") {
      const youths = (this.data.rosters[this.data.club] || []).filter((p) => p.age <= 24);
      if (youths.length && Math.random() < 0.65) {
        const y = youths[Math.floor(Math.random() * youths.length)];
        y.ovr = Math.min(92, y.ovr + 1);
        y.value = Number((y.value * 1.12).toFixed(1));
        this.data.news.unshift(`🌱 GELİŞİM! Genç yetenek ${y.name} özel antrenmanda parladı ve ${y.ovr} OVR'a yükseldi!`);
        showToast(`🌱 ${y.name} +1 OVR gelişti! (${y.ovr} OVR)`);
      } else {
        this.data.news.unshift(`🏋️ Haftalık antrenman tamamlandı: ${prog.title}. Takım morali yükseldi!`);
        showToast(`🏋️ ${prog.title} tamamlandı!`);
      }
    } else {
      this.data.news.unshift(`🏋️ Maç öncesi taktik antrenmanı: ${prog.title} (${prog.bonusLabel})`);
      showToast(`🏋️ ${prog.title} tamamlandı! Bonus maça hazır.`);
    }
    this.save();
    this.renderAll();
  },

  renderOfferBox() {
    const box = document.getElementById("cr-offer-box");
    const off = this.data.pendingOffer;
    if (!off) {
      box.innerHTML = `<p class="muted">Şu an gelen yeni bir transfer teklifi yok. Maç oynadıkça kulüplerden oyuncularına teklifler gelecek!</p>`;
      return;
    }
    box.innerHTML = `
      <div style="margin-top:8px;">
        <p style="margin-bottom:10px;"><strong>${escapeHtml(off.buyer)}</strong>, yıldız oyuncun <strong>${escapeHtml(off.playerName)}</strong> (${off.ovr} OVR) için <strong style="color:var(--emerald);">€${off.amount.toFixed(1)}M</strong> teklif etti!</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" id="btn-accept-offer">✅ Kabul Et (+€${off.amount.toFixed(1)}M)</button>
          <button class="btn btn-accent btn-sm" id="btn-counter-incoming">💬 +20% Pazarlık Et</button>
          <button class="btn btn-outline btn-sm" id="btn-reject-offer">❌ Reddet</button>
        </div>
      </div>
    `;
    document.getElementById("btn-accept-offer").addEventListener("click", () => this.acceptIncomingOffer());
    document.getElementById("btn-counter-incoming").addEventListener("click", () => this.counterIncomingOffer());
    document.getElementById("btn-reject-offer").addEventListener("click", () => {
      this.data.pendingOffer = null;
      this.save();
      this.renderOfferBox();
      showToast("Transfer teklifi reddedildi.");
    });
  },

  counterIncomingOffer() {
    const off = this.data.pendingOffer;
    if (!off) return;
    if (Math.random() < 0.58) {
      off.amount = Number((off.amount * 1.2).toFixed(1));
      this.save();
      this.renderOfferBox();
      showToast(`🔥 ${off.buyer} pazarlığı kabul etti! Yeni teklif: €${off.amount.toFixed(1)}M`);
    } else {
      this.data.news.unshift(`❌ ${off.buyer}, ${off.playerName} için +20% karşı teklifini yüksek bulup masadan kalktı.`);
      this.data.pendingOffer = null;
      this.save();
      this.renderAll();
      showToast(`${off.buyer} masadan kalktı!`, true);
    }
  },

  removePlayerPreserveXI(roster, idx) {
    // Yedek satıldıysa ilk 11 hiç kıpırdamaz
    if (idx >= 11) {
      roster.splice(idx, 1);
      return;
    }
    // İlk 11'den biri satıldıysa sadece O slot yedekten doldurulur, diğer 10 kişinin yeri ASLA kaymaz!
    const fkey = this.data.formation || "4-3-3";
    const slotPos = (state.meta.formations[fkey]?.slots[idx]?.pos) || "";
    const bench = roster.slice(11);
    let repOffset = bench.findIndex((p) => p.pos === slotPos || (p.alt || []).includes(slotPos));
    if (repOffset === -1) repOffset = 0;
    const repIdx = 11 + repOffset;
    if (repIdx < roster.length) {
      const replacement = roster.splice(repIdx, 1)[0];
      roster[idx] = replacement;
    } else {
      roster.splice(idx, 1);
    }
  },

  acceptIncomingOffer() {
    const off = this.data.pendingOffer;
    if (!off) return;
    const myRoster = this.data.rosters[this.data.club];
    if (myRoster.length <= 11) {
      return showToast("Kadron en az 11 kişi olmalı, satış yapılamaz!", true);
    }
    const idx = myRoster.findIndex((p) => p.id === off.playerId);
    if (idx !== -1) {
      this.removePlayerPreserveXI(myRoster, idx);
      this.data.budget = Number((this.data.budget + off.amount).toFixed(1));
      this.data.news.unshift(`💰 ${off.playerName}, €${off.amount.toFixed(1)}M karşılığında ${off.buyer} kulübüne satıldı!`);
    }
    this.data.pendingOffer = null;
    this.save();
    this.renderAll();
    showToast(`Satış tamamlandı! +€${off.amount.toFixed(1)}M bütçeye eklendi.`);
  },

  renderNews() {
    const feed = document.getElementById("cr-news-feed");
    feed.innerHTML = this.data.news
      .slice(0, 12)
      .map((n) => `<div class="cr-news-item">${escapeHtml(n)}</div>`)
      .join("");
  },

  renderPitchBoard() {
    if (!this.data) return;
    const fkey = this.data.formation || "4-3-3";
    const formSel = document.getElementById("cr-formation-select");
    if (formSel) formSel.value = fkey;

    const formation = state.meta.formations[fkey] || state.meta.formations["4-3-3"];
    const roster = this.data.rosters[this.data.club] || [];
    const pitchEl = document.getElementById("cr-pitch-slots");
    const benchEl = document.getElementById("cr-bench-slots");
    if (!pitchEl || !benchEl) return;

    pitchEl.innerHTML = "";
    formation.slots.forEach((sl, idx) => {
      const p = roster[idx];
      const wrapper = document.createElement("div");
      wrapper.className = "pitch-slot" + (this.swapIdx === idx ? " swap-selected" : "");
      wrapper.style.left = `${sl.x}%`;
      wrapper.style.top = `${sl.y}%`;
      if (p) {
        this.ensureFitness(p);
        const inPos = p.pos === sl.pos || (p.alt || []).includes(sl.pos);
        const stCls = this.staminaClass(p.stamina);
        const injBadge = p.injuredWeeks > 0 ? `<span class="pitch-inj-badge">🏥 ${p.injuredWeeks}H</span>` : "";
        wrapper.innerHTML = `
          ${injBadge}
          ${renderMiniCardHTML(p, inPos ? 3 : 1, !inPos)}
          <div class="pitch-stam-bar" title="Kondisyon: %${p.stamina}">
            <div class="stam-fill ${stCls}" style="width:${p.stamina}%"></div>
          </div>
        `;
      } else {
        wrapper.innerHTML = `<div class="empty-slot"><span class="pos-label">${sl.pos}</span></div>`;
      }
      wrapper.addEventListener("click", () => this.handlePitchSwap(idx));
      pitchEl.appendChild(wrapper);
    });

    benchEl.innerHTML = "";
    roster.slice(11).forEach((p, offset) => {
      this.ensureFitness(p);
      const realIdx = 11 + offset;
      const wrapper = document.createElement("div");
      wrapper.className = "bench-slot" + (this.swapIdx === realIdx ? " swap-selected" : "");
      wrapper.style.position = "relative";
      const stCls = this.staminaClass(p.stamina);
      const injBadge = p.injuredWeeks > 0 ? `<span class="pitch-inj-badge">🏥 ${p.injuredWeeks}H</span>` : "";
      wrapper.innerHTML = `
        ${injBadge}
        ${renderMiniCardHTML(p, null, false)}
        <div class="pitch-stam-bar" title="Kondisyon: %${p.stamina}">
          <div class="stam-fill ${stCls}" style="width:${p.stamina}%"></div>
        </div>
      `;
      wrapper.addEventListener("click", () => this.handlePitchSwap(realIdx));
      benchEl.appendChild(wrapper);
    });
  },

  handlePitchSwap(idx) {
    const roster = this.data.rosters[this.data.club] || [];
    const p = roster[idx];
    if (!p) return;
    if (this.swapIdx === null) {
      this.swapIdx = idx;
      this.renderSquad();
      showToast(`${p.name} seçildi. Yer değiştirmek istediğin diğer karta tıkla.`);
    } else if (this.swapIdx === idx) {
      this.swapIdx = null;
      this.renderSquad();
    } else {
      const tmp = roster[this.swapIdx];
      roster[this.swapIdx] = roster[idx];
      roster[idx] = tmp;
      this.swapIdx = null;
      this.save();
      this.renderAll();
      showToast("İlk 11 tahtası güncellendi!");
    }
  },

  renderSquad() {
    this.renderPitchBoard();
    const tbody = document.getElementById("cr-squad-body");
    const roster = this.data.rosters[this.data.club] || [];
    tbody.innerHTML = "";
    roster.forEach((p, idx) => {
      this.ensureFitness(p);
      const isStarter = idx < 11;
      const tr = document.createElement("tr");
      if (this.swapIdx === idx) tr.style.background = "rgba(0,255,135,0.16)";
      const sellVal = Math.max(0.8, Number((p.value || 1.5).toFixed(1)));
      const stCls = this.staminaClass(p.stamina);
      const statusHtml =
        p.injuredWeeks > 0
          ? `<span class="injury-pill">🏥 Sakat (${p.injuredWeeks} hafta)</span>`
          : `<div class="stam-wrap">
               <div class="stam-track"><div class="stam-fill ${stCls}" style="width:${p.stamina}%"></div></div>
               <span class="stam-pct">%${p.stamina}</span>
             </div>`;
      const loanBadge = p.isLoan ? `<span class="loan-pill">KİRALIK</span>` : "";
      const actionBtn = p.isLoan
        ? `<button class="btn btn-primary btn-sm btn-cr-buyopt" ${this.data.budget >= (p.buyOption || sellVal) ? "" : "disabled"}>💎 Opsiyon (€${(p.buyOption || sellVal).toFixed(1)}M)</button>`
        : `<button class="btn btn-accent btn-sm btn-cr-sell">💸 Sat</button>`;

      tr.innerHTML = `
        <td><span class="${isStarter ? "starter-pill" : "sub-pill"}">${isStarter ? "İLK 11" : "YEDEK"}</span></td>
        <td><strong>${p.pos}</strong></td>
        <td>${p.flag} ${escapeHtml(p.name)}${loanBadge}</td>
        <td class="roster-ovr">${p.ovr}</td>
        <td>${statusHtml}</td>
        <td class="roster-val">€${sellVal.toFixed(1)}M</td>
        <td>${p.age}</td>
        <td style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-outline btn-sm btn-cr-swap">${this.swapIdx === idx ? "Seçildi" : "🔄 Değiştir"}</button>
          ${actionBtn}
        </td>
      `;
      tr.querySelector(".btn-cr-swap").addEventListener("click", () => this.handlePitchSwap(idx));
      const sellBtn = tr.querySelector(".btn-cr-sell");
      if (sellBtn) {
        sellBtn.addEventListener("click", () => {
          if (roster.length <= 11) return showToast("Kadroda en az 11 oyuncu kalmalı!", true);
          if (!confirm(`${p.name} oyuncusunu €${sellVal.toFixed(1)}M karşılığında satmak istiyor musun?`)) return;
          this.removePlayerPreserveXI(roster, idx);
          this.data.budget = Number((this.data.budget + sellVal).toFixed(1));
          this.data.news.unshift(`💸 ${p.name}, €${sellVal.toFixed(1)}M bonservisle takımdan ayrıldı.`);
          this.swapIdx = null;
          this.save();
          this.renderAll();
          showToast(`${p.name} satıldı! (+€${sellVal.toFixed(1)}M)`);
        });
      }
      const optBtn = tr.querySelector(".btn-cr-buyopt");
      if (optBtn) {
        optBtn.addEventListener("click", () => {
          const optPrice = p.buyOption || sellVal;
          if (this.data.budget < optPrice) return showToast("Satın alma opsiyonu için bütçen yetersiz!", true);
          if (!confirm(`${p.name} için €${optPrice.toFixed(1)}M satın alma opsiyonunu kullanmak istiyor musun?`)) return;
          this.data.budget = Number((this.data.budget - optPrice).toFixed(1));
          p.isLoan = false;
          delete p.loanFrom;
          delete p.buyOption;
          this.data.news.unshift(`💎 OPSİYON KULLANILDI! ${p.name}, €${optPrice.toFixed(1)}M karşılığında kalıcı olarak kadroya katıldı!`);
          this.save();
          this.renderAll();
          showToast(`💎 ${p.name} artık kalıcı oyuncun!`);
        });
      }
      tbody.appendChild(tr);
    });
  },

  async renderMarket() {
    if (!this.data) return;
    const q = document.getElementById("mk-search").value.trim();
    const posFilter = document.getElementById("mk-pos").value;
    const leagueFilter = document.getElementById("mk-league")?.value || "ALL";
    const maxPrice = Number(document.getElementById("mk-max-price").value || 999);

    const params = new URLSearchParams({
      q,
      league: leagueFilter,
      pos: posFilter,
      maxPrice: String(maxPrice),
      excludeClub: this.data.club,
      limit: "60",
    });

    const res = await fetch(`/api/players/search?${params.toString()}`);
    const payload = await res.json();
    const myIds = new Set((this.data.rosters[this.data.club] || []).map((p) => p.id));
    const boughtSet = new Set(this.data.boughtIds || []);
    const rejected = this.data.rejectedPlayersThisWeek || [];

    const tbody = document.getElementById("cr-market-body");
    tbody.innerHTML = "";
    const fallout = this.data.falloutPlayer;

    // Eğer bu hafta kadro dışı kalan (kiralığa açık) bir yıldız varsa en üstte özel satır olarak göster!
    if (fallout && !myIds.has(fallout.id) && !boughtSet.has(fallout.id) && fallout.player) {
      const fp = fallout.player;
      const fPrice = Math.max(1.0, Number((fp.value * 1.1).toFixed(1)));
      const trF = document.createElement("tr");
      trF.style.background = "rgba(244, 63, 94, 0.14)";
      trF.innerHTML = `
        <td><strong>${fp.pos}</strong></td>
        <td>${fp.flag} <strong>${escapeHtml(fp.name)}</strong> <span class="injury-pill" title="${escapeHtml(fallout.reason)}">🔥 KADRO DIŞI • KİRALIK AÇIK</span></td>
        <td>${escapeHtml(fp.clubName)}</td>
        <td class="roster-ovr">${fp.ovr}</td>
        <td class="roster-val">~€${fPrice.toFixed(1)}M</td>
        <td>${fp.age}</td>
        <td><button class="btn btn-accent btn-sm">🔥 Kiralık / Pazarlık</button></td>
      `;
      trF.querySelector("button").addEventListener("click", () => this.openNegotiation(fp.club, fp, fPrice));
      tbody.appendChild(trF);
    }

    (payload.players || [])
      .filter((p) => !myIds.has(p.id) && !boughtSet.has(p.id) && (!fallout || p.id !== fallout.id))
      .forEach((p) => {
        const price = Math.max(0.8, Number((p.value * 1.1).toFixed(1)));
        const blocked = rejected.includes(p.id);
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td><strong>${p.pos}</strong></td>
          <td>${p.flag} ${escapeHtml(p.name)}</td>
          <td>${escapeHtml(p.clubName)} <span class="muted" style="font-size:0.74rem;">(${p.leagueName || ""})</span></td>
          <td class="roster-ovr">${p.ovr}</td>
          <td class="roster-val">~€${price.toFixed(1)}M</td>
          <td>${p.age}</td>
          <td><button class="btn btn-primary btn-sm" ${blocked ? "disabled" : ""}>${blocked ? "🚫 Masadan Kalktı" : "🤝 Pazarlık Yap"}</button></td>
        `;
        tr.querySelector("button").addEventListener("click", () => this.openNegotiation(p.club, p, price));
        tbody.appendChild(tr);
      });
  },

  openNegotiation(fromClub, player, baseAsking) {
    const clubName = state.meta.clubs[fromClub].name;
    this.neg = {
      fromClub,
      clubName,
      player,
      baseAsking,
      dealType: "buy",
      asking: baseAsking,
      minAccept: Math.max(0.8, Number((baseAsking * (0.85 + Math.random() * 0.12)).toFixed(1))),
      patience: 3,
      counterPrice: null,
    };

    document.getElementById("neg-pos-badge").textContent = player.pos;
    document.getElementById("neg-title").textContent = `🤝 ${player.name} — Pazarlık Masası`;
    document.getElementById("neg-player-summary").innerHTML = `
      <span><strong>${escapeHtml(player.name)}</strong> (${player.ovr} OVR • ${player.age} yaş • ${clubName})</span>
      <span>Bütçen: <strong style="color:var(--emerald);">€${this.data.budget.toFixed(1)}M</strong></span>
    `;
    document.getElementById("neg-deal-type").value = "buy";
    document.getElementById("neg-sellon").value = "0";
    document.getElementById("neg-bonus").value = "0";
    this.updateNegotiationMode();
    document.getElementById("neg-modal").classList.remove("hidden");
  },

  isLoanAllowed(player, fromClub) {
    // 1. Eğer oyuncu bu hafta takımıyla kavga edip kadro dışı kaldıysa -> KİRALIK AÇIK!
    if (this.data.falloutPlayer && this.data.falloutPlayer.id === player.id) {
      return { allowed: true, isFallout: true, reason: this.data.falloutPlayer.reason };
    }
    // 2. Süper Lig içi rakiplerde veya Avrupa kulüplerinde takımın en iyi 3 yıldızı / 81+ OVR kiralanmaz!
    const roster = this.data.rosters[fromClub];
    if (roster && roster.length) {
      const top3Ids = [...roster].sort((a, b) => b.ovr - a.ovr).slice(0, 3).map((x) => x.id);
      if (top3Ids.includes(player.id) && player.ovr >= 78) {
        return { allowed: false, msg: `${player.name} (${player.ovr} OVR) takımımızın en önemli yıldızlarından biri! Kiralık göndermiyoruz, sadece kalıcı bonservis tekliflerini değerlendiririz.` };
      }
    }
    // 3. Genel gerçekçi FM kuralı: 81+ OVR yıldızlar veya 79+ OVR (23 yaş üstü) as oyuncular kiralanmaz
    if (player.ovr >= 81 || (player.ovr >= 79 && player.age > 22)) {
      return { allowed: false, msg: `${player.name} (${player.ovr} OVR) ilk 11'imizin vazgeçilmez parçası! Onu kesinlikle kiralamıyoruz — sadece bonservisle satın alma teklifi yapabilirsin.` };
    }
    // Genç yetenekler (≤22 yaş) ve rotasyon oyuncuları (≤78 OVR) kiralanabilir
    return { allowed: true, isFallout: false };
  },

  updateNegotiationMode() {
    const n = this.neg;
    if (!n) return;
    const dealType = document.getElementById("neg-deal-type").value;
    n.dealType = dealType;
    n.counterPrice = null;
    n.patience = 3;

    if (dealType === "loan") {
      const loanCheck = this.isLoanAllowed(n.player, n.fromClub);
      if (!loanCheck.allowed) {
        document.getElementById("neg-fee-label").textContent = "Kiralama Kapalı";
        document.getElementById("neg-dialogue").textContent = `🚫 ${n.clubName} Sportif Direktörü: "${loanCheck.msg}"`;
        document.getElementById("btn-neg-submit").disabled = true;
        document.getElementById("btn-neg-accept-counter").classList.add("hidden");
        return;
      }
      const mult = loanCheck.isFallout ? 0.16 : 0.22;
      const loanAsk = Math.max(0.5, Number((n.baseAsking * mult).toFixed(1)));
      n.asking = loanAsk;
      n.minAccept = Math.max(0.5, Number((loanAsk * 0.82).toFixed(1)));
      document.getElementById("neg-fee-label").textContent = "Teklifin (1 Sezon Kiralama Bedeli)";
      document.getElementById("neg-dialogue").textContent = loanCheck.isFallout
        ? `🔥 ${n.clubName}: "${n.player.name} (${loanCheck.reason}) kadro dışı! €${loanAsk.toFixed(1)}M kiralama bedeliyle hemen göndermeye hazırız (Opsiyon: €${n.baseAsking.toFixed(1)}M)." (Sabır: 3/3)`
        : `📋 ${n.clubName}: "${n.player.name} için 1 sezonluk kiralama bedelimiz €${loanAsk.toFixed(1)}M (Satın alma opsiyonu: €${n.baseAsking.toFixed(1)}M)." (Sabır: 3/3)`;
    } else {
      n.asking = n.baseAsking;
      n.minAccept = Math.max(0.8, Number((n.baseAsking * 0.88).toFixed(1)));
      document.getElementById("neg-fee-label").textContent = "Teklifin (Peşin Bonservis)";
      document.getElementById("neg-dialogue").textContent =
        `💬 ${n.clubName} Sportif Direktörü: "${n.player.name} için kapıyı €${n.baseAsking.toFixed(1)}M'dan açıyoruz. Teklifini görelim." (Sabır: 3/3)`;
    }

    const range = document.getElementById("neg-offer-range");
    const maxSlider = Math.max(n.asking * 1.5, this.data.budget, 10);
    range.min = "0.5";
    range.max = String(Math.ceil(maxSlider));
    const initVal = Math.min(this.data.budget, Number((n.asking * 0.85).toFixed(1)));
    range.value = String(Math.max(0.5, initVal));
    document.getElementById("neg-offer-display").textContent = `€${Number(range.value).toFixed(1)}M`;
    document.getElementById("btn-neg-submit").disabled = false;
    document.getElementById("btn-neg-accept-counter").classList.add("hidden");
  },

  closeNegotiation() {
    document.getElementById("neg-modal").classList.add("hidden");
    this.neg = null;
  },

  submitNegotiationOffer() {
    const n = this.neg;
    if (!n) return;
    const cash = Number(document.getElementById("neg-offer-range").value);
    const sellOn = Number(document.getElementById("neg-sellon").value || 0);
    const bonus = Number(document.getElementById("neg-bonus").value || 0);

    if (cash > this.data.budget) {
      return showToast(`Bütçen yetersiz! En fazla €${this.data.budget.toFixed(1)}M teklif edebilirsin.`, true);
    }

    // Pay ve bonuslar kulübün efektif değerlendirmesini artırır
    const effectiveOffer = cash + (sellOn / 100) * n.asking * 0.35 + bonus * 0.45;
    const dlg = document.getElementById("neg-dialogue");

    if (effectiveOffer >= n.minAccept) {
      const isLoan = n.dealType === "loan";
      showToast(
        isLoan
          ? `📋 ${n.clubName} kiralama teklifini kabul etti! ${n.player.name} 1 sezonluğuna kadrona katıldı!`
          : `🎉 ${n.clubName} teklifini kabul etti! ${n.player.name} transfer edildi!`
      );
      const fc = n.fromClub;
      const pObj = JSON.parse(JSON.stringify(n.player));
      const buyOpt = n.baseAsking;
      this.closeNegotiation();
      this.buyPlayer(fc, pObj, cash, isLoan, buyOpt);
      return;
    }

    n.patience -= 1;
    if (n.patience <= 0 || effectiveOffer < n.asking * 0.55) {
      dlg.textContent = `🚫 ${n.clubName}: "Bu teklifle zaman kaybedemeyiz, görüşmeler sona erdi!"`;
      document.getElementById("btn-neg-submit").disabled = true;
      document.getElementById("btn-neg-accept-counter").classList.add("hidden");
      this.data.rejectedPlayersThisWeek = this.data.rejectedPlayersThisWeek || [];
      this.data.rejectedPlayersThisWeek.push(n.player.id);
      this.save();
      this.renderMarket();
      return;
    }

    // Karşı teklif üret
    n.counterPrice = Math.max(n.minAccept, Number(((n.asking + cash) / 2 + 0.5).toFixed(1)));
    dlg.textContent =
      `💬 ${n.clubName}: "€${cash.toFixed(1)}M yetersiz. €${n.counterPrice.toFixed(1)}M peşin verirsen anlaşabiliriz!" (Kalan Sabır: ${n.patience}/3)`;
    const accBtn = document.getElementById("btn-neg-accept-counter");
    accBtn.textContent = `✅ Karşı Teklifi Kabul Et (€${n.counterPrice.toFixed(1)}M)`;
    accBtn.classList.remove("hidden");
    accBtn.disabled = n.counterPrice > this.data.budget;
  },

  acceptCounterOffer() {
    const n = this.neg;
    if (!n || !n.counterPrice) return;
    if (n.counterPrice > this.data.budget) return showToast("Bütçen yetersiz!", true);
    const fc = n.fromClub;
    const pObj = JSON.parse(JSON.stringify(n.player));
    const price = n.counterPrice;
    const isLoan = n.dealType === "loan";
    const buyOpt = n.baseAsking;
    this.closeNegotiation();
    this.buyPlayer(fc, pObj, price, isLoan, buyOpt);
  },

  buyPlayer(fromClub, playerObj, price, isLoan = false, buyOption = null) {
    if (this.data.budget < price) return showToast("Bütçen yetersiz!", true);
    let p = playerObj;
    const src = this.data.rosters[fromClub];
    if (src) {
      const idx = src.findIndex((x) => x.id === playerObj.id);
      if (idx !== -1) p = src.splice(idx, 1)[0];
    }
    this.ensureFitness(p);
    p.prevClub = state.meta.clubs[fromClub]?.name || p.clubName || fromClub;
    p.club = this.data.club;
    p.clubName = this.data.clubName;
    p.clubShort = state.meta.clubs[this.data.club].short;
    p.clubColors = this.data.colors;
    if (isLoan) {
      p.isLoan = true;
      p.loanFrom = fromClub;
      p.buyOption = buyOption || p.value;
    } else {
      p.isLoan = false;
      delete p.loanFrom;
      delete p.buyOption;
    }

    this.data.boughtIds = this.data.boughtIds || [];
    if (!this.data.boughtIds.includes(p.id)) this.data.boughtIds.push(p.id);

    // Oyuncuyu eski kulübünden kalıcı olarak düş (Avrupa kulübü dahil 2 takımda birden ASLA çıkmaz!)
    this.data.removedFromClub = this.data.removedFromClub || {};
    this.data.removedFromClub[fromClub] = this.data.removedFromClub[fromClub] || [];
    if (!this.data.removedFromClub[fromClub].includes(p.id)) {
      this.data.removedFromClub[fromClub].push(p.id);
    }

    if (this.data.falloutPlayer && this.data.falloutPlayer.id === p.id) {
      this.data.falloutPlayer = null;
    }

    // Yeni transfer yedek kulübesine eklenir; senin kurduğun İlk 11'in yerleri ASLA bozulmaz!
    this.data.rosters[this.data.club].push(p);
    this.data.budget = Number((this.data.budget - price).toFixed(1));
    this.data.news.unshift(
      isLoan
        ? `📋 KİRALIK TRANSFER! ${p.name} (${p.ovr} OVR), €${price.toFixed(1)}M bedelle 1 sezonluğuna kiralandı (Opsiyon: €${p.buyOption.toFixed(1)}M).`
        : `🤝 YENİ TRANSFER! ${p.name} (${p.ovr} OVR), €${price.toFixed(1)}M karşılığında ${this.data.clubName} kadrosuna katıldı (Yedek kulübesinde hazır)!`
    );
    this.save();
    this.renderAll();
    this.renderMarket();
    showToast(isLoan ? `📋 ${p.name} kiralandı!` : `🎉 ${p.name} transfer edildi!`);
  },

  renderTable() {
    const tbody = document.getElementById("cr-table-body");
    const sorted = this.getSortedTable();
    tbody.innerHTML = sorted
      .map((r, i) => {
        const av = r.gf - r.ga;
        const isMe = r.club === this.data.club;
        return `
          <tr class="${isMe ? "my-club-row" : ""}">
            <td>${i + 1}</td>
            <td style="text-align:left;">${escapeHtml(r.name)}</td>
            <td>${r.p}</td>
            <td>${r.w}</td>
            <td>${r.d}</td>
            <td>${r.l}</td>
            <td>${r.gf}</td>
            <td>${r.ga}</td>
            <td>${av >= 0 ? "+" + av : av}</td>
            <td><strong>${r.pts}</strong></td>
          </tr>
        `;
      })
      .join("");
  },

  async fetchSquadForAnyClub(clubCode) {
    if (this.data.rosters[clubCode]) {
      return this.buildMatchPayload(clubCode);
    }
    const res = await fetch(`/api/clubs/${clubCode}/squad`);
    const sq = await res.json();

    // Bu kulüpten transfer ettiğimiz veya kendi kadromuzda bulunan oyuncuları temizle!
    const removedIds = new Set(this.data.removedFromClub?.[clubCode] || []);
    const myIds = new Set((this.data.rosters[this.data.club] || []).map((p) => p.id));
    const myNames = new Set((this.data.rosters[this.data.club] || []).map((p) => p.name.toLowerCase()));
    const isTaken = (p) => p && (removedIds.has(p.id) || myIds.has(p.id) || myNames.has(p.name.toLowerCase()));

    const cleanRoster = (sq.roster || []).filter((p) => !isTaken(p));
    // Başka kulüplerden bu Avrupa kulübüne transfer olan AI oyuncuları da kadroya ekle
    const incoming = (this.data.addedToClub?.[clubCode] || []).filter((p) => !isTaken(p));
    const fullRoster = [...incoming, ...cleanRoster];
    const slots = (state.meta.formations[sq.formation || "4-3-3"] || state.meta.formations["4-3-3"]).slots;
    const newStarters = {};
    const used = new Set();

    slots.forEach((sl) => {
      const m = fullRoster.find((p) => !used.has(p.id) && (p.pos === sl.pos || (p.alt || []).includes(sl.pos)));
      if (m) { newStarters[sl.id] = m; used.add(m.id); }
    });
    slots.forEach((sl) => {
      if (!newStarters[sl.id]) {
        const m = fullRoster.find((p) => !used.has(p.id));
        if (m) { newStarters[sl.id] = m; used.add(m.id); }
      }
    });
    const newSubs = {};
    fullRoster.filter((p) => !used.has(p.id)).slice(0, 7).forEach((p, i) => {
      newSubs[`sub${i + 1}`] = p;
    });

    sq.roster = fullRoster;
    sq.starters = newStarters;
    sq.subs = newSubs;
    return sq;
  },

  async playNextMatch2D() {
    const cupEv = typeof UEFAManager !== "undefined" ? UEFAManager.getPendingCupEvent(this.data) : null;
    if (cupEv && ((cupEv.kind === "ZTK" && cupEv.myTie) || (cupEv.kind === "UEFA" && cupEv.myMatch))) {
      const m = cupEv.kind === "ZTK" ? cupEv.myTie : cupEv.myMatch;
      const homeData = await this.fetchSquadForAnyClub(m.home);
      const awayData = await this.fetchSquadForAnyClub(m.away);
      const userSide = m.home === this.data.club ? "home" : "away";
      state.mode = "career_cup_match";
      state.careerCupEvent = cupEv;
      const prefix = cupEv.kind === "ZTK" ? `🇹🇷 ${cupEv.cal.label}` : `🌍 ${m.cupName} • ${cupEv.cal.label}`;
      startSoloMatch(homeData, awayData, `${prefix}: ${homeData.name} vs ${awayData.name}`, userSide);
      return;
    }

    const fix = this.getMyNextFixture();
    if (!fix) return;
    const homeData = this.buildMatchPayload(fix.home);
    const awayData = this.buildMatchPayload(fix.away);
    const userSide = fix.home === this.data.club ? "home" : "away";
    state.mode = "career_match";
    state.careerFixture = fix;
    startSoloMatch(
      homeData,
      awayData,
      `🏆 TRENDYOL SÜPER LİG • HAFTA ${this.data.week}: ${homeData.name} vs ${awayData.name}`,
      userSide
    );
  },

  async completeCupMatchAfter2D(cupEv, hs, as_) {
    if (cupEv.kind === "ZTK") {
      UEFAManager.completeZTKStage(this.data, cupEv.cal, { hs, as_ });
    } else {
      UEFAManager.completeUEFAStage(this.data, cupEv.cal, { cupId: cupEv.myMatch.cupId, hs, as_ });
    }
    await UEFAManager.autoAdvanceBackgroundCups(this.data);
    this.save();
  },

  recordMatchResult(homeCode, awayCode, hs, as_) {
    const ht = this.data.table[homeCode];
    const at = this.data.table[awayCode];
    ht.p += 1; at.p += 1;
    ht.gf += hs; ht.ga += as_;
    at.gf += as_; at.ga += hs;
    if (hs > as_) { ht.w += 1; ht.pts += 3; at.l += 1; }
    else if (as_ > hs) { at.w += 1; at.pts += 3; ht.l += 1; }
    else { ht.d += 1; at.d += 1; ht.pts += 1; at.pts += 1; }
  },

  simAIMatch(homeCode, awayCode) {
    const ho = this.clubTeamMetrics(homeCode).ovr + 1.5; // ev sahibi avantajı
    const ao = this.clubTeamMetrics(awayCode).ovr;
    const diff = ho - ao;
    const hLambda = Math.max(0.4, 1.35 + diff * 0.09);
    const aLambda = Math.max(0.4, 1.15 - diff * 0.08);
    const randGoals = (lam) => {
      let g = 0;
      for (let i = 0; i < 6; i++) if (Math.random() < lam / 6) g++;
      return g;
    };
    const hs = randGoals(hLambda);
    const as_ = randGoals(aLambda);
    this.recordMatchResult(homeCode, awayCode, hs, as_);
    return [hs, as_];
  },

  aiClubCap(code) {
    if (code === "GS" || code === "FB") return { tier: 1, maxOvr: 84, maxFee: 35.0 };
    if (code === "BJK" || code === "TS") return { tier: 2, maxOvr: 82, maxFee: 24.0 };
    if (["IBFK", "GOZ", "SAM", "AMD", "COR", "EYP"].includes(code)) return { tier: 3, maxOvr: 78, maxFee: 9.5 };
    return { tier: 4, maxOvr: 75, maxFee: 4.5 };
  },

  async simulateAITransfers(count = 1) {
    const d = this.data;
    if (!d) return;
    d.removedFromClub = d.removedFromClub || {};
    d.addedToClub = d.addedToClub || {};
    d.boughtIds = d.boughtIds || [];

    const aiTurClubs = Object.keys(d.rosters || {}).filter((cc) => cc !== d.club);
    if (aiTurClubs.length < 2) return;

    for (let i = 0; i < count; i++) {
      // %55 Süper Lig içi gerçekçi AI transfer, %45 Avrupa -> Süper Lig gerçekçi AI transferi
      if (Math.random() < 0.55) {
        const buyer = aiTurClubs[Math.floor(Math.random() * aiTurClubs.length)];
        const bCap = this.aiClubCap(buyer);

        // Alıcının bütçe ve prestijine UYGUN adayları diğer AI kulüplerinden topla
        const candidates = [];
        aiTurClubs.forEach((seller) => {
          if (seller === buyer) return;
          const sRoster = d.rosters[seller] || [];
          if (sRoster.length < 13) return;
          const sCap = this.aiClubCap(seller);

          sRoster.forEach((p, idx) => {
            const estFee = Math.max(0.8, Number(((p.value || 1.5) * 1.1).toFixed(1)));
            // 1. Alıcı bütçe ve OVR sınırını aşamaz (Kasımpaşa asla Osimhen alamaz!)
            if (p.ovr > bCap.maxOvr || estFee > bCap.maxFee) return;
            // 2. Büyük kulüp (GS/FB/BJK/TS) ilk 11'deki 80+ yıldızını alt kademe kulübe satmaz
            if (sCap.tier <= 2 && bCap.tier > sCap.tier && (idx < 11 || p.ovr >= 79)) return;
            // 3. Süperstarlar (83+ OVR) lig içi rakibe kolay satılmaz
            if (p.ovr >= 83) return;
            // 4. Büyük kulüp kendi seviyesinin çok altındaki (<75 OVR) oyuncuyu almaz
            if (bCap.tier <= 2 && p.ovr < 75) return;

            candidates.push({ seller, idx, p, estFee });
          });
        });

        if (!candidates.length) continue;
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        const sRoster = d.rosters[pick.seller];
        const p = sRoster.splice(pick.idx, 1)[0];
        if (!p) continue;

        const fee = Math.max(0.8, Number((pick.estFee * (0.92 + Math.random() * 0.16)).toFixed(1)));
        p.prevClub = state.meta.clubs[pick.seller]?.name || pick.seller;
        p.club = buyer;
        p.clubName = state.meta.clubs[buyer]?.name || buyer;
        p.clubShort = state.meta.clubs[buyer]?.short || buyer;
        p.clubColors = [state.meta.clubs[buyer]?.primary || "#1e293b", state.meta.clubs[buyer]?.secondary || "#fff"];
        d.rosters[buyer].push(p);

        d.removedFromClub[pick.seller] = d.removedFromClub[pick.seller] || [];
        if (!d.removedFromClub[pick.seller].includes(p.id)) d.removedFromClub[pick.seller].push(p.id);

        d.news.unshift(
          `🔁 TRANSFER: ${p.clubName}, ${state.meta.clubs[pick.seller]?.name || pick.seller} takımından ${p.name} (${p.ovr} OVR) için €${fee.toFixed(1)}M ödedi!`
        );
      } else {
        // Avrupa'dan Süper Lig kulübüne (kulübün bütçe ve OVR seviyesine tam uygun!) transfer
        try {
          const buyer = aiTurClubs[Math.floor(Math.random() * aiTurClubs.length)];
          const bCap = this.aiClubCap(buyer);
          const minOvr = bCap.tier === 1 ? 78 : bCap.tier === 2 ? 77 : bCap.tier === 3 ? 74 : 71;

          const res = await fetch(
            `/api/players/search?minOvr=${minOvr}&maxPrice=${bCap.maxFee}&excludeClub=${encodeURIComponent(d.club)}&limit=70`
          );
          const list = (await res.json()).players || [];
          const myIds = new Set((d.rosters[d.club] || []).map((x) => x.id));
          const taken = new Set(d.boughtIds || []);
          const avail = list.filter(
            (p) => p.league !== "TUR_1" && p.ovr <= bCap.maxOvr && !myIds.has(p.id) && !taken.has(p.id)
          );
          if (!avail.length) continue;

          const p = JSON.parse(JSON.stringify(avail[Math.floor(Math.random() * avail.length)]));
          const fromClub = p.club;
          const fromName = p.clubName;

          const fee = Math.min(bCap.maxFee, Math.max(0.8, Number(((p.value || 2.5) * (1.0 + Math.random() * 0.2)).toFixed(1))));
          this.ensureFitness(p);
          p.prevClub = fromName;
          p.club = buyer;
          p.clubName = state.meta.clubs[buyer]?.name || buyer;
          p.clubShort = state.meta.clubs[buyer]?.short || buyer;
          p.clubColors = [state.meta.clubs[buyer]?.primary || "#1e293b", state.meta.clubs[buyer]?.secondary || "#fff"];

          d.rosters[buyer].push(p);
          d.boughtIds.push(p.id);
          d.removedFromClub[fromClub] = d.removedFromClub[fromClub] || [];
          if (!d.removedFromClub[fromClub].includes(p.id)) d.removedFromClub[fromClub].push(p.id);

          d.news.unshift(
            `🌍 AVRUPA TRANSFERİ: ${p.clubName}, ${fromName} kulübünden ${p.name} (${p.ovr} OVR) ile €${fee.toFixed(1)}M karşılığında anlaştı!`
          );
        } catch {}
      }
    }
    this.save();
    if (document.getElementById("view-career")?.classList.contains("active")) {
      this.renderNews();
    }
  },

  completeWeekAfterMyMatch(myHomeScore, myAwayScore) {
    const fix = this.getMyNextFixture();
    if (!fix) return;
    const week = this.data.week;
    const pairs = this.data.schedule[week - 1];

    // Kendi maçımızı kaydet
    this.recordMatchResult(fix.home, fix.away, myHomeScore, myAwayScore);
    const myScore = fix.isHome ? myHomeScore : myAwayScore;
    const oppScore = fix.isHome ? myAwayScore : myHomeScore;

    let income = 0.2;
    let resLabel = "Mağlubiyet";
    let moraleDelta = -5;
    if (myScore > oppScore) { income = 1.5; resLabel = "Galibiyet"; moraleDelta = +6; }
    else if (myScore === oppScore) { income = 0.6; resLabel = "Beraberlik"; moraleDelta = +1; }

    this.data.morale = Math.max(30, Math.min(100, (this.data.morale ?? 80) + moraleDelta));
    this.data.weeklyTraining = null;
    this.data.rejectedPlayersThisWeek = [];
    this.data.falloutPlayer = null;
    this.data.budget = Number((this.data.budget + income).toFixed(1));

    // Nadir FM Olayı (%22 ihtimal): Avrupa veya Süper Lig'de bir yıldız takımıyla kavga edip kadro dışı kalır -> Kiralığa açılır!
    if (Math.random() < 0.22) {
      fetch(`/api/players/search?minOvr=81&excludeClub=${encodeURIComponent(this.data.club)}&limit=50`)
        .then((r) => r.json())
        .then((res) => {
          const myIds = new Set((this.data.rosters[this.data.club] || []).map((x) => x.id));
          const pool = (res.players || []).filter((p) => !myIds.has(p.id) && p.ovr <= 88);
          if (!pool.length) return;
          const star = pool[Math.floor(Math.random() * pool.length)];
          const reasons = [
            "teknik direktörüyle antrenmanda tartıştı",
            "sözleşme krizinden dolayı kulüple ters düştü",
            "yedek kalmaya tepki gösterip kadro dışı bırakıldı",
          ];
          const reason = reasons[Math.floor(Math.random() * reasons.length)];
          this.data.falloutPlayer = { id: star.id, reason, player: star };
          this.data.news.unshift(
            `🔥 SON DAKİKA! ${star.name} (${star.clubName} • ${star.ovr} OVR) ${reason}! Kulübü bu hafta 1 sezonluk KİRALAMA tekliflerine açık!`
          );
          this.save();
          if (document.getElementById("view-career")?.classList.contains("active")) {
            this.renderNews();
          }
        })
        .catch(() => {});
    }

    // Kondisyon güncellemesi & nadir sakatlık kontrolü
    const myRoster = this.data.rosters[this.data.club] || [];
    const highPress = this.data.defaultStyle === "gegenpress";
    let injuredThisWeek = false;
    myRoster.forEach((p, idx) => {
      this.ensureFitness(p);
      if (p.injuredWeeks > 0) {
        p.injuredWeeks -= 1;
        p.stamina = Math.min(100, p.stamina + 20);
        if (p.injuredWeeks === 0) {
          this.data.news.unshift(`✅ İYİLEŞTİ! ${p.name} sakatlığını atlattı ve takıma döndü.`);
        }
        return;
      }
      if (idx < 11) {
        // İlk 11 yorulur
        const drain = (highPress ? 12 : 8) + Math.floor(Math.random() * 7);
        p.stamina = Math.max(25, p.stamina - drain);
        // Nadir sakatlık (normalde %0.5 oyuncu başı ≈ hafta başı ~%5; yorgunsa biraz artar)
        const injChance = p.stamina < 55 ? 0.025 : 0.005;
        if (!injuredThisWeek && Math.random() < injChance) {
          injuredThisWeek = true;
          const weeks = 1 + Math.floor(Math.random() * 3);
          const reasons = ["Kas yorgunluğu", "Adale zorlanması", "Ayak bileği burkulması"];
          const why = reasons[Math.floor(Math.random() * reasons.length)];
          p.injuredWeeks = weeks;
          this.data.news.unshift(`🏥 SAKATLIK! ${p.name} (${why}) nedeniyle ${weeks} hafta sahalardan uzak kalacak.`);
        }
      } else {
        // Yedekler dinlenir
        p.stamina = Math.min(100, p.stamina + 26 + Math.floor(Math.random() * 8));
      }
    });
    this.data.news.unshift(
      `⚽ Hafta ${week}: ${state.meta.clubs[fix.home].name} ${myHomeScore}-${myAwayScore} ${state.meta.clubs[fix.away].name} (${resLabel} • +€${income.toFixed(1)}M gelir)`
    );

    // Diğer 8 Süper Lig maçını simüle et
    pairs.forEach(([h, a]) => {
      if (h === fix.home && a === fix.away) return;
      this.simAIMatch(h, a);
    });

    // Yaz (Hafta 1-6) ve Kış (Hafta 17-21) transfer dönemlerinde diğer takımlar arası AI transferleri!
    const inTransferWindow = (week >= 1 && week <= 6) || (week >= 17 && week <= 21);
    if (inTransferWindow && Math.random() < 0.72) {
      this.simulateAITransfers(1);
    }

    // Rastgele gelen transfer teklifi (%35 ihtimal)
    if (!this.data.pendingOffer && Math.random() < 0.35) {
      const myRoster = this.data.rosters[this.data.club];
      if (myRoster.length > 12) {
        const target = myRoster[Math.floor(Math.random() * Math.min(10, myRoster.length))];
        const buyers = ["AC Milan", "Borussia Dortmund", "Sevilla", "AS Roma", "Benfica", "Brighton", "Olympique Lyon", "Al-Hilal"];
        const mult = 1.15 + Math.random() * 0.25;
        this.data.pendingOffer = {
          playerId: target.id,
          playerName: target.name,
          ovr: target.ovr,
          buyer: buyers[Math.floor(Math.random() * buyers.length)],
          amount: Math.max(1.2, Number(((target.value || 2.0) * mult).toFixed(1))),
        };
      }
    }

    this.data.week += 1;

    // Sezon sonu primi
    if (this.data.week > 34) {
      const sorted = this.getSortedTable();
      const rank = sorted.findIndex((r) => r.club === this.data.club) + 1;
      const prize = rank === 1 ? 25.0 : rank <= 4 ? 15.0 : 8.0;
      this.data.budget = Number((this.data.budget + prize).toFixed(1));
      this.data.news.unshift(`🏆 Sezon ${this.data.season} Süper Lig bitti! Ligi ${rank}. bitirdin (+€${prize.toFixed(1)}M ödül).`);
    }

    if (typeof UEFAManager !== "undefined") {
      UEFAManager.autoAdvanceBackgroundCups(this.data).then(() => {
        this.save();
        if (document.getElementById("view-career")?.classList.contains("active")) {
          this.renderAll();
        }
      });
    } else {
      this.save();
    }
  },

  async simCurrentWeek() {
    const cupEv = typeof UEFAManager !== "undefined" ? UEFAManager.getPendingCupEvent(this.data) : null;
    if (cupEv && ((cupEv.kind === "ZTK" && cupEv.myTie) || (cupEv.kind === "UEFA" && cupEv.myMatch))) {
      const m = cupEv.kind === "ZTK" ? cupEv.myTie : cupEv.myMatch;
      const [hs, as_] = UEFAManager.simScore(UEFAManager.clubOvr(this.data, m.home), UEFAManager.clubOvr(this.data, m.away));
      if (cupEv.kind === "ZTK") {
        UEFAManager.completeZTKStage(this.data, cupEv.cal, { hs, as_ });
      } else {
        await UEFAManager.completeUEFAStage(this.data, cupEv.cal, { cupId: m.cupId, hs, as_ });
      }
      await UEFAManager.autoAdvanceBackgroundCups(this.data);
      this.save();
      this.renderAll();
      showToast(`${cupEv.cal.label}: ${UEFAManager.clubName(this.data, m.home)} ${hs}-${as_} ${UEFAManager.clubName(this.data, m.away)}`);
      return;
    }

    const fix = this.getMyNextFixture();
    if (!fix) return;
    const [hs, as_] = this.simAIMatch(fix.home, fix.away);
    const ht = this.data.table[fix.home];
    const at = this.data.table[fix.away];
    ht.p -= 1; at.p -= 1; ht.gf -= hs; ht.ga -= as_; at.gf -= as_; at.ga -= hs;
    if (hs > as_) { ht.w -= 1; ht.pts -= 3; at.l -= 1; }
    else if (as_ > hs) { at.w -= 1; at.pts -= 3; ht.l -= 1; }
    else { ht.d -= 1; at.d -= 1; ht.pts -= 1; at.pts -= 1; }

    this.completeWeekAfterMyMatch(hs, as_);
    this.renderAll();
    showToast(`Hafta ${this.data.week - 1} sonucu: ${state.meta.clubs[fix.home].short} ${hs}-${as_} ${state.meta.clubs[fix.away].short}`);
  },

  async startNextSeason() {
    const d = this.data;
    const sortedLast = this.getSortedTable();
    const lastZtkWinner = d.ztk?.winner || null;

    d.season += 1;
    d.week = 1;
    const turClubs = Object.keys(d.table);
    d.schedule = this.generateSchedule(turClubs);
    Object.values(d.table).forEach((r) => {
      r.p = r.w = r.d = r.l = r.gf = r.ga = r.pts = 0;
    });
    // Sezon sonunda opsiyonu kullanılmayan kiralık oyuncular eski kulüplerine döner
    const myRoster = this.data.rosters[d.club] || [];
    for (let i = myRoster.length - 1; i >= 0; i--) {
      const p = myRoster[i];
      if (p.isLoan) {
        const homeClub = p.loanFrom;
        this.removePlayerPreserveXI(myRoster, i);
        p.isLoan = false;
        delete p.loanFrom;
        delete p.buyOption;
        if (homeClub && d.rosters[homeClub]) {
          p.club = homeClub;
          p.clubName = state.meta.clubs[homeClub].name;
          p.clubShort = state.meta.clubs[homeClub].short;
          d.rosters[homeClub].push(p);
        }
        if (homeClub && d.removedFromClub?.[homeClub]) {
          d.removedFromClub[homeClub] = d.removedFromClub[homeClub].filter((id) => id !== p.id);
        }
        if (d.boughtIds) {
          d.boughtIds = d.boughtIds.filter((id) => id !== p.id);
        }
        d.news.unshift(`📋 ${p.name}'in kiralık sözleşmesi sona erdi ve kulübüne döndü.`);
      }
    }

    // Genç oyuncular gelişir, herkes 1 yaş alır ve sezona %100 kondisyonla başlar
    Object.values(d.rosters).forEach((list) => {
      list.forEach((p) => {
        p.age += 1;
        p.stamina = 100;
        p.injuredWeeks = 0;
        if (p.age <= 24 && Math.random() < 0.65) {
          p.ovr = Math.min(92, p.ovr + (Math.random() < 0.3 ? 2 : 1));
          p.value = Number((p.value * 1.15).toFixed(1));
        } else if (p.age >= 34 && Math.random() < 0.5) {
          p.ovr = Math.max(68, p.ovr - 1);
        }
      });
    });
    if (typeof UEFAManager !== "undefined") {
      const nextQuals = UEFAManager.computeNextSeasonQualifiers(sortedLast, lastZtkWinner);
      await UEFAManager.initSeason(d, nextQuals);
      d.news.unshift(`🌍 Sezon ${d.season} UEFA Kurası çekildi! Şampiyonlar Ligi, Avrupa Ligi ve Konferans Ligi hazır!`);
    }
    // Yeni sezon yaz transfer döneminde diğer takımlar arası 3 büyük transfer gerçekleşsin
    await this.simulateAITransfers(3);
    d.news.unshift(`🎉 Sezon ${d.season} başladı! Genç oyuncuların gelişim gösterdi, yeni transferler için bütçen hazır.`);
    this.save();
    this.renderAll();
    showToast(`Sezon ${d.season} & UEFA Avrupa Kupaları başladı!`);
  },
};

window.CareerMode = CareerMode;
