const state = {
  meta: null,
  clubsList: [],
  mode: null, // 'solo' | 'online' | 'clubs' | 'mystery' | 'hl'
  username: "",
  playerId: "p_" + Math.random().toString(36).slice(2, 9),
  // Online state
  ws: null,
  roomCode: null,
  isHost: false,
  room: null,
  // Draft state
  allowSpecials: true,
  leaguePool: "all_europe",
  formation: null,
  starters: {},
  subs: {},
  metrics: { ovr: 0, chem: 0, totalScore: 0, totalValue: 0, playerChem: {} },
  soloOffersCache: {},
  activeSlotKey: null,
  swapSourceKey: null,
  isReady: false,
  // Solo tournament state
  soloRound: 1,
  soloWs: null,
  soloClubMatch: false,
  selectedClubSquad: null,
  // Live Match Pause & Subs state
  matchPaused: false,
  liveUserSide: "home",
  liveMyTeamName: "",
  liveHomeStarters: {},
  liveHomeSubs: [],
  liveSubsLeft: 5,
  liveSubOutSlot: null,
  // Mystery XI state
  mystery: null,
  activeMysterySlot: null,
  // Transfer Chain & Random Clue Quiz state
  chain: null, // { kind: 'transfer_chain' | 'random_quiz', questions, idx, score, correct, hints, solvedCurrent, isOnline }
  // Higher or Lower state
  hlMetric: "value", // 'value' | 'rating'
  hlLeft: null,
  hlRight: null,
  hlStreak: 0,
  hlLocked: false,
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// ==================== INIT ====================

async function init() {
  const savedName = localStorage.getItem("sl_draft_name");
  if (savedName) $("#input-username").value = savedName;

  const [metaRes, clubsRes] = await Promise.all([fetch("/api/meta"), fetch("/api/clubs?league=TUR_1")]);
  state.meta = await metaRes.json();
  state.clubsList = (await clubsRes.json()).clubs;

  bindUI();
  if (typeof Pitch2DEngine !== "undefined") {
    window.pitch2D = new Pitch2DEngine("match-2d-canvas");
  }
  if (typeof CareerMode !== "undefined") {
    CareerMode.initUI();
  }
  checkInviteHash();
}

function checkInviteHash() {
  const hash = window.location.hash || "";
  const match = hash.match(/join=([A-Z0-9]{4,6})/i);
  if (match) {
    const code = match[1].toUpperCase();
    switchTab("join");
    $("#input-room-code").value = code;
    showToast(`Davet kodu algılandı: ${code}. Adını yazıp Odaya Katıl'a bas!`);
  }
}

function getUsername() {
  const val = $("#input-username").value.trim();
  const name = val || "Menajer_" + Math.floor(100 + Math.random() * 900);
  localStorage.setItem("sl_draft_name", name);
  state.username = name;
  return name;
}

function showView(viewId) {
  $$(".view").forEach((v) => v.classList.remove("active"));
  $(`#view-${viewId}`).classList.add("active");
  const isHome = viewId === "home";
  $("#btn-leave").classList.toggle("hidden", isHome);
  $("#room-pill").classList.toggle("hidden", !state.roomCode || isHome);
}

function showToast(msg, isError = false) {
  const el = document.createElement("div");
  el.className = "toast" + (isError ? " error" : "");
  el.textContent = msg;
  $("#toast-container").appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function switchTab(tabName) {
  $$(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
  $$(".tab-content").forEach((c) => c.classList.toggle("active", c.id === `tab-${tabName}`));
}

function normalizeTR(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function formatMoney(val) {
  if (!val || val <= 0) return "Efsane";
  return `€${Number(val).toFixed(1)}M`;
}

// ==================== UI BINDINGS ====================

function bindUI() {
  $$(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  $("#select-room-mode").addEventListener("change", (e) => {
    const val = e.target.value;
    $("#online-clue-row").style.display = val === "mystery_xi" ? "block" : "none";
    $("#online-specials-row").style.display =
      val === "simultaneous" || val === "unique_pool" ? "flex" : "none";
  });

  $("#btn-home-logo").addEventListener("click", () => {
    if ($("#view-home").classList.contains("active")) return;
    if (confirm("Ana menüye dönmek istediğine emin misin?")) resetToHome();
  });

  $("#btn-leave").addEventListener("click", () => {
    if (confirm("Mevcut oyundan çıkıp ana menüye dönmek istiyor musun?")) resetToHome();
  });

  $("#btn-back-home").addEventListener("click", resetToHome);

  // Mode 1: Classic FC 27 Draft
  $("#btn-start-solo").addEventListener("click", () => {
    state.leaguePool = $("#solo-league-pool")?.value || "all_europe";
    startSoloDraft($("#solo-specials").checked, state.leaguePool);
  });

  // Mode 2: Güncel Süper Lig & Avrupa
  $("#btn-start-authentic-draft").addEventListener("click", () => {
    state.leaguePool = $("#solo-league-pool")?.value || "all_europe";
    startSoloDraft(false, state.leaguePool);
  });
  $("#btn-open-clubs").addEventListener("click", () => openClubsBrowser("browse"));

  const leagueFilterEl = $("#clubs-league-filter");
  if (leagueFilterEl) {
    leagueFilterEl.addEventListener("change", (e) => loadClubsForLeague(e.target.value));
  }

  // Mode 6: Career Mode
  $("#btn-career-new").addEventListener("click", () => openClubsBrowser("career"));
  $("#btn-career-continue").addEventListener("click", () => CareerMode.continueCareer());

  // Mode 3: Mystery XI & Random Clue Quiz
  $("#btn-start-mystery").addEventListener("click", startSoloMysteryXI);
  $("#btn-start-random-quiz").addEventListener("click", startRandomClueQuiz);
  $("#btn-mystery-random-slot").addEventListener("click", openRandomMysterySlot);

  // Mode 4: Transfer Chain
  $("#btn-start-chain").addEventListener("click", startSoloTransferChain);
  $("#btn-chain-restart").addEventListener("click", () => {
    if (state.chain && state.chain.kind === "random_quiz") startRandomClueQuiz();
    else startSoloTransferChain();
  });
  $("#btn-ch-hint").addEventListener("click", unlockChainHint);
  $("#btn-ch-skip").addEventListener("click", skipChainQuestion);
  $("#btn-ch-next").addEventListener("click", nextChainQuestion);
  $("#ch-guess-input").addEventListener("input", onChainGuessInput);

  // Mode 4: Higher or Lower
  $("#btn-hl-value").addEventListener("click", () => startHigherOrLower("value"));
  $("#btn-hl-rating").addEventListener("click", () => startHigherOrLower("rating"));
  $("#btn-hl-higher").addEventListener("click", () => answerHigherOrLower("higher"));
  $("#btn-hl-lower").addEventListener("click", () => answerHigherOrLower("lower"));
  $("#btn-hl-restart").addEventListener("click", () => startHigherOrLower(state.hlMetric));

  // Mode 5: Online
  $("#btn-create-room").addEventListener("click", createOnlineRoom);
  $("#btn-join-room").addEventListener("click", () => {
    const code = $("#input-room-code").value.trim().toUpperCase();
    if (!code) return showToast("Lütfen geçerli bir oda kodu gir!", true);
    connectToRoom(code);
  });

  $("#btn-copy-invite").addEventListener("click", () => {
    const url = `${window.location.origin}/#join=${state.roomCode}`;
    navigator.clipboard.writeText(url).then(
      () => showToast("Davet linki kopyalandı! Arkadaşlarına gönderebilirsin."),
      () => showToast(`Oda Kodu: ${state.roomCode}`)
    );
  });

  $("#btn-host-start").addEventListener("click", () => sendWS({ type: "start_draft" }));

  // Chat forms
  ["lobby", "draft", "mystery", "chain"].forEach((prefix) => {
    const form = $(`#${prefix}-chat-form`);
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = $(`#${prefix}-chat-input`);
      const text = input.value.trim();
      if (!text) return;
      sendWS({ type: "chat", text });
      input.value = "";
    });
  });

  // Modals
  $("#btn-close-picker").addEventListener("click", closePicker);
  $("#picker-backdrop").addEventListener("click", closePicker);
  $("#btn-close-mystery").addEventListener("click", closeMysteryModal);
  $("#mystery-backdrop").addEventListener("click", closeMysteryModal);

  // Mystery XI buttons
  $("#btn-unlock-clue").addEventListener("click", unlockExtraClue);
  $("#btn-mystery-skip").addEventListener("click", skipMysterySlot);
  $("#btn-mystery-new").addEventListener("click", startSoloMysteryXI);
  $("#btn-mystery-reveal-all").addEventListener("click", revealAllMystery);
  $("#my-guess-input").addEventListener("input", onMysteryGuessInput);

  // Club browser buttons
  $("#btn-close-club-detail").addEventListener("click", () => $("#club-detail").classList.add("hidden"));
  $("#btn-play-club-match").addEventListener("click", playSoloClubMatch);

  // Draft Actions
  $("#btn-auto-fill").addEventListener("click", autoFillDraft);
  $("#btn-finish-draft").addEventListener("click", finishDraft);

  $("#btn-match-pause").addEventListener("click", toggleMatchPause);

  // Match Tactics & Emojis
  $$(".tactic-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".tactic-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const tactic = btn.dataset.tactic;
      if (window.pitch2D) window.pitch2D.setTactic(state.liveUserSide || "home", tactic);
      if (state.mode === "online") {
        sendWS({ type: "set_tactic", tactic });
      } else if (state.soloWs && state.soloWs.readyState === WebSocket.OPEN) {
        state.soloWs.send(JSON.stringify({ type: "set_tactic", tactic }));
      }
    });
  });

  $$(".style-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".style-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const style = btn.dataset.style;
      if (window.pitch2D) window.pitch2D.setStyle(state.liveUserSide || "home", style);
      if (state.mode === "online") {
        sendWS({ type: "set_style", style });
      } else if (state.soloWs && state.soloWs.readyState === WebSocket.OPEN) {
        state.soloWs.send(JSON.stringify({ type: "set_style", style }));
      }
      showToast(`🧠 Oyun Stili: ${btn.textContent}`);
    });
  });

  $$(".speed-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".speed-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const speed = Number(btn.dataset.speed || 1);
      if (window.pitch2D) window.pitch2D.setSpeed(speed);
      if (state.soloWs && state.soloWs.readyState === WebSocket.OPEN) {
        state.soloWs.send(JSON.stringify({ type: "set_speed", speed }));
      }
    });
  });

  $$(".emoji-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (state.mode === "online") sendWS({ type: "react", emoji: btn.dataset.emoji });
    });
  });

  $("#btn-next-solo-round").addEventListener("click", () => {
    state.soloRound += 1;
    startSoloMatch();
  });

  $("#btn-rematch").addEventListener("click", () => sendWS({ type: "rematch" }));
}

function resetToHome() {
  if (state.ws) { state.ws.close(); state.ws = null; }
  if (state.soloWs) { state.soloWs.close(); state.soloWs = null; }
  if (window.pitch2D) window.pitch2D.stop();
  state.mode = null;
  state.roomCode = null;
  state.isHost = false;
  state.room = null;
  state.formation = null;
  state.starters = {};
  state.subs = {};
  state.soloOffersCache = {};
  state.swapSourceKey = null;
  state.isReady = false;
  state.soloClubMatch = false;
  window.location.hash = "";
  if (typeof CareerMode !== "undefined") CareerMode.updateHomeButton();
  showView("home");
}

// ==================== MODE 1 & 2A: SOLO / AUTHENTIC DRAFT ====================

function startSoloDraft(allowSpecials, leaguePool = "all_europe") {
  getUsername();
  state.mode = "solo";
  state.soloClubMatch = false;
  state.allowSpecials = allowSpecials;
  state.leaguePool = leaguePool;
  state.formation = null;
  state.starters = {};
  state.subs = {};
  state.soloOffersCache = {};
  state.swapSourceKey = null;
  state.isReady = false;
  state.soloRound = 1;

  const allFormations = Object.keys(state.meta.formations);
  const shuffled = [...allFormations].sort(() => Math.random() - 0.5).slice(0, 5);
  renderFormationChoices(shuffled);
  showView("formation");
}

async function soloUpdateMetrics() {
  const res = await fetch("/api/solo/metrics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      formation: state.formation,
      starters: state.starters,
      subs: state.subs,
    }),
  });
  state.metrics = await res.json();
  renderDraftBoard();
}

async function startSoloMatch(customHome = null, customAway = null, bannerOverride = null, userSide = "home") {
  const roundNames = {
    1: "SON 16 TURU",
    2: "ÇEYREK FİNAL",
    3: "YARI FİNAL",
    4: "🏆 SÜPER LİG FC 27 DRAFT FİNALİ",
  };

  let homeData = customHome;
  let awayData = customAway;

  if (!homeData) {
    homeData = {
      name: state.username,
      formation: state.formation,
      starters: state.starters,
      subs: state.subs,
      metrics: state.metrics,
    };
  }
  if (!awayData) {
    const res = await fetch("/api/solo/ai-squad", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        difficulty: state.soloRound,
        allowSpecials: state.allowSpecials,
        leaguePool: state.leaguePool || "all_europe",
      }),
    });
    awayData = await res.json();
  }

  const myTeamData = userSide === "away" ? awayData : homeData;
  state.matchPaused = false;
  state.liveUserSide = userSide;
  state.liveMyTeamName = myTeamData.name || "";
  state.liveHomeStarters = JSON.parse(JSON.stringify(myTeamData.starters || {}));
  state.liveHomeSubs = Object.values(myTeamData.subs || {}).filter(Boolean);
  state.liveSubsLeft = 5;
  state.liveSubOutSlot = null;

  const homeNames = Object.values(homeData.starters || {}).map((p) => p.name);
  const awayNames = Object.values(awayData.starters || {}).map((p) => p.name);
  prepareMatchView(bannerOverride || roundNames[state.soloRound] || "SÜPER LİG FC 27 MAÇI", false, homeNames, awayNames);
  $("#btn-match-pause").classList.remove("hidden");
  $("#btn-match-pause").textContent = "⏸️ Durdur & Değişiklik";
  renderLiveSubPanel();
  showView("match");

  const proto = location.protocol === "https:" ? "wss" : "ws";
  const ws = new WebSocket(`${proto}://${location.host}/ws/solo-match`);
  state.soloWs = ws;

  ws.onopen = () => {
    ws.send(JSON.stringify({ home: homeData, away: awayData, userSide }));
    const initStyle = myTeamData.defaultStyle || "balanced";
    if (initStyle !== "balanced") {
      ws.send(JSON.stringify({ type: "set_style", style: initStyle }));
      if (window.pitch2D) window.pitch2D.setStyle(userSide, initStyle);
      $$(".style-btn").forEach((b) => b.classList.toggle("active", b.dataset.style === initStyle));
    }
  };

  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.type === "match_start" || msg.type === "match_tick") {
      updateMatchUI(msg.state, msg.event);
    } else if (msg.type === "match_end") {
      updateMatchUI(msg.state, null);
      handleSoloMatchEnd(msg.state);
    }
  };
}

function handleSoloMatchEnd(mState) {
  if (window.pitch2D) window.pitch2D.stop();
  const panel = $("#post-match-panel");
  panel.classList.remove("hidden");
  $("#standings-wrap").classList.add("hidden");
  $("#btn-rematch").classList.add("hidden");
  $("#btn-career-return").classList.add("hidden");
  const nextBtn = $("#btn-next-solo-round");

  if (state.mode === "career_cup_match") {
    nextBtn.classList.add("hidden");
    $("#btn-career-return").classList.remove("hidden");
    CareerMode.completeCupMatchAfter2D(state.careerCupEvent, mState.homeScore, mState.awayScore);
    $("#post-match-title").textContent = `🌍 Kupa Maçı Sonucu: ${mState.homeName} ${mState.homeScore} - ${mState.awayScore} ${mState.awayName}`;
    return;
  }

  if (state.mode === "career_match") {
    nextBtn.classList.add("hidden");
    $("#btn-career-return").classList.remove("hidden");
    CareerMode.completeWeekAfterMyMatch(mState.homeScore, mState.awayScore);
    $("#post-match-title").textContent = `🏟️ Maç Sonucu: ${mState.homeName} ${mState.homeScore} - ${mState.awayScore} ${mState.awayName}`;
    return;
  }

  if (state.soloClubMatch) {
    nextBtn.classList.add("hidden");
    $("#post-match-title").textContent = `🏟️ Maç Sonucu: ${mState.homeName} ${mState.homeScore} - ${mState.awayScore} ${mState.awayName}`;
    return;
  }

  const won = mState.homeScore >= mState.awayScore;
  if (won) {
    if (state.soloRound >= 4) {
      $("#post-match-title").textContent = "🏆 ŞAMPİYON OLDUN! SÜPER LİG FC 27 KUPASI SENİN!";
      nextBtn.classList.add("hidden");
    } else {
      const tieNote = mState.homeScore === mState.awayScore ? " (Penaltılarla Tur Atladın!)" : "";
      $("#post-match-title").textContent = `🎉 Galibiyet!${tieNote} Tur ${state.soloRound}/4 Geçildi!`;
      nextBtn.classList.remove("hidden");
    }
  } else {
    $("#post-match-title").textContent = `😔 Tur ${state.soloRound}'de Elendin (${mState.homeScore}-${mState.awayScore})`;
    nextBtn.classList.add("hidden");
  }
}

// ==================== MODE 2B: 18 GÜNCEL SÜPER LİG TAKIMI ====================

async function loadClubsForLeague(leagueId) {
  const res = await fetch(`/api/clubs?league=${encodeURIComponent(leagueId || "TUR_1")}`);
  state.clubsList = (await res.json()).clubs;
  renderClubsGrid(state.clubsBrowserMode || "browse");
}

function renderClubsGrid(modeType) {
  const isOnlineSelect = modeType === "online" || modeType === true;
  const isCareerSelect = modeType === "career";
  const grid = $("#clubs-grid");
  grid.innerHTML = "";
  state.clubsList.forEach((c) => {
    const tile = document.createElement("div");
    tile.className = "club-tile";
    tile.innerHTML = `
      <div class="club-tile-top">
        <span class="club-tile-crest" style="background:${c.colors[0]};color:${c.colors[1]}">${c.short}</span>
        <span class="club-tile-ovr">${c.ovr}</span>
      </div>
      <div class="club-tile-name">${c.name}</div>
      <div class="club-tile-meta">⭐ ${c.starPlayer} (${c.starOvr})</div>
      <div class="club-tile-meta">💰 Kadro: €${c.totalValue}M • ${c.playerCount} Oyuncu</div>
    `;
    tile.addEventListener("click", () => {
      if (isOnlineSelect) {
        sendWS({ type: "select_real_club", club: c.code });
        showToast(`${c.name} seçildi! Diğer oyuncular bekleniyor...`);
      } else if (isCareerSelect) {
        CareerMode.startNewCareer(c.code);
      } else {
        openClubDetail(c.code);
      }
    });
    grid.appendChild(tile);
  });
}

async function openClubsBrowser(modeType = "browse") {
  getUsername();
  state.clubsBrowserMode = modeType;
  const isOnlineSelect = modeType === "online" || modeType === true;
  const isCareerSelect = modeType === "career";
  if (!isOnlineSelect && !isCareerSelect) state.mode = "clubs";
  $("#club-detail").classList.add("hidden");

  const leagueBar = $("#clubs-league-bar");
  const leagueSel = $("#clubs-league-filter");
  if (leagueSel && state.meta.leagues) {
    leagueSel.innerHTML = state.meta.leagues
      .map((lg) => `<option value="${lg.id}">${lg.name} (${lg.clubCount} Takım)</option>`)
      .join("");
    leagueSel.value = "TUR_1";
  }
  if (leagueBar) leagueBar.classList.toggle("hidden", isCareerSelect);

  if (isOnlineSelect) {
    $("#clubs-view-title").textContent = "Online Maç İçin Avrupa veya Süper Lig Takımını Seç!";
    $("#clubs-view-sub").textContent = "23 Avrupa liginden istediğin kulübü seçip arkadaşlarına karşı 2D canlı maça çık!";
  } else if (isCareerSelect) {
    $("#clubs-view-title").textContent = "💼 Kariyer Modu: Yöneteceğin Süper Lig Takımını Seç!";
    $("#clubs-view-sub").textContent = "18 güncel 2026–27 Süper Lig takımından birinin başına geç, Türkiye Kupası ve UEFA Avrupa Kupaları'nda zafere ulaş!";
  } else {
    $("#clubs-view-title").textContent = "2026–27 Tüm Avrupa Ligleri & Süper Lig (412 Takım)";
    $("#clubs-view-sub").textContent = "Lig seç, istediğin kulübün 10.12.2026 güncel FC 27 kadrosunu ve piyasa değerlerini incele ya da 2D maça çık!";
  }

  await loadClubsForLeague("TUR_1");
  showView("clubs");
}

async function openClubDetail(clubCode) {
  const res = await fetch(`/api/clubs/${clubCode}/squad`);
  const sq = await res.json();
  state.selectedClubSquad = sq;

  $("#cd-name").textContent = sq.name;
  $("#cd-meta").textContent = `FC 27 Reyting: ${sq.metrics.ovr} OVR • ${sq.metrics.chem}/33 Kimya • İlk 11 Değeri: €${sq.metrics.totalValue}M`;

  const oppSel = $("#cd-opponent");
  oppSel.innerHTML = state.clubsList
    .filter((c) => c.code !== clubCode)
    .map((c) => `<option value="${c.code}">Rakip: ${c.name} (${c.ovr} OVR)</option>`)
    .join("");

  const tbody = $("#cd-roster-body");
  tbody.innerHTML = sq.roster
    .map(
      (p) => `
      <tr>
        <td><strong>${p.pos}</strong></td>
        <td>${escapeHtml(p.name)}</td>
        <td class="roster-ovr">${p.ovr}</td>
        <td class="roster-val">${formatMoney(p.value)}</td>
        <td>${escapeHtml(p.prevClub)}</td>
        <td>${p.age}</td>
        <td>${p.flag} ${p.nationName}</td>
      </tr>
    `
    )
    .join("");

  const drawer = $("#club-detail");
  drawer.classList.remove("hidden");
  drawer.scrollIntoView({ behavior: "smooth" });
}

async function playSoloClubMatch() {
  if (!state.selectedClubSquad) return;
  const oppCode = $("#cd-opponent").value;
  const oppRes = await fetch(`/api/clubs/${oppCode}/squad`);
  const oppSq = await oppRes.json();

  state.soloClubMatch = true;
  startSoloMatch(
    state.selectedClubSquad,
    oppSq,
    `🏟️ TRENDYOL SÜPER LİG: ${state.selectedClubSquad.name} vs ${oppSq.name}`
  );
}

// ==================== MODE 3: İPUÇLU KADRO BİLMECE (MYSTERY XI) ====================

async function startSoloMysteryXI() {
  getUsername();
  state.mode = "mystery";
  const clueFocus = $("#mystery-focus").value;
  const difficulty = $("#mystery-diff").value;

  const res = await fetch("/api/mystery-xi/new", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clueFocus, difficulty }),
  });
  const puzzle = await res.json();
  initMysteryBoard(puzzle, false);
}

function initMysteryBoard(puzzle, isOnline) {
  const states = {};
  Object.keys(puzzle.slots).forEach((sid) => {
    states[sid] = { solved: false, skipped: false, cluesUnlocked: 1, pts: 0 };
  });
  state.mystery = { puzzle, states, score: 0, correct: 0 };

  $("#mystery-layout").classList.toggle("solo-mode", !isOnline);
  $("#mystery-sidebar").classList.toggle("hidden", !isOnline);
  $("#btn-mystery-new").classList.toggle("hidden", isOnline);
  $("#btn-mystery-reveal-all").classList.toggle("hidden", isOnline);

  renderMysteryBoard();
  showView("mystery");
}

function getSlotClueList(slotObj) {
  const p = slotObj.player;
  const ratingClue = { label: "⭐ EA FC 27 Reytingi", value: `${p.ovr} OVR (${p.pos})` };
  const valueClue = { label: "💰 Transfermarkt Piyasa Değeri", value: `${formatMoney(p.value)} (${p.age} yaş)` };
  const transferClue = { label: "✈️ Geldiği Takım (Önceki Kulüp)", value: p.prevClub };
  const nationClue = { label: "🌍 Ülke", value: `${p.flag} ${p.nationName}` };
  const initials = p.name.split(" ").map((w) => w[0] + ".").join(" ");
  const clubClue = { label: "🏟️ Güncel Kulüp & Baş Harf", value: `${p.clubName} (${initials})` };

  if (slotObj.focus === "value") return [valueClue, ratingClue, transferClue, nationClue, clubClue];
  if (slotObj.focus === "transfer") return [transferClue, ratingClue, valueClue, nationClue, clubClue];
  return [ratingClue, valueClue, transferClue, nationClue, clubClue];
}

function getShortPitchClue(slotObj) {
  const p = slotObj.player;
  if (slotObj.focus === "value") return formatMoney(p.value);
  if (slotObj.focus === "transfer") return p.prevClub;
  return `${p.ovr} OVR`;
}

function renderMysteryBoard() {
  if (!state.mystery) return;
  const { puzzle, states, score, correct } = state.mystery;
  const doneCount = Object.values(states).filter((s) => s.solved || s.skipped).length;

  $("#my-score").textContent = score;
  $("#my-solved").textContent = `${doneCount} / 11`;
  $("#my-correct").textContent = correct;

  const container = $("#mystery-pitch-slots");
  container.innerHTML = "";

  Object.values(puzzle.slots).forEach((sl) => {
    const st = states[sl.slotId];
    const wrapper = document.createElement("div");
    wrapper.className = "pitch-slot";
    wrapper.style.left = `${sl.x}%`;
    wrapper.style.top = `${sl.y}%`;

    if (st.solved || st.skipped) {
      wrapper.innerHTML = renderMiniCardHTML(sl.player, st.solved ? 3 : 0, st.skipped);
    } else {
      wrapper.innerHTML = `
        <div class="mystery-slot-card">
          <span class="m-pos">${sl.pos}</span>
          <span class="m-q">?</span>
          <span class="m-clue">${escapeHtml(getShortPitchClue(sl))}</span>
        </div>
      `;
      wrapper.addEventListener("click", () => openMysteryModal(sl.slotId));
    }
    container.appendChild(wrapper);
  });

  if (state.mode === "online") {
    renderMysterySidebarPlayers();
  }
}

function openMysteryModal(slotId) {
  state.activeMysterySlot = slotId;
  const sl = state.mystery.puzzle.slots[slotId];
  $("#my-modal-pos").textContent = sl.pos;
  $("#my-guess-input").value = "";
  $("#my-suggestions").innerHTML = "";
  $("#my-feedback").textContent = "";
  renderMysteryClues();
  $("#mystery-modal").classList.remove("hidden");
  setTimeout(() => $("#my-guess-input").focus(), 50);
}

function closeMysteryModal() {
  $("#mystery-modal").classList.add("hidden");
  state.activeMysterySlot = null;
}

function renderMysteryClues() {
  const slotId = state.activeMysterySlot;
  if (!slotId) return;
  const sl = state.mystery.puzzle.slots[slotId];
  const st = state.mystery.states[slotId];
  const clues = getSlotClueList(sl);

  const pts = Math.max(20, 120 - st.cluesUnlocked * 20);
  $("#my-potential-pts").textContent = `Kazanılacak: ${pts} Puan`;
  $("#btn-unlock-clue").disabled = st.cluesUnlocked >= clues.length;

  $("#my-clues-list").innerHTML = clues
    .map((c, idx) => {
      const unlocked = idx < st.cluesUnlocked;
      return `
        <div class="clue-item ${unlocked ? "" : "locked"}">
          <span class="clue-label">${c.label}</span>
          <span class="clue-val">${unlocked ? escapeHtml(c.value) : "🔒 Kilitli"}</span>
        </div>
      `;
    })
    .join("");
}

function unlockExtraClue() {
  const slotId = state.activeMysterySlot;
  if (!slotId) return;
  const st = state.mystery.states[slotId];
  if (st.cluesUnlocked < 5) {
    st.cluesUnlocked += 1;
    renderMysteryClues();
  }
}

function onMysteryGuessInput(e) {
  const q = normalizeTR(e.target.value.trim());
  const box = $("#my-suggestions");
  if (q.length < 2) {
    box.innerHTML = "";
    return;
  }
  const matches = state.meta.basePlayers
    .filter((p) => normalizeTR(p.name).includes(q))
    .slice(0, 7);

  box.innerHTML = "";
  matches.forEach((p) => {
    const div = document.createElement("div");
    div.className = "sug-item";
    div.innerHTML = `<span><strong>${escapeHtml(p.name)}</strong> (${p.pos})</span><span class="muted">${p.clubShort}</span>`;
    div.addEventListener("click", () => submitMysteryGuess(p));
    box.appendChild(div);
  });
}

function submitMysteryGuess(guessedPlayer) {
  const slotId = state.activeMysterySlot;
  if (!slotId) return;
  const sl = state.mystery.puzzle.slots[slotId];
  const st = state.mystery.states[slotId];

  if (guessedPlayer.id === sl.player.id) {
    const pts = Math.max(20, 120 - st.cluesUnlocked * 20);
    st.solved = true;
    st.pts = pts;
    state.mystery.score += pts;
    state.mystery.correct += 1;
    showToast(`🎯 Doğru! ${sl.player.name} (+${pts} puan)`);
    closeMysteryModal();
    renderMysteryBoard();
    syncOnlineMystery();
  } else {
    $("#my-feedback").textContent = `❌ ${guessedPlayer.name} değil! Tekrar dene veya ekstra ipucu aç.`;
    $("#my-guess-input").value = "";
    $("#my-suggestions").innerHTML = "";
  }
}

function skipMysterySlot() {
  const slotId = state.activeMysterySlot;
  if (!slotId) return;
  const sl = state.mystery.puzzle.slots[slotId];
  state.mystery.states[slotId].skipped = true;
  showToast(`Cevap: ${sl.player.name} (${sl.player.clubName})`, true);
  closeMysteryModal();
  renderMysteryBoard();
  syncOnlineMystery();
}

function openRandomMysterySlot() {
  if (!state.mystery) return;
  const unsolved = Object.keys(state.mystery.states).filter(
    (sid) => !state.mystery.states[sid].solved && !state.mystery.states[sid].skipped
  );
  if (!unsolved.length) {
    return showToast("Tüm 11 bölge zaten çözüldü! Yeni kadro açabilirsin.");
  }
  const randomId = unsolved[Math.floor(Math.random() * unsolved.length)];
  openMysteryModal(randomId);
}

function revealAllMystery() {
  if (!state.mystery) return;
  Object.values(state.mystery.states).forEach((s) => {
    if (!s.solved) s.skipped = true;
  });
  renderMysteryBoard();
  showToast(`Kadro açıldı! Toplam Puanın: ${state.mystery.score}`);
}

function syncOnlineMystery() {
  if (state.mode !== "online" || !state.mystery) return;
  const doneCount = Object.values(state.mystery.states).filter((s) => s.solved || s.skipped).length;
  sendWS({
    type: "mystery_progress",
    score: state.mystery.score,
    solved: state.mystery.correct,
    done: doneCount >= 11,
  });
}

function renderMysterySidebarPlayers() {
  if (!state.room) return;
  const ul = $("#mystery-room-players");
  ul.innerHTML = "";
  const sorted = [...state.room.players].sort((a, b) => b.mysteryScore - a.mysteryScore);
  sorted.forEach((p, idx) => {
    const li = document.createElement("li");
    li.className = p.mysteryDone ? "is-ready" : "";
    li.innerHTML = `
      <div class="mpl-top">
        <span>#${idx + 1} ${escapeHtml(p.name)}</span>
        <span>${p.mysteryScore} Puan</span>
      </div>
      <div class="mpl-sub">${p.mysterySolved}/11 Doğru ${p.mysteryDone ? "• ✅ BİTİRDİ" : "• Çözüyor..."}</div>
    `;
    ul.appendChild(li);
  });
}

// ==================== MODE 4: TRANSFER ZİNCİRİ & RASTGELE SORU YAĞMURU ====================

async function startSoloTransferChain() {
  getUsername();
  state.mode = "chain";
  const res = await fetch("/api/transfer-chain/new?rounds=10");
  const quiz = await res.json();
  initChainStage("transfer_chain", quiz.questions, false);
}

function startRandomClueQuiz() {
  getUsername();
  state.mode = "chain";
  const pool = [...state.meta.basePlayers].sort(() => Math.random() - 0.5);
  initChainStage("random_quiz", pool, false);
}

function initChainStage(kind, questions, isOnline) {
  state.chain = {
    kind,
    questions,
    idx: 0,
    score: 0,
    correct: 0,
    hints: 0,
    solvedCurrent: false,
    isOnline,
    randomFocus: "rating",
  };

  $("#chain-layout").classList.toggle("solo-mode", !isOnline);
  $("#chain-sidebar").classList.toggle("hidden", !isOnline);
  $("#btn-chain-restart").classList.toggle("hidden", isOnline);

  renderChainQuestion();
  showView("chain");
}

function renderChainQuestion() {
  const ch = state.chain;
  if (!ch) return;

  if (ch.idx >= ch.questions.length) {
    if (ch.kind === "random_quiz") {
      ch.questions = [...state.meta.basePlayers].sort(() => Math.random() - 0.5);
      ch.idx = 0;
    } else {
      $("#ch-chain-flow").innerHTML = "";
      $("#ch-clues-box").innerHTML = "";
      $("#ch-title").textContent = `🏁 Tamamlandı! Toplam Puan: ${ch.score} (${ch.correct}/${ch.questions.length} Doğru)`;
      $("#ch-guess-input").disabled = true;
      $("#btn-ch-hint").disabled = true;
      $("#btn-ch-skip").classList.add("hidden");
      $("#btn-ch-next").classList.add("hidden");
      if (ch.isOnline) {
        sendWS({ type: "mystery_progress", score: ch.score, solved: ch.correct, done: true });
      }
      return;
    }
  }

  const p = ch.questions[ch.idx];
  const isRandom = ch.kind === "random_quiz";
  if (ch.hints === 0 && !ch.solvedCurrent && isRandom) {
    const focuses = ["rating", "value", "transfer", "chain", "nation"];
    ch.randomFocus = focuses[Math.floor(Math.random() * focuses.length)];
  }

  $("#ch-score").textContent = ch.score;
  $("#ch-round").textContent = isRandom ? `Soru #${ch.idx + 1}` : `${ch.idx + 1} / ${ch.questions.length}`;
  $("#ch-correct").textContent = ch.correct;
  $("#ch-guess-input").disabled = ch.solvedCurrent;
  $("#ch-guess-input").value = "";
  $("#ch-suggestions").innerHTML = "";
  $("#ch-feedback").textContent = "";
  $("#btn-ch-skip").classList.toggle("hidden", ch.solvedCurrent);
  $("#btn-ch-next").classList.toggle("hidden", !ch.solvedCurrent);

  const pts = Math.max(20, 100 - ch.hints * 20);
  $("#ch-pts-badge").textContent = `Kazanılacak: ${pts} Puan`;

  const flowEl = $("#ch-chain-flow");
  const cluesEl = $("#ch-clues-box");

  if (!isRandom || ch.randomFocus === "chain") {
    $("#ch-badge").textContent = isRandom ? "🎲 RASTGELE İPUCU • TRANSFER ZİNCİRİ" : "✈️ TRANSFER ZİNCİRİ";
    $("#ch-title").textContent = "Bu Transfer Zinciri Hangi Süper Lig Futbolcusuna Ait?";
    const clubs = p.career || [p.prevClub, p.clubName];
    flowEl.innerHTML = clubs
      .map((c, i) => {
        const isLast = i === clubs.length - 1;
        const node = `<span class="chain-node ${isLast ? "current" : ""}">${escapeHtml(c)}</span>`;
        return isLast ? node : `${node}<span class="chain-arrow">➡️</span>`;
      })
      .join("");

    const extraHints = [
      { label: "📍 Mevki", value: p.pos },
      { label: "🌍 Ülke & Yaş", value: `${p.flag} ${p.nationName} • ${p.age} yaş` },
      { label: "⭐ FC 27 Reyting & Değer", value: `${p.ovr} OVR • ${formatMoney(p.value)}` },
      { label: "🔤 Baş Harfler", value: p.name.split(" ").map((w) => w[0] + ".").join(" ") },
    ];
    $("#btn-ch-hint").disabled = ch.solvedCurrent || ch.hints >= extraHints.length;
    cluesEl.innerHTML = extraHints
      .map((h, i) => {
        const open = i < ch.hints || ch.solvedCurrent;
        return `<div class="clue-item ${open ? "" : "locked"}">
          <span class="clue-label">${h.label}</span>
          <span class="clue-val">${open ? escapeHtml(h.value) : "🔒 Kilitli"}</span>
        </div>`;
      })
      .join("");
  } else {
    flowEl.innerHTML = "";
    $("#ch-badge").textContent = "🎲 RASTGELE SORU YAĞMURU (18 TAKIM)";
    $("#ch-title").textContent = "İpuçlarından Bu Süper Lig Futbolcusunu Bil!";
    const cRating = { label: "⭐ EA FC 27 Reytingi & Mevki", value: `${p.ovr} OVR (${p.pos})` };
    const cValue = { label: "💰 Transfermarkt Piyasa Değeri", value: `${formatMoney(p.value)} (${p.age} yaş)` };
    const cTransfer = { label: "✈️ Geldiği Takım", value: p.prevClub };
    const cNation = { label: "🌍 Ülke & Yaş", value: `${p.flag} ${p.nationName} • ${p.age} yaş` };
    const cClub = {
      label: "🏟️ Güncel Kulüp & Baş Harf",
      value: `${p.clubName} (${p.name.split(" ").map((w) => w[0] + ".").join(" ")})`,
    };

    let ordered = [cRating, cValue, cTransfer, cNation, cClub];
    if (ch.randomFocus === "value") ordered = [cValue, cRating, cTransfer, cNation, cClub];
    else if (ch.randomFocus === "transfer") ordered = [cTransfer, cRating, cValue, cNation, cClub];
    else if (ch.randomFocus === "nation") ordered = [cNation, cRating, cValue, cTransfer, cClub];

    const unlocked = 1 + ch.hints;
    $("#btn-ch-hint").disabled = ch.solvedCurrent || unlocked >= ordered.length;
    cluesEl.innerHTML = ordered
      .map((h, i) => {
        const open = i < unlocked || ch.solvedCurrent;
        return `<div class="clue-item ${open ? "" : "locked"}">
          <span class="clue-label">${h.label}</span>
          <span class="clue-val">${open ? escapeHtml(h.value) : "🔒 Kilitli"}</span>
        </div>`;
      })
      .join("");
  }

  if (ch.isOnline) renderChainSidebarPlayers();
  if (!ch.solvedCurrent) setTimeout(() => $("#ch-guess-input").focus(), 40);
}

function unlockChainHint() {
  if (!state.chain || state.chain.solvedCurrent) return;
  state.chain.hints += 1;
  renderChainQuestion();
}

async function onChainGuessInput(e) {
  const raw = e.target.value.trim();
  const box = $("#ch-suggestions");
  if (raw.length < 2) {
    box.innerHTML = "";
    return;
  }
  const res = await fetch(`/api/players/search?q=${encodeURIComponent(raw)}&limit=7`);
  const matches = (await res.json()).players || [];
  box.innerHTML = "";
  matches.forEach((p) => {
    const div = document.createElement("div");
    div.className = "sug-item";
    div.innerHTML = `<span><strong>${escapeHtml(p.name)}</strong> (${p.pos})</span><span class="muted">${p.clubShort}</span>`;
    div.addEventListener("click", () => submitChainGuess(p));
    box.appendChild(div);
  });
}

function submitChainGuess(guessed) {
  const ch = state.chain;
  if (!ch || ch.solvedCurrent) return;
  const target = ch.questions[ch.idx];
  if (guessed.id === target.id) {
    const pts = Math.max(20, 100 - ch.hints * 20);
    ch.score += pts;
    ch.correct += 1;
    ch.solvedCurrent = true;
    showToast(`🎯 Doğru! ${target.name} (+${pts} Puan)`);
    renderChainQuestion();
    $("#ch-feedback").style.color = "var(--emerald)";
    $("#ch-feedback").textContent = `✅ Doğru Cevap: ${target.name} (${target.clubName} • ${target.ovr} OVR • ${formatMoney(target.value)})`;
    if (ch.isOnline) {
      sendWS({ type: "mystery_progress", score: ch.score, solved: ch.correct, done: false });
    }
  } else {
    $("#ch-feedback").style.color = "var(--danger)";
    $("#ch-feedback").textContent = `❌ ${guessed.name} değil! Tekrar dene veya ipucu aç.`;
    $("#ch-guess-input").value = "";
    $("#ch-suggestions").innerHTML = "";
  }
}

function skipChainQuestion() {
  const ch = state.chain;
  if (!ch || ch.solvedCurrent) return;
  const target = ch.questions[ch.idx];
  ch.solvedCurrent = true;
  renderChainQuestion();
  $("#ch-feedback").style.color = "var(--gold)";
  $("#ch-feedback").textContent = `🏳️ Cevap: ${target.name} (${target.clubName} • ${target.ovr} OVR • ${formatMoney(target.value)})`;
}

function nextChainQuestion() {
  if (!state.chain) return;
  state.chain.idx += 1;
  state.chain.hints = 0;
  state.chain.solvedCurrent = false;
  renderChainQuestion();
}

function renderChainSidebarPlayers() {
  if (!state.room) return;
  const ul = $("#chain-room-players");
  ul.innerHTML = "";
  const sorted = [...state.room.players].sort((a, b) => b.mysteryScore - a.mysteryScore);
  sorted.forEach((p, idx) => {
    const li = document.createElement("li");
    li.className = p.mysteryDone ? "is-ready" : "";
    li.innerHTML = `
      <div class="mpl-top">
        <span>#${idx + 1} ${escapeHtml(p.name)}</span>
        <span>${p.mysteryScore} Puan</span>
      </div>
      <div class="mpl-sub">${p.mysterySolved}/10 Doğru ${p.mysteryDone ? "• ✅ BİTİRDİ" : "• Çözüyor..."}</div>
    `;
    ul.appendChild(li);
  });
}

// ==================== MODE 5: HIGHER OR LOWER ====================

function startHigherOrLower(metric) {
  state.mode = "hl";
  state.hlMetric = metric;
  state.hlStreak = 0;
  state.hlLocked = false;

  const isVal = metric === "value";
  $("#hl-tag").textContent = isVal
    ? "💰 TRANSFERMARKT PİYASA DEĞERİ KAPIŞMASI"
    : "⭐ EA FC 27 REYTİNG KAPIŞMASI";
  $("#hl-title").textContent = isVal
    ? "Sağdaki Oyuncunun Piyasa Değeri Daha Yüksek mi?"
    : "Sağdaki Oyuncunun FC 27 Reytingi Daha Yüksek mi?";

  $("#hl-result").classList.add("hidden");
  $("#hl-controls").classList.remove("hidden");

  const pool = state.meta.basePlayers;
  state.hlLeft = pool[Math.floor(Math.random() * pool.length)];
  state.hlRight = pickDifferentPlayer(state.hlLeft);
  renderHL(false);
  showView("hl");
}

function pickDifferentPlayer(exclude) {
  const pool = state.meta.basePlayers.filter((p) => p.id !== exclude.id);
  return pool[Math.floor(Math.random() * pool.length)];
}

function renderHL(revealRight) {
  const isVal = state.hlMetric === "value";
  const bestKey = `sl_hl_best_${state.hlMetric}`;
  const best = Number(localStorage.getItem(bestKey) || 0);

  $("#hl-streak").textContent = state.hlStreak;
  $("#hl-best").textContent = best;

  const renderBox = (p, showMetric) => {
    const valStr = isVal ? formatMoney(p.value) : `${p.ovr} OVR`;
    return `
      ${renderLargeCardHTML(p, true)}
      <div class="hl-big-metric">${showMetric ? valStr : "?"}</div>
      <div class="muted">${p.clubName} • Geldiği: ${p.prevClub}</div>
    `;
  };

  $("#hl-left").innerHTML = renderBox(state.hlLeft, true);
  $("#hl-right").innerHTML = renderBox(state.hlRight, revealRight);
}

function answerHigherOrLower(choice) {
  if (state.hlLocked) return;
  state.hlLocked = true;

  const isVal = state.hlMetric === "value";
  const lv = isVal ? state.hlLeft.value : state.hlLeft.ovr;
  const rv = isVal ? state.hlRight.value : state.hlRight.ovr;
  const correct = choice === "higher" ? rv >= lv : rv <= lv;

  renderHL(true);

  if (correct) {
    state.hlStreak += 1;
    const bestKey = `sl_hl_best_${state.hlMetric}`;
    const best = Number(localStorage.getItem(bestKey) || 0);
    if (state.hlStreak > best) localStorage.setItem(bestKey, String(state.hlStreak));
    showToast(`✅ Doğru! Seri: ${state.hlStreak}`);
    setTimeout(() => {
      state.hlLeft = state.hlRight;
      state.hlRight = pickDifferentPlayer(state.hlLeft);
      state.hlLocked = false;
      renderHL(false);
    }, 1050);
  } else {
    $("#hl-controls").classList.add("hidden");
    $("#hl-result").classList.remove("hidden");
    $("#hl-result-text").textContent = `❌ Seri Bitti! Toplam Doğru Serin: ${state.hlStreak}`;
  }
}

// ==================== MODE 5: ONLINE ROOM FLOW ====================

async function createOnlineRoom() {
  getUsername();
  const mode = $("#select-room-mode").value;
  const allowSpecials = $("#online-specials").checked;
  const clueFocus = $("#online-clue-focus").value;
  const leaguePool = $("#online-league-pool")?.value || "all_europe";

  const res = await fetch("/api/rooms", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode, allowSpecials, clueFocus, leaguePool }),
  });
  const data = await res.json();
  connectToRoom(data.code);
}

function connectToRoom(code) {
  getUsername();
  state.mode = "online";
  state.roomCode = code;

  const proto = location.protocol === "https:" ? "wss" : "ws";
  const ws = new WebSocket(`${proto}://${location.host}/ws/room/${code}`);
  state.ws = ws;

  ws.onopen = () => sendWS({ type: "join", name: state.username, playerId: state.playerId });
  ws.onmessage = (ev) => handleRoomMessage(JSON.parse(ev.data));
  ws.onclose = () => {
    if (state.mode === "online" && state.roomCode) showToast("Oda bağlantısı kesildi.", true);
  };
}

function sendWS(payload) {
  if (state.ws && state.ws.readyState === WebSocket.OPEN) {
    state.ws.send(JSON.stringify(payload));
  }
}

function handleRoomMessage(msg) {
  switch (msg.type) {
    case "error":
      showToast(msg.message, true);
      break;

    case "joined":
      state.playerId = msg.playerId;
      state.isHost = msg.isHost;
      state.room = msg.room;
      $("#room-pill-code").textContent = state.roomCode;
      ["lobby", "draft", "mystery"].forEach((p) => {
        const el = $(`#${p}-chat-messages`);
        if (el) el.innerHTML = "";
      });
      renderLobby();
      showView("lobby");
      break;

    case "room_state":
      state.room = msg.room;
      const me = state.room.players.find((p) => p.id === state.playerId);
      if (me) state.isHost = me.isHost;
      renderLobby();
      renderDraftSidebarPlayers();
      if (state.room.phase === "mystery") {
        renderMysterySidebarPlayers();
        renderChainSidebarPlayers();
      }
      if (state.room.phase === "lobby" && !$("#view-lobby").classList.contains("active")) {
        state.formation = null;
        state.starters = {};
        state.subs = {};
        state.isReady = false;
        showView("lobby");
      }
      break;

    case "chat":
      appendChat(msg.sender, msg.text, msg.system);
      break;

    case "draft_started":
      state.formation = null;
      state.starters = {};
      state.subs = {};
      state.swapSourceKey = null;
      state.isReady = false;
      renderFormationChoices(msg.formationChoices);
      showView("formation");
      showToast("FC 27 Draft başladı! Dizilişini seç.");
      break;

    case "club_select_started":
      openClubsBrowser("online");
      showToast("Güncel Süper Lig takımını seç!");
      break;

    case "mystery_started":
      initMysteryBoard(msg.puzzle, true);
      showToast("Online İpuçlu Kadro Bilmece Yarışı başladı!");
      break;

    case "transfer_chain_started":
      initChainStage("transfer_chain", msg.quiz.questions, true);
      showToast("Online Transfer Zinciri Yarışı başladı!");
      break;

    case "mystery_finished":
      state.room = msg.room;
      const champ = msg.standings[0];
      showToast(`🏆 Bilmece Şampiyonu: ${champ.name} (${champ.mysteryScore} Puan)!`);
      if (state.isHost) {
        setTimeout(() => {
          if (confirm(`Yarış bitti! Şampiyon: ${champ.name} (${champ.mysteryScore} Puan). Lobiye dönülsün mü?`)) {
            sendWS({ type: "rematch" });
          }
        }, 1200);
      }
      break;

    case "formation_confirmed":
      state.formation = msg.formation;
      state.metrics = msg.metrics;
      openDraftScreen();
      break;

    case "offer":
      openPickerModal(msg.slotKey, msg.cards);
      break;

    case "squad_update":
      state.starters = msg.starters;
      state.subs = msg.subs;
      state.metrics = msg.metrics;
      closePicker();
      renderDraftBoard();
      break;

    case "fixture_announce":
      prepareMatchView(
        `ONLINE MAÇ ${msg.fixtureIndex}/${msg.totalFixtures}: ${msg.homeName} vs ${msg.awayName}`,
        true
      );
      showView("match");
      break;

    case "match_start":
    case "match_tick":
      updateMatchUI(msg.state, msg.event);
      break;

    case "match_end":
      updateMatchUI(msg.state, null);
      break;

    case "tactic_changed":
      showToast(`📋 ${msg.playerName} taktiğini "${msg.label}" olarak değiştirdi!`);
      break;

    case "reaction":
      spawnFloatingReaction(msg.sender, msg.emoji);
      break;

    case "tournament_finished":
      state.room = msg.room;
      showOnlineTournamentResults(msg.standings);
      break;
  }
}

function renderLobby() {
  if (!state.room) return;
  $("#lobby-code").textContent = state.room.code;
  const modeMap = {
    simultaneous: "FC 27 Serbest Draft VS",
    unique_pool: "FC 27 Tekil Havuz Draft (Aynı Oyuncu Çıkmaz)",
    authentic_draft: "Sadece Güncel FC 27 Base Draft",
    real_clubs: "Güncel 18 Süper Lig Takımı Maçı",
    mystery_xi: "Online İpuçlu Kadro Bilmece Yarışı",
    transfer_chain: "Online Transfer Zinciri Yarışı",
  };
  $("#lobby-mode-desc").textContent = modeMap[state.room.mode] || state.room.mode;
  $("#lobby-count").textContent = state.room.players.length;

  const ul = $("#lobby-players");
  ul.innerHTML = "";
  state.room.players.forEach((p) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span>${escapeHtml(p.name)} ${p.id === state.playerId ? "(Sen)" : ""}</span>
      ${p.isHost ? '<span class="host-tag">ODA KURUCUSU</span>' : '<span class="muted">Hazır</span>'}
    `;
    ul.appendChild(li);
  });

  $("#btn-host-start").classList.toggle("hidden", !state.isHost);
  $("#waiting-host-msg").classList.toggle("hidden", state.isHost);
}

function appendChat(sender, text, isSystem = false) {
  ["lobby-chat-messages", "draft-chat-messages", "mystery-chat-messages", "chain-chat-messages"].forEach((id) => {
    const box = $(`#${id}`);
    if (!box) return;
    const div = document.createElement("div");
    div.className = "chat-msg" + (isSystem ? " system" : "");
    div.innerHTML = isSystem ? text : `<strong>${escapeHtml(sender)}:</strong> ${escapeHtml(text)}`;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  });
}

// ==================== FORMATION & DRAFT BOARD ====================

function renderFormationChoices(keys) {
  const grid = $("#formation-grid");
  grid.innerHTML = "";

  keys.forEach((fkey) => {
    const f = state.meta.formations[fkey];
    if (!f) return;
    const card = document.createElement("div");
    card.className = "formation-card";
    const dots = f.slots.map((s) => `<div class="mini-dot" style="left:${s.x}%;top:${s.y}%"></div>`).join("");
    card.innerHTML = `
      <h3>${fkey}</h3>
      <div class="muted">${f.name}</div>
      <div class="mini-pitch">${dots}</div>
    `;
    card.addEventListener("click", () => {
      if (state.mode === "online") {
        sendWS({ type: "select_formation", formation: fkey });
      } else {
        state.formation = fkey;
        state.metrics = { ovr: 0, chem: 0, totalScore: 0, totalValue: 0, playerChem: {} };
        openDraftScreen();
      }
    });
    grid.appendChild(card);
  });
}

function openDraftScreen() {
  const isOnline = state.mode === "online";
  $(".draft-layout").classList.toggle("solo-mode", !isOnline);
  $("#draft-sidebar").classList.toggle("hidden", !isOnline);
  $("#btn-auto-fill").classList.toggle("hidden", isOnline);
  $("#btn-finish-draft").textContent = isOnline ? "Kadroyu Onayla (Hazır)" : "🏆 Turnuvaya Başla";
  renderDraftBoard();
  renderDraftSidebarPlayers();
  showView("draft");
}

function renderDraftSidebarPlayers() {
  if (!state.room) return;
  const ul = $("#draft-room-players");
  ul.innerHTML = "";
  state.room.players.forEach((p) => {
    const li = document.createElement("li");
    li.className = p.ready ? "is-ready" : "";
    li.innerHTML = `
      <div class="mpl-top">
        <span>${escapeHtml(p.name)}</span>
        <span>${p.ready ? "✅ HAZIR" : `${p.pickedCount}/16`}</span>
      </div>
      <div class="mpl-sub">${p.ovr} OVR • ${p.chem}/33 Kimya • ${p.formation || "Diziliş seçiyor"}</div>
    `;
    ul.appendChild(li);
  });
}

function renderDraftBoard() {
  if (!state.formation) return;
  const f = state.meta.formations[state.formation];
  const m = state.metrics;

  const pickedStarters = Object.keys(state.starters).length;
  const pickedSubs = Object.keys(state.subs).length;

  $("#hud-ovr").textContent = m.ovr || 0;
  $("#hud-chem").textContent = `${m.chem || 0} / 33`;
  $("#hud-value").textContent = `€${m.totalValue || 0}M`;
  $("#hud-form").textContent = state.formation;
  $("#hud-picked").textContent = `${pickedStarters + pickedSubs} / 16`;

  const finishBtn = $("#btn-finish-draft");
  finishBtn.disabled = pickedStarters < 11 || state.isReady;
  if (state.isReady) finishBtn.textContent = "✅ Kadro Onaylandı (Bekleniyor...)";

  const pitchSlots = $("#pitch-slots");
  pitchSlots.innerHTML = "";
  f.slots.forEach((slot) => {
    const wrapper = document.createElement("div");
    wrapper.className = "pitch-slot" + (state.swapSourceKey === slot.id ? " swap-selected" : "");
    wrapper.style.left = `${slot.x}%`;
    wrapper.style.top = `${slot.y}%`;

    const player = state.starters[slot.id];
    if (player) {
      const chem = (m.playerChem && m.playerChem[slot.id]) ?? 0;
      const inPos = player.pos === slot.pos || (player.alt || []).includes(slot.pos);
      wrapper.innerHTML = renderMiniCardHTML(player, chem, !inPos);
    } else {
      wrapper.innerHTML = `
        <div class="empty-slot">
          <span class="plus">+</span>
          <span class="pos-label">${slot.pos}</span>
        </div>
      `;
    }
    wrapper.addEventListener("click", () => handleSlotClick(slot.id, slot.pos));
    pitchSlots.appendChild(wrapper);
  });

  const bench = $("#bench-slots");
  bench.innerHTML = "";
  for (let i = 1; i <= 5; i++) {
    const sk = `sub${i}`;
    const wrapper = document.createElement("div");
    wrapper.className = "bench-slot" + (state.swapSourceKey === sk ? " swap-selected" : "");
    const player = state.subs[sk];
    if (player) {
      wrapper.innerHTML = renderMiniCardHTML(player, null, false);
    } else {
      wrapper.innerHTML = `
        <div class="empty-slot">
          <span class="plus">+</span>
          <span class="pos-label">YEDEK ${i}</span>
        </div>
      `;
    }
    wrapper.addEventListener("click", () => handleSlotClick(sk, "SUB"));
    bench.appendChild(wrapper);
  }
}

function rarityLabel(card) {
  if (card === "tots") return "TOTS";
  if (card === "totw") return "TOTW";
  if (card === "hero") return "HERO";
  return "";
}

function renderMiniCardHTML(p, chem, outOfPos) {
  const rib = rarityLabel(p.card);
  const chemDots =
    chem !== null
      ? `<div class="fc-chem-row">${[0, 1, 2]
          .map((i) => `<span class="chem-diamond ${i < chem ? "on" : ""}"></span>`)
          .join("")}</div>`
      : "";
  const shortName = p.name.split(" ").slice(-1)[0];
  return `
    <div class="fc-card mini ${p.card}">
      ${rib ? `<span class="card-rarity-ribbon">${rib}</span>` : ""}
      <div class="fc-card-top">
        <div class="fc-ovr-col">
          <span class="fc-ovr">${p.ovr}</span>
          <span class="fc-pos">${p.pos}</span>
        </div>
        <div class="fc-badges">
          <span class="fc-flag">${p.flag}</span>
          <span class="club-crest" style="background:${p.clubColors[0]};color:${p.clubColors[1]}">${p.clubShort}</span>
        </div>
      </div>
      <div class="fc-name" title="${p.name}">${shortName}</div>
      ${chemDots}
      ${outOfPos ? `<span class="out-pos-badge" title="Mevki Dışı">!</span>` : ""}
    </div>
  `;
}

function renderLargeCardHTML(p, hideOvr = false) {
  const rib = rarityLabel(p.card);
  const s = p.stats;
  const ovrText = hideOvr && state.hlMetric === "rating" ? "?" : p.ovr;
  return `
    <div class="fc-card large ${p.card}">
      ${rib ? `<span class="card-rarity-ribbon">${rib}</span>` : ""}
      <div class="fc-card-top">
        <div class="fc-ovr-col">
          <span class="fc-ovr">${ovrText}</span>
          <span class="fc-pos">${p.pos}</span>
        </div>
        <div class="fc-badges">
          <span class="fc-flag">${p.flag}</span>
          <span class="club-crest" style="background:${p.clubColors[0]};color:${p.clubColors[1]}">${p.clubShort}</span>
        </div>
      </div>
      <div class="fc-name">${p.name}</div>
      <div class="fc-stats-grid">
        <div class="fc-stat-item"><span>HIZ</span><strong>${s.PAC}</strong></div>
        <div class="fc-stat-item"><span>DRİ</span><strong>${s.DRI}</strong></div>
        <div class="fc-stat-item"><span>ŞUT</span><strong>${s.SHO}</strong></div>
        <div class="fc-stat-item"><span>DEF</span><strong>${s.DEF}</strong></div>
        <div class="fc-stat-item"><span>PAS</span><strong>${s.PAS}</strong></div>
        <div class="fc-stat-item"><span>FİZ</span><strong>${s.PHY}</strong></div>
      </div>
      <div style="text-align:center;font-size:0.72rem;opacity:0.88;font-weight:700;">
        ${p.clubName} • ${formatMoney(p.value)}
      </div>
    </div>
  `;
}

async function handleSlotClick(slotKey, targetPos) {
  if (state.isReady) return;
  const isSub = slotKey.startsWith("sub");
  const existing = isSub ? state.subs[slotKey] : state.starters[slotKey];

  if (existing) {
    if (!state.swapSourceKey) {
      state.swapSourceKey = slotKey;
      renderDraftBoard();
      showToast(`${existing.name} seçildi. Yer değiştirmek için başka bir karta tıkla.`);
      return;
    }
    if (state.swapSourceKey === slotKey) {
      state.swapSourceKey = null;
      renderDraftBoard();
      return;
    }
    const srcKey = state.swapSourceKey;
    state.swapSourceKey = null;
    if (state.mode === "online") {
      sendWS({ type: "swap_players", slotA: srcKey, slotB: slotKey });
    } else {
      swapSoloSlots(srcKey, slotKey);
    }
    return;
  }

  state.swapSourceKey = null;
  state.activeSlotKey = slotKey;

  if (state.mode === "online") {
    sendWS({ type: "request_offer", slotKey, pos: targetPos });
  } else {
    if (state.soloOffersCache[slotKey]) {
      openPickerModal(slotKey, state.soloOffersCache[slotKey], targetPos);
      return;
    }
    const excludeNames = [
      ...Object.values(state.starters).map((p) => p.name),
      ...Object.values(state.subs).map((p) => p.name),
    ];
    const isCaptain = Object.keys(state.starters).length === 0 && !isSub;
    const res = await fetch("/api/solo/offer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pos: targetPos,
        excludeNames,
        allowSpecials: state.allowSpecials,
        isCaptain,
        leaguePool: state.leaguePool || "all_europe",
      }),
    });
    const data = await res.json();
    state.soloOffersCache[slotKey] = data.offer;
    openPickerModal(slotKey, data.offer, targetPos);
  }
}

function swapSoloSlots(a, b) {
  const getS = (k) => (k.startsWith("sub") ? state.subs[k] : state.starters[k]);
  const setS = (k, v) => {
    const obj = k.startsWith("sub") ? state.subs : state.starters;
    if (v) obj[k] = v;
    else delete obj[k];
  };
  const va = getS(a);
  const vb = getS(b);
  setS(a, vb);
  setS(b, va);
  soloUpdateMetrics();
}

function openPickerModal(slotKey, cards, posLabel = "") {
  state.activeSlotKey = slotKey;
  const isSub = slotKey.startsWith("sub");
  let label = posLabel;
  if (!label && !isSub && state.formation) {
    const sl = state.meta.formations[state.formation].slots.find((s) => s.id === slotKey);
    label = sl ? sl.pos : "OYUNCU";
  }
  $("#picker-pos-badge").textContent = isSub ? "YEDEK" : label || "SEÇ";
  $("#picker-title").textContent =
    Object.keys(state.starters).length === 0 && !isSub
      ? "👑 Kaptanını Seç!"
      : `${isSub ? "Yedek" : label} İçin 5 FC 27 Kartından Birini Seç`;

  const container = $("#picker-cards");
  container.innerHTML = "";
  cards.forEach((p, idx) => {
    const wrap = document.createElement("div");
    wrap.innerHTML = renderLargeCardHTML(p);
    const cardEl = wrap.firstElementChild;
    cardEl.style.animationDelay = `${idx * 0.05}s`;
    cardEl.addEventListener("click", () => pickCard(slotKey, p));
    container.appendChild(cardEl);
  });

  $("#picker-modal").classList.remove("hidden");
}

function closePicker() {
  $("#picker-modal").classList.add("hidden");
}

function pickCard(slotKey, player) {
  if (state.mode === "online") {
    sendWS({ type: "pick_player", slotKey, cardId: player.id });
  } else {
    if (slotKey.startsWith("sub")) state.subs[slotKey] = player;
    else state.starters[slotKey] = player;
    delete state.soloOffersCache[slotKey];
    closePicker();
    soloUpdateMetrics();
  }
}

async function autoFillDraft() {
  if (state.mode !== "solo" || !state.formation) return;
  const f = state.meta.formations[state.formation];
  for (const slot of f.slots) {
    if (state.starters[slot.id]) continue;
    const excludeNames = [
      ...Object.values(state.starters).map((p) => p.name),
      ...Object.values(state.subs).map((p) => p.name),
    ];
    const res = await fetch("/api/solo/offer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pos: slot.pos,
        excludeNames,
        allowSpecials: state.allowSpecials,
        isCaptain: Object.keys(state.starters).length === 0,
        leaguePool: state.leaguePool || "all_europe",
      }),
    });
    const { offer } = await res.json();
    if (offer && offer.length) {
      offer.sort((a, b) => b.ovr - a.ovr);
      state.starters[slot.id] = offer[0];
    }
  }
  for (let i = 1; i <= 5; i++) {
    const sk = `sub${i}`;
    if (state.subs[sk]) continue;
    const excludeNames = [
      ...Object.values(state.starters).map((p) => p.name),
      ...Object.values(state.subs).map((p) => p.name),
    ];
    const res = await fetch("/api/solo/offer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pos: "SUB",
        excludeNames,
        allowSpecials: state.allowSpecials,
        leaguePool: state.leaguePool || "all_europe",
      }),
    });
    const { offer } = await res.json();
    if (offer && offer.length) {
      offer.sort((a, b) => b.ovr - a.ovr);
      state.subs[sk] = offer[0];
    }
  }
  await soloUpdateMetrics();
  showToast("Kalan pozisyonlar en yüksek FC 27 reytingli kartlarla dolduruldu!");
}

function finishDraft() {
  if (Object.keys(state.starters).length < 11) {
    return showToast("Önce ilk 11'in tamamını seçmelisin!", true);
  }
  if (state.mode === "online") {
    state.isReady = true;
    sendWS({ type: "ready_squad" });
    renderDraftBoard();
  } else {
    startSoloMatch();
  }
}

// ==================== LIVE MATCH UI ====================

function prepareMatchView(bannerText, isOnline, homeNames = [], awayNames = []) {
  $("#match-banner").textContent = bannerText;
  $("#match-feed").innerHTML = "";
  $("#motm-box").classList.add("hidden");
  $("#post-match-panel").classList.add("hidden");
  $("#btn-career-return").classList.add("hidden");
  $("#live-sub-panel").classList.add("hidden");
  $("#btn-match-pause").classList.toggle("hidden", isOnline);
  $("#speed-bar").classList.toggle("hidden", isOnline);
  $("#emoji-bar").classList.toggle("hidden", !isOnline);
  $$(".tactic-btn").forEach((b) => b.classList.toggle("active", b.dataset.tactic === "balanced"));
  $$(".style-btn").forEach((b) => b.classList.toggle("active", b.dataset.style === "balanced"));
  $$(".speed-btn").forEach((b) => b.classList.toggle("active", b.dataset.speed === "1"));
  if (window.pitch2D) {
    window.pitch2D.start(homeNames, awayNames);
  }
}

function toggleMatchPause() {
  if (!state.soloWs || state.soloWs.readyState !== WebSocket.OPEN) return;
  state.matchPaused = !state.matchPaused;
  state.soloWs.send(JSON.stringify({ type: state.matchPaused ? "pause" : "resume" }));
  if (window.pitch2D) window.pitch2D.setPaused(state.matchPaused);

  const btn = $("#btn-match-pause");
  btn.textContent = state.matchPaused ? "▶️ Maça Devam Et" : "⏸️ Durdur & Değişiklik";
  $("#live-sub-panel").classList.toggle("hidden", !state.matchPaused);
  if (state.matchPaused) renderLiveSubPanel();
}

function renderLiveSubPanel() {
  $("#live-subs-left").textContent = state.liveSubsLeft;
  const subHint = $("#live-sub-hint");
  if (subHint && state.liveMyTeamName) {
    subHint.textContent = `🏟️ ${state.liveMyTeamName} — Önce sahadan çıkaracağın oyuncuyu, sonra yedek kulübesinden alacağın oyuncuyu seç.`;
  }
  const stList = $("#live-starters-list");
  const bnList = $("#live-bench-list");
  stList.innerHTML = "";
  bnList.innerHTML = "";

  Object.entries(state.liveHomeStarters).forEach(([slotId, p]) => {
    const btn = document.createElement("button");
    btn.className = "sub-chip" + (state.liveSubOutSlot === slotId ? " selected" : "");
    btn.innerHTML = `<span>${p.pos}</span> ${escapeHtml(p.name)} <strong>${p.ovr}</strong>`;
    btn.addEventListener("click", () => {
      state.liveSubOutSlot = state.liveSubOutSlot === slotId ? null : slotId;
      renderLiveSubPanel();
    });
    stList.appendChild(btn);
  });

  if (!state.liveHomeSubs.length) {
    bnList.innerHTML = `<span class="muted">Yedek kulübesinde oyuncu yok.</span>`;
    return;
  }

  state.liveHomeSubs.forEach((subP, idx) => {
    const btn = document.createElement("button");
    btn.className = "sub-chip";
    btn.disabled = state.liveSubsLeft <= 0;
    btn.innerHTML = `<span>${subP.pos}</span> ${escapeHtml(subP.name)} <strong>${subP.ovr}</strong>`;
    btn.addEventListener("click", () => {
      if (!state.liveSubOutSlot) {
        return showToast("Önce soldan oyundan çıkaracağın oyuncuyu seç!", true);
      }
      if (state.liveSubsLeft <= 0) {
        return showToast("Değişiklik hakkın doldu (5/5)!", true);
      }
      const outP = state.liveHomeStarters[state.liveSubOutSlot];
      state.liveHomeStarters[state.liveSubOutSlot] = subP;
      state.liveHomeSubs.splice(idx, 1);
      state.liveSubsLeft -= 1;

      if (state.soloWs && state.soloWs.readyState === WebSocket.OPEN) {
        state.soloWs.send(
          JSON.stringify({
            type: "substitute",
            outSlot: state.liveSubOutSlot,
            inPlayer: subP,
          })
        );
      }
      if (window.pitch2D && outP) {
        window.pitch2D.replacePlayer(state.liveUserSide || "home", outP.name, subP.name);
      }
      showToast(`🔄 ${outP.name} çıktı, ${subP.name} oyuna girdi!`);
      state.liveSubOutSlot = null;
      renderLiveSubPanel();
    });
    bnList.appendChild(btn);
  });
}

function updateMatchUI(s, newEvent) {
  if (window.pitch2D) {
    window.pitch2D.onMatchTick(s, newEvent);
    if (s.finished) window.pitch2D.stop();
  }
  $("#sb-home-name").textContent = s.homeName;
  $("#sb-away-name").textContent = s.awayName;
  $("#sb-home-meta").textContent = `${s.homeOvr} OVR • ${s.homeChem} Kimya`;
  $("#sb-away-meta").textContent = `${s.awayOvr} OVR • ${s.awayChem} Kimya`;
  $("#sb-home-score").textContent = s.homeScore;
  $("#sb-away-score").textContent = s.awayScore;
  $("#sb-minute").textContent = s.finished ? "MS" : `${s.minute}'`;

  $("#st-h-poss").textContent = `${s.homePoss}%`;
  $("#st-a-poss").textContent = `${100 - s.homePoss}%`;
  $("#poss-fill").style.width = `${s.homePoss}%`;

  $("#st-h-shots").textContent = s.homeShots;
  $("#st-a-shots").textContent = s.awayShots;
  $("#st-h-ontarget").textContent = s.homeOnTarget;
  $("#st-a-ontarget").textContent = s.awayOnTarget;
  $("#st-h-xg").textContent = Number(s.homeXG).toFixed(2);
  $("#st-a-xg").textContent = Number(s.awayXG).toFixed(2);

  if (newEvent) {
    const feed = $("#match-feed");
    const div = document.createElement("div");
    div.className = `feed-item ${newEvent.kind}`;
    div.innerHTML = `<span class="feed-min">${newEvent.minute}'</span> ${escapeHtml(newEvent.text)}`;
    feed.prepend(div);
  }

  if (s.finished && s.motm) {
    $("#motm-name").textContent = s.motm;
    $("#motm-box").classList.remove("hidden");
  }
}

function showOnlineTournamentResults(standings) {
  const panel = $("#post-match-panel");
  panel.classList.remove("hidden");
  $("#btn-next-solo-round").classList.add("hidden");
  $("#standings-wrap").classList.remove("hidden");
  $("#btn-rematch").classList.toggle("hidden", !state.isHost);

  const champ = standings[0];
  $("#post-match-title").textContent = champ
    ? `🏆 TURNUVA ŞAMPİYONU: ${champ.name}!`
    : "Turnuva Sona Erdi!";

  const tbody = $("#standings-body");
  tbody.innerHTML = "";
  standings.forEach((p, idx) => {
    const tr = document.createElement("tr");
    const av = p.gf - p.ga;
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td>${escapeHtml(p.name)} (${p.ovr} OVR)</td>
      <td>${p.wins}</td>
      <td>${p.draws}</td>
      <td>${p.losses}</td>
      <td>${av >= 0 ? "+" + av : av}</td>
      <td><strong>${p.points}</strong></td>
    `;
    tbody.appendChild(tr);
  });
}

function spawnFloatingReaction(sender, emoji) {
  const el = document.createElement("div");
  el.className = "floating-reaction";
  el.style.left = `${15 + Math.random() * 70}%`;
  el.innerHTML = `${emoji}<span>${escapeHtml(sender)}</span>`;
  $("#reaction-layer").appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

init();
