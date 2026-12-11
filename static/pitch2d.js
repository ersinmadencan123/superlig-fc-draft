/**
 * 2D Live Football Match Simulation Engine (HTML5 Canvas • 60fps)
 * WebSocket maç olaylarıyla (gol, kurtarış, şut, sarı kart, topa sahip olma, canlı taktik) senkron çalışır.
 */
class Pitch2DEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext("2d") : null;
    this.running = false;
    this.rafId = null;
    this.lastTime = 0;

    // 22 players (11 home left->right, 11 away right->left)
    this.homePlayers = [];
    this.awayPlayers = [];
    this.homeColor = "#00ff87";
    this.homeText = "#04130b";
    this.awayColor = "#f5c451";
    this.awayText = "#1a1000";

    // Ball state (normalized 0..1 coordinates)
    this.ball = {
      x: 0.5,
      y: 0.5,
      vx: 0,
      vy: 0,
      targetX: 0.5,
      targetY: 0.5,
      holder: null,
      holderSide: "home",
      holderName: "",
      mode: "pass", // pass | shot | goal | kickoff
      speed: 1.8,
    };

    this.homePoss = 50;
    this.homeTactic = "balanced";
    this.awayTactic = "balanced";
    this.homeStyle = "balanced";
    this.awayStyle = "balanced";
    this.bannerText = "";
    this.bannerColor = "#00ff87";
    this.bannerTimer = 0;
    this.passCooldown = 0;
    this.particles = [];
    this.netShake = { left: 0, right: 0 };
    this.paused = false;
    this.speedMult = 1.0;
  }

  // 4-3-3 base normalized positions (home attacks left -> right)
  _baseSlots() {
    return [
      { x: 0.06, y: 0.50, role: "GK" },
      { x: 0.22, y: 0.16, role: "DEF" },
      { x: 0.20, y: 0.38, role: "DEF" },
      { x: 0.20, y: 0.62, role: "DEF" },
      { x: 0.22, y: 0.84, role: "DEF" },
      { x: 0.42, y: 0.26, role: "MID" },
      { x: 0.38, y: 0.50, role: "MID" },
      { x: 0.42, y: 0.74, role: "MID" },
      { x: 0.64, y: 0.20, role: "FWD" },
      { x: 0.68, y: 0.50, role: "FWD" },
      { x: 0.64, y: 0.80, role: "FWD" },
    ];
  }

  start(homeNames = [], awayNames = [], homeColor = "#00ff87", awayColor = "#f5c451") {
    if (!this.canvas || !this.ctx) return;
    this.homeColor = homeColor || "#00ff87";
    this.awayColor = awayColor || "#f5c451";
    this.homePoss = 50;
    this.homeTactic = "balanced";
    this.awayTactic = "balanced";
    this.homeStyle = "balanced";
    this.awayStyle = "balanced";
    this.bannerTimer = 0;
    this.particles = [];
    this.netShake = { left: 0, right: 0 };
    this.paused = false;
    this.speedMult = 1.0;

    const slots = this._baseSlots();
    this.homePlayers = slots.map((s, i) => ({
      bx: s.x,
      by: s.y,
      x: s.x,
      y: s.y,
      role: s.role,
      num: i + 1,
      name: homeNames[i] || `EV ${i + 1}`,
      side: "home",
      phase: Math.random() * Math.PI * 2,
    }));

    this.awayPlayers = slots.map((s, i) => ({
      bx: 1 - s.x,
      by: 1 - s.y,
      x: 1 - s.x,
      y: 1 - s.y,
      role: s.role,
      num: i + 1,
      name: awayNames[i] || `DEP ${i + 1}`,
      side: "away",
      phase: Math.random() * Math.PI * 2,
    }));

    this.resetKickoff("home");
    this.running = true;
    this.lastTime = performance.now();
    if (this.rafId) cancelAnimationFrame(this.rafId);
    const loop = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this.lastTime) / 1000) * Math.min(2.5, this.speedMult);
      this.lastTime = now;
      if (!this.paused) {
        this.update(dt, now / 1000);
      }
      this.draw();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  setPaused(isPaused) {
    this.paused = !!isPaused;
  }

  setSpeed(mult) {
    this.speedMult = Math.max(0.5, Math.min(4.0, Number(mult) || 1.0));
  }

  replacePlayer(side, oldName, newName) {
    const team = side === "away" ? this.awayPlayers : this.homePlayers;
    const found = this._findByName(team, oldName);
    if (found) found.name = newName;
  }

  replaceHomePlayer(oldName, newName) {
    this.replacePlayer("home", oldName, newName);
  }

  setTactic(side, tactic) {
    if (side === "home") this.homeTactic = tactic;
    else this.awayTactic = tactic;
  }

  setStyle(side, style) {
    if (side === "home") this.homeStyle = style;
    else this.awayStyle = style;
  }

  resetKickoff(side = "home") {
    this.ball.x = 0.5;
    this.ball.y = 0.5;
    this.ball.targetX = 0.5;
    this.ball.targetY = 0.5;
    this.ball.holderSide = side;
    const team = side === "home" ? this.homePlayers : this.awayPlayers;
    this.ball.holder = team[9] || team[0];
    this.ball.holderName = this.ball.holder ? this.ball.holder.name : "";
    this.ball.mode = "pass";
    this.passCooldown = 0.5;
  }

  onMatchTick(matchState, event) {
    if (!this.running) return;
    this.homePoss = matchState.homePoss || 50;

    if (!event) return;

    const isHome = event.side === "home";
    const team = isHome ? this.homePlayers : this.awayPlayers;
    const opp = isHome ? this.awayPlayers : this.homePlayers;
    const targetGoalX = isHome ? 0.985 : 0.015;
    const attacker = this._findByName(team, event.player) || team[9];
    const keeper = opp[0];

    if (event.kind === "goal") {
      // Topu hücumcudan kaleye şutla!
      if (attacker) {
        this.ball.x = isHome ? 0.78 : 0.22;
        this.ball.y = 0.36 + Math.random() * 0.28;
        attacker.x = this.ball.x;
        attacker.y = this.ball.y;
      }
      this.ball.targetX = targetGoalX;
      this.ball.targetY = 0.43 + Math.random() * 0.14;
      this.ball.speed = 2.6;
      this.ball.mode = "goal";
      this.ball.holderSide = event.side;
      this.ball.holderName = event.player || "";
      this.passCooldown = 1.9;
      this.bannerText = `⚽ GOL! ${event.player || ""}`;
      this.bannerColor = isHome ? this.homeColor : this.awayColor;
      this.bannerTimer = 2.2;
      this.netShake[isHome ? "right" : "left"] = 1.0;
      this._spawnGoalParticles(targetGoalX, 0.5, this.bannerColor);
    } else if (event.kind === "save") {
      this.ball.x = isHome ? 0.76 : 0.24;
      this.ball.y = 0.35 + Math.random() * 0.3;
      this.ball.targetX = isHome ? 0.94 : 0.06;
      this.ball.targetY = 0.45 + Math.random() * 0.1;
      this.ball.speed = 2.3;
      this.ball.mode = "shot";
      this.ball.holderName = keeper ? keeper.name : "Kaleci";
      this.passCooldown = 1.1;
      this.bannerText = `🧤 KURTARIŞ! ${event.player || ""}`;
      this.bannerColor = "#38bdf8";
      this.bannerTimer = 1.3;
    } else if (event.kind === "miss") {
      this.ball.x = isHome ? 0.76 : 0.24;
      this.ball.y = 0.3 + Math.random() * 0.4;
      this.ball.targetX = targetGoalX;
      this.ball.targetY = Math.random() < 0.5 ? 0.32 : 0.68;
      this.ball.speed = 2.2;
      this.ball.mode = "shot";
      this.ball.holderName = event.player || "";
      this.passCooldown = 1.0;
    } else if (event.kind === "yellow") {
      this.bannerText = `🟨 SARI KART • ${event.player || ""}`;
      this.bannerColor = "#facc15";
      this.bannerTimer = 1.3;
    }
  }

  _findByName(team, name) {
    if (!name) return null;
    const short = name.split(" ").slice(-1)[0].toLowerCase();
    return team.find((p) => p.name.toLowerCase().includes(short)) || null;
  }

  _spawnGoalParticles(nx, ny, color) {
    for (let i = 0; i < 28; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.08 + Math.random() * 0.25;
      this.particles.push({
        x: nx,
        y: ny,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1.0,
        color: i % 2 === 0 ? color : "#ffffff",
      });
    }
  }

  _tacticShift(tactic, style) {
    let shift = 0;
    if (tactic === "defensive") shift -= 0.07;
    if (tactic === "attacking") shift += 0.06;
    if (tactic === "all_out") shift += 0.11;
    if (style === "gegenpress") shift += 0.08;
    if (style === "tiki_taka") shift += 0.04;
    if (style === "counter") shift -= 0.06;
    if (style === "park_bus") shift -= 0.12;
    return shift;
  }

  update(dt, t) {
    if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    this.netShake.left = Math.max(0, this.netShake.left - dt * 2.2);
    this.netShake.right = Math.max(0, this.netShake.right - dt * 2.2);

    // Move ball toward target
    const dx = this.ball.targetX - this.ball.x;
    const dy = this.ball.targetY - this.ball.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.008) {
      const step = Math.min(dist, this.ball.speed * dt);
      this.ball.x += (dx / dist) * step;
      this.ball.y += (dy / dist) * step;
    }

    // Autonomous realistic passing between ticks
    this.passCooldown -= dt;
    if (this.passCooldown <= 0) {
      if (this.ball.mode === "goal") {
        this.resetKickoff(this.ball.holderSide === "home" ? "away" : "home");
      } else {
        const homeGetsBall = Math.random() * 100 < this.homePoss;
        const side = homeGetsBall ? "home" : "away";
        const team = side === "home" ? this.homePlayers : this.awayPlayers;
        // Prefer midfielders & forwards
        const idx = 1 + Math.floor(Math.random() * 10);
        const receiver = team[idx];
        if (receiver) {
          this.ball.holder = receiver;
          this.ball.holderSide = side;
          this.ball.holderName = receiver.name;
          this.ball.targetX = Math.max(0.08, Math.min(0.92, receiver.x + (side === "home" ? 0.03 : -0.03)));
          this.ball.targetY = Math.max(0.08, Math.min(0.92, receiver.y));
          const activeStyle = side === "home" ? this.homeStyle : this.awayStyle;
          this.ball.speed = activeStyle === "counter" ? 2.1 : activeStyle === "tiki_taka" ? 1.75 : 1.45;
          this.ball.mode = "pass";
          this.passCooldown = activeStyle === "tiki_taka" ? 0.28 + Math.random() * 0.2 : 0.45 + Math.random() * 0.42;
        } else {
          this.passCooldown = 0.45;
        }
      }
    }

    // Update 22 players dynamically based on ball position & tactics
    const ballShiftX = (this.ball.x - 0.5) * 0.28;
    const ballShiftY = (this.ball.y - 0.5) * 0.16;
    const hShift = this._tacticShift(this.homeTactic, this.homeStyle);
    const aShift = -this._tacticShift(this.awayTactic, this.awayStyle);

    const updateTeam = (players, isHome, tacShift, style) => {
      for (const p of players) {
        let tx = p.bx;
        let ty = p.by;
        if (p.role === "GK") {
          tx = isHome ? 0.055 : 0.945;
          ty = 0.5 + (this.ball.y - 0.5) * 0.16;
        } else {
          const widthSpread = style === "wing_play" ? 1.18 : style === "tiki_taka" ? 0.86 : 1.0;
          const baseY = 0.5 + (p.by - 0.5) * widthSpread;
          tx = p.bx + ballShiftX + tacShift + Math.sin(t * 2.1 + p.phase) * 0.018;
          ty = baseY + ballShiftY + Math.cos(t * 1.8 + p.phase) * 0.025;
          if (this.ball.holder === p) {
            tx = this.ball.targetX;
            ty = this.ball.targetY;
          }
        }
        tx = Math.max(0.04, Math.min(0.96, tx));
        ty = Math.max(0.06, Math.min(0.94, ty));
        p.x += (tx - p.x) * Math.min(1, dt * 4.2);
        p.y += (ty - p.y) * Math.min(1, dt * 4.2);
      }
    };

    updateTeam(this.homePlayers, true, hShift, this.homeStyle);
    updateTeam(this.awayPlayers, false, aShift, this.awayStyle);

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt * 0.9;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
  }

  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const padX = 24;
    const padY = 18;
    const fw = w - padX * 2;
    const fh = h - padY * 2;

    // 1. Striped turf
    ctx.fillStyle = "#0e3f21";
    ctx.fillRect(0, 0, w, h);
    const stripes = 12;
    const sw = fw / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#166233" : "#13572d";
      ctx.fillRect(padX + i * sw, padY, sw + 0.5, fh);
    }

    // 2. Pitch markings
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 2;
    ctx.strokeRect(padX, padY, fw, fh);

    // Halfway line & center circle
    ctx.beginPath();
    ctx.moveTo(w / 2, padY);
    ctx.lineTo(w / 2, h - padY);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(w / 2, h / 2, fh * 0.16, 0, Math.PI * 2);
    ctx.stroke();

    // Penalty areas
    const penW = fw * 0.15;
    const penH = fh * 0.54;
    ctx.strokeRect(padX, h / 2 - penH / 2, penW, penH);
    ctx.strokeRect(w - padX - penW, h / 2 - penH / 2, penW, penH);

    // 6-yard boxes
    const boxW = fw * 0.055;
    const boxH = fh * 0.26;
    ctx.strokeRect(padX, h / 2 - boxH / 2, boxW, boxH);
    ctx.strokeRect(w - padX - boxW, h / 2 - boxH / 2, boxW, boxH);

    // Goals
    const goalH = fh * 0.18;
    const lShake = Math.sin(performance.now() * 0.05) * this.netShake.left * 5;
    const rShake = Math.sin(performance.now() * 0.05) * this.netShake.right * 5;
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.strokeStyle = "#ffffff";
    ctx.fillRect(padX - 12 + lShake, h / 2 - goalH / 2, 12, goalH);
    ctx.strokeRect(padX - 12 + lShake, h / 2 - goalH / 2, 12, goalH);
    ctx.fillRect(w - padX + rShake, h / 2 - goalH / 2, 12, goalH);
    ctx.strokeRect(w - padX + rShake, h / 2 - goalH / 2, 12, goalH);

    // 3. Draw players
    const drawTeam = (players, bg, fg) => {
      for (const p of players) {
        const px = padX + p.x * fw;
        const py = padY + p.y * fh;
        // shadow
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.beginPath();
        ctx.ellipse(px, py + 8, 9, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        // circle jersey
        ctx.fillStyle = p.role === "GK" ? "#38bdf8" : bg;
        ctx.beginPath();
        ctx.arc(px, py, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = this.ball.holder === p ? 2.8 : 1.5;
        ctx.strokeStyle = this.ball.holder === p ? "#ffffff" : "rgba(0,0,0,0.6)";
        ctx.stroke();

        // jersey number
        ctx.fillStyle = p.role === "GK" ? "#04130b" : fg;
        ctx.font = "bold 9px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(p.num), px, py + 0.5);
      }
    };

    drawTeam(this.homePlayers, this.homeColor, this.homeText);
    drawTeam(this.awayPlayers, this.awayColor, this.awayText);

    // 4. Draw ball + active player label
    const bx = padX + this.ball.x * fw;
    const by = padY + this.ball.y * fh;
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(bx + 1, by + 5, 5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 1.3;
    ctx.stroke();

    if (this.ball.holderName) {
      const shortName = this.ball.holderName.split(" ").slice(-1)[0];
      ctx.font = "700 11px Inter, sans-serif";
      const tw = ctx.measureText(shortName).width + 12;
      ctx.fillStyle = "rgba(7, 11, 20, 0.78)";
      ctx.fillRect(bx - tw / 2, by - 25, tw, 16);
      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(shortName, bx, by - 17);
    }

    // 5. Particles
    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(padX + pt.x * fw, padY + pt.y * fh, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 6. Goal / Event Broadcast Overlay
    if (this.paused) {
      ctx.fillStyle = "rgba(7, 11, 20, 0.72)";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(16, 24, 41, 0.95)";
      ctx.fillRect(w * 0.2, h * 0.40, w * 0.6, 62);
      ctx.strokeStyle = "#f5c451";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(w * 0.2, h * 0.40, w * 0.6, 62);
      ctx.fillStyle = "#f5c451";
      ctx.font = "800 24px 'Barlow Condensed', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("⏸️ MAÇ DURAKLATILDI • TAKTİK & DEĞİŞİKLİK", w / 2, h * 0.40 + 31);
    } else if (this.bannerTimer > 0 && this.bannerText) {
      ctx.fillStyle = "rgba(7, 11, 20, 0.86)";
      ctx.fillRect(w * 0.18, h * 0.40, w * 0.64, 58);
      ctx.strokeStyle = this.bannerColor;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(w * 0.18, h * 0.40, w * 0.64, 58);
      ctx.fillStyle = this.bannerColor;
      ctx.font = "800 24px 'Barlow Condensed', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.bannerText.toUpperCase(), w / 2, h * 0.40 + 29);
    }
  }
}

window.pitch2D = null;
