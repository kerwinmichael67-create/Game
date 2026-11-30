/* ⚔️ COLOSSEUM DUELS — the standalone game (built by scripts/build-standalone.js).
   Bloxverse's engine and the duel itself run as they do in Bloxverse; this is the part that makes them a game of
   their own: it boots straight into the Colosseum (alone: solo-shim.js stands in for the chat's rooms and saves),
   shows a title screen over the arena, turns the courtyard's bar into the arena's menu down the left with a big
   ⚔ FIGHT button, puts your gold beside your coins, dresses you as your fighter between fights, and has a pause
   menu of its own. What only belongs to Bloxverse — the home screen, the Season Pass, other games' achievements,
   the chat, the leaderboard, trading, friends — is switched off. */
(() => {
  const DU = EXPS.duel; if (!DU) return;
  const q = (s) => document.querySelector(s), body = document.body;

  // ---------- a game of its own ----------
  try { SP.end = 0; } catch (e) { /* (no pass: nothing to switch off) */ } // (no Season Pass)
  for (let i = ACH.length - 1; i >= 0; i--) if (!ACH[i].secret) ACH.splice(i, 1); // (only the duel's two secret ones stay)
  DU.welcome = '⚔️ Pick a fighter, open crates — then ⚔ FIGHT. In a match: click to attack · E R G V abilities · Q dodge · F block · Space jump.';
  DU.welcomeTouch = '⚔️ Pick a fighter, open crates — then ⚔ FIGHT.';
  window.sideItems = () => [];
  try { if (localStorage.getItem('bv-meter') == null) { Meter.shown = false; drawMeter(); } } catch (e) {}
  const DIFF = [['🟢', 'Easy'], ['🟡', 'Normal'], ['🟠', 'Hard'], ['🔴', 'Extreme']], MODE = { c: '⚔️ Classic', d: '💀 Deathmatch', b: '👹 Boss' };

  // ---------- the top bar: the crest, your coins, your gold; the ⚔ FIGHT button ----------
  q('#menuBtn').innerHTML = '<span class="cd-mb">☰</span>'; q('#menuBtn').title = 'Menu (Esc)';
  q('#coins').title = 'Coins: for crates and the Limited Shop';
  const gold = document.createElement('div'); gold.id = 'cdGold'; gold.className = 'glass'; gold.title = 'Colosseum gold: for crates, mastery and skins'; q('#topbar').append(gold);
  const fight = document.createElement('button'); fight.id = 'cdFight'; q('#hud').append(fight);
  const crest = () => { const t = q('#title'); t.className = 'glass cd-crest'; t.innerHTML = '<span class="cd-sig">⚔️</span><span class="tn"><b>COLOSSEUM</b><small>Duels</small></span>'; };
  function quickFight() { const S = DU.save; if (!S || DU.M || !playing) return; closePanel(); sfx('select'); DU.startMatch(S.md === 'b' ? { md: 'b', coop: false, own: true, ps: [myPeer()] } : { md: S.md, pvp: false, D: S.diff }); }
  fight.onclick = quickFight;

  // ---------- the pause menu ----------
  window.showPause = function () {
    if (!playing) return;
    unlock();
    const inMatch = !!DU.M;
    q('#pausePanel').innerHTML = `<div class="cd-logo"><h1 style="font-size:30px">COLOSSEUM<span>Duels</span></h1></div><div class="cd-rule"></div>
      <button class="btn play" id="pResume">▶ Resume</button>
      ${inMatch ? '<button class="btn red" id="pFlee">🚪 Leave the fight <kbd>L</kbd></button>' : '<button class="btn" id="pTitle">🏛️ Title screen</button>'}
      <div class="cd-pgrid">
        <button class="btn" id="pSound">${window.Sfx && !Sfx.on ? '🔇 Sound: off' : '🔊 Sound: on'}</button><button class="btn" id="pMusic">${musicLabel()}</button>
        <button class="btn" id="pNext">⏭ Next song</button><button class="btn" id="pGfx">${gfxLabel()}</button>
        <button class="btn" id="pOpts">⚙️ Duel options</button><button class="btn" id="pLock">${View.lock ? '🔒 Shift lock: on' : '🔓 Shift lock: off'}</button>
        <button class="btn" id="pKeys">${View.keys === 'lock' ? '⌨️ Shift: shift lock' : '⌨️ Shift: sprint'}</button><button class="btn" id="pMeter">${Meter.shown ? '📊 FPS: shown' : '📊 FPS: hidden'}</button>
      </div>
      <p style="margin:12px 0 0">Solo · your fighters, gold and coins are saved in this browser</p>`;
    q('#pause').hidden = false; sfx('open');
    const on = (id, fn) => { const b = q('#' + id); if (b) b.onclick = fn; };
    on('pResume', () => { q('#pause').hidden = true; tryLock(); });
    on('pFlee', () => { q('#pause').hidden = true; DU.leaveAsk(); });
    on('pTitle', () => { q('#pause').hidden = true; showTitle(); });
    on('pSound', () => { if (!window.Sfx) return; Sfx.toggle(); q('#pSound').textContent = Sfx.on ? '🔊 Sound: on' : '🔇 Sound: off'; });
    on('pMusic', () => { Music.on = !Music.on; try { localStorage.setItem('bv-music', Music.on ? '1' : '0'); } catch (e) {} musicTick(0); q('#pMusic').textContent = musicLabel(); });
    on('pNext', () => { bgmSkip(); setTimeout(() => { if (q('#pMusic')) q('#pMusic').textContent = musicLabel(); }, 120); });
    on('pGfx', () => { GFX.pick = { auto: 'high', high: 'low', low: 'auto' }[GFX.pick]; if (GFX.pick === 'auto') { GFX.hi = !touchy && !softGL; GFX.slow = 0; GFX.since = 0; } try { localStorage.setItem('bv-gfx', GFX.pick); } catch (e) {} gfxApply(); q('#pGfx').textContent = gfxLabel(); });
    on('pOpts', () => { q('#pause').hidden = true; DU.optionsPanel(); });
    on('pLock', () => { q('#pause').hidden = true; setLock(!View.lock); });
    on('pKeys', () => { View.keys = View.keys === 'lock' ? 'sprint' : 'lock'; try { localStorage.setItem('bv-keys', View.keys); } catch (e) {} q('#pKeys').textContent = View.keys === 'lock' ? '⌨️ Shift: shift lock' : '⌨️ Shift: sprint'; });
    on('pMeter', () => { Meter.shown = !Meter.shown; try { localStorage.setItem('bv-meter', Meter.shown ? '1' : '0'); } catch (e) {} q('#pMeter').textContent = Meter.shown ? '📊 FPS: shown' : '📊 FPS: hidden'; drawMeter(); });
  };
  q('#menuBtn').onclick = () => window.showPause();
  window.backHome = () => { q('#hud').hidden = true; q('#loading').hidden = true; q('#pause').hidden = true; playing = false; bootTo('The arena closed — reopening it…'); setTimeout(enterColosseum, 600); };

  // ---------- the title screen (over the arena, the camera slowly circling) ----------
  const boot = q('#cdBoot'), title = q('#cdTitle');
  let titleOn = false, cam0 = null;
  const titleStats = () => { const S = DU.save; if (!S) return ''; const all = DU.fStatsAll().L.length;
    return [[`${S.own.length}/${all}`, 'Fighters'], [(S.st.wins | 0).toLocaleString('en-US'), 'Wins'], [(S.gold | 0).toLocaleString('en-US'), 'Gold'], [W.coins.toLocaleString('en-US'), 'Coins']].map(([v, k]) => `<span>${v}<small>${k}</small></span>`).join(''); };
  function showTitle() {
    if (DU.M) return; closePanel(); unlock();
    titleOn = true; title.hidden = false; body.classList.add('cdTitleOn'); q('#cdStats').innerHTML = titleStats(); q('#cdTag').textContent = `${DU.fStatsAll().L.length} fighters · eight empires · one arena`;
    cam0 = { dist: cam.dist, pitch: cam.pitch }; cam.dist = 24; cam.pitch = -0.04;
  }
  function enterArena() {
    if (!titleOn) return; titleOn = false; title.hidden = true; body.classList.remove('cdTitleOn');
    if (cam0) { cam.dist = cam0.dist; cam.pitch = cam0.pitch; } cam.yaw = P.yaw;
    sfx('whoosh'); toast(DU.welcome && !touchy ? '⚔️ Ave, gladiator!' : '⚔️ Ave!', '#fde68a'); canvas.focus();
  }
  q('#cdPlay').onclick = enterArena;
  // any key on the title screen: in (and nothing gets through to the game behind it)
  addEventListener('keydown', (e) => { if (!titleOn) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) enterArena(); }, true);
  addEventListener('keyup', (e) => { if (titleOn) e.stopImmediatePropagation(); }, true);

  // ---------- booting: wait for the engine, then into the Colosseum ----------
  const bootTo = (t) => { boot.hidden = false; q('#cdBootT').textContent = t; };
  async function enterColosseum() {
    bootTo('Raising the Colosseum…');
    for (let k = 0; k < 200 && !W.loaded; k++) await new Promise((r) => setTimeout(r, 25)); // (your save, from this browser)
    try { if (!localStorage.getItem('cd.welcomed')) { W.coins += 300; saveAv(); localStorage.setItem('cd.welcomed', '1'); setTimeout(() => toast('🪙 300 coins to start — open a crate!', '#fde68a'), 2600); } } catch (e) {}
    q('#cdBootT').textContent = 'Filling the stands…';
    await join('duel', 1);
    if (!playing) { bootTo('Couldn’t open the arena — reload the page to try again.'); return; }
    crest(); drawCoins(); boot.hidden = true; showTitle();
  }
  enterColosseum();

  // ---------- every frame: the arena's menu between fights, the gold, the ⚔ FIGHT button, your fighter ----------
  let avKey = '', fightKey = '', goldKey = '', last = performance.now();
  function tick(t) {
    requestAnimationFrame(tick); const dt = Math.min(0.1, (t - last) / 1000); last = t;
    if (titleOn) cam.yaw += dt * 0.11;
    const S = DU.save, lob = playing && !DU.M && !titleOn && !!S, xp = q('#xpanel');
    body.classList.toggle('cdLobby', lob);
    body.classList.toggle('cdPanel', !!(xp && !xp.hidden && xp.classList.contains('full')) || !!q('#duShop'));
    if (!S) return;
    const g = (S.gold | 0).toLocaleString('en-US'); if (g !== goldKey) { goldKey = g; gold.innerHTML = `<span class="g">G</span>${g}`; }
    const D = DIFF[S.diff] || DIFF[1], fk = `${S.diff}${S.md}`; if (fk !== fightKey) { fightKey = fk; fight.innerHTML = `<b>⚔ FIGHT</b><small>${S.md === 'b' ? MODE.b + ' · the Laestrygonian' : `${D[0]} ${D[1]} · ${MODE[S.md] || MODE.c}`}</small>`; }
    // between fights you walk the courtyard as your fighter (in its skin, if it wears one)
    if (playing && !DU.M) { const c = S.eq | 0, sk = S.skin && S.skin[c], k = typeof DK_SKINS !== 'undefined' && sk ? DK_SKINS.find((x) => x.id === sk && x.c === c && x.bt >= 0 && (S.skins || []).includes(x.id)) : null, bt = k ? k.bt : 23 + c, key = `${c}|${bt}|${AV.s}`;
      if (key !== avKey && !P.dead) { avKey = key; setAvOverride({ av: [AV.s, AV.sh, AV.p, 0, AV.f, 0, 0, 0, 0, 0, bt, 15 + c] }); } }
    else if (DU.M) avKey = '';
  }
  requestAnimationFrame(tick);
})();
