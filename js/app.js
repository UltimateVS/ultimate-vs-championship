/* =====================================================================
   RENDER: pinta las 6 páginas siguiendo el diseño (formatos, tamaños,
   distribuciones y textos del tablero de diseño).
   ===================================================================== */
(function () {
  const CFG = window.RETO_CONFIG || {};
  const A = CFG.ASSETS || 'assets';
  let DB = null;

  /* ---------------- utilidades ---------------- */
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sept', 'Oct', 'Nov', 'Dic'];
  const pad = n => String(n).padStart(2, '0');
  const fmtDay = d => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  const fmtDate = (d, hasTime) => hasTime ? `${fmtDay(d)} · ${pad(d.getHours())}:${pad(d.getMinutes())}` : fmtDay(d);
  const pretty = p => String(p || '').split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join('-');
  const monName = m => m.nick || pretty(m.poke);
  const T = sig => DB.teams[sig] || { sig, name: sig, short: sig, coach: sig, color: '#9296AD', logo: '', about: [], hall: [] };
  const coaches = sigs => sigs.map(s => T(s).coach).join(' & ');
  const jLabel = j => j === 1 ? 'Singles Gen7' : 'VGC Dobles Gen7';
  const pillLabel = j => j === 1 ? 'Singles Gen7' : 'VGC Gen7';
  const hexA = (hex, a) => { const v = String(hex).replace('#', ''); if (v.length < 6) return `rgba(146,150,173,${a})`; return `rgba(${parseInt(v.substr(0, 2), 16)},${parseInt(v.substr(2, 2), 16)},${parseInt(v.substr(4, 2), 16)},${a})`; };
  const onErr = `onerror="this.style.visibility='hidden'"`;

  const sprite = p => p ? `${A}/${DB.pokeFolder[p] || (p.includes('-mega') ? 'megas' : 'pokemon')}/${p}.png` : '';
  const itemImg = i => i ? `${A}/${DB.itemFolder[i] || 'items/hold-items'}/${i}.png` : '';
  const logoSrc = sig => { const t = DB.teams[sig]; return t && t.logo ? `${A}/equipos/${t.logo}` : ''; };
  const logo = (sig, size, extra = '') => `<img class="avatar" src="${logoSrc(sig)}" ${onErr} style="width: ${size}px; height: ${size}px; flex-shrink: 0; ${extra}">`;

  /* ---------------- insignias (SVG exactos del diseño) ---------------- */
  const BADGE = {
    mvp: { grad: 'gGold', icon: '<path d="M20 8.5 L22.1 13.2 L27.2 13.7 L23.4 17.1 L24.5 22.1 L20 19.5 L15.5 22.1 L16.6 17.1 L12.8 13.7 L17.9 13.2 Z" fill="#12131C"/>', name: 'MVP', sub: 'Pokémon más valioso' },
    asist: { grad: 'gBlue', icon: '<circle cx="16.5" cy="15" r="5.2" fill="none" stroke="#12131C" stroke-width="2.4"/><circle cx="23.5" cy="15" r="5.2" fill="none" stroke="#12131C" stroke-width="2.4"/>', name: 'Máximo asistente', sub: 'Mejor apoyo a su equipo' },
    dpoy: { grad: 'gTeal', icon: '<path d="M20 7.5 L26 10 L26 15.5 C26 20.5 23 23.7 20 25.2 C17 23.7 14 20.5 14 15.5 L14 10 Z" fill="#12131C"/>', name: 'DPOY', sub: 'Pokémon más defensivo' },
    sexto: { grad: 'gViolet', icon: '<path d="M20 8 L22.3 13.7 L28 15 L22.3 16.3 L20 22 L17.7 16.3 L12 15 L17.7 13.7 Z" fill="#12131C"/>', name: '6th Pokémon', sub: 'Pokémon revelación' },
    first: { grad: 'gRed', icon: '<text x="20" y="20.5" text-anchor="middle" font-family="\'Space Grotesk\', sans-serif" font-size="15" font-weight="700" fill="#12131C">1</text>', name: 'ALL-GBA 1st Team' },
    second: { grad: 'gViolet', icon: '<text x="20" y="20.5" text-anchor="middle" font-family="\'Space Grotesk\', sans-serif" font-size="15" font-weight="700" fill="#12131C">2</text>', name: 'ALL-GBA 2nd Team' }
  };
  // Insignias en PNG (assets/insignias/<archivo>.png). Salen un 35 % más grandes que las dibujadas para que luzca el detalle.
  // Si falta un PNG se usa la insignia dibujada de antes.
  const BADGE_PNG = { mvp: 'mvp', asist: 'asistente', dpoy: 'dpoy', sexto: 'sexto', first: '1st-team', second: '2nd-team' };
  const badgeMissing = {};
  function badge(type, size = 34, stacked = false, style = '') {
    if (badgeMissing[type] || !BADGE_PNG[type]) return badgeSvg(type, size, stacked, style);
    const px = Math.round(size * 1.35);
    const m = (size - px) / 2;   // ocupa lo mismo que antes en la maqueta y sobresale un poco
    return `<img src="${A}/insignias/${BADGE_PNG[type]}.png" alt="${esc(BADGE[type].name)}" onerror="badgeFail(this)" data-b="${type}|${size}|${stacked ? 1 : 0}|${esc(style)}" style="width: ${px}px; height: ${px}px; object-fit: contain; flex-shrink: 0; margin: ${m}px; ${style}${stacked ? ' filter: drop-shadow(-2px 0 1px rgba(0,0,0,0.55));' : ''}">`;
  }
  window.badgeFail = el => { const [t, sz, st, sty] = el.dataset.b.split('|'); badgeMissing[t] = true; el.outerHTML = badgeSvg(t, +sz, st === '1', sty); };
  function badgeSvg(type, size = 34, stacked = false, style = '') {
    const b = BADGE[type];
    const stroke = stacked ? 'stroke="#1B1D2B" stroke-width="2"' : 'stroke="rgba(255,255,255,0.35)" stroke-width="1"';
    return `<svg width="${size}" height="${size}" viewBox="0 0 40 34" style="flex-shrink: 0; ${style}"><path d="M13 26 L20 22 L27 26 L25 33 L20 29 L15 33 Z" fill="url(#${b.grad})"/><circle cx="20" cy="15" r="13" fill="url(#${b.grad})" ${stroke}/>${b.icon}</svg>`;
  }

  /* ---------------- navegación (hash) ---------------- */
  const state = { tab: 'inicio', team: null, clasJ: 1, jor: null, enf: null, combat: null, sideExpanded: false, ins: 'Total', killMode: 'tot', rules: 'Nuzlocke', galOpen: true, medOpen: false, secondOpen: true, spoiler: true, lastReveal: false, revealed: new Set(), voteView: null, voteTeam: null, voteAsk: null, voteJ: null, voteActive: 'mvp', ballot: null, voteMsg: '', voteSending: false, voteDone: '', pg: null, ivOpen: false, recapJ: {}, sixBusy: false, sixMsg: '', pr: { filter: 'all', type: '', dlg: null },
    rw: { j: 1, view: null, team: null, ask: null, wheel: '1', rot: 0, spinning: false, draft: null, last: null, msg: '', done: '', busy: false, sure: false, genAsk: false, sw: null }, cl: null };

  function route() {
    const [tab, arg] = (location.hash.replace('#', '') || 'inicio').split('/');
    state.tab = ['inicio', 'equipos', 'clasificacion', 'jornadas', 'insignias', 'recompensas', 'propuestas', 'historia'].includes(tab) ? tab : 'inicio';
    if (state.tab === 'equipos' && arg && DB.teams[arg]) { if (state.team !== arg) state.medOpen = false; state.team = arg; }
    if (state.tab === 'jornadas' && arg && DB.enfById[arg]) {
      const e = DB.enfById[arg];
      if (state.enf !== arg) state.combat = null;
      state.jor = e.j; state.enf = arg;
      if (DB.jornadas[e.j - 1].enfs.indexOf(e) >= 2) state.sideExpanded = true;
    }
    state.voteView = null; state.voteAsk = null; state.voteDone = '';
    state.pgT = null; state.pg = null; state.pr.dlg = null;   // el progreso se abre siempre en el tramo actual   // la votación se cierra al cambiar de pestaña
    if (state.tab === 'insignias') state.ins = defaultIns();
    if (state.tab === 'recompensas' && !state.rw.spinning) Object.assign(state.rw, { j: recDefaultJ(), anexo: null, view: null, team: null, ask: null, msg: '', done: '', genAsk: false, sure: false });
    render();
    window.scrollTo(0, 0);
  }
  window.go = (hash) => { if (location.hash === '#' + hash) route(); else location.hash = hash; };

  function render() {
    document.querySelectorAll('.mainnav a').forEach(a => a.classList.toggle('active', a.dataset.tab === state.tab));
    const app = document.getElementById('app');
    const fn = { inicio: renderInicio, equipos: renderEquipos, clasificacion: renderClasif, jornadas: renderJornadas, insignias: renderInsignias, recompensas: renderRecompensas, propuestas: renderPropuestas, historia: renderHistoria }[state.tab];
    app.innerHTML = fn();
    if (state.tab === 'recompensas') { rwDraw(); swDraw(); }
    if (state.tab === 'inicio') startCountdown();
  }

  /* =====================================================================
     1 · INICIO
     ===================================================================== */
  let cdTimer = null;
  function nextEnf() {
    const pend = DB.enfs.filter(e => e.state !== 'jugado');
    const dated = pend.filter(e => e.date).sort((a, b) => a.date - b.date);
    return dated[0] || pend[0] || null;
  }
  function lastEnf() {
    const done = DB.enfs.filter(e => e.state === 'jugado');
    if (!done.length) return null;
    return done.slice().sort((a, b) => ((a.date ? +a.date : 0) - (b.date ? +b.date : 0)) || (DB.enfs.indexOf(a) - DB.enfs.indexOf(b))).pop();
  }
  function heroSide(sigs, right) {
    const logos = sigs.map((s, i) => logo(s, 56, `border: 3px solid ${T(s).color};${i > 0 ? ' margin-left: -18px;' : ''}`)).join('');
    const name = sigs.length > 1 ? esc(coaches(sigs)) : esc(T(sigs[0]).name);
    const h1 = `<h1 style="margin: 0; font-family: 'Space Grotesk', sans-serif; font-size: 32px; font-weight: 700; line-height: 1.1;">${name}</h1>`;
    return `<div style="display: flex; align-items: center; gap: 14px;">${right ? h1 + `<div style="display: flex;">${logos}</div>` : `<div style="display: flex;">${logos}</div>` + h1}</div>`;
  }
  function renderInicio() {
    const nx = nextEnf();
    const box = (id, lab) => `<div style="background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 14px 26px; text-align: center; min-width: 88px;"><div id="${id}" style="font-family: 'Space Grotesk', sans-serif; font-size: 30px; font-weight: 700;">--</div><div style="font-size: 11px; color: #9296AD; letter-spacing: 1px;">${lab}</div></div>`;
    let hero;
    if (nx) {
      hero = `
      <div style="font-size: 13px; letter-spacing: 2px; text-transform: uppercase; color: #F5B700; font-weight: 600;">Próximo enfrentamiento · Jornada ${nx.j} · ${jLabel(nx.j)}</div>
      <div style="display: flex; align-items: center; gap: 20px; flex-wrap: wrap;">
        ${heroSide(nx.local, false)}
        <div style="font-family: 'Space Grotesk', sans-serif; font-size: 22px; font-weight: 700; color: #4A4E63;">VS</div>
        ${heroSide(nx.visit, true)}
      </div>
      <div style="display: flex; align-items: center; gap: 8px; font-size: 18px; color: #F5B700; font-weight: 700; letter-spacing: 0.3px;">
        <span>📅</span><span>${nx.date ? fmtDate(nx.date, nx.hasTime) : 'Fecha por confirmar'}${nx.state === 'curso' ? ' · en curso' : ''}</span>
      </div>
      <div style="display: flex; gap: 14px; margin-top: 8px;" data-target="${nx.date ? +nx.date : ''}" id="countdown">
        ${box('cd-d', 'DÍAS')}${box('cd-h', 'HORAS')}${box('cd-m', 'MIN')}
      </div>`;
    } else {
      const champ = DB.ranking[0];
      hero = `
      <div style="font-size: 13px; letter-spacing: 2px; text-transform: uppercase; color: #F5B700; font-weight: 600;">Reto finalizado</div>
      <div style="display: flex; align-items: center; gap: 14px;">${logo(champ.sig, 56, `border: 3px solid ${T(champ.sig).color};`)}<h1 style="margin: 0; font-family: 'Space Grotesk', sans-serif; font-size: 32px; font-weight: 700; line-height: 1.1;">${esc(T(champ.sig).name)}</h1></div>
      <div style="font-size: 18px; color: #F5B700; font-weight: 700;">🏆 Campeón con ${champ.pts} pts</div>`;
    }

    // Clasificación (mini)
    const stand = DB.ranking.map((s, i) => `
      <div style="display: flex; align-items: center; justify-content: space-between; padding: 6px 0; ${i < DB.ranking.length - 1 ? 'border-bottom: 1px solid rgba(255,255,255,0.06);' : ''}">
        <div style="display: flex; align-items: center; gap: 10px;">
          <div style="font-family: 'Space Grotesk', sans-serif; font-weight: 700; color: #9296AD; width: 16px;">${s.pos}</div>
          ${logo(s.sig, 28, `border: 2px solid ${T(s.sig).color};`)}
          <div style="font-weight: 600; font-size: 13px;">${esc(T(s.sig).name)}</div>
        </div>
        <div style="font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 14px;">${s.pts} pts</div>
      </div>`).join('');

    // Último resultado
    const le = lastEnf();
    let last;
    if (le) {
      const side = (sigs) => `
        <div style="display: flex; flex-direction: column; align-items: center; gap: 6px; width: 100px;">
          <div style="display: flex;">${sigs.map((s, i) => logo(s, 48, `border: 2px solid ${T(s).color};${i > 0 ? ' margin-left: -14px;' : ''}`)).join('')}</div>
          <div style="font-size: 12px; font-weight: 600; text-align: center;">${sigs.length > 1 ? esc(sigs.map(s => T(s).short).join(' & ')) : esc(T(sigs[0]).name)}</div>
          <div style="font-size: 11px; color: #9296AD;">${esc(coaches(sigs))}</div>
        </div>`;
      const rep = le.replays.some(Boolean) ? ' · repetición disponible' : '';
      last = `
        <div style="font-size: 12px; color: #9296AD; letter-spacing: 1px; text-transform: uppercase;">Jornada ${le.j} · ${jLabel(le.j)}${le.date ? ' · ' + fmtDay(le.date) : ''}</div>
        <div style="display: flex; align-items: center; justify-content: center; gap: 16px; padding: 12px 0;">
          ${side(le.local)}
          ${state.lastReveal
            ? `<div style="font-family: 'Space Grotesk', sans-serif; font-size: 28px; font-weight: 700;">${le.w.Local}–${le.w.Visitante}</div>`
            : `<div title="Resultado oculto" style="font-family: 'Space Grotesk', sans-serif; font-size: 28px; font-weight: 700; color: #4A4E63;">?–?</div>`}
          ${side(le.visit)}
        </div>
        ${state.lastReveal
          ? `<div style="display: flex; align-items: center; justify-content: space-between; gap: 10px;"><div style="font-size: 13px; color: #9296AD;">${rep ? '▶ repetición disponible' : ''}</div><a onclick="toggleLast()" style="font-size: 12px; font-weight: 600; color: #9296AD;">🙈 Ocultar</a></div>`
          : `<div style="display: flex; align-items: center; justify-content: space-between; gap: 10px;"><div style="font-size: 13px; color: #9296AD;">🔒 Resultado oculto</div><div onclick="toggleLast()" class="clickable" style="padding: 7px 14px; border-radius: 20px; background: rgba(245,183,0,0.12); border: 1px solid #F5B700; color: #F5B700; font-size: 12px; font-weight: 700; white-space: nowrap;">👀 Ver resultado</div></div>`}
        <a onclick="go('jornadas/${le.id}')" style="font-size: 13px; font-weight: 600;">Ver detalle →</a>`;
    } else {
      last = `<div style="flex: 1; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 13px; color: #9296AD;">Aún no hay ningún enfrentamiento terminado</div>`;
    }

    // Calendario
    const cal = DB.jornadas.map(J => {
      const color = (J.hasData || J.hasDate) ? '#F5B700' : '#9296AD';
      const rows = J.enfs.map(e => calRow(e)).join('');
      return `<div style="display: flex; flex-direction: column; gap: 2px;">
        <div style="font-size: 10px; letter-spacing: 1px; text-transform: uppercase; color: ${color}; font-weight: 700; margin-bottom: 6px;">Jornada ${J.j} · ${jLabel(J.j)}</div>
        ${rows}
      </div>`;
    }).join('');

    // Con el script conectado: Clasificación y Último resultado se ajustan a su contenido y debajo va el progreso hacia el siguiente VS
    const prog = progressCard();
    return `
    <div style="padding: 36px 64px 24px; display: flex; flex-direction: column; gap: 14px;">${hero}</div>
    <div style="padding: 0 64px 44px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); ${prog ? 'grid-template-rows: auto auto; align-items: start;' : 'grid-auto-rows: 550px;'} gap: 24px;">
      <div class="card" style="padding: 22px; display: flex; flex-direction: column; gap: 12px;${prog ? ' align-self: stretch;' : ''}">
        <div style="font-family: 'Space Grotesk', sans-serif; font-size: 17px; font-weight: 700;">Clasificación</div>
        ${stand}
        <a onclick="go('clasificacion')" style="font-size: 13px; font-weight: 600; margin-top: 2px;">Ver clasificación completa →</a>
      </div>
      <div class="card" style="padding: 22px; display: flex; flex-direction: column; gap: 14px;${prog ? ' align-self: stretch;' : ''}">
        <div style="font-family: 'Space Grotesk', sans-serif; font-size: 17px; font-weight: 700;">Último resultado</div>
        ${last}
      </div>
      ${prog}
      <div class="card" style="${prog ? 'grid-column: 3; grid-row: 1 / span 2; align-self: stretch; position: relative; min-height: 520px;' : 'padding: 22px; display: flex; flex-direction: column; gap: 12px; min-height: 0;'}">
        ${prog ? '<div style="position: absolute; inset: 0; padding: 22px; display: flex; flex-direction: column; gap: 12px;">' : ''}
        <div style="display: flex; align-items: center; justify-content: space-between;">
          <div style="font-family: 'Space Grotesk', sans-serif; font-size: 17px; font-weight: 700;">Calendario de jornadas</div>
          <a onclick="go('jornadas')" style="font-size: 12px; font-weight: 600;">Ver todo →</a>
        </div>
        <div class="cal-scroll" style="flex: 1; min-height: 0; overflow-y: auto; padding-right: 6px; display: flex; flex-direction: column; gap: 16px;">${cal}</div>
        ${prog ? '</div>' : ''}
      </div>
    </div>${progressModal()}`;
  }
  window.toggleLast = () => { state.lastReveal = !state.lastReveal; render(); };

  /* ---------- Progreso hacia el siguiente VS: nivel de cada jugador y capturas del tramo (lo rellena cada uno desde la web) ---------- */
  const TRAMO = { 1: 'hasta el 1er VS', 2: 'entre el 1er y el 2º VS', 3: 'entre el 2º y el 3er VS', 4: 'entre el 3er y el 4º VS' };
  const tramoNow = () => { for (let j = 1; j <= 4; j++) if (!(DB.jornadas[j - 1] && DB.jornadas[j - 1].done)) return j; return 0; };
  const progOf = (t, sig) => { const p = VOTE.prog && VOTE.prog[String(t)]; return p && p[sig] ? p[sig] : null; };
  // Nivel de un jugador: el apuntado en este tramo o, si aún no lo ha tocado, el último que apuntó en tramos anteriores
  function levelOf(t, sig) { for (let k = t; k >= 1; k--) { const p = progOf(k, sig); if (p && p.level) return p.level; } return 0; }
  // Tramo que se está viendo: siempre se abre en el actual; los anteriores y posteriores son de consulta
  const pgHas = v => v !== undefined && v !== null && v !== '';
  function pgSel() { const now = tramoNow(); const sel = state.pgT || now || 4; return { now, sel, kind: !now || sel < now ? 'past' : sel > now ? 'next' : 'now' }; }
  // Media orientativa de un tramo: total acumulado de cada jugador hasta ese tramo incluido
  // (capturas de todos los tramos + huevos de los tramos anteriores), entre los que ya han apuntado capturas en ese tramo.
  function pgStats(t) {
    const prev = sig => { let n = 0; for (let k = 1; k < t; k++) { const p = progOf(k, sig) || {}; n += (+p.caps || 0) + (+p.eggs || 0); } return n; };
    const cum = sig => prev(sig) + (+((progOf(t, sig) || {}).caps) || 0);
    const who = DB.teamOrder.filter(sig => pgHas((progOf(t, sig) || {}).caps));
    const mean = who.length ? who.reduce((a, sig) => a + cum(sig), 0) / who.length : 0;
    return { mean, cum, n: who.length, label: t > 1 ? `Media acumulada J1–J${t}` : 'Media del tramo' };
  }
  const fmt1 = n => (Math.round(n * 10) / 10).toString().replace('.', ',');
  function progressCard() {
    if (!VOTE_URL) return '';
    voteLoad(false);
    const { now, sel, kind } = pgSel();
    const SG = "font-family: 'Space Grotesk', sans-serif;"; const target = DB.levels[sel] || 0;
    const tag = { now: ['Actual', 'background: rgba(245,183,0,0.14); color: #F5B700;'], past: ['Cerrado', 'background: #232640; color: #9296AD;'], next: ['Próximo', 'background: rgba(76,201,240,0.12); color: #4CC9F0;'] }[kind];
    const pills = `<div style="display: flex; gap: 5px;">${[1, 2, 3, 4].map(j => `<div class="clickable" onclick="pgTramo(${j})" title="${j === now ? 'Tramo actual' : j < now || !now ? 'Tramo cerrado' : 'Tramo siguiente'}" style="padding: 5px 11px; border-radius: 14px; font-size: 11px; font-weight: 700; white-space: nowrap; ${j === sel ? 'background: #F5B700; color: #12131C;' : 'background: #232640; color: #9296AD;'}">J${j}${j === now ? `<span style="width: 5px; height: 5px; border-radius: 50%; background: ${j === sel ? '#12131C' : '#F5B700'}; display: inline-block; margin-left: 5px; vertical-align: middle;"></span>` : ''}</div>`).join('')}</div>`;
    const wrap = inner => `<div class="card" style="grid-column: 1 / span 2; grid-row: 2; padding: 20px 22px; display: flex; flex-direction: column; gap: 14px;">${inner}</div>`;
    const head = right => `<div style="display: flex; align-items: center; justify-content: space-between; gap: 12px;">
        <div><div style="${SG} font-size: 17px; font-weight: 700;">Camino a la Jornada ${sel}<span style="font-family: 'Work Sans', sans-serif; font-size: 10px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; padding: 3px 8px; border-radius: 10px; margin-left: 8px; vertical-align: middle; ${tag[1]}">${tag[0]}</span></div><div style="font-size: 12px; color: #9296AD; margin-top: 2px;">Nivel objetivo <b style="color: #F5B700;">${target || '—'}</b> · capturas del tramo ${TRAMO[sel]}</div></div>
        <div style="display: flex; align-items: center; gap: 12px;">${pills}${right}</div></div>`;
    if (!VOTE.data) return wrap(head('') + `<div style="font-size: 13px; color: #9296AD; padding: 18px 0;">${VOTE.error ? 'No se ha podido conectar con el sheet para leer el progreso.' : 'Cargando progreso…'}</div>`);
    if (!VOTE.prog) return wrap(head('') + '<div style="font-size: 13px; color: #9296AD; padding: 18px 0;">Falta actualizar el script del sheet para usar el progreso: pega el Codigo.gs nuevo, ejecuta "configurar" y publica una versión nueva.</div>');
    const data = DB.ranking.map(r => ({ sig: r.sig, lv: kind === 'past' ? target : levelOf(kind === 'next' ? now : sel, r.sig), cap: kind === 'next' ? '' : (progOf(sel, r.sig) || {}).caps, eggs: kind === 'next' ? 0 : +((progOf(sel, r.sig) || {}).eggs) || 0 }));
    const st = pgStats(sel); const mean = st.mean;
    data.forEach(d => { d.cum = st.cum(d.sig); d.tot = d.cum + d.eggs; });
    const isLow = d => pgHas(d.cap) && st.n > 1 && d.tot <= mean - 1;
    // Total acumulado de cada equipo hasta este tramo incluido: capturas + huevos de todos los tramos (también los de este)
    const totLine = (d, red) => kind === 'next' ? '' : `<div style="font-size: 10px; color: #9296AD; margin-top: 2px;">Total acumulado <b style="color: ${red ? '#E63946' : '#D8D9E3'};">${d.tot}</b></div>`;
    const rows = data.map(d => {
      const ok = kind === 'past' || (target && d.lv >= target); const pct = kind === 'past' ? 100 : target ? Math.min(100, Math.round(d.lv / target * 100)) : 0; const hasCap = pgHas(d.cap);
      const low = isLow(d);
      const lvTxt = kind === 'past' ? `<span style="${SG} font-size: 13px; font-weight: 700; color: #4CC9F0;">✓${target ? ' Nv. ' + target : ' Jugada'}</span>`
        : !d.lv ? '<span style="font-size: 12px; color: #4A4E63;">Sin apuntar</span>'
        : ok ? `<span style="${SG} font-size: 13px; font-weight: 700; color: #4CC9F0;">✓ Nv. ${d.lv}</span>`
        : `<span style="${SG} font-size: 14px; font-weight: 700;">Nv. ${d.lv}</span> <span style="font-size: 11px; color: #9296AD;">/ ${target}</span>`;
      const capTxt = hasCap ? `${kind === 'past' ? '<span style="font-size: 10px; margin-right: 4px;">🔒</span>' : ''}<span style="${SG} font-size: 14px; font-weight: 700; color: ${low ? '#E63946' : '#F4F1EA'};">${d.cap}</span> <span style="font-size: 11px; color: #9296AD;">captura${+d.cap === 1 ? '' : 's'}</span>${d.eggs ? ` <span style="font-size: 11px; font-weight: 700; color: #F5B700; background: rgba(245,183,0,0.12); border-radius: 9px; padding: 2px 7px; margin-left: 4px;">+${d.eggs} 🥚</span>` : ''}${totLine(d, low)}`
        : `<span style="font-size: 12px; color: #4A4E63;">${kind === 'past' ? 'Sin apuntar' : '— capturas'}</span>${d.tot ? totLine(d, false) : ''}`;
      return `<div style="display: grid; grid-template-columns: 150px minmax(0, 1fr) 92px 170px; align-items: center; gap: 16px;">
          <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">${logo(d.sig, 30, `border: 2px solid ${T(d.sig).color};`)}<div style="min-width: 0;"><div style="${SG} font-size: 14px; font-weight: 700;">${esc(d.sig)}</div><div style="font-size: 10px; color: #9296AD;">${esc(T(d.sig).coach)}</div></div></div>
          <div style="height: 10px; border-radius: 5px; background: #232640; overflow: hidden;"><div style="width: ${pct}%; height: 100%; border-radius: 5px; background: ${ok ? '#4CC9F0' : '#F5B700'};"></div></div>
          <div style="text-align: right; white-space: nowrap;">${lvTxt}</div>
          <div style="text-align: right; white-space: nowrap;">${capTxt}</div>
        </div>`;
    }).join('');
    const ready = data.filter(d => target && d.lv >= target).length;
    const missing = data.filter(d => !pgHas(d.cap)).length;
    const eggTxt = data.filter(d => pgHas(d.cap) && d.eggs).map(d => `${esc(d.sig)}: ${d.cum} + ${d.eggs} 🥚 = <b style="color: #F4F1EA;">${d.tot}</b>`);
    const lowTxt = data.filter(isLow).map(d => `${esc(d.sig)}: ${fmt1(mean - d.tot)} por debajo`);
    const capSum = !st.n ? 'Capturas del tramo sin apuntar' : `${st.label}: <b style="color: #F4F1EA;">${fmt1(mean)}</b> capturas <span style="color: #4A4E63;">(orientativa)</span>${eggTxt.length ? ' · ' + eggTxt.join(' · ') : ''}${lowTxt.length ? ` · <span style="color: #E63946; font-weight: 600;">${lowTxt.join(', ')}</span>` : ''}`;
    const btn = txt => `<div class="clickable" onclick="pgOpen()" style="padding: 8px 16px; border-radius: 20px; background: rgba(245,183,0,0.12); border: 1px solid #F5B700; color: #F5B700; font-size: 12px; font-weight: 700; white-space: nowrap;">${txt}</div>`;
    const ghost = txt => `<div style="padding: 8px 14px; border-radius: 20px; background: #232640; color: #9296AD; font-size: 12px; font-weight: 600; white-space: nowrap;">${txt}</div>`;
    const right = kind === 'now' ? btn('Actualizar mi progreso') : kind === 'past' ? btn(missing ? 'Apuntar capturas / huevos' : 'Añadir huevos') : ghost(`Se abre al terminar la Jornada ${sel - 1}`);
    const footL = kind === 'now' ? `<b style="color: #4CC9F0;">${ready} de ${data.length}</b> ${ready === 1 ? 'ha' : 'han'} llegado al nivel ${target}`
      : kind === 'past' ? '🔒 Tramo cerrado · capturas bloqueadas, huevos no' : `Nivel actual de cada jugador frente al nivel de la Jornada ${sel}`;
    const footR = kind === 'now' ? capSum : kind === 'next' ? 'Las capturas de este tramo aún no se pueden apuntar'
      : capSum;
    return wrap(head(right) + `<div style="display: flex; flex-direction: column; gap: 12px;">${rows}</div>
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.06); font-size: 12px; color: #9296AD;">
        <div style="white-space: nowrap;">${footL}</div><div style="text-align: right;">${footR}</div>
      </div>`);
  }
  const pgClamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v) || 0));
  const pgLocked = (t, sig) => pgHas((progOf(t, sig) || {}).caps);   // en un tramo cerrado, quien ya tiene capturas no puede tocarlas
  window.pgTramo = j => { state.pgT = j; render(); };
  window.pgOpen = () => { const s = pgSel(); if (s.kind === 'next') return; state.pg = { t: s.sel, closed: s.kind === 'past', team: null, level: 1, caps: 0, eggs: 0, busy: false, msg: '' }; render(); };
  window.pgClose = () => { state.pg = null; render(); };
  window.pgTeam = sig => { const g = state.pg; if (!g) return; const p = progOf(g.t, sig); Object.assign(g, { team: sig, level: levelOf(g.t, sig) || 1, caps: p && pgHas(p.caps) ? +p.caps : 0, eggs: p ? +p.eggs || 0 : 0, capLock: g.closed && pgLocked(g.t, sig), msg: '' }); render(); };
  window.pgSet = (k, v) => { if (k === 'caps' && state.pg.capLock) return; state.pg[k] = k === 'level' ? pgClamp(v, 1, 100) : pgClamp(v, 0, 99); render(); };
  window.pgStep = (k, d) => window.pgSet(k, state.pg[k] + d);
  window.pgSave = async () => {
    const g = state.pg; if (!g || !g.team || g.busy) return;
    g.busy = true; g.msg = ''; render();
    try {
      const body = g.closed ? { action: 'progreso', scope: String(g.t), team: g.team, caps: g.caps, eggs: g.eggs, closed: true } : { action: 'progreso', scope: String(g.t), team: g.team, level: g.level, caps: g.caps, eggs: g.eggs };
      const r = await fetch(VOTE_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
      const d = await r.json(); if (!d || !d.ok) throw new Error((d && d.error) || 'El sheet no ha aceptado el envío');
      state.pg = null; await voteLoad(true); render();
    } catch (err) { g.busy = false; g.msg = 'No se ha podido guardar: ' + (err.message || 'error de conexión'); render(); }
  };
  function progressModal() {
    const g = state.pg; if (!g) return '';
    const SG = "font-family: 'Space Grotesk', sans-serif;"; const t = g.t; const target = DB.levels[t] || 0;
    const chip = sig => `<div class="clickable" onclick="pgTeam('${esc(sig)}')" style="flex: 1; display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 10px 6px; border-radius: 12px; ${g.team === sig ? 'border: 2px solid #F5B700; background: rgba(245,183,0,0.10);' : 'border: 1px solid rgba(255,255,255,0.08); background: #232640;'}">${logo(sig, 36)}<div style="${SG} font-size: 13px; font-weight: 700;">${esc(sig)}</div><div style="font-size: 10px; color: #9296AD;">${esc(T(sig).coach)}</div></div>`;
    const lab = 'font-size: 11px; color: #9296AD; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px;';
    const lockedField = (txt, val, hint) => `<div style="flex: 1; min-width: 0;"><div style="${lab}">${txt}</div><div style="height: 44px; border-radius: 10px; background: #12131C; border: 1px solid rgba(255,255,255,0.06); display: flex; align-items: center; justify-content: center; ${SG} font-size: 20px; font-weight: 700; color: #9296AD;">🔒 ${val}</div><div style="font-size: 10px; color: #9296AD; margin-top: 5px;">${hint}</div></div>`;
    const st = pgStats(t);
    const meanTxt = st.n ? ` · ${t > 1 ? `media acumulada J1–J${t}` : 'media del tramo'}: ${fmt1(st.mean)} capturas (orientativa)${g.team && pgHas((progOf(t, g.team) || {}).caps) ? `, tu total: ${st.cum(g.team)} + huevos` : ''}` : '';
    const sq = 'width: 38px; height: 44px; border-radius: 10px; background: #232640; display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 700; color: #D8D9E3; user-select: none;';
    const field = (k, lab, hint) => `<div style="flex: 1; min-width: 0;${g.team ? '' : ' opacity: 0.35; pointer-events: none;'}"><div style="font-size: 11px; color: #9296AD; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px;">${lab}</div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <div class="clickable" onclick="pgStep('${k}', -1)" style="${sq}">−</div>
          <input type="number" value="${g[k]}" onchange="pgSet('${k}', this.value)" style="flex: 1; min-width: 0; height: 44px; box-sizing: border-box; border-radius: 10px; background: #12131C; border: 1px solid rgba(255,255,255,0.15); color: #F4F1EA; text-align: center; ${SG} font-size: 20px; font-weight: 700;">
          <div class="clickable" onclick="pgStep('${k}', 1)" style="${sq}">+</div>
        </div>
        <div style="font-size: 10px; color: #9296AD; margin-top: 5px;">${hint}</div></div>`;
    const can = g.team && !g.busy;
    const row = inner => `<div style="display: flex; gap: 16px;">${inner}</div>`;
    const eggs = extra => field('eggs', 'Huevos recibidos', `Huevos de compensación${meanTxt}${extra}`);
    const fields = g.closed
      ? row((g.capLock ? lockedField('Capturas en ese tramo', g.caps, 'Ya apuntadas: no se pueden cambiar') : field('caps', 'Capturas en ese tramo', `Pokémon capturados ${TRAMO[t]}. Solo se apuntan una vez`)) + eggs(''))
      : row(field('level', 'Nivel de tu equipo', `Puedes ir subiéndolo poco a poco o ponerlo cuando llegues al ${target || 'objetivo'}`) + field('caps', 'Capturas en este tramo', `Pokémon capturados ${TRAMO[t]}`)) + row(eggs('. Se suman aparte: tus capturas no cambian.'));
    const title = !g.closed ? 'Actualizar mi progreso' : g.team && !g.capLock ? 'Apuntar capturas y huevos' : 'Añadir huevos';
    const what = !g.closed ? 'progreso' : g.capLock ? 'huevos' : 'capturas y huevos';
    const note = !g.closed ? 'Se guarda en el sheet y lo ven todos. Puedes cambiarlo las veces que quieras.' : g.team && !g.capLock ? 'Tramo cerrado: las capturas solo se apuntan una vez y después quedan bloqueadas. Los huevos se pueden corregir.' : 'Las capturas del tramo cerrado no se tocan. Los huevos se pueden corregir las veces que haga falta.';
    return `<div onclick="pgClose()" style="position: fixed; inset: 0; z-index: 50; background: rgba(10,11,18,0.78); display: flex; align-items: center; justify-content: center; padding: 16px;">
      <div onclick="event.stopPropagation()" style="width: 520px; max-width: 100%; box-sizing: border-box; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.12); border-radius: 18px; padding: 26px; display: flex; flex-direction: column; gap: 16px; box-shadow: 0 24px 60px rgba(0,0,0,0.5);">
        <div style="display: flex; align-items: flex-start; justify-content: space-between;">
          <div><div style="${SG} font-size: 20px; font-weight: 700;">${title}</div><div style="font-size: 12px; color: #9296AD; margin-top: 2px;">Camino a la Jornada ${t} · ${g.closed ? 'tramo cerrado' : 'nivel objetivo ' + (target || '—')}</div></div>
          <div class="clickable" onclick="pgClose()" style="width: 30px; height: 30px; border-radius: 50%; background: #232640; color: #D8D9E3; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 700;">✕</div>
        </div>
        <div><div style="font-size: 11px; color: #9296AD; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px;">¿Qué equipo eres?</div><div style="display: flex; gap: 8px;">${DB.teamOrder.map(chip).join('')}</div></div>
        ${fields}
        <div ${can ? 'class="clickable" onclick="pgSave()"' : ''} style="padding: 12px; border-radius: 12px; background: ${can ? '#F5B700' : '#232640'}; color: ${can ? '#12131C' : '#4A4E63'}; text-align: center; ${SG} font-size: 14px; font-weight: 700;">${g.busy ? 'Guardando…' : g.team ? `Guardar ${what} de ${esc(g.team)}` : 'Elige tu equipo'}</div>
        <div style="font-size: 10px; color: ${g.msg ? '#E63946' : '#9296AD'}; text-align: center;">${g.msg ? esc(g.msg) : note}</div>
      </div>
    </div>`;
  }
  function teamCaptures(sig) {
    if (!VOTE_URL || !VOTE.prog) return '';
    const line = t => { const p = progOf(t, sig); const has = p && p.caps !== '' && p.caps != null; return `<div style="display: flex; justify-content: space-between; font-size: 13px; gap: 8px;"><span style="color: #9296AD;">${TRAMO[t].charAt(0).toUpperCase() + TRAMO[t].slice(1)}</span><span style="font-weight: 600;${has ? '' : ' color: #4A4E63;'}">${has ? p.caps : '—'}${has && +p.eggs ? ` <span style="color: #F5B700; font-size: 11px;">+${+p.eggs} 🥚</span>` : ''}</span></div>`; };
    let tot = 0, any = false; [1, 2, 3, 4].forEach(t => { const p = progOf(t, sig); if (p) { tot += (+p.caps || 0) + (+p.eggs || 0); any = any || pgHas(p.caps) || +p.eggs > 0; } });
    const total = `<div style="display: flex; justify-content: space-between; font-size: 13px; gap: 8px; padding-top: 6px; border-top: 1px solid rgba(255,255,255,0.06);"><span style="color: #D8D9E3; font-weight: 600;" title="Capturas + huevos de todos los tramos">Total acumulado</span><span style="font-weight: 700;${any ? ' color: #F4F1EA;' : ' color: #4A4E63;'}">${any ? tot : '—'}</span></div>`;
    return `<div style="font-family: 'Space Grotesk', sans-serif; font-size: 14px; font-weight: 700; color: #F5B700; letter-spacing: 1px; text-transform: uppercase; margin-top: 10px;">Capturas</div>${[1, 2, 3, 4].map(line).join('')}${total}`;
  }
  function calStatus(e) {
    if (e.state === 'jugado') return { txt: '✓ ' + (e.date ? fmtDate(e.date, e.hasTime) : 'Jugado'), color: '#9296AD', w: 600 };
    if (e.state === 'curso') return { txt: 'En curso', color: '#F5B700', w: 600 };
    if (e.date) return { txt: fmtDate(e.date, e.hasTime), color: '#F5B700', w: 600 };
    return { txt: 'Fecha por confirmar', color: '#4A4E63', w: 400 };
  }
  function calRow(e) {
    const st = calStatus(e);
    const stHtml = `<span style="font-size: 11px; color: ${st.color}; ${st.w === 600 ? 'font-weight: 600;' : ''} flex-shrink: 0;">${st.txt}</span>`;
    if (e.duo) {
      const pair = sigs => `<div style="display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600;">${logo(sigs[0], 16)}${logo(sigs[1], 16, 'margin-left: -6px;')}<span>${esc(sigs.join(' & '))}</span></div>`;
      return `<a onclick="go('jornadas/${e.id}')" style="display: flex; flex-direction: column; gap: 4px; padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.06); text-decoration: none; color: inherit;">
        ${pair(e.local)}
        <div style="display: flex; align-items: center;"><div style="width: 60px; flex-shrink: 0;"></div><div style="font-size: 10px; color: #9296AD; font-weight: 600;">VS</div><div style="flex: 1; display: flex; justify-content: flex-end;">${stHtml}</div></div>
        ${pair(e.visit)}
      </a>`;
    }
    const a = e.local[0], b = e.visit[0];
    return `<a onclick="go('jornadas/${e.id}')" style="display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,0.06); text-decoration: none; color: inherit;">
      <div style="display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600;">${logo(a, 18)}<span>${esc(a)} <span style="color: #9296AD; font-weight: 400;">vs</span> ${esc(b)}</span>${logo(b, 18)}</div>
      ${stHtml.replace('<span', '<div').replace('</span>', '</div>')}
    </a>`;
  }
  function startCountdown() {
    clearInterval(cdTimer);
    const el = document.getElementById('countdown'); if (!el) return;
    const target = +el.dataset.target;
    const tick = () => {
      const d = document.getElementById('cd-d'); if (!d) { clearInterval(cdTimer); return; }
      if (!target) { ['cd-d', 'cd-h', 'cd-m'].forEach(i => { document.getElementById(i).textContent = '--'; }); return; }
      let ms = Math.max(0, target - Date.now());
      const days = Math.floor(ms / 864e5); ms -= days * 864e5;
      const hrs = Math.floor(ms / 36e5); ms -= hrs * 36e5;
      const mins = Math.floor(ms / 6e4);
      d.textContent = pad(days); document.getElementById('cd-h').textContent = pad(hrs); document.getElementById('cd-m').textContent = pad(mins);
    };
    tick(); cdTimer = setInterval(tick, 20000);
  }

  /* =====================================================================
     2 · EQUIPOS
     ===================================================================== */
  function renderEquipos() {
    const sel = state.team || DB.teamOrder[0];
    const cards = DB.teamOrder.map(sig => {
      const t = T(sig); const s = DB.stand[sig]; const on = sig === sel;
      return `<div onclick="go('equipos/${sig}')" class="clickable" style="background: #1B1D2B; border: 1px solid ${on ? t.color : 'rgba(255,255,255,0.08)'}; border-radius: 16px; padding: 20px; display: flex; flex-direction: column; align-items: center; gap: 10px;">
        ${logo(sig, 76)}
        <div style="font-family: 'Space Grotesk', sans-serif; font-size: 15px; font-weight: 700; text-align: center; line-height: 1.2;">${esc(t.name)}</div>
        <div style="font-size: 12px; color: #9296AD;">Entrenador: ${esc(t.coach)}</div>
        <div style="font-size: 12px; ${on ? `background: ${hexA(t.color, 0.14)}; color: ${t.color};` : 'background: rgba(255,255,255,0.06); color: #9296AD;'} padding: 4px 10px; border-radius: 20px; font-weight: 600;">${s.pos}º · ${s.pts} pts</div>
      </div>`;
    }).join('');
    return `
    <div class="pagehead"><h1>Equipos</h1><div class="pagesub">Toca un equipo para ver su ficha completa</div></div>
    <div style="padding: 24px 64px; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px;">${cards}</div>
    ${ficha(sel)}`;
  }
  function ficha(sig) {
    const t = T(sig); const s = DB.stand[sig];
    const about = t.about.map(p => /^["«“]/.test(p) ? `<div style="font-style: italic; color: #F4F1EA;">${esc(p)}</div>` : `<div>${esc(p)}</div>`).join('');
    const hallList = t.hall.length ? t.hall : Array.from({ length: 6 }, () => null);
    const hall = hallList.map(h => !h ? `
      <div style="aspect-ratio: 1; background: #232640; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 18px; color: #4A4E63;">?</div>` : `
      <div style="aspect-ratio: 1; background: #232640; border-radius: 10px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding: 6px 4px;">
        <img src="${sprite(h.poke)}" ${onErr} style="width: 64px; height: 64px; object-fit: contain;">
        <div style="font-size: 11px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;" title="${esc(pretty(h.poke))}">${esc(pretty(h.poke))}</div>
        <div style="font-size: 9px; color: #9296AD;">${esc(h.nick)}</div>
      </div>`).join('');
    const has = s.played > 0;
    const bal = (lab, v) => `<div style="display: flex; justify-content: space-between; font-size: 14px;"><span style="color: #9296AD;">${lab}</span><span style="font-weight: 600;">${has ? v : '—'}</span></div>`;
    const rw = teamRecap(sig);   // Recap de la jornada: pokémon que llevó + recompensas de las ruletas
    return `
    <div style="margin: 0 64px ${rw ? 18 : 40}px; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 32px; display: flex; gap: 32px;">
      <div style="display: flex; flex-direction: column; align-items: center; gap: 12px; width: 180px; flex-shrink: 0;">
        ${logo(sig, 130, `border: 3px solid ${t.color};`)}
        <div style="font-family: 'Space Grotesk', sans-serif; font-size: 19px; font-weight: 700; text-align: center;">${esc(t.name)}</div>
        <div style="font-size: 13px; color: #9296AD; text-align: center;">Entrenador: ${esc(t.coach)}</div>
      </div>
      <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 20px;">
        <div>
          <div style="font-family: 'Space Grotesk', sans-serif; font-size: 14px; font-weight: 700; color: #F5B700; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 8px;">Sobre el equipo</div>
          <div style="font-size: 14px; line-height: 1.6; color: #D8D9E3; display: flex; flex-direction: column; gap: 10px;">${about}</div>
        </div>
        <div>
          <div style="font-family: 'Space Grotesk', sans-serif; font-size: 14px; font-weight: 700; color: #F5B700; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 4px;">Hall de la Fama</div>
          <div style="font-size: 11px; color: #9296AD; margin-bottom: 10px;">Los 6 pokémon más legendarios del equipo</div>
          <div style="display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px;">${hall}</div>
        </div>
        ${medallas(sig)}
        ${ivSection(sig)}
      </div>
      <div style="width: 220px; flex-shrink: 0; display: flex; flex-direction: column; gap: 14px;">
        <div style="font-family: 'Space Grotesk', sans-serif; font-size: 14px; font-weight: 700; color: #F5B700; letter-spacing: 1px; text-transform: uppercase;">Balance</div>
        ${bal('Enfrentamientos ganados', s.ewon)}${bal('Enfrentamientos perdidos', s.elost)}${bal('Combates ganados', s.won)}${bal('Combates perdidos', s.lost)}${bal('KOs a favor', s.made)}${bal('KOs en contra', s.recv)}
        ${teamCaptures(sig)}
      </div>
    </div>${rw}`;
  }
  const ORDER_T = ['mvp', 'asist', 'dpoy', 'sexto', 'first', 'second'];
  function medalIcons(list, label) {
    // list: [{type, count}]
    return list.map(m => {
      let stack = '';
      for (let i = 0; i < m.count; i++) stack += badge(m.type, 30, i > 0, i > 0 ? 'margin-left: -14px;' : '');
      return `<div title="${esc(m.title)}" style="${m.count > 1 ? 'display: flex; align-items: center;' : ''}">${stack}</div>`;
    }).join('');
  }
  function medallas(sig) {
    const aw = DB.awards.filter(a => a.team === sig && a.j !== 'T');
    const byType = arr => ORDER_T.map(type => ({ type, count: arr.filter(a => a.type === type).length })).filter(x => x.count);
    const titled = (list, j) => list.map(m => ({ ...m, title: m.type === 'first' || m.type === 'second' ? `${m.count} pokémon en el ${BADGE[m.type].name}${j ? ' de la Jornada ' + j : ''}` : (m.count > 1 ? `${BADGE[m.type].name} × ${m.count}` : `${BADGE[m.type].name}${j ? ' de la Jornada ' + j : ''}`) }));
    const rows = [1, 2, 3, 4].map(j => {
      const list = byType(aw.filter(a => a.j === j));
      if (!list.length) return `<div style="display: flex; align-items: center; gap: 16px; padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.06); opacity: 0.5;"><div style="width: 90px; flex-shrink: 0; font-size: 12px; color: #9296AD; font-weight: 600;">Jornada ${j}</div><div style="font-size: 12px; color: #4A4E63;">Sin insignias todavía</div></div>`;
      return `<div style="display: flex; align-items: center; gap: 16px; padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.06);"><div style="width: 90px; flex-shrink: 0; font-size: 12px; color: #9296AD; font-weight: 600;">Jornada ${j}</div><div style="display: flex; align-items: center; gap: 18px; flex: 1;">${medalIcons(titled(list, j))}</div></div>`;
    }).join('');
    const tot = byType(aw);
    const totalRow = `<div style="display: flex; align-items: center; gap: 16px; padding: 10px 0 0;"><div style="width: 90px; flex-shrink: 0; font-size: 12px; color: #F5B700; font-weight: 700;">Total</div><div style="display: flex; align-items: center; gap: 18px; flex: 1;">${tot.length ? medalIcons(titled(tot)) : '<div style="font-size: 12px; color: #4A4E63;">Sin insignias todavía</div>'}</div></div>`;
    const n = aw.length;
    const open = state.medOpen;
    const sub = open ? (n ? `${n} insignias ganadas — una insignia por cada premio que gana un pokémon del equipo esa jornada` : 'Una insignia por cada premio que gana un pokémon del equipo esa jornada')
      : (n ? `${n} insignias ganadas — toca para desplegar` : 'Toca para ver las insignias ganadas por jornada');
    return `<div style="background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 14px 16px; display: flex; flex-direction: column; gap: ${open ? 16 : 0}px;">
      <div onclick="toggleMed()" style="display: flex; align-items: center; gap: 10px; cursor: pointer;">
        <div style="font-size: 12px; color: ${open ? '#F5B700' : '#4A4E63'}; font-weight: 700;">${open ? '▾' : '▸'}</div>
        <div style="font-family: 'Space Grotesk', sans-serif; font-size: 14px; font-weight: 700; color: #F5B700; letter-spacing: 1px; text-transform: uppercase; white-space: nowrap;">Medallas de entrenador</div>
        <div style="font-size: 11px; color: #9296AD;">${sub}</div>
      </div>
      ${open ? `<div style="display: flex; flex-direction: column; gap: 10px;">${rows}${totalRow}</div>` : ''}
    </div>`;
  }
  window.toggleMed = () => { state.medOpen = !state.medOpen; render(); };
  // Sección plegable "IVs ganados" de la ficha: IVs de premios de cada pokémon del equipo, de más a menos, sobre el tope de 40
  function ivSection(sig) {
    const rows = Object.values(ivTable(4)).filter(r => r.team === sig).sort((a, b) => (b.tot - a.tot) || (a.list[0].j - b.list[0].j));
    const tot = rows.reduce((n, r) => n + r.tot, 0);
    const open = state.ivOpen;
    const sub = rows.length ? `${rows.length} pokémon · ${tot} IVs por premios${open ? '' : ' — toca para desplegar'}` : 'Los pokémon premiados en cada jornada ganan IVs';
    const row = r => {
      const full = r.tot >= 40;
      const chips = r.list.map(x => {
        const st = x.type === 'sexto' ? sixStats(x.j, r.team, r.poke) : null;
        return ivChip(x.type, `J${x.j} · ${IV_SHORT[x.type]} +${x.iv}${st ? ' · 🎲 ' + esc(st.join('/')) : ''}`);
      }).join('');
      return `<div style="display: flex; align-items: center; gap: 14px; padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.06);">
        <img src="${sprite(r.poke)}" ${onErr} style="width: 44px; height: 44px; object-fit: contain; flex-shrink: 0;">
        <div style="width: 130px; flex-shrink: 0; min-width: 0;"><div style="font-size: 13px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${esc(monName(r))}</div>${r.nick ? `<div style="font-size: 10px; color: #9296AD;">${esc(pretty(r.poke))}</div>` : ''}</div>
        <div style="flex: 1; display: flex; flex-wrap: wrap; gap: 6px;">${chips}</div>
        <div style="width: 150px; flex-shrink: 0; display: flex; align-items: center; gap: 10px;">
          <div style="flex: 1; height: 6px; border-radius: 3px; background: #232640; overflow: hidden;"><div style="width: ${Math.min(100, r.tot / 40 * 100).toFixed(0)}%; height: 100%; background: ${full ? '#E63946' : '#F5B700'};"></div></div>
          <div style="width: 52px; text-align: right; font-family: 'Space Grotesk', sans-serif; font-size: 13px; font-weight: 700; white-space: nowrap; color: ${full ? '#E63946' : '#F4F1EA'};" title="${r.tot > 40 ? `Suman ${r.tot}, pero el tope es 40` : ''}">${Math.min(r.tot, 40)}<span style="color: #9296AD; font-weight: 500; font-size: 11px;"> / 40</span></div>
        </div>
        <span style="width: 34px; font-size: 9px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; color: #E63946;">${full ? 'Tope' : ''}</span>
      </div>`;
    };
    return `<div style="background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 14px 16px; display: flex; flex-direction: column; gap: ${open ? 10 : 0}px;">
      <div onclick="toggleIvs()" style="display: flex; align-items: center; gap: 10px; cursor: pointer;">
        <div style="font-size: 12px; color: ${open ? '#F5B700' : '#4A4E63'}; font-weight: 700;">${open ? '▾' : '▸'}</div>
        <div style="font-family: 'Space Grotesk', sans-serif; font-size: 14px; font-weight: 700; color: #F5B700; letter-spacing: 1px; text-transform: uppercase; white-space: nowrap;">IVs ganados</div>
        <div style="font-size: 11px; color: #9296AD;">${sub}</div>
      </div>
      ${open ? `<div style="display: flex; flex-direction: column;">${rows.map(row).join('') || '<div style="font-size: 12px; color: #4A4E63; padding: 6px 0;">Ningún pokémon del equipo ha ganado IVs todavía</div>'}</div>
      <div style="font-size: 11px; color: #9296AD;">Máx. 10 IVs en una misma stat por jornada · máx. 40 IVs por pokémon en toda la liga</div>` : ''}
    </div>`;
  }
  window.toggleIvs = () => { state.ivOpen = !state.ivOpen; render(); };

  // "Recap de la Jornada X" (debajo de la ficha): pokémon que llevó el equipo a esa jornada y recompensas que recibió
  function recapHasData(j, sig) { return DB.enfs.some(e => e.j === j && e.combats.some(cb => ['Local', 'Visitante'].some(l => { const sd = cb.sides[l]; return [...sd.tit, ...sd.bans, ...sd.subs].some(m => m.team === sig && m.poke); }))); }
  function teamRecap(sig) {
    const avail = [1, 2, 3, 4].filter(j => (DB.jornadas[j - 1] && DB.jornadas[j - 1].done) || recapHasData(j, sig));
    if (!avail.length) return '';
    const done = avail.filter(j => DB.jornadas[j - 1] && DB.jornadas[j - 1].done);
    let j = state.recapJ[sig];
    if (!avail.includes(j)) j = done.length ? done[done.length - 1] : avail[avail.length - 1];
    const isDone = !!(DB.jornadas[j - 1] && DB.jornadas[j - 1].done);
    const st = (DB.stand[sig] && DB.stand[sig].byJ[j]) || { pts: 0, made: 0, recv: 0 };
    const pos = voteOrder(j).indexOf(sig) + 1; const dif = st.made - st.recv;
    const pills = [1, 2, 3, 4].map(x => {
      const on = x === j, ok = avail.includes(x);
      return `<div ${ok && !on ? `class="clickable" onclick="setRecap('${sig}', ${x})"` : ''} title="${ok ? '' : 'Jornada sin jugar'}" style="padding: 6px 14px; border-radius: 16px; font-size: 12px; font-weight: ${on ? 700 : 600}; ${on ? 'background: #F5B700; color: #12131C;' : ok ? 'background: #232640; color: #9296AD;' : 'background: #232640; color: #4A4E63;'}">J${x}</div>`;
    }).join('');
    // Pokémon de cada formato: individuales (todos sus enfrentamientos 1vs1) y 2vs2 conjunto (los suyos + los del compañero)
    const ORD = ['mvp', 'asist', 'dpoy', 'sexto', 'first', 'second'], BIGA = ['mvp', 'asist', 'dpoy', 'sexto'];
    const aw = DB.awards.filter(a => a.j === j && a.team === sig);
    const collect = (enfs, teams) => {
      const out = {}; for (const t of teams) out[t] = [];
      const by = {};
      for (const e of enfs) for (const cb of e.combats) for (const l of ['Local', 'Visitante']) {
        const sd = cb.sides[l];
        const add = (m, played) => {
          if (!m || !m.poke || !out[m.team]) return;
          const k = `${m.team}|${m.poke}|${m.nick}`;
          const r = by[k] || (by[k] = (out[m.team].push({ team: m.team, poke: m.poke, nick: m.nick, kills: 0, combats: 0 }), out[m.team][out[m.team].length - 1]));
          if (played) { r.kills += m.kills; r.combats++; }
        };
        for (const m of sd.tit) add(m, true);
        for (const m of [...sd.bans, ...sd.subs]) add(m, false);
      }
      for (const t of teams) out[t].sort((a, b) => (b.kills - a.kills) || (b.combats - a.combats));
      return out;
    };
    const mine = e => e.local.includes(sig) || e.visit.includes(sig);
    const indE = DB.enfs.filter(e => e.j === j && !e.duo && mine(e));
    const duoE = DB.enfs.filter(e => e.j === j && e.duo && mine(e));
    const SZ = { 3: [96, 42], 4: [76, 34], 5: [60, 28] };
    const card = (m, cols, mate) => {
      const [spr, md] = SZ[cols] || (cols < 3 ? [110, 46] : [52, 24]);
      const my = mate ? [] : aw.filter(a => String(a.poke).toLowerCase() === String(m.poke).toLowerCase()).map(a => a.type).sort((a, b) => ORD.indexOf(a) - ORD.indexOf(b));
      const med = list => list.map((t, i) => `<div title="${esc(BADGE[t].name)} de la Jornada ${j}" style="display: flex;${i ? ' margin-left: -8px;' : ''}">${badge(t, Math.round(md / 1.35))}</div>`).join('');
      const L = med(my.filter(t => BIGA.includes(t))), R = med(my.filter(t => !BIGA.includes(t)));
      const ring = !mate && duoMode ? ` box-shadow: inset 0 0 0 1.5px ${hexA(T(sig).color, 0.6)};` : '';
      return `<div style="position: relative; background: ${mate ? '#1A1C2A' : '#232640'}; border-radius: 12px; padding: ${cols <= 3 ? 14 : 10}px 8px ${cols <= 3 ? 12 : 10}px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; text-align: center; min-width: 0;${ring}${mate ? ' opacity: 0.5;' : ''}" ${mate ? `title="Pokémon de ${esc(T(m.team).coach)} (${esc(m.team)}), compañero"` : ''}>
        ${L ? `<div style="position: absolute; top: 6px; left: 6px; display: flex; z-index: 2;">${L}</div>` : ''}
        ${R ? `<div style="position: absolute; top: 6px; right: 6px; display: flex; z-index: 2;">${R}</div>` : ''}
        ${mate ? logo(m.team, 20, 'position: absolute; top: 7px; right: 7px; border: 1px solid rgba(0,0,0,0.5);') : ''}
        <img src="${sprite(m.poke)}" ${onErr} style="width: ${spr}px; height: ${spr}px; object-fit: contain; margin-top: ${cols <= 3 ? 8 : 4}px;">
        <div style="font-size: ${cols <= 3 ? 13 : cols === 4 ? 12 : 11}px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;" title="${esc(pretty(m.poke))}">${esc(monName(m))}</div>
        <div style="font-size: ${cols < 5 ? 11 : 10}px; color: #9296AD;">${m.kills} kills · ${m.combats} ${m.combats === 1 ? 'combate' : 'combates'}</div>
      </div>`;
    };
    // Filas de ancho fijo: siempre simétrico; si una fila tiene menos, se centra
    const rowsHtml = (rows, cols, mateRow) => rows.map((row, ri) => `<div style="display: flex; justify-content: center; gap: 10px;">${row.map(m => `<div style="flex: 0 0 calc((100% - ${(cols - 1) * 10}px) / ${cols}); display: flex; min-width: 0;"><div style="flex: 1; display: flex; flex-direction: column; min-width: 0;">${card(m, cols, mateRow === ri)}</div></div>`).join('')}</div>`).join('');
    const block = (title, rivals, inner, extra = '') => `<div style="display: flex; flex-direction: column; gap: 8px;">
      <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 12px;"><div style="display: flex; align-items: baseline; gap: 12px; font-size: 12px;"><span style="font-family: 'Space Grotesk', sans-serif; font-weight: 700; color: #D8D9E3; letter-spacing: 0.5px; text-transform: uppercase; font-size: 11px;">${title}</span><span style="color: #9296AD;">${rivals}</span></div>${extra}</div>
      <div style="display: flex; flex-direction: column; gap: 10px;">${inner}</div></div>`;
    let duoMode = false; const blocks = [];
    if (indE.length) {
      const list = collect(indE, [sig])[sig];
      if (list.length) {
        const cols = Math.max(1, Math.ceil(list.length / 2));
        const rivals = [...new Set(indE.map(e => (e.local.includes(sig) ? e.visit : e.local).join(' & ')))].map(r => `vs ${esc(r)}`).join(' · ');
        blocks.push(block(duoE.length ? 'Individuales' : 'Individuales', rivals, rowsHtml([list.slice(0, cols), list.slice(cols)].filter(r => r.length), cols)));
      }
    }
    for (const e of duoE) {
      const side = e.local.includes(sig) ? e.local : e.visit, rival = e.local.includes(sig) ? e.visit : e.local;
      const mate = side.find(t => t !== sig);
      const got = collect([e], mate ? [sig, mate] : [sig]);
      const own = got[sig], mt = mate ? got[mate] : [];
      if (!own.length && !mt.length) continue;
      duoMode = true;
      const cols = Math.max(own.length, mt.length, 1);
      const inner = rowsHtml([own, mt].filter(r => r.length), cols, own.length ? 1 : 0);
      duoMode = false;
      blocks.push(`<div style="padding-top: ${blocks.length ? 14 : 0}px;${blocks.length ? ' border-top: 1px solid rgba(255,255,255,0.06);' : ''}">` +
        block(`2vs2${mate ? ` con ${esc(T(mate).coach)} (${esc(mate)})` : ''}`, `vs ${esc(rival.join(' & '))}`, inner.replace(/__RING__/g, ''), mate ? `<span style="font-size: 11px; color: #9296AD;">Arriba los de ${esc(sig)} · abajo, atenuados, los de su compañero</span>` : '') + '</div>');
    }
    let right = '';
    if (VOTE_URL) {
      voteLoad(false);
      const got = rec() ? recGot(j, sig) : null;
      right = `<div style="width: 360px; flex-shrink: 0; display: flex; flex-direction: column; gap: 8px;">
        <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 8px;"><div style="font-family: 'Space Grotesk', sans-serif; font-size: 14px; font-weight: 700;">Recompensas</div>${got && pos ? `<div style="font-size: 11px; color: #9296AD; white-space: nowrap;">${planTxt(pos)} · ruleta · tier</div>` : ''}</div>
        ${got ? gotRows(j, sig, got, false) : `<div style="font-size: 12px; color: #4A4E63; padding: 6px 0;">${!rec() ? (VOTE.error ? 'No se ha podido conectar con el sheet' : 'Cargando…') : isDone ? 'Pendiente de tirar las ruletas' : 'Jornada sin terminar'}</div>`}
      </div>`;
    }
    return `<div style="margin: 0 64px 40px; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 24px; display: flex; flex-direction: column; gap: 18px;">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 16px;">
        <div style="display: flex; align-items: baseline; gap: 14px;">
          <div style="font-family: 'Space Grotesk', sans-serif; font-size: 14px; font-weight: 700; color: #F5B700; letter-spacing: 1px; text-transform: uppercase;">Recap de la Jornada ${j}</div>
          <div style="font-size: 12px; color: #9296AD;">${pos ? `${pos}º en la jornada · ` : ''}${st.pts} pts · ${dif > 0 ? '+' : dif < 0 ? '−' : ''}${Math.abs(dif)} KOs${isDone ? '' : ' · en curso'}</div>
        </div>
        <div style="display: flex; gap: 6px;">${pills}</div>
      </div>
      <div style="display: flex; gap: 28px; align-items: flex-start;">
        <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 16px;">
          ${blocks.join('') || '<div style="font-size: 12px; color: #4A4E63; padding: 6px 0;">Todavía no hay combates apuntados</div>'}
        </div>
        ${right}
      </div>
    </div>`;
  }
  window.setRecap = (sig, j) => { state.recapJ[sig] = j; render(); };


  /* =====================================================================
     3 · CLASIFICACIÓN
     ===================================================================== */
  function renderClasif() {
    const J = state.clasJ;
    const cols = 'grid-template-columns: 60px 2fr 1fr 1fr 1fr 1fr 1fr;';
    const head = [1, 2, 3, 4].map(j => j === J
      ? `<div onclick="setClasJ(${j})" class="clickable" style="text-align: center; display: flex; align-items: center; justify-content: center; gap: 4px; color: #F5B700; background: rgba(245,183,0,0.12); border-radius: 6px; padding: 4px 0;">J${j} <span style="font-size: 9px;">▾</span></div>`
      : `<div onclick="setClasJ(${j})" class="clickable" style="text-align: center; display: flex; align-items: center; justify-content: center; gap: 4px;">J${j} <span style="font-size: 9px; color: #4A4E63;">▸</span></div>`).join('');
    const rows = DB.ranking.map((s, i) => {
      const cells = [1, 2, 3, 4].map(j => {
        const bj = s.byJ[j];
        if (!DB.jornadas[j - 1].hasData) return `<div style="text-align: center; font-size: 14px; color: #4A4E63;">—</div>`;
        return `<div style="text-align: center; font-size: 14px;${j === J ? ' font-weight: 600;' : ''}">${bj ? bj.pts : 0}</div>`;
      }).join('');
      return `<div style="display: grid; ${cols} align-items: center; padding: 14px 24px; ${i < DB.ranking.length - 1 ? 'border-bottom: 1px solid rgba(255,255,255,0.06);' : ''} ${i === 0 ? 'background: rgba(245,183,0,0.06);' : ''}">
        <div style="font-family: 'Space Grotesk', sans-serif; font-weight: 700; color: ${i === 0 ? '#F5B700' : '#9296AD'};">${s.pos}</div>
        <div style="display: flex; align-items: center; gap: 10px;">${logo(s.sig, 28)}<span style="font-weight: 600; font-size: 14px;">${esc(T(s.sig).name)}</span></div>
        ${cells}
        <div style="text-align: right; font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 16px;">${s.pts}</div>
      </div>`;
    }).join('');
    return `
    <div class="pagehead"><h1>Clasificación general</h1><div class="pagesub">Puntos acumulados por jornada · toca J1, J2, J3 o J4 para ver el desglose de esa jornada</div></div>
    <div style="padding: 22px 64px 0;">
      <div class="card" style="overflow: hidden;">
        <div style="display: grid; ${cols} padding: 16px 24px; border-bottom: 1px solid rgba(255,255,255,0.08); font-size: 12px; letter-spacing: 1px; text-transform: uppercase; color: #9296AD; font-weight: 600; align-items: center;">
          <div>#</div><div>Equipo</div>${head}<div style="text-align: right;">Total</div>
        </div>
        ${rows}
      </div>
    </div>
    ${desglose(J)}`;
  }
  window.setClasJ = j => { state.clasJ = j; render(); };
  function desglose(j) {
    const J = DB.jornadas[j - 1];
    const top = Math.max(...DB.teamOrder.map(s => (DB.stand[s].byJ[j] || {}).pts || 0));
    const cards = DB.teamOrder.map(sig => {
      const t = T(sig); const bj = DB.stand[sig].byJ[j] || { pts: 0, made: 0, recv: 0 };
      const mine = J.enfs.filter(e => e.local.includes(sig) || e.visit.includes(sig));
      // Cada enfrentamiento del equipo, en orden de calendario: local a la izquierda, visitante a la derecha (siglas + logos)
      const sideHtml = (sigs, right) => `<div style="display: flex; flex-direction: column; gap: 3px; ${right ? 'align-items: flex-end;' : 'align-items: flex-start;'}">${sigs.map(x => {
        const nm = `<span style="${x === sig ? 'color: #F4F1EA; font-weight: 700;' : 'color: #9296AD; font-weight: 600;'}">${esc(x)}</span>`;
        return `<div style="display: flex; align-items: center; gap: 5px; font-size: 11px; white-space: nowrap;">${right ? nm + logo(x, 14) : logo(x, 14) + nm}</div>`;
      }).join('')}</div>`;
      const items = mine.map(e => {
        const me = e.local.includes(sig) ? 'Local' : 'Visitante'; const op = me === 'Local' ? 'Visitante' : 'Local';
        const done = e.state === 'jugado'; const won = done && e.winner === me;
        const has = e.hasData;
        const c = !has ? '#9296AD' : !done ? '#F5B700' : won ? '#4CC9F0' : '#E63946';
        const center = has
          ? `<div style="font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 12px; color: ${c}; text-align: center;">${e.w.Local}–${e.w.Visitante}</div>`
          : `<div style="font-size: 10px; color: #4A4E63; font-weight: 600; text-align: center;">vs</div>`;
        const status = !has ? 'pendiente' : !done ? 'en curso' : `+${e.pts[me]} pts`;
        const combates = e.combats.filter(cb => cb.winner).map(cb => `<div style="display: flex; justify-content: space-between; font-size: 10px; color: #9296AD;"><span>Combate ${cb.n}</span><span style="color: #D8D9E3;">${cb.kos.Local}–${cb.kos.Visitante}</span></div>`).join('');
        const box = has
          ? `background: ${hexA(c, 0.06)}; border-left: 3px solid ${c};`
          : 'background: #232640; opacity: 0.55;';
        return `<a onclick="go('jornadas/${e.id}')" style="display: block; text-decoration: none; color: inherit; ${box} border-radius: 6px; padding: 8px 10px; cursor: pointer;">
          <div style="display: grid; grid-template-columns: minmax(0, 1fr) 36px minmax(0, 1fr); align-items: center; gap: 4px;">${sideHtml(e.local, false)}${center}${sideHtml(e.visit, true)}</div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 5px; font-size: 10px;">
            <span style="color: #9296AD;">Enfrentamiento ${e.n}${e.duo ? ' · 2vs2' : ''}</span>
            <span style="color: ${has ? c : '#9296AD'}; font-weight: ${has ? 700 : 400};">${status}${has ? ' ↗' : ''}</span>
          </div>
          ${combates ? `<div style="margin-top: 6px; padding-top: 6px; border-top: 1px solid rgba(255,255,255,0.06); display: flex; flex-direction: column; gap: 2px;">${combates}</div>` : ''}
        </a>`;
      }).join('');
      const dif = bj.made - bj.recv;
      const dc = dif > 0 ? '#4CC9F0' : dif < 0 ? '#E63946' : '#9296AD';
      const lead = top > 0 && bj.pts === top;
      return `<div style="background: #1B1D2B; border: 1px solid ${lead ? '#F5B700' : 'rgba(255,255,255,0.08)'}; border-radius: 14px; padding: 16px; display: flex; flex-direction: column;">
        <div style="display: flex; align-items: center; gap: 8px; padding-bottom: 12px; margin-bottom: 12px; border-bottom: 1px solid rgba(255,255,255,0.08);">${logo(sig, 26)}<div style="font-size: 13px; font-weight: 700;">${esc(t.name)}</div></div>
        <div style="display: flex; flex-direction: column; gap: 10px; flex: 1;">${items}</div>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 14px; padding-top: 12px; border-top: 1px solid rgba(255,255,255,0.08);">
          <div style="font-size: 11px; color: #9296AD; text-transform: uppercase; letter-spacing: 0.5px;">Total Jornada ${j}</div>
          <div style="font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 18px;${lead ? ' color: #F5B700;' : ''}">${bj.pts} pts</div>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px;">
          <div style="font-size: 11px; color: #9296AD; text-transform: uppercase; letter-spacing: 0.5px;">Diferencial KOs</div>
          <div style="font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 15px; color: ${dc};">${dif > 0 ? '+' + dif : dif < 0 ? '−' + Math.abs(dif) : '0'}</div>
        </div>
        <div style="font-size: 10px; color: #9296AD; text-align: right; margin-top: 2px;">${bj.made} KOs hechos − ${bj.recv} recibidos</div>
      </div>`;
    }).join('');
    return `
    <div style="padding: 20px 64px 40px;">
      <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 16px;">
        <div style="font-family: 'Space Grotesk', sans-serif; font-size: 17px; font-weight: 700;">Jornada ${j} — desglose por equipo</div>
        <div style="font-size: 11px; color: #9296AD; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 20px; padding: 3px 10px;">${jLabel(j)} · Bo3</div>
      </div>
      <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; align-items: stretch;">${cards}</div>
    </div>`;
  }

  /* =====================================================================
     4 · JORNADAS
     ===================================================================== */
  function defaultJornada() {
    const withData = DB.jornadas.filter(J => J.hasData);
    return withData.length ? withData[withData.length - 1].j : 1;
  }
  function renderJornadas() {
    if (!state.jor) state.jor = defaultJornada();
    const J = DB.jornadas[state.jor - 1];
    if (!state.enf || DB.enfById[state.enf].j !== J.j) {
      const withData = J.enfs.filter(e => e.hasData);
      state.enf = (withData.length ? withData[withData.length - 1] : J.enfs[0]).id;
      state.combat = null;
      state.sideExpanded = J.enfs.indexOf(DB.enfById[state.enf]) >= 2;
    }
    const pills = DB.jornadas.map(x => {
      const sel = x.j === J.j;
      const cls = sel ? (x.hasData ? 'pill sel' : 'pill sel-empty') : (x.hasData ? 'pill' : 'pill muted');
      return `<div class="${cls}" onclick="setJor(${x.j})">Jornada ${x.j} · ${pillLabel(x.j)}</div>`;
    }).join('');
    const headline = J.j === 1 ? `${J.enfs.length} enfrentamientos individuales · todos contra todos` : `${J.enfs.length} enfrentamientos · 1 enfrentamiento 2vs2 + ${J.enfs.length - 1} individuales`;
    const visible = state.sideExpanded ? J.enfs : J.enfs.slice(0, 2);
    const rest = J.enfs.length - visible.length;
    const restLabel = J.j === 1 || J.enfs.slice(visible.length).every(e => !e.duo) ? `+ ${rest} enfrentamientos individuales más de esta jornada` : `+ ${rest} enfrentamientos más de esta jornada`;
    const side = `
      <div style="width: 430px; flex-shrink: 0; display: flex; flex-direction: column; gap: 12px;">
        <div style="font-size: 12px; letter-spacing: 1px; text-transform: uppercase; color: #9296AD; font-weight: 600; margin-bottom: 2px;">${headline}</div>
        ${visible.map(e => sideCard(e, J)).join('')}
        ${rest > 0 ? `<div onclick="expandSide()" class="clickable" style="background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 14px; opacity: ${J.hasData ? 0.5 : 0.4};"><div style="font-size: 13px; color: #9296AD;">${restLabel}</div></div>` : ''}
      </div>`;
    let panel;
    if (!J.hasData) {
      panel = `<div style="flex: 1; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 28px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; min-height: 560px; text-align: center;">
        <div style="font-family: 'Space Grotesk', sans-serif; font-size: 28px; font-weight: 700; color: #4A4E63;">Sin información de combates</div>
        <div style="font-size: 13px; color: #9296AD; max-width: 380px;">En cuanto se apunte al menos 1 combate de esta jornada en el sheet, aquí se mostrará el detalle del enfrentamiento correspondiente</div>
      </div>`;
    } else panel = enfPanel(DB.enfById[state.enf]);
    return `
    <div class="pagehead"><h1>Jornadas</h1><div class="pagesub">Las 4 grandes jornadas del reto, enfrentamiento a enfrentamiento</div></div>
    <div class="pillrow" style="align-items: center;">${pills}<div style="margin-left: auto;">${spoilerToggle()}</div></div>
    <div style="padding: 22px 64px 40px; display: flex; gap: 28px; align-items: flex-start;">${side}${panel}</div>`;
  }
  // Botón antispoiler: activado por defecto en cada visita; oculta marcadores, combates y equipos pero deja navegar
  function spoilerToggle() {
    const on = state.spoiler;
    return `<div onclick="toggleSpoiler()" class="clickable" title="${on ? 'Resultados ocultos · toca para verlos' : 'Resultados visibles · toca para ocultarlos'}" style="display: flex; align-items: center; gap: 10px; padding: 7px 10px 7px 16px; border-radius: 20px; background: ${on ? 'rgba(245,183,0,0.12)' : '#1B1D2B'}; border: 1px solid ${on ? '#F5B700' : 'rgba(255,255,255,0.08)'}; user-select: none;">
      <span style="font-size: 13px;">${on ? '🙈' : '👀'}</span>
      <span style="font-size: 13px; font-weight: 700; color: ${on ? '#F5B700' : '#9296AD'};">Antispoiler</span>
      <span style="font-size: 11px; font-weight: 600; color: ${on ? '#F5B700' : '#4A4E63'}; width: 22px;">${on ? 'ON' : 'OFF'}</span>
      <span style="position: relative; width: 36px; height: 20px; border-radius: 10px; background: ${on ? '#F5B700' : '#4A4E63'}; flex-shrink: 0;">
        <span style="position: absolute; top: 2px; ${on ? 'right: 2px;' : 'left: 2px;'} width: 16px; height: 16px; border-radius: 50%; background: ${on ? '#12131C' : '#F4F1EA'};"></span>
      </span>
    </div>`;
  }
  window.toggleSpoiler = () => { state.spoiler = !state.spoiler; state.revealed.clear(); state.combat = null; render(); };
  // Antispoiler de cada enfrentamiento: solo cuenta si el general está activado
  const isHidden = e => state.spoiler && !state.revealed.has(e.id);
  window.toggleEnfSpoiler = id => { if (!state.spoiler) return; if (state.revealed.has(id)) state.revealed.delete(id); else state.revealed.add(id); state.combat = null; render(); };
  function enfToggle(e) {
    const disabled = !state.spoiler; const on = isHidden(e);
    const tip = disabled ? 'Sin efecto: el antispoiler general está desactivado' : (on ? 'Resultado oculto · toca para ver este enfrentamiento' : 'Resultado visible · toca para volver a ocultarlo');
    return `<div ${disabled ? '' : `onclick="toggleEnfSpoiler('${e.id}')"`} class="${disabled ? '' : 'clickable'}" title="${tip}" style="display: flex; align-items: center; gap: 8px; padding: 6px 8px 6px 12px; border-radius: 20px; background: ${on ? 'rgba(245,183,0,0.12)' : '#1B1D2B'}; border: 1px solid ${on ? '#F5B700' : 'rgba(255,255,255,0.08)'};${disabled ? ' opacity: 0.4;' : ''} user-select: none; white-space: nowrap;">
      <span style="font-size: 12px;">${on ? '🙈' : '👀'}</span>
      <span style="font-size: 12px; font-weight: 700; color: ${on ? '#F5B700' : '#9296AD'};">Antispoiler</span>
      <span style="font-size: 10px; font-weight: 600; color: ${on ? '#F5B700' : '#4A4E63'}; width: 20px;">${on ? 'ON' : 'OFF'}</span>
      <span style="position: relative; width: 30px; height: 16px; border-radius: 8px; background: ${on ? '#F5B700' : '#4A4E63'}; flex-shrink: 0;"><span style="position: absolute; top: 2px; ${on ? 'right: 2px' : 'left: 2px'}; width: 12px; height: 12px; border-radius: 50%; background: ${on ? '#12131C' : '#F4F1EA'};"></span></span>
    </div>`;
  }
  window.setJor = j => { state.jor = j; state.enf = null; state.combat = null; state.sideExpanded = false; render(); };
  window.expandSide = () => { state.sideExpanded = true; render(); };
  window.setEnf = id => { state.enf = id; state.combat = null; render(); };
  window.setCombat = n => { state.combat = n; render(); };
  /* ---------- Repeticiones de Showdown (1 por combate) ----------
     En el sheet (Jornadas → Replay combate N) se pone el NOMBRE del archivo .html descargado de Showdown,
     guardado en la carpeta replays/ del repo; o un enlace completo https://... */
  const replayUrl = v => /^https?:\/\//i.test(v) ? v : `replays/${encodeURIComponent(v.replace(/^\.?\/?replays\//i, ''))}`;
  function replayButton(e) {
    const reps = e.replays.map((u, i) => u ? { u: replayUrl(u), i: i + 1 } : null).filter(Boolean);
    const title = n => `Enfrentamiento ${e.n} · Combate ${n} · ${e.local.join(' & ')} vs ${e.visit.join(' & ')}`;
    if (reps.length === 1) return `<div class="replay-btn" onclick="openReplay('${esc(reps[0].u)}', '${esc(title(reps[0].i))}')">▶ Ver repetición</div>`;
    if (reps.length > 1) return `<div class="replay-wrap"><div class="replay-btn" onclick="toggleReplays(event)">▶ Ver repetición ▾</div><div class="replay-menu" id="replay-menu">${reps.map(r => `<a onclick="openReplay('${esc(r.u)}', '${esc(title(r.i))}')">▶ Combate ${r.i}</a>`).join('')}</div></div>`;
    return '';
  }
  window.openReplay = (url, title) => {
    closeReplay();
    const m = document.createElement('div');
    m.id = 'replay-modal';
    m.innerHTML = `<div class="replay-modal-box">
        <div class="replay-modal-head">
          <div style="font-family: 'Space Grotesk', sans-serif; font-size: 15px; font-weight: 700;">▶ ${title}</div>
          <div style="display: flex; align-items: center; gap: 14px;">
            <a href="${url}" target="_blank" rel="noopener" style="font-size: 12px; font-weight: 600;">Abrir en pestaña nueva ↗</a>
            <div onclick="closeReplay()" class="clickable" title="Cerrar" style="width: 30px; height: 30px; border-radius: 50%; background: #232640; display: flex; align-items: center; justify-content: center; font-size: 14px; color: #F4F1EA;">✕</div>
          </div>
        </div>
        <iframe src="${url}" title="Repetición" style="flex: 1; width: 100%; border: 0; background: #FFFFFF; border-radius: 0 0 14px 14px;"></iframe>
      </div>`;
    m.addEventListener('click', ev => { if (ev.target === m) closeReplay(); });
    document.body.appendChild(m);
    document.body.style.overflow = 'hidden';
  };
  window.closeReplay = () => { const m = document.getElementById('replay-modal'); if (m) m.remove(); document.body.style.overflow = ''; };
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape') closeReplay(); });
  window.toggleReplays = ev => { ev.stopPropagation(); document.getElementById('replay-menu').classList.toggle('open'); };
  document.addEventListener('click', () => { const m = document.getElementById('replay-menu'); if (m) m.classList.remove('open'); });

  function sideCard(e, J) {
    const sel = e.id === state.enf && J.hasData;
    const score = e.hasData && !isHidden(e) ? `<div style="font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 15px;">${e.w.Local}–${e.w.Visitante}</div>` : `<div style="font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 15px; color: #9296AD;">vs</div>`;
    // Siglas del equipo grandes y en negrita; nombre del entrenador más pequeño y apagado
    const SIG = x => `<span style="font-family: 'Space Grotesk', sans-serif; font-size: 15px; font-weight: 700; color: #F4F1EA; letter-spacing: 0.3px;">${esc(x)}</span>`;
    const AMP = '<span style="font-size: 12px; color: #9296AD; font-weight: 500;">&amp;</span>';
    const COACH = x => `<span style="font-size: 13px; font-weight: 500; color: #9296AD;">${esc(T(x).coach)}</span>`;
    const DOT = '<span style="font-size: 13px; color: #4A4E63;">·</span>';
    const row = inner => `<div style="display: flex; align-items: center; gap: 6px; white-space: nowrap;">${inner}</div>`;
    let left, right;
    if (e.duo) {
      left = row(`${logo(e.local[0], 20, 'margin-right: -4px;')}${logo(e.local[1], 20)}${SIG(e.local[0])}${AMP}${SIG(e.local[1])}`);
      right = row(`${SIG(e.visit[0])}${AMP}${SIG(e.visit[1])}${logo(e.visit[0], 20, 'margin-left: 2px;')}${logo(e.visit[1], 20, 'margin-left: -4px;')}`);
    } else {
      left = row(`${logo(e.local[0], 20)}${SIG(e.local[0])}${DOT}${COACH(e.local[0])}`);
      right = row(`${SIG(e.visit[0])}${DOT}${COACH(e.visit[0])}${logo(e.visit[0], 20)}`);
    }
    let st = 'pendiente', stColor = '#9296AD';
    if (e.state === 'jugado') st = e.replays.some(Boolean) ? 'repetición disponible' : 'jugado';
    else if (e.state === 'curso' || e.hasData) { st = `en curso (${e.combats.filter(c => c.winner).length}/3 combates)`; stColor = '#F5B700'; }
    if (isHidden(e)) { st = '🔒 oculto'; stColor = '#9296AD'; }
    const dim = J.hasData ? '' : ' opacity: 0.55;';
    return `<div onclick="${J.hasData ? `setEnf('${e.id}')` : ''}" class="${J.hasData ? 'clickable' : ''}" style="background: #1B1D2B; border: 1px solid ${sel ? '#F5B700' : 'rgba(255,255,255,0.08)'}; border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 6px;${dim}">
      <div style="display: flex; justify-content: space-between; align-items: center;">${left}${score}${right}</div>
      <div style="font-size: 12px; color: ${stColor};">Enfrentamiento ${e.n} · ${e.duo ? '2vs2' : 'individual'} · ${st}</div>
    </div>`;
  }

  const DOW = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  function enfDateLine(e) {
    const txt = e.date ? `${DOW[e.date.getDay()]} ${fmtDate(e.date, e.hasTime)}` : 'Fecha por confirmar';
    return `<div style="font-family: 'Space Grotesk', sans-serif; font-size: 21px; font-weight: 700; color: ${e.date ? '#D8D9E3' : '#4A4E63'}; margin-top: 4px;">📅 ${txt}</div>`;
  }
  function lockedPanel(e) {
    const label = `Enfrentamiento ${e.n} · Bo3 · ${e.duo ? '2vs2' : '1vs1'}`;
    const cards = [1, 2, 3].map(n => `<div style="flex: 1; background: #1B1D2B; border: 1px dashed rgba(255,255,255,0.15); border-radius: 10px; padding: 10px 14px; text-align: center;">
        <div style="font-size: 10px; letter-spacing: 1px; text-transform: uppercase; color: #9296AD;">Combate ${n}</div>
        <div style="font-family: 'Space Grotesk', sans-serif; font-size: 14px; font-weight: 700; color: #4A4E63;">🔒 oculto</div>
      </div>`).join('');
    const replayBtn = replayButton(e);
    return `<div style="flex: 1; min-width: 0; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 28px; display: flex; flex-direction: column; gap: 16px;">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 16px;">
        <div>
          <div style="font-family: 'Space Grotesk', sans-serif; font-size: 21px; letter-spacing: 0.5px; text-transform: uppercase; color: #F5B700; font-weight: 700;">${label}</div>
          ${enfDateLine(e)}
          <div style="font-family: 'Space Grotesk', sans-serif; font-size: 21px; font-weight: 700; margin-top: 4px;">${esc(e.local.join(' & '))} vs ${esc(e.visit.join(' & '))}</div>
        </div>
        <div style="display: flex; align-items: center; gap: 10px; flex-shrink: 0;">${enfToggle(e)}${replayBtn}</div>
      </div>
      <div style="display: flex; gap: 10px;">${cards}</div>
      <div style="flex: 1; display: flex; align-items: center; justify-content: center; min-height: 420px;">
        <div style="text-align: center; max-width: 440px; display: flex; flex-direction: column; align-items: center; gap: 10px;">
          <div style="font-size: 34px;">🙈</div>
          <div style="font-family: 'Space Grotesk', sans-serif; font-size: 22px; font-weight: 700; color: #F4F1EA;">Antispoiler activado</div>
          <div style="font-size: 13px; color: #9296AD; line-height: 1.5;">Marcadores, combates y equipos de este enfrentamiento están ocultos. Puedes moverte entre jornadas y enfrentamientos sin ver nada hasta que decidas destaparlo.</div>
          <div onclick="toggleEnfSpoiler('${e.id}')" class="clickable" style="margin-top: 6px; padding: 9px 18px; border-radius: 20px; background: #F5B700; color: #12131C; font-size: 13px; font-weight: 700;">👀 Ver este enfrentamiento</div>
          <div style="font-size: 11px; color: #4A4E63;">Para verlo todo de golpe, desactiva el antispoiler general (arriba a la derecha)</div>
        </div>
      </div>
    </div>`;
  }

  function enfPanel(e) {
    if (isHidden(e)) return lockedPanel(e);
    const sideName = (sigs) => sigs.join(' & ');
    const played = e.combats.filter(c => c.winner);
    const done = e.state === 'jugado';
    const twoZero = done && played.length === 2;
    const label = `Enfrentamiento ${e.n} · Bo3 · ${e.duo ? '2vs2' : '1vs1'}`;
    let title;
    const plural = sigs => sigs.length > 1 ? 'ganan' : 'gana';
    if (done) {
      const W = e.winner, L = W === 'Local' ? 'Visitante' : 'Local';
      const ws = W === 'Local' ? e.local : e.visit, ls = W === 'Local' ? e.visit : e.local;
      title = `${esc(sideName(ws))} ${plural(ws)} ${e.w[W]}–${e.w[L]} a ${esc(sideName(ls))}`;
    } else if (e.hasData) {
      title = `${esc(sideName(e.local))} ${e.w.Local}–${e.w.Visitante} ${esc(sideName(e.visit))} <span style="font-size: 14px; font-weight: 600; color: #9296AD;">· en curso</span>`;
    } else {
      title = `${esc(sideName(e.local))} vs ${esc(sideName(e.visit))} <span style="font-size: 14px; font-weight: 600; color: #9296AD;">· pendiente</span>`;
    }
    // Al entrar en un enfrentamiento se muestra siempre el Combate 1 (o el primero con datos), con su botón marcado
    if (!state.combat || !e.combats[state.combat - 1] || !e.combats[state.combat - 1].hasData) {
      const first = e.combats.find(c => c.hasData);
      state.combat = first ? first.n : null;
    }

    const replayBtn = replayButton(e);

    // Tarjetas de combate
    const showCombats = twoZero ? e.combats.filter(c => c.winner) : e.combats;
    const cards = showCombats.map(cb => {
      const sel = state.combat === cb.n;
      const width = twoZero ? 'width: 312px;' : 'flex: 1;';
      if (!cb.winner) {
        const inProgress = cb.hasData;
        return `<div onclick="${inProgress ? `setCombat(${cb.n})` : ''}" class="${inProgress ? 'clickable' : ''}" style="${width} background: #1B1D2B; border: ${sel ? '2px solid #F5B700' : '1px dashed rgba(255,255,255,0.15)'}; border-radius: 10px; padding: 10px 14px; text-align: center; opacity: ${sel ? 1 : 0.5};">
          <div style="font-size: 10px; letter-spacing: 1px; text-transform: uppercase; color: ${sel ? '#F5B700' : '#9296AD'};${sel ? ' font-weight: 700;' : ''}">Combate ${cb.n}${sel ? ' ▾' : ''}</div>
          <div style="font-family: 'Space Grotesk', sans-serif; font-size: 14px; font-weight: 700; color: #4A4E63;">${inProgress ? 'en curso' : 'pendiente'}</div>
        </div>`;
      }
      const win = cb.winner === 'Local';
      const c = win ? '76,201,240' : '230,57,70', hex = win ? '#4CC9F0' : '#E63946';
      return `<div onclick="setCombat(${cb.n})" class="clickable" style="${width} background: rgba(${c},0.06); border: ${sel ? '2px solid #F5B700' : `1px solid rgba(${c},0.25)`}; border-radius: 10px; padding: 10px 14px; text-align: center;">
        <div style="font-size: 10px; letter-spacing: 1px; text-transform: uppercase; color: ${sel ? '#F5B700' : '#9296AD'};${sel ? ' font-weight: 700;' : ''}">Combate ${cb.n}${sel ? ' ▾' : ''}</div>
        <div style="font-family: 'Space Grotesk', sans-serif; font-size: 18px; font-weight: 700; color: ${hex};">${cb.kos.Local}–${cb.kos.Visitante}</div>
      </div>`;
    }).join('');

    // El roster es siempre el del combate marcado (por defecto el Combate 1)
    let rosterCombat = null;
    if (state.combat) rosterCombat = e.combats[state.combat - 1];
    else if (done) rosterCombat = played[played.length - 1];

    let body;
    if (!e.hasData) {
      body = `<div style="flex: 1; display: flex; align-items: center; justify-content: center; min-height: 360px;"><div style="text-align: center; max-width: 420px;"><div style="font-family: 'Space Grotesk', sans-serif; font-size: 18px; font-weight: 700; color: #4A4E63;">Enfrentamiento todavía sin jugar</div><div style="font-size: 12px; color: #9296AD; margin-top: 8px;">Cuando se apunte el primer combate en el sheet, aquí aparecerán el resultado y los equipos.</div></div></div>`;
    } else if (!rosterCombat) {
      const nextN = e.combats.find(c => !c.winner);
      body = `<div style="flex: 1; display: flex; align-items: center; justify-content: center; min-height: 360px;"><div style="text-align: center; max-width: 420px;"><div style="font-family: 'Space Grotesk', sans-serif; font-size: 18px; font-weight: 700; color: #4A4E63;">Equipos y rosters se completan combate a combate</div><div style="font-size: 12px; color: #9296AD; margin-top: 8px;">Cuando el Combate ${nextN ? nextN.n : ''} se apunte en el sheet, aparecerá su resultado y se actualizará el marcador del enfrentamiento; los pokémon vivos/KO se van revelando con cada combate. Toca un combate jugado para ver cómo estaban los equipos.</div></div></div>`;
    } else {
      const note = e.duo ? 'El escudo en la esquina indica de qué equipo es cada pokémon · vivos primero · desplázate para ver todos' : 'Vivos primero · desplázate para ver todos';
      body = `<div style="font-size: 11px; letter-spacing: 1px; text-transform: uppercase; color: #9296AD; font-weight: 600;">${note}</div>
        <div class="thin-scroll" style="max-height: 720px; overflow-y: auto; padding-right: 8px;">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
            ${rosterSide(e, rosterCombat, 'Local')}${rosterSide(e, rosterCombat, 'Visitante')}
          </div>
        </div>`;
    }
    return `<div style="flex: 1; min-width: 0; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 28px; display: flex; flex-direction: column; gap: 16px;">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 16px;">
        <div>
          <div style="font-family: 'Space Grotesk', sans-serif; font-size: 21px; letter-spacing: 0.5px; text-transform: uppercase; color: #F5B700; font-weight: 700;">${label}</div>
          ${enfDateLine(e)}
          <div style="font-family: 'Space Grotesk', sans-serif; font-size: 21px; font-weight: 700; margin-top: 4px;">${title}</div>
        </div>
        <div style="display: flex; align-items: center; gap: 10px; flex-shrink: 0;">${enfToggle(e)}${replayBtn}</div>
      </div>
      ${e.hasData ? `<div style="display: flex; ${twoZero ? 'justify-content: space-evenly;' : 'gap: 10px;'}">${cards}</div>` : ''}
      ${body}
    </div>`;
  }

  function rosterSide(e, cb, lado) {
    const sigs = lado === 'Local' ? e.local : e.visit;
    const side = cb.sides[lado];
    const color = T(sigs[0]).color;
    const shield = e.duo;
    const head = `<div style="display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 700; color: ${color}; margin-bottom: 2px;">
      ${sigs.map((s, i) => logo(s, 20, sigs.length > 1 && i === 0 ? 'margin-right: -4px;' : '')).join('')}
      ${esc(coaches(sigs))} · ${esc(sigs.length > 1 ? sigs.map(s => T(s).short).join(' / ') : T(sigs[0]).name)}
    </div>`;
    let banRow = '';
    if (e.j > 1 && (side.bans.length || side.subs.length)) {
      const mini = (m, kind, small) => {
        if (!m) return `<div style="${small ? 'min-width: 0;' : 'flex: 1;'}"></div>`;
        const isBan = kind === 'Baneado';
        return `<div style="position: relative; ${small ? 'min-width: 0;' : 'flex: 1;'} background: #1B1D2B; border: 1px dashed ${isBan ? 'rgba(230,57,70,0.4)' : 'rgba(146,150,173,0.4)'}; border-radius: 8px; padding: ${small ? '6px 8px' : '8px'}; display: flex; align-items: center; gap: ${small ? 8 : 10}px;">
          ${shield ? logo(m.team, 16, 'position: absolute; top: 5px; right: 5px; border: 1px solid rgba(0,0,0,0.5);') : ''}
          <img src="${sprite(m.poke)}" ${onErr} style="width: ${small ? 38 : 46}px; height: ${small ? 38 : 46}px; object-fit: contain; ${isBan ? 'filter: grayscale(80%) opacity(0.7);' : 'opacity: 0.75;'}">
          <div style="min-width: 0;">
            <div style="font-size: 8px; letter-spacing: 0.5px; text-transform: uppercase; color: ${isBan ? '#E63946' : '#9296AD'}; font-weight: 700;">${kind}</div>
            <div style="font-size: 11px; font-weight: 700;${small ? ' white-space: nowrap; overflow: hidden; text-overflow: ellipsis;' : ''}">${esc(monName(m))}${genderMark(m, true)}</div>
          </div>
        </div>`;
      };
      if (shield) {
        // 2vs2 conjunto: 1 baneado y 1 suplente de cada miembro de la pareja → rejilla 2×2 (fila de baneados, fila de suplentes)
        const byTeam = list => { const out = [null, null]; const rest = []; for (const m of list) { const i = sigs.indexOf(m.team); if (i >= 0 && i < 2 && !out[i]) out[i] = m; else rest.push(m); } for (const m of rest) { const i = out.indexOf(null); if (i >= 0) out[i] = m; } return out; };
        const bs = byTeam(side.bans), ss = byTeam(side.subs);
        banRow = `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">${bs.map(m => mini(m, 'Baneado', true)).join('')}${side.subs.length ? ss.map(m => mini(m, 'Suplente', true)).join('') : ''}</div>`;
      } else banRow = `<div style="display: flex; gap: 8px;">${mini(side.bans[0], 'Baneado')}${mini(side.subs[0], 'Suplente')}</div>`;
    }
    const mons = side.tit.slice().sort((a, b) => (a.ko - b.ko));
    return `<div style="display: flex; flex-direction: column; gap: 8px;">${head}${banRow}${mons.map(m => monCard(m, shield)).join('')}</div>`;
  }
  function genderMark(m, inline) {
    if (m.gender === '♂') return `<span style="font-size: 9px; color: #4CC9F0; font-weight: 700;">${inline ? ' ' : ''}♂</span>`;
    if (m.gender === '♀') return `<span style="font-size: 9px; color: #E63946; font-weight: 700;">${inline ? ' ' : ''}♀</span>`;
    return '';
  }
  function monCard(m, shield) {
    const alive = !m.ko;
    const name = esc(monName(m));
    const nameHtml = m.gender
      ? `<div style="display: flex; align-items: center; gap: 5px; min-width: 0;"><span style="font-size: 13px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 78px; display: inline-block;" title="${esc(pretty(m.poke))}">${name}</span>${genderMark(m)}</div>`
      : `<div style="font-size: 13px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block;" title="${esc(pretty(m.poke))}">${name}</div>`;
    return `<div style="position: relative; background: ${alive ? '#232640' : '#1E1F2C'}; border-left: 3px solid ${alive ? '#4CC9F0' : '#E63946'}; border-radius: 8px; padding: 10px;${alive ? '' : ' opacity: 0.65;'}">
      ${shield ? logo(m.team, 18, 'position: absolute; top: 6px; right: 6px; border: 1px solid rgba(0,0,0,0.5);') : ''}
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
        <div style="display: flex; align-items: center; gap: 10px; width: 165px; flex-shrink: 0; overflow: hidden;">
          <div style="position: relative; width: 52px; height: 52px; flex-shrink: 0;">
            <img src="${sprite(m.poke)}" ${onErr} style="width: 52px; height: 52px; object-fit: contain;${alive ? '' : ' filter: grayscale(60%);'}">
            ${m.item ? `<img src="${itemImg(m.item)}" ${onErr} title="${esc(m.item)}" style="position: absolute; bottom: 2px; right: 2px; width: 18px; height: 18px; object-fit: contain; filter: drop-shadow(0 1px 2px rgba(0,0,0,0.8));">` : ''}
          </div>
          <div style="max-width: 103px; overflow: hidden;">
            ${nameHtml}
            <div style="font-size: 9px; color: ${alive ? '#9296AD' : '#E63946'};">Nv. ${m.level}${alive ? '' : ' · KO'}</div>
            ${m.ability ? `<div style="font-size: 9px; color: #D8D9E3; margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="Habilidad: ${esc(m.ability)}">${esc(m.ability)}</div>` : ''}
          </div>
        </div>
        <div style="flex: 1; font-size: 10px; color: #9296AD; line-height: 1.6; text-align: left; padding-left: 28px;">${m.moves.map(x => '· ' + esc(x)).join('<br>')}</div>
        <div style="flex: 0 0 46px; text-align: right;">
          <div style="font-size: 12px; font-weight: 700; color: #F5B700;">${m.kills} <span style="font-size: 8px; color: #9296AD; font-weight: 500;">kills</span></div>
        </div>
      </div>
    </div>`;
  }

  /* =====================================================================
     5 · INSIGNIAS
     ===================================================================== */
  // Jornada que se abre al entrar en Insignias: Total solo si ya tiene premios; si no, la jornada más avanzada
  // con información (premios apuntados, o terminada y por tanto con ranking y votación); si no hay ninguna, la 1
  function defaultIns() {
    const hasJ = j => DB.awards.some(a => a.j === j);
    if (hasJ('T')) return 'Total';
    for (let j = 4; j >= 1; j--) if (hasJ(j) || (DB.jornadas[j - 1] && DB.jornadas[j - 1].done)) return String(j);
    return '1';
  }
  function renderInsignias() {
    const sel = state.ins;
    const hasJ = j => DB.awards.some(a => a.j === j);
    const hasAny = hasJ('T');
    // Jornada (o reto) terminada pero sin premios apuntados → vista para votar (ranking de kills + todos los pokémon)
    const votable = j => !hasJ(j) && (j === 'T' ? DB.jornadas.every(x => x.done) : !!(DB.jornadas[j - 1] && DB.jornadas[j - 1].done));
    const pill = (key, lab, has) => {
      const on = key === sel;
      const cls = on ? (has ? 'pill sel' : 'pill sel-empty') : (has ? 'pill' : 'pill muted');
      return `<div class="${cls}" onclick="setIns('${key}')">${lab}</div>`;
    };
    const pills = [1, 2, 3, 4].map(j => pill(String(j), `Jornada ${j}`, hasJ(j) || votable(j))).join('') + pill('Total', 'Total', hasAny || votable('T'));
    const isTotal = sel === 'Total'; const j = isTotal ? 'T' : +sel;
    const vote = votable(j);
    if (VOTE_URL) voteLoad(false);
    // Votación: pantalla de votar (jornada terminada, sin premios y sin revelar) o de votos revelados
    const view = !VOTE_URL || !VOTE.data ? null : (state.voteView === 'votar' && vote && !voteRevealed(j)) ? 'votar' : (state.voteView === 'votos' && voteRevealed(j)) ? 'votos' : null;
    const scopeTxt = isTotal ? 'del Total' : `de la Jornada ${j}`;
    const sub = view === 'votar' ? `Votación ${scopeTxt} — elige tu equipo y reparte tus votos` : view === 'votos' ? ((isTotal ? hasAny : hasJ(j)) ? `Votos ${scopeTxt} — así ha votado cada equipo` : `Votos ${scopeTxt} — decidid los empates y cerrad los premios`) : vote ? `${isTotal ? 'Reto terminado' : 'Jornada terminada'} — todos los pokémon de un vistazo para votar los premios`
      : isTotal ? 'El escudo en la esquina de cada pokémon indica su equipo — sin necesidad de texto' : 'Vista filtrada por jornada — mismas categorías, solo los datos de esa jornada';
    const has = isTotal ? hasAny : hasJ(j);
    let content;
    if (view === 'votar') content = voteScreen(j);
    else if (view === 'votos') content = voteResults(j);
    else if (vote) content = insigniasContent(j, true);
    else if (!has) {
      const jor = isTotal ? null : DB.jornadas[j - 1];
      const msg = isTotal ? 'Los premios del total los elegís vosotros: aparecerán aquí en cuanto se rellene el bloque TOTAL de la pestaña Insignias del sheet'
        : (jor && jor.done ? `La Jornada ${j} ya está completa · los premios se publicarán en cuanto se apunten en el sheet`
          : `A diferencia de Jornadas (que se actualiza combate a combate), esta vista solo se rellena cuando la Jornada ${j} se completa entera · quedan enfrentamientos de esta jornada por jugar`);
      content = `<div style="padding: 22px 64px 40px;"><div style="min-height: 520px; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; text-align: center;">
        <div style="font-family: 'Space Grotesk', sans-serif; font-size: 28px; font-weight: 700; color: #4A4E63;">Sin información de insignias todavía</div>
        <div style="font-size: 13px; color: #9296AD; max-width: 460px;">${msg}</div>
      </div></div>`;
    } else content = insigniasContent(j);
    return `
    <div class="pagehead tight"><h1>Insignias &amp; estadísticas</h1><div class="pagesub">${sub}</div></div>
    <div class="pillrow">${pills}${!view && !vote && VOTE_URL && voteRevealed(j) ? `<div class="clickable" onclick="voteOpen('votos')" style="margin-left: auto; padding: 9px 18px; border-radius: 20px; border: 1px solid rgba(76,201,240,0.5); background: rgba(76,201,240,0.08); color: #4CC9F0; font-size: 13px; font-weight: 700;">🗳️ Ver votos ${isTotal ? 'del total' : 'de la jornada'}</div>` : ''}</div>
    ${content}`;
  }
  window.setIns = k => { state.ins = k; state.voteView = null; state.voteAsk = null; state.voteDone = ''; render(); };
  window.setKillMode = m => { state.killMode = m; render(); };
  window.toggleSecond = () => { state.secondOpen = !state.secondOpen; render(); };

  const monKey = m => `${m.team}|${m.poke}|${m.nick}`;
  const isMega = p => /-mega(-[xy])?$/.test(String(p || ''));
  const baseSpecies = p => String(p || '').replace(/-mega(-[xy])?$/, '');
  // mode 'tot' = kills totales · 'avg' = kills por combate (kills ÷ combates en los que ha participado como titular)
  // Agrupa por equipo + especie (sin el mote; la mega cuenta como la forma normal): si un mote se escribe distinto en algún combate (p. ej. en el 2vs2) no se parte en dos filas.
  // Se muestra el último mote apuntado.
  function killRanking(j, mode) {
    if (j === 'T') j = null;
    const map = {};
    for (const e of DB.enfs) {
      if (j && e.j !== j) continue;
      for (const cb of e.combats) for (const lado of ['Local', 'Visitante']) for (const m of cb.sides[lado].tit) {
        if (!m.poke) continue;
        const k = `${m.team}|${baseSpecies(m.poke)}`;   // la mega y la forma normal cuentan como el mismo pokémon
        const r = map[k] || (map[k] = { team: m.team, poke: m.poke, nick: m.nick, kills: 0, combats: 0 });
        if (isMega(m.poke)) r.poke = m.poke;               // si ha megaevolucionado en algún combate, se ve la imagen de la mega
        if (m.nick) r.nick = m.nick;
        r.kills += m.kills; r.combats++;
      }
    }
    const list = Object.values(map);   // todos los pokémon que han jugado algún combate
    list.forEach(x => { x.avg = x.kills / x.combats; });
    list.sort(mode === 'avg' ? (a, b) => b.avg - a.avg || b.kills - a.kills : (a, b) => b.kills - a.kills || a.combats - b.combats);
    return list;
  }
  const jList = js => { const u = [...new Set(js)].sort((a, b) => a - b); return u.length === 1 ? `Jornada ${u[0]}` : `Jornada ${u.slice(0, -1).join(', ')} y ${u[u.length - 1]}`; };
  /* ---------------- IVs por premios de jornada ----------------
     MVP, Asistente, DPOY y 6th: 12 IVs (MVP donde quiera, DPOY en HP/Def/SpD, Asistente en HP/Spe, 6th en 2 stats al azar).
     ALL-GBA 1st Team: 8 IVs; 2nd Team: 4 IVs. Tope 40 IVs por pokémon en la liga. Los premios del Total no dan IVs. */
  const IV_AWARD = { mvp: 12, asist: 12, dpoy: 12, sexto: 12, first: 8, second: 4 };
  const IV_WHERE = { mvp: 'Donde quiera', asist: 'HP · Spe', dpoy: 'HP · Def · SpD', first: 'Donde quieran', second: 'Donde quieran' };
  const IV_CHIP = { mvp: ['rgba(245,183,0,0.14)', '#F5B700'], asist: ['rgba(76,201,240,0.12)', '#4CC9F0'], dpoy: ['rgba(126,212,188,0.12)', '#7ED4BC'],
    sexto: ['rgba(169,139,245,0.14)', '#C9B6FF'], first: ['rgba(245,183,0,0.10)', '#E9C46A'], second: ['rgba(146,150,173,0.14)', '#B9BCD6'] };
  const IV_SHORT = { mvp: 'MVP', asist: 'Asistente', dpoy: 'DPOY', sexto: '6th', first: '1st Team', second: '2nd Team' };
  const ivKey = (team, poke) => `${team}|${String(poke || '').toLowerCase()}`;
  const ivChip = (type, txt) => `<span style="display: inline-block; padding: 3px 9px; border-radius: 10px; background: ${IV_CHIP[type][0]}; color: ${IV_CHIP[type][1]}; font-family: 'Space Grotesk', sans-serif; font-size: 11px; font-weight: 700; white-space: nowrap;">${txt}</span>`;
  // Premios con IVs de cada pokémon (hasta la jornada upTo incluida): { key: { team, poke, nick, tot, list: [{ j, type, iv }] } }
  function ivTable(upTo = 4) {
    const t = {};
    for (const a of DB.awards) {
      if (a.j === 'T' || a.j > upTo || !IV_AWARD[a.type]) continue;
      const k = ivKey(a.team, a.poke);
      const r = t[k] || (t[k] = { team: a.team, poke: a.poke, nick: a.nick, tot: 0, list: [] });
      if (a.nick && !r.nick) r.nick = a.nick;
      r.tot += IV_AWARD[a.type]; r.list.push({ j: a.j, type: a.type, iv: IV_AWARD[a.type] });
    }
    const ord = Object.keys(IV_AWARD);
    for (const r of Object.values(t)) r.list.sort((x, y) => (x.j - y.j) || (ord.indexOf(x.type) - ord.indexOf(y.type)));
    return t;
  }
  // Stats sorteadas para el 6th Pokémon (las guarda el script del sheet)
  const sixStats = (j, team, poke) => (VOTE.sexto && VOTE.sexto[`${j}|${team}|${String(poke || '').toLowerCase()}`]) || null;
  window.drawSix = async (j, team, poke) => {
    if (state.sixBusy) return;
    if (!confirm(`¿Sortear ya las 2 stats del 6th Pokémon de la Jornada ${j}? El resultado queda guardado en el sheet y no se puede repetir.`)) return;
    state.sixBusy = true; state.sixMsg = ''; render();
    try {
      const r = await fetch(VOTE_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'sorteo6', j: String(j), team, poke }) });
      const d = await r.json(); if (!d || !d.ok) throw new Error((d && d.error) || 'El sheet no ha aceptado el sorteo');
      VOTE.sexto = Object.assign({}, VOTE.sexto || {}, { [`${j}|${team}|${String(poke).toLowerCase()}`]: d.stats });
      state.sixBusy = false; await voteLoad(true);
    } catch (err) { state.sixBusy = false; state.sixMsg = 'No se ha podido sortear: ' + (err.message || 'error de conexión'); }
    render();
  };
  // Pie de cada premio grande en la vista de una jornada: IVs, dónde van y lo que lleva acumulado ese pokémon
  function ivFoot(type, w, j) {
    const tab = ivTable(j); const r = tab[ivKey(w.team, w.poke)];
    let where = `<span style="font-size: 11px; color: #D8D9E3; font-weight: 600; white-space: nowrap;">${IV_WHERE[type] || ''}</span>`;
    if (type === 'sexto') {
      const st = sixStats(j, w.team, w.poke);
      if (st) where = `<span style="font-size: 11px; color: #D8D9E3; font-weight: 600; white-space: nowrap;" title="2 stats sorteadas entre HP, Atk, Def, SpA, SpD y Spe">🎲 ${esc(st.join(' · '))}</span>`;
      else if (VOTE_URL && VOTE.data) {
        return `<div style="display: flex; flex-direction: column; gap: 8px; border-top: 1px solid rgba(255,255,255,0.06); padding-top: 10px;">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">${ivChip(type, `+${IV_AWARD[type]} IVs`)}<span style="font-size: 11px; color: #9296AD;">2 stats al azar</span></div>
          <div class="clickable" onclick="drawSix(${j}, '${esc(w.team)}', '${esc(w.poke)}')" style="padding: 9px; border-radius: 10px; background: #F5B700; color: #12131C; text-align: center; font-family: 'Space Grotesk', sans-serif; font-size: 13px; font-weight: 700;">${state.sixBusy ? 'Sorteando…' : '🎲 Sortear las 2 stats'}</div>
          ${state.sixMsg ? `<div style="font-size: 10px; color: #E63946;">${esc(state.sixMsg)}</div>` : ''}
        </div>`;
      } else where = `<span style="font-size: 11px; color: #9296AD; white-space: nowrap;">2 stats al azar</span>`;
    }
    const perJ = {}; for (const x of (r ? r.list : [])) perJ[x.j] = (perJ[x.j] || 0) + x.iv;
    const js = Object.keys(perJ);
    const acc = r ? `Acumula <b style="color: ${r.tot >= 40 ? '#E63946' : '#F4F1EA'};">${Math.min(r.tot, 40)}</b> / 40${r.tot > 40 ? ' (tope)' : ''}${js.length > 1 ? ' · ' + js.map(x => `J${x} +${perJ[x]}`).join(' · ') : ''}` : '';
    return `<div style="display: flex; flex-direction: column; gap: 5px; border-top: 1px solid rgba(255,255,255,0.06); padding-top: 10px;">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">${ivChip(type, `+${IV_AWARD[type]} IVs`)}${where}</div>
      ${acc ? `<div style="font-size: 10px; color: #9296AD; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="IVs ganados por premios hasta la Jornada ${j}">${acc}</div>` : ''}
    </div>`;
  }
  function groupAwards(type, j) {
    const list = DB.awards.filter(a => a.type === type && a.j === j).sort((a, b) => a.n - b.n);
    const map = {}; const out = [];
    for (const a of list) { const k = monKey(a); if (!map[k]) { map[k] = { ...a, js: [] }; out.push(map[k]); } map[k].js.push(a.j); }
    return out;
  }
  /* Vista para votar: pokémon de cada equipo (individuales en orden de clasificación, luego equipos conjuntos) */
  function voteColumn(j) {
    const isT = j === 'T';
    const enfs = DB.enfs.filter(e => isT || e.j === j);
    // Pokémon de un lado en una lista de enfrentamientos: titulares, baneado y suplente; solo cuentan combates/kills como titular
    const roster = (list, sideOf) => {
      const map = {}; const out = [];
      const get = m => { const k = `${m.team}|${m.poke}`; if (!map[k]) { map[k] = { team: m.team, poke: m.poke, nick: '', kills: 0, combats: 0 }; out.push(map[k]); } if (m.nick && !map[k].nick) map[k].nick = m.nick; return map[k]; };
      for (const e of list) {
        const lado = sideOf(e); if (!lado) continue;
        for (const cb of e.combats) {
          const sd = cb.sides[lado];
          for (const m of sd.tit) { if (!m.poke) continue; const r = get(m); r.kills += m.kills; r.combats++; }
          for (const m of [...sd.bans, ...sd.subs]) if (m && m.poke) get(m);
        }
      }
      return out;
    };
    const tile = (m, shield) => `
      <div style="background: #232640; border-radius: 10px; padding: 8px 2px; display: flex; flex-direction: column; align-items: center; gap: 3px; text-align: center; min-width: 0;">
        <div style="position: relative; width: 64px; height: 64px;">
          <img src="${sprite(m.poke)}" ${onErr} style="width: 64px; height: 64px; object-fit: contain;">
          ${shield ? logo(m.team, 22, 'position: absolute; bottom: -4px; right: -4px; border: 2px solid #232640;') : ''}
        </div>
        <div style="font-size: 11px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;" title="${esc(pretty(m.poke))}">${esc(monName(m))}</div>
        <div style="font-size: 10px; line-height: 1.35; color: ${m.combats ? '#9296AD' : '#4A4E63'};">${m.kills} ${m.kills === 1 ? 'kill' : 'kills'}<br>${m.combats} ${m.combats === 1 ? 'combate' : 'combates'}</div>
      </div>`;
    const CARD = 'background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 14px 16px; display: flex; align-items: center; gap: 14px;';
    const grid = (mons, shield) => `<div style="flex: 1; min-width: 0; display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 6px;">${mons.map(m => tile(m, shield)).join('') || '<div style="grid-column: 1 / -1; font-size: 12px; color: #4A4E63;">Sin pokémon apuntados</div>'}</div>`;
    const section = (t, sub) => `<div style="display: flex; align-items: baseline; gap: 10px; margin-top: 4px;">
        <div style="font-family: 'Space Grotesk', sans-serif; font-size: 13px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #F5B700;">${t}</div>
        <div style="font-size: 11px; color: #9296AD;">${sub}</div>
      </div>`;
    const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

    // Equipos individuales, en orden de clasificación (de la jornada o general)
    const st = sig => isT ? DB.stand[sig] : (DB.stand[sig].byJ[j] || { pts: 0, made: 0, recv: 0 });
    const order = isT ? DB.ranking.map(r => r.sig)
      : [...DB.teamOrder].sort((a, b) => (st(b).pts - st(a).pts) || ((st(b).made - st(b).recv) - (st(a).made - st(a).recv)) || (DB.teamOrder.indexOf(a) - DB.teamOrder.indexOf(b)));
    const solo = enfs.filter(e => !e.duo);
    const indRows = order.map((sig, i) => {
      const x = st(sig);
      const mons = roster(solo, e => e.local.includes(sig) ? 'Local' : e.visit.includes(sig) ? 'Visitante' : null);
      return `<div style="${CARD}">
        <div style="width: 122px; flex-shrink: 0; display: flex; flex-direction: column; gap: 8px;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <div style="font-family: 'Space Grotesk', sans-serif; font-size: 15px; font-weight: 700; color: ${i === 0 ? '#F5B700' : '#9296AD'}; width: 14px;">${i + 1}</div>
            ${logo(sig, 36)}
            <div style="min-width: 0;">
              <div style="font-family: 'Space Grotesk', sans-serif; font-size: 15px; font-weight: 700;">${esc(sig)}</div>
              <div style="font-size: 11px; color: #9296AD; margin-top: 1px;">${esc(T(sig).coach)}</div>
            </div>
          </div>
          <div style="font-size: 11px; white-space: nowrap; padding-left: 22px;"><span style="color: #F5B700; font-weight: 700;">${x.pts} pts</span> <span style="color: #9296AD;">· ${signed(x.made - x.recv)} KOs</span></div>
        </div>
        ${grid(mons, false)}
      </div>`;
    }).join('');

    // Equipos conjuntos (2vs2): una fila por pareja, la ganadora primero
    const duoRows = enfs.filter(e => e.duo).sort((a, b) => (a.j - b.j) || (a.n - b.n)).map(e => {
      const lados = e.winner === 'Visitante' ? ['Visitante', 'Local'] : ['Local', 'Visitante'];
      return lados.map(lado => {
        const sigs = lado === 'Local' ? e.local : e.visit; const op = lado === 'Local' ? 'Visitante' : 'Local';
        const won = e.winner === lado;
        return `<div style="${CARD}">
          <div style="width: 122px; flex-shrink: 0; display: flex; flex-direction: column; gap: 6px;">
            <div style="display: flex;">${sigs.map((s, k) => logo(s, 36, `border: 2px solid #1B1D2B;${k ? ' margin-left: -10px;' : ''}`)).join('')}</div>
            <div style="font-family: 'Space Grotesk', sans-serif; font-size: 14px; font-weight: 700; white-space: nowrap;">${sigs.map(esc).join(' &amp; ')}</div>
            <div style="font-size: 11px; font-weight: 700; color: ${won ? '#4CC9F0' : '#E63946'};">${won ? 'Ganan' : 'Pierden'} ${e.w[lado]}–${e.w[op]}</div>
            ${isT ? `<div style="font-size: 10px; color: #9296AD;">Jornada ${e.j}</div>` : ''}
          </div>
          ${grid(roster([e], () => lado), true)}
        </div>`;
      }).join('');
    }).join('');

    const what = isT ? 'Reto terminado · premios del total' : `Jornada ${j} terminada · premios`;
    return `<div style="flex: 1; display: flex; flex-direction: column; gap: 12px; min-width: 0;">
      <div style="background: rgba(245,183,0,0.08); border: 1px solid rgba(245,183,0,0.35); border-radius: 12px; padding: 12px 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <div style="font-size: 20px;">🗳️</div>
          <div>
            <div style="font-family: 'Space Grotesk', sans-serif; font-size: 14px; font-weight: 700; color: #F5B700;">${what} pendientes de votación${state.voteDone ? ` · <span style="color: #4CC9F0;">✓ ${esc(state.voteDone)}</span>` : ''}</div>
            <div style="font-size: 11px; color: #9296AD; margin-top: 2px;">Estos son todos los pokémon que han jugado ${isT ? 'el reto' : 'la jornada'}. ${VOTE_URL ? (voteRevealed(j) ? 'Los votos ya están revelados.' : 'Los votos se verán cuando voten todos y se marque "Mostrar" en el sheet.') : 'Los premios aparecerán aquí cuando se apunten en el sheet.'}</div>
          </div>
        </div>
        ${voteStatusBox(j)}
      </div>
      ${section('Equipos individuales', `En orden de clasificación ${isT ? 'general' : `de la Jornada ${j}`} · kills y combates jugados en enfrentamientos individuales`)}
      ${indRows}
      ${duoRows ? section('Equipos conjuntos', `${isT ? 'Enfrentamientos 2vs2 del reto' : 'Enfrentamiento 2vs2 de la jornada'} · el escudo indica de qué equipo es cada pokémon`) + duoRows : ''}
    </div>`;
  }

  function insigniasContent(j, vote) {
    const avgMode = state.killMode === 'avg';
    const rank = killRanking(j, state.killMode);
    const nCombats = n => `${n} ${n === 1 ? 'combate' : 'combates'}`;
    const seg = (m, lab) => `<div onclick="setKillMode('${m}')" style="flex: 1; text-align: center; padding: 7px 8px; border-radius: 8px; font-size: 12px; cursor: pointer; ${state.killMode === m ? 'font-weight: 700; background: #F5B700; color: #12131C;' : 'font-weight: 600; color: #9296AD;'}">${lab}</div>`;
    const killSelector = `<div style="display: flex; gap: 4px; background: #232640; border-radius: 10px; padding: 3px;">${seg('tot', 'Kills totales')}${seg('avg', 'Kills por combate')}</div>`;
    const rankSub = avgMode ? `Kills ÷ combates en los que ha participado · ${j !== 'T' ? `solo Jornada ${j}` : 'todas las jornadas'}` : (j !== 'T' ? `Solo Jornada ${j}` : 'Acumulado de todas las jornadas jugadas');
    const rankRows = rank.map((r, i) => `
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
        <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
          <div style="font-family: 'Space Grotesk', sans-serif; font-size: 13px; font-weight: 700; color: ${i === 0 ? '#F5B700' : '#9296AD'}; width: 16px;">${i + 1}</div>
          <div style="position: relative; width: 64px; height: 64px; flex-shrink: 0;">
            <img src="${sprite(r.poke)}" ${onErr} style="width: 64px; height: 64px; object-fit: contain;">
            ${logo(r.team, 22, 'position: absolute; bottom: -3px; right: -3px; border: 2px solid #1B1D2B;')}
          </div>
          <div style="min-width: 0;">
            <div style="font-size: 13px; font-weight: 600;">${esc(monName(r))}</div>
            <div style="font-size: 10px; color: #9296AD; margin-top: 2px;">${avgMode ? `${r.kills} kills · ${nCombats(r.combats)}` : nCombats(r.combats)}</div>
          </div>
        </div>
        <div style="font-size: 14px; font-weight: 700;${i === 0 ? ' color: #F5B700;' : ''}">${avgMode ? r.avg.toFixed(2).replace('.', ',') : r.kills}</div>
      </div>`).join('') || `<div style="font-size: 12px; color: #4A4E63;">Todavía no hay kills apuntadas</div>`;

    const prizeCard = type => {
      const b = BADGE[type]; const winners = groupAwards(type, j);
      const rows = winners.length ? winners.map(w => `
        <div style="display: flex; align-items: center; gap: 10px; background: #232640; border-radius: 10px; padding: 10px;">
          <div style="position: relative; width: 64px; height: 64px; flex-shrink: 0;">
            <img src="${sprite(w.poke)}" ${onErr} style="width: 64px; height: 64px; object-fit: contain;">
            ${logo(w.team, 22, 'position: absolute; bottom: -3px; right: -3px; border: 2px solid #232640;')}
          </div>
          <div style="min-width: 0;">
            <div style="font-size: 13px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${esc(pretty(w.poke))}">${esc(monName(w))}</div>
            <div style="font-size: 10px; color: #9296AD; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${esc(T(w.team).coach)} · ${esc(T(w.team).name)}</div>
          </div>
        </div>${j !== 'T' ? ivFoot(type, w, j) : ''}`).join('') : `<div style="background: #232640; border-radius: 10px; padding: 10px; font-size: 12px; color: #4A4E63; min-height: 84px; display: flex; align-items: center; justify-content: center;">Sin asignar</div>`;
      return `<div style="background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 18px; display: flex; flex-direction: column; gap: 12px;">
        <div style="display: flex; align-items: center; gap: 10px;">${badge(type, 34)}<div><div style="font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 14px;">${b.name}</div><div style="font-size: 10px; color: #9296AD;">${b.sub}</div></div></div>
        ${rows}
      </div>`;
    };
    const teamGrid = type => {
      const winners = groupAwards(type, j);
      if (!winners.length) return `<div style="font-size: 12px; color: #4A4E63;">Sin asignar</div>`;
      return `<div style="display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px;">${winners.map(w => `
        <div style="background: #232640; border-radius: 10px; padding: 8px 6px; display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center;">
          <div style="position: relative; width: 64px; height: 64px;">
            <img src="${sprite(w.poke)}" ${onErr} style="width: 64px; height: 64px; object-fit: contain;">
            ${logo(w.team, 22, 'position: absolute; bottom: -4px; right: -4px; border: 2px solid #232640;')}
          </div>
          <div style="font-size: 11px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;" title="${esc(pretty(w.poke))}">${esc(monName(w))}</div>
          ${ivs ? (r => r ? `<div style="font-size: 9px; color: #9296AD; margin-top: -2px;" title="IVs ganados por premios hasta la Jornada ${j}"><b style="color: ${r.tot >= 40 ? '#E63946' : r.tot > 8 ? '#F4F1EA' : '#9296AD'};">${Math.min(r.tot, 40)}</b> / 40 IVs</div>` : '')(ivs[ivKey(w.team, w.poke)]) : ''}
        </div>`).join('')}</div>`;
    };
    const ivs = j !== 'T' ? ivTable(j) : null;
    const ivHead = type => j !== 'T' ? `<div style="margin-left: auto; display: flex; align-items: center; gap: 8px;"><span style="font-size: 11px; color: #9296AD;">Donde quieran</span>${ivChip(type, `+${IV_AWARD[type]} IVs cada uno`)}</div>` : '';
    const scope = j !== 'T' ? `de la Jornada ${j}` : 'del reto';
    return `
    <div style="padding: 22px 64px 40px; display: flex; gap: 24px; align-items: flex-start;">
      <div style="width: 330px; flex-shrink: 0; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 22px; display: flex; flex-direction: column; gap: 14px;">
        <div><div style="font-family: 'Space Grotesk', sans-serif; font-size: 15px; font-weight: 700;">Ranking de kills</div><div style="font-size: 11px; color: #9296AD; margin-top: 2px;">${rankSub}</div></div>
        ${killSelector}
        <!-- Lista completa con scroll (se ven ~5 a la vez); al volver a entrar empieza siempre desde el 1 -->
        <div class="thin-scroll rank-scroll">${rankRows}</div>
      </div>
      ${vote ? voteColumn(j) : `<div style="flex: 1; display: flex; flex-direction: column; gap: 18px; min-width: 0;">
        <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; align-items: start;">${['mvp', 'asist', 'dpoy', 'sexto'].map(prizeCard).join('')}</div>
        <div style="background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 20px; display: flex; flex-direction: column; gap: 16px;">
          <div style="display: flex; flex-direction: column; gap: 12px;">
            <div style="display: flex; align-items: center; gap: 10px;">${badge('first', 34)}<div><div style="font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 14px;">ALL-GBA 1st Team</div><div style="font-size: 10px; color: #9296AD;">Selección de los 6 mejores pokémon ${scope}</div></div>${ivHead('first')}</div>
            ${teamGrid('first')}
          </div>
          <div style="display: flex; flex-direction: column; gap: 12px; padding-top: 16px; border-top: 1px solid rgba(255,255,255,0.08);">
            <div onclick="toggleSecond()" class="clickable" style="display: flex; align-items: center; justify-content: space-between;">
              <div style="display: flex; align-items: center; gap: 10px;">${badge('second', 34)}<div><div style="font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 14px;">ALL-GBA 2nd Team</div><div style="font-size: 10px; color: #9296AD;">Los siguientes 6 mejores pokémon ${scope}</div></div></div>
              ${ivHead('second').replace('margin-left: auto;', 'margin-left: auto; margin-right: 10px;')}<div style="color: #F5B700; font-size: 13px; font-weight: 700;">${state.secondOpen ? '▾' : '▸'}</div>
            </div>
            ${state.secondOpen ? teamGrid('second') : ''}
          </div>
        </div>
      </div>`}
    </div>`;
  }

  /* =====================================================================
     5-bis · VOTACIÓN (premios por jornada y del total)
     Los votos se guardan en el Google Sheet a través de un Apps Script
     (CFG.VOTE_URL). Si VOTE_URL está vacío, la web funciona como antes.
     ===================================================================== */
  const VOTE_URL = String(CFG.VOTE_URL || '').trim();
  const VOTE = { data: null, rec: null, prog: null, sexto: null, prop: null, propAdmin: 'SSUR', loading: false, error: '', at: 0 };
  const AWK = ['mvp', 'asist', 'dpoy', 'sexto', 'first', 'second'];
  const AWN = { mvp: 3, asist: 3, dpoy: 3, sexto: 3, first: 6, second: 6 };
  const sk = j => j === 'T' ? 'T' : String(j);
  const vs = j => (VOTE.data && VOTE.data[sk(j)]) || { show: false, voted: {}, votes: null };
  const voteRevealed = j => !!vs(j).votes;
  const pickKey = p => `${p.team}|${p.poke}`;

  async function voteLoad(force) {
    if (!VOTE_URL || VOTE.loading) return;
    if (!force && Date.now() - VOTE.at < 30000) return;
    VOTE.loading = true; VOTE.at = Date.now();
    try {
      const r = await fetch(VOTE_URL + (VOTE_URL.includes('?') ? '&' : '?') + 't=' + Date.now());
      const d = await r.json();
      if (!d || !d.ok) throw new Error((d && d.error) || 'respuesta no válida');
      VOTE.data = d.scopes || {}; VOTE.rec = d.rec || null; VOTE.prog = d.prog || null; VOTE.prop = d.prop || null; VOTE.sexto = d.sexto || {}; VOTE.propAdmin = d.propAdmin || 'SSUR'; VOTE.error = ''; VOTE.detail = '';
    } catch (err) { VOTE.error = 'No se ha podido conectar con la votación'; VOTE.detail = String((err && err.message) || ''); }
    VOTE.loading = false;
    if (state.tab === 'propuestas' && state.pr.dlg && state.pr.dlg.kind === 'new') return;   // no borrar lo que se está escribiendo
    if (['inicio', 'insignias', 'recompensas', 'equipos', 'propuestas'].includes(state.tab) && !state.rw.spinning) render();
  }

  // Orden de los equipos: clasificación de la jornada (o general en el Total)
  function voteOrder(j) {
    if (j === 'T') return DB.ranking.map(r => r.sig);
    const st = sig => DB.stand[sig].byJ[j] || { pts: 0, made: 0, recv: 0 };
    return [...DB.teamOrder].sort((a, b) => (st(b).pts - st(a).pts) || ((st(b).made - st(b).recv) - (st(a).made - st(a).recv)) || (DB.teamOrder.indexOf(a) - DB.teamOrder.indexOf(b)));
  }
  // Candidatos: todos los pokémon de cada equipo en la jornada (individuales + 2vs2), con kills y combates totales
  function voteCands(j) {
    const per = {}; const byKey = {};
    for (const s of DB.teamOrder) per[s] = [];
    const get = m => { const k = pickKey(m); if (!byKey[k]) { byKey[k] = { key: k, team: m.team, poke: m.poke, nick: '', kills: 0, combats: 0 }; (per[m.team] || (per[m.team] = [])).push(byKey[k]); } if (m.nick && !byKey[k].nick) byKey[k].nick = m.nick; return byKey[k]; };
    for (const e of DB.enfs) {
      if (j !== 'T' && e.j !== j) continue;
      for (const cb of e.combats) for (const lado of ['Local', 'Visitante']) {
        const sd = cb.sides[lado];
        for (const m of sd.tit) { if (!m.poke) continue; const r = get(m); r.kills += m.kills; r.combats++; }
        for (const m of [...sd.bans, ...sd.subs]) if (m && m.poke) get(m);
      }
    }
    return { per, byKey };
  }
  const emptyBallot = () => { const b = {}; for (const a of AWK) b[a] = Array(AWN[a]).fill(null); return b; };
  const lsKey = (j, team) => `reto-voto-${CFG.SHEET_ID || 'local'}-${sk(j)}-${team}`;
  function ballotLoad(j, team, byKey) {
    const b = emptyBallot();
    try {
      const raw = JSON.parse(localStorage.getItem(lsKey(j, team)) || 'null');
      if (raw) for (const a of AWK) (raw[a] || []).slice(0, AWN[a]).forEach((k, i) => { if (k && byKey[k] && byKey[k].team !== team) b[a][i] = k; });
    } catch (err) { /* sin almacenamiento: papeleta vacía */ }
    return b;
  }
  const ballotSave = () => { try { localStorage.setItem(lsKey(state.voteJ, state.voteTeam), JSON.stringify(state.ballot)); } catch (err) { /* nada */ } };
  const ballotDone = b => AWK.every(a => !b[a].includes(null));
  const nextOpen = (b, from) => { const i = AWK.indexOf(from); for (let k = 1; k <= AWK.length; k++) { const a = AWK[(i + k) % AWK.length]; if (b[a].includes(null)) return a; } return from; };
  const fmtVoteTime = ts => { const d = new Date(ts); return isNaN(d) ? '' : fmtDate(d, true); };

  window.voteOpen = view => { state.voteView = view; state.voteTeam = null; state.voteAsk = null; state.voteMsg = ''; render(); window.scrollTo(0, 0); };
  window.voteClose = () => { state.voteView = null; state.voteAsk = null; render(); window.scrollTo(0, 0); };
  window.voteAskTeam = sig => { state.voteAsk = sig; render(); };
  window.voteCancelAsk = () => { state.voteAsk = null; render(); };
  window.voteConfirmTeam = () => {
    const j = state.ins === 'Total' ? 'T' : +state.ins;
    state.voteTeam = state.voteAsk; state.voteAsk = null; state.voteJ = j; state.voteMsg = '';
    state.ballot = ballotLoad(j, state.voteTeam, voteCands(j).byKey);
    state.voteActive = state.ballot.mvp.includes(null) ? 'mvp' : nextOpen(state.ballot, 'mvp');
    render();
  };
  window.voteAward = a => { state.voteActive = a; state.voteMsg = ''; render(); };
  window.voteClear = (a, i) => { state.ballot[a][i] = null; state.voteActive = a; state.voteMsg = ''; ballotSave(); render(); };
  window.votePick = key => {
    const b = state.ballot; const a = state.voteActive; const arr = b[a]; state.voteMsg = '';
    const i = arr.indexOf(key);
    if (i >= 0) arr[i] = null;
    else if ((a === 'first' && b.second.includes(key)) || (a === 'second' && b.first.includes(key))) state.voteMsg = `Ese pokémon ya está en tu ${a === 'first' ? 'ALL-GBA 2nd Team' : 'ALL-GBA 1st Team'}: quítalo de ahí primero`;
    else {
      const f = arr.indexOf(null);
      if (f < 0) state.voteMsg = 'Este premio ya está completo: pulsa uno de los elegidos para quitarlo';
      else { arr[f] = key; if (!arr.includes(null)) state.voteActive = nextOpen(b, a); }
    }
    ballotSave(); render();
  };
  window.voteSend = async () => {
    if (state.voteSending || !ballotDone(state.ballot)) return;
    const j = state.voteJ; const { byKey } = voteCands(j);
    const out = {}; for (const a of AWK) out[a] = state.ballot[a].map(k => ({ team: byKey[k].team, poke: byKey[k].poke, nick: byKey[k].nick }));
    state.voteSending = true; state.voteMsg = ''; render();
    try {
      const r = await fetch(VOTE_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ scope: sk(j), team: state.voteTeam, ballot: out }) });
      const d = await r.json();
      if (!d || !d.ok) throw new Error((d && d.error) || 'El sheet no ha aceptado el voto');
      state.voteSending = false; state.voteView = null; state.voteDone = `Voto de ${state.voteTeam} enviado`;
      await voteLoad(true); render(); window.scrollTo(0, 0);
    } catch (err) {
      state.voteSending = false; state.voteMsg = `No se ha podido enviar: ${err.message || 'error de conexión'}. Tu papeleta sigue guardada en este dispositivo.`; render();
    }
  };

  // Estado de la votación para el aviso de la jornada: escudos (marcado = ya ha votado) + botón
  function voteStatusBox(j) {
    if (!VOTE_URL) return '';
    if (!VOTE.data) return `<div style="font-size: 11px; color: #9296AD; white-space: nowrap;">${VOTE.error ? esc(VOTE.error) : 'Cargando votación…'}</div>`;
    const s = vs(j); const n = DB.teamOrder.filter(t => s.voted[t]).length;
    const who = DB.teamOrder.map(t => {
      const ok = !!s.voted[t];
      return `<div style="position: relative;" title="${esc(t)}${ok ? ' · votó el ' + esc(fmtVoteTime(s.voted[t])) : ' · pendiente'}">${logo(t, 28, `border: 2px solid ${ok ? '#4CC9F0' : 'rgba(255,255,255,0.15)'};${ok ? '' : ' opacity: 0.45;'}`)}${ok ? '<div style="position: absolute; bottom: -4px; right: -4px; width: 14px; height: 14px; border-radius: 50%; background: #4CC9F0; color: #12131C; font-size: 9px; font-weight: 700; display: flex; align-items: center; justify-content: center;">✓</div>' : ''}</div>`;
    }).join('');
    const btn = voteRevealed(j)
      ? `<div class="clickable" onclick="voteOpen('votos')" style="padding: 9px 18px; border-radius: 20px; background: #4CC9F0; color: #12131C; font-family: 'Space Grotesk', sans-serif; font-size: 13px; font-weight: 700; white-space: nowrap;">Ver votos</div>`
      : `<div class="clickable" onclick="voteOpen('votar')" style="padding: 9px 18px; border-radius: 20px; background: #F5B700; color: #12131C; font-family: 'Space Grotesk', sans-serif; font-size: 13px; font-weight: 700; white-space: nowrap;">Votar</div>`;
    return `<div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">${who}<div style="font-size: 11px; color: #9296AD; margin: 0 6px 0 2px; white-space: nowrap;">${n} de ${DB.teamOrder.length}</div>${btn}</div>`;
  }

  /* ---- Pantalla de votar ---- */
  function voteScreen(j) {
    const SGF = "font-family: 'Space Grotesk', sans-serif;";
    const s = vs(j); const me = state.voteTeam; const nVoted = DB.teamOrder.filter(t => s.voted[t]).length;
    const what = j === 'T' ? 'del Total' : `de la Jornada ${j}`;
    const chips = DB.teamOrder.map(t => {
      const on = t === me;
      const st = on ? 'border: 2px solid #F5B700; background: rgba(245,183,0,0.10); padding: 9px 13px;' : 'border: 1px solid rgba(255,255,255,0.08); background: #232640; padding: 10px 14px;';
      const stt = on ? '<span style="color: #F5B700; font-weight: 700;">Votando ahora</span>'
        : s.voted[t] ? `<span style="color: #4CC9F0; font-weight: 600;">✓ Ya ha votado</span> <span style="color: #9296AD;">· ${esc(fmtVoteTime(s.voted[t]))}</span>` : '<span style="color: #9296AD;">Pendiente</span>';
      return `<div class="clickable" onclick="voteAskTeam('${esc(t)}')" style="flex: 1; display: flex; align-items: center; gap: 10px; border-radius: 12px; ${st}">
        ${logo(t, 36)}
        <div style="min-width: 0;">
          <div style="${SGF} font-size: 15px; font-weight: 700;">${esc(t)} <span style="font-family: 'Work Sans', sans-serif; font-size: 11px; font-weight: 500; color: #9296AD;">· ${esc(T(t).coach)}</span></div>
          <div style="font-size: 11px; margin-top: 1px; white-space: nowrap;">${stt}</div>
        </div>
      </div>`;
    }).join('');
    const step1 = `<div style="background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 16px 18px; display: flex; flex-direction: column; gap: 12px;">
      <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 12px;">
        <div style="display: flex; align-items: baseline; gap: 10px;">
          <div style="${SGF} font-size: 13px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #F5B700;">1 · ¿Qué equipo vota?</div>
          <div style="font-size: 11px; color: #9296AD;">Han votado ${nVoted} de ${DB.teamOrder.length} · los votos no se ven hasta que voten todos y se marque "Mostrar" en el sheet</div>
        </div>
        <div class="clickable" onclick="voteClose()" style="font-size: 12px; font-weight: 600; color: #9296AD; white-space: nowrap;">← Volver</div>
      </div>
      <div style="display: flex; gap: 12px;">${chips}</div>
    </div>`;

    let body;
    if (!me) {
      body = `<div style="min-height: 320px; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; text-align: center;">
        <div style="${SGF} font-size: 22px; font-weight: 700; color: #4A4E63;">Elige tu equipo para empezar a votar</div>
        <div style="font-size: 13px; color: #9296AD; max-width: 480px;">Votas los premios ${what}: MVP, Máximo asistente, DPOY y 6th Pokémon (1º, 2º y 3º) y los dos ALL-GBA Team (6 pokémon cada uno). No puedes votar a tus propios pokémon.</div>
      </div>`;
    } else {
      const b = state.ballot; const act = state.voteActive; const { per, byKey } = voteCands(j);
      const slot = (a, i, size, label) => {
        const k = b[a][i]; const m = k && byKey[k]; const next = a === act && b[a].indexOf(null) === i;
        const st = m ? 'background: #232640; border: 1px solid rgba(255,255,255,0.10);' : `background: transparent; border: 1px dashed ${next ? '#F5B700' : 'rgba(255,255,255,0.18)'};`;
        const lab = label ? `<div style="font-size: 9px; font-weight: 700; color: ${next ? '#F5B700' : '#9296AD'}; text-align: center; margin-top: 3px;">${label}</div>` : '';
        return `<div><div ${m ? `class="clickable" title="${esc(monName(m))} · pulsa para quitar" onclick="event.stopPropagation(); voteClear('${a}', ${i})"` : ''} style="width: ${size}px; height: ${size}px; box-sizing: border-box; border-radius: 10px; display: flex; align-items: center; justify-content: center; ${st}">${m ? `<img src="${sprite(m.poke)}" ${onErr} style="width: ${size - 8}px; height: ${size - 8}px; object-fit: contain;">` : ''}</div>${lab}</div>`;
      };
      const block = a => {
        const on = a === act; const n = b[a].filter(Boolean).length; const full = n === AWN[a]; const ranked = AWN[a] === 3;
        const st = on ? 'border: 2px solid #F5B700; background: rgba(245,183,0,0.06); padding: 11px;' : 'border: 1px solid rgba(255,255,255,0.08); background: #232640; padding: 12px;';
        const status = on && !full ? '<span style="color: #F5B700; font-weight: 700;">Eligiendo…</span>' : full ? '<span style="color: #4CC9F0; font-weight: 700;">✓ Completo</span>' : `<span style="color: #9296AD;">${n} de ${AWN[a]}</span>`;
        const rule = ranked ? '1º 3 pts · 2º 2 pts · 3º 1 pt' : `6 pokémon · ${a === 'first' ? '2 pts' : '1 pt'} cada uno`;
        return `<div class="clickable" onclick="voteAward('${a}')" style="border-radius: 12px; ${st} display: flex; flex-direction: column; gap: 9px;">
          <div style="display: flex; align-items: center; gap: 8px;">
            ${badge(a, 24)}
            <div style="flex: 1; min-width: 0;"><div style="${SGF} font-size: 13px; font-weight: 700;">${BADGE[a].name}</div><div style="font-size: 10px; color: #9296AD;">${rule}</div></div>
            <div style="font-size: 10px; white-space: nowrap;">${status}</div>
          </div>
          <div style="display: flex; gap: ${ranked ? 8 : 6}px;">${b[a].map((_, i) => slot(a, i, ranked ? 52 : 38, ranked ? `${i + 1}º` : '')).join('')}</div>
        </div>`;
      };
      const nDone = AWK.filter(a => !b[a].includes(null)).length; const ready = nDone === AWK.length;
      const sendBtn = `<div ${ready && !state.voteSending ? 'class="clickable" onclick="voteSend()"' : ''} style="margin-top: 4px; padding: 12px; border-radius: 12px; background: ${ready ? '#F5B700' : '#232640'}; color: ${ready ? '#12131C' : '#4A4E63'}; text-align: center; ${SGF} font-size: 14px; font-weight: 700;">${state.voteSending ? 'Enviando…' : 'Enviar votación'}</div>`;
      const ballotCol = `<div style="width: 330px; flex-shrink: 0; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 18px; display: flex; flex-direction: column; gap: 10px;">
        <div>
          <div style="${SGF} font-size: 13px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #F5B700;">2 · Tu papeleta</div>
          <div style="font-size: 11px; color: #9296AD; margin-top: 2px;">Pulsa un premio y luego elige sus pokémon a la derecha</div>
        </div>
        ${AWK.map(block).join('')}
        ${sendBtn}
        <div style="font-size: 10px; color: #9296AD; text-align: center; line-height: 1.4;">${nDone} de ${AWK.length} premios completos${ready ? '' : ' · completa todos para enviar'}.<br>${s.voted[me] ? `${esc(me)} ya votó el ${esc(fmtVoteTime(s.voted[me]))}: si envías, este voto sustituye al anterior.` : 'Puedes volver a votar: el voto nuevo sustituye al anterior.'}</div>
      </div>`;

      const picks = b[act]; const ranked = AWN[act] === 3; const left = picks.filter(x => !x).length;
      const hintTitle = left === 0 ? `${BADGE[act].name} · completo` : ranked ? `Eligiendo: ${BADGE[act].name} · te falta el ${picks.indexOf(null) + 1}º` : `Eligiendo: ${BADGE[act].name} · te ${left === 1 ? 'falta 1 pokémon' : `faltan ${left} pokémon`}`;
      const hint = `<div style="background: rgba(245,183,0,0.08); border: 1px solid rgba(245,183,0,0.35); border-radius: 12px; padding: 12px 16px; display: flex; align-items: center; gap: 12px;">
        ${badge(act, 30)}
        <div>
          <div style="${SGF} font-size: 14px; font-weight: 700; color: #F5B700;">${hintTitle}</div>
          <div style="font-size: 11px; margin-top: 2px; color: ${state.voteMsg ? '#E63946' : '#9296AD'};${state.voteMsg ? ' font-weight: 600;' : ''}">${state.voteMsg ? esc(state.voteMsg) : 'Pulsa un pokémon para darle el siguiente puesto libre. Pulsa otra vez sobre uno ya elegido para quitarlo.'}</div>
        </div>
      </div>`;
      const tile = (m, locked) => {
        const i = picks.indexOf(m.key); const sel = i >= 0;
        const mark = sel ? `<div style="position: absolute; top: -6px; left: -6px; min-width: 24px; height: 20px; padding: 0 4px; box-sizing: border-box; border-radius: 10px; background: #F5B700; color: #12131C; ${SGF} font-size: 11px; font-weight: 700; display: flex; align-items: center; justify-content: center;">${ranked ? `${i + 1}º` : '✓'}</div>` : '';
        return `<div ${locked ? '' : `class="clickable" onclick="votePick('${esc(m.key)}')"`} style="position: relative; ${sel ? 'background: rgba(245,183,0,0.12); border: 2px solid #F5B700;' : 'background: #232640; border: 2px solid transparent;'} border-radius: 10px; padding: 6px 2px; display: flex; flex-direction: column; align-items: center; gap: 3px; text-align: center; min-width: 0;">
          ${mark}
          <img src="${sprite(m.poke)}" ${onErr} style="width: 64px; height: 64px; object-fit: contain;">
          <div style="font-size: 11px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;" title="${esc(pretty(m.poke))}">${esc(monName(m))}</div>
          <div style="font-size: 10px; line-height: 1.35; color: ${m.combats ? '#9296AD' : '#4A4E63'};">${m.kills} ${m.kills === 1 ? 'kill' : 'kills'}<br>${m.combats} ${m.combats === 1 ? 'combate' : 'combates'}</div>
        </div>`;
      };
      const rows = voteOrder(j).map(sig => {
        const locked = sig === me;
        return `<div style="background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 14px 16px; display: flex; align-items: center; gap: 14px;">
          <div style="width: 122px; flex-shrink: 0;">
            <div style="display: flex; align-items: center; gap: 8px;">${logo(sig, 36)}<div style="min-width: 0;"><div style="${SGF} font-size: 15px; font-weight: 700;">${esc(sig)}</div><div style="font-size: 11px; color: #9296AD; margin-top: 1px;">${esc(T(sig).coach)}</div></div></div>
            ${locked ? '<div style="font-size: 10px; font-weight: 700; color: #E63946; margin-top: 6px;">🔒 Tus pokémon<br><span style="font-weight: 500; color: #9296AD;">no se pueden votar</span></div>' : ''}
          </div>
          <div style="flex: 1; min-width: 0; display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 6px;${locked ? ' opacity: 0.3;' : ''}">${(per[sig] || []).map(m => tile(m, locked)).join('')}</div>
        </div>`;
      }).join('');
      body = `<div style="display: flex; gap: 24px; align-items: flex-start;">${ballotCol}<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 12px;">${hint}${rows}</div></div>`;
    }

    // Aviso "Confirmo que soy <equipo>"
    let modal = '';
    if (state.voteAsk) {
      const t = T(state.voteAsk); const again = !!s.voted[state.voteAsk];
      modal = `<div onclick="voteCancelAsk()" style="position: fixed; inset: 0; z-index: 50; background: rgba(10,11,18,0.78); display: flex; align-items: center; justify-content: center;">
        <div onclick="event.stopPropagation()" style="width: 460px; max-width: calc(100vw - 32px); box-sizing: border-box; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.12); border-radius: 18px; padding: 28px; display: flex; flex-direction: column; align-items: center; gap: 14px; text-align: center; box-shadow: 0 24px 60px rgba(0,0,0,0.5);">
          ${logo(t.sig, 72, `border: 3px solid ${t.color};`)}
          <div style="${SGF} font-size: 22px; font-weight: 700;">¿Eres ${esc(t.sig)}?</div>
          <div style="font-size: 13px; color: #D8D9E3; line-height: 1.5;">Vas a votar como <b>${esc(t.name)}</b> (${esc(t.coach)}).<br>Cada equipo vota solo por sí mismo.</div>
          <div style="font-size: 11px; color: #9296AD; line-height: 1.5; background: #232640; border-radius: 10px; padding: 10px 12px;">Si ya votaste desde este dispositivo, verás tu papeleta anterior para revisarla o cambiarla.${again ? `<br>${esc(t.sig)} ya ha votado: al enviar se sustituye su voto anterior.` : ''}</div>
          <div style="display: flex; gap: 10px; width: 100%; margin-top: 4px;">
            <div class="clickable" onclick="voteCancelAsk()" style="flex: 1; padding: 11px; border-radius: 12px; background: #232640; color: #D8D9E3; ${SGF} font-size: 13px; font-weight: 700;">Cancelar</div>
            <div class="clickable" onclick="voteConfirmTeam()" style="flex: 1.6; padding: 11px; border-radius: 12px; background: #F5B700; color: #12131C; ${SGF} font-size: 13px; font-weight: 700;">Confirmo que soy ${esc(t.sig)}</div>
          </div>
        </div>
      </div>`;
    }
    return `<div style="padding: 22px 64px 40px; display: flex; flex-direction: column; gap: 16px;">${step1}${body}</div>${modal}`;
  }

  /* ---- Votos revelados ---- */
  function voteResults(j) {
    const SGF = "font-family: 'Space Grotesk', sans-serif;";
    const votes = vs(j).votes || {}; const voters = DB.teamOrder.filter(t => votes[t]); const { byKey } = voteCands(j);
    const info = p => byKey[pickKey(p)] || p;
    // Se pueden cerrar los premios desde aquí mientras la jornada (o el total) no tenga premios apuntados en el sheet
    const canClose = !!VOTE_URL && !DB.awards.some(a => a.j === j);
    const cl = canClose ? closeState(j) : null;
    const chip = (v, lab) => `<div title="${esc(v)}" style="display: flex; align-items: center; gap: 3px; background: #12131C; border-radius: 10px; padding: 2px 6px 2px 2px;">${logo(v, 16)}<span style="font-size: 10px; font-weight: 700; color: #D8D9E3;">${lab}</span></div>`;
    const tally = (awards, ptsOf, labOf) => {
      const map = {};
      for (const v of voters) for (const a of awards) ((votes[v] || {})[a] || []).forEach((p, i) => {
        if (!p || !p.poke) return;
        const k = pickKey(p); const e = map[k] || (map[k] = { key: k, p: info(p), pts: 0, top: 0, votes: [] });
        const pts = ptsOf(a, i); e.pts += pts; if (pts === ptsOf(awards[0], 0)) e.top++; e.votes.push([v, labOf(a, i)]);
      });
      return Object.values(map).sort((x, y) => (y.pts - x.pts) || (y.top - x.top) || monName(x.p).localeCompare(monName(y.p)));
    };
    const keyAttr = k => esc(k).replace(/'/g, '&#39;');

    // ---- Premios individuales: el 1º se lleva el premio; si hay empate a puntos en el 1º, se elige a mano
    const IND = ['mvp', 'asist', 'dpoy', 'sexto'];
    const ind = {};
    for (const a of IND) {
      const list = tally([a], (_, i) => 3 - i, (_, i) => `${i + 1}º`);
      const top = list.length ? list[0].pts : 0; const tied = list.filter(e => e.pts === top);
      const need = tied.length > 1; const win = !list.length ? null : need ? (tied.find(e => e.key === (cl && cl.pick[a])) || null) : tied[0];
      ind[a] = { list, top, tied, need, win };
    }
    // ---- ALL-GBA: corte del 1st Team (6) y del 2nd Team (6 siguientes); los empates en el corte se eligen a mano
    const gba = tally(['first', 'second'], a => a === 'first' ? 2 : 1, a => a === 'first' ? '1st' : '2nd');
    const cut = (list, slots, chosen) => {
      if (slots <= 0) return { fixed: [], tie: [], left: 0, sel: [], rest: list, pending: false, p: 0 };
      if (list.length <= slots) return { fixed: list, tie: [], left: 0, sel: [], rest: [], pending: false, p: 0, short: slots - list.length };
      const p = list[slots - 1].pts; const fixed = list.filter(e => e.pts > p); const tie = list.filter(e => e.pts === p); const left = slots - fixed.length;
      if (tie.length === left) return { fixed: fixed.concat(tie), tie: [], left: 0, sel: [], rest: list.filter(e => e.pts < p), pending: false, p };
      const sel = tie.filter(e => (chosen || []).includes(e.key)).slice(0, left);
      return { fixed, tie, left, sel, rest: tie.filter(e => !sel.includes(e)).concat(list.filter(e => e.pts < p)), pending: sel.length < left, p };
    };
    const c1 = cut(gba, 6, cl && cl.in1);
    const losers = c1.tie.length ? c1.tie.length - c1.left : 0;   // los del empate del corte del 1st que no entran pasan al 2nd Team
    const lower = c1.tie.length ? gba.filter(e => e.pts < c1.p) : c1.rest;
    const c2 = cut(lower, 6 - Math.min(losers, 6), cl && cl.in2);
    const team1 = c1.fixed.concat(c1.sel);
    const tieLosers = c1.tie.length && !c1.pending ? c1.tie.filter(e => !c1.sel.includes(e)) : [];
    const team2 = (c1.tie.length ? tieLosers : []).concat(c2.fixed, c2.sel);
    const others = c2.tie.length ? (c2.pending ? [] : c2.tie.filter(e => !c2.sel.includes(e))).concat(lower.filter(e => e.pts < c2.p)) : c2.rest;   // con el empate sin decidir, sus candidatos solo salen en el recuadro del empate
    const pending = IND.filter(a => ind[a].need && !ind[a].win).length + (c1.pending ? 1 : 0) + (c2.pending ? 1 : 0);
    const short = IND.some(a => !ind[a].list.length) || !!c1.short || !!c2.short;

    const radio = (a, e, on) => `<button type="button" class="clickable" onclick="clPick('${a}', '${keyAttr(e.key)}')" aria-label="Elegir a ${esc(monName(e.p))} como ${esc(BADGE[a].name)}" aria-pressed="${on}" style="width: 24px; height: 24px; flex-shrink: 0; border-radius: 50%; border: 2px solid #F5B700; background: ${on ? '#F5B700' : 'transparent'}; padding: 0; display: flex; align-items: center; justify-content: center; color: #12131C; font-size: 13px; font-weight: 700;">${on ? '✓' : ''}</button>`;
    const indRow = (a, e, i, tieMode) => {
      const gold = tieMode || i === 0;
      return `<div style="display: flex; align-items: center; gap: 10px; background: #232640; border-radius: 10px; padding: 6px 10px;">
          <div style="${SGF} font-size: 13px; font-weight: 700; color: ${gold ? '#F5B700' : '#9296AD'}; width: 14px;">${tieMode ? 1 : i + 1}</div>
          <div style="position: relative; width: 48px; height: 48px; flex-shrink: 0;"><img src="${sprite(e.p.poke)}" ${onErr} style="width: 48px; height: 48px; object-fit: contain;">${logo(e.p.team, 18, 'position: absolute; bottom: -3px; right: -3px; border: 2px solid #232640;')}</div>
          <div style="flex: 1; min-width: 0;">
            <div style="font-size: 13px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${esc(pretty(e.p.poke))}">${esc(monName(e.p))}</div>
            <div style="display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px;">${e.votes.map(v => chip(v[0], v[1])).join('')}</div>
          </div>
          ${tieMode ? radio(a, e, ind[a].win === e) : ''}
          <div style="text-align: right; white-space: nowrap;"><span style="${SGF} font-size: 18px; font-weight: 700;${gold ? ' color: #F5B700;' : ''}">${e.pts}</span> <span style="font-size: 10px; color: #9296AD;">pts</span></div>
        </div>`;
    };
    const card = a => {
      const { list, tied, need, top } = ind[a]; const tieMode = !!cl && need;
      const rest = tieMode ? list.slice(tied.length) : list;
      const rows = (tieMode ? `<div style="border: 1px dashed rgba(245,183,0,0.6); background: rgba(245,183,0,0.06); border-radius: 12px; padding: 8px; display: flex; flex-direction: column; gap: 6px;">
            <div style="${SGF} font-size: 11px; font-weight: 700; color: #F5B700; padding: 0 2px;">Empate a ${top} pts por el 1º · elige quién gana</div>
            ${tied.map(e => indRow(a, e, 0, true)).join('')}
          </div>` : '') + rest.map((e, i) => indRow(a, e, tieMode ? i + tied.length : i, false)).join('');
      return `<div style="background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 18px; display: flex; flex-direction: column; gap: 8px;">
        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 4px;">${badge(a, 34)}<div><div style="${SGF} font-weight: 700; font-size: 14px;">${BADGE[a].name}</div><div style="font-size: 10px; color: #9296AD;">${BADGE[a].sub}</div></div></div>
        ${rows || '<div style="font-size: 12px; color: #4A4E63;">Sin votos</div>'}
      </div>`;
    };
    const gtile = e => `<div style="background: #232640; border-radius: 10px; padding: 10px; display: flex; align-items: center; gap: 10px; min-width: 0;">
        <div style="position: relative; width: 56px; height: 56px; flex-shrink: 0;"><img src="${sprite(e.p.poke)}" ${onErr} style="width: 56px; height: 56px; object-fit: contain;">${logo(e.p.team, 20, 'position: absolute; bottom: -3px; right: -3px; border: 2px solid #232640;')}</div>
        <div style="flex: 1; min-width: 0;">
          <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 6px;">
            <div style="font-size: 12px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${esc(pretty(e.p.poke))}">${esc(monName(e.p))}</div>
            <div style="white-space: nowrap;"><span style="${SGF} font-size: 16px; font-weight: 700;">${e.pts}</span> <span style="font-size: 9px; color: #9296AD;">pts</span></div>
          </div>
          <div style="display: flex; flex-wrap: wrap; gap: 3px; margin-top: 5px;">${e.votes.map(v => chip(v[0], v[1])).join('')}</div>
        </div>
      </div>`;
    const slot = (a, b) => `<div style="border: 1px dashed rgba(245,183,0,0.55); border-radius: 10px; padding: 10px; min-height: 76px; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; text-align: center;"><div style="${SGF} font-size: 12px; font-weight: 700; color: #F5B700;">${a}</div><div style="font-size: 10px; color: #9296AD;">${b}</div></div>`;
    const ghead = (a, sub, tie) => `<div style="display: flex; align-items: center; gap: 10px;">${badge(a, 30)}<div><div style="${SGF} font-weight: 700; font-size: 14px;">${BADGE[a].name}</div><div style="font-size: 10px; color: #9296AD;">${sub}${tie ? ' · <span style="color: #F5B700; font-weight: 700;">hay empate a puntos en el corte: lo decidís vosotros</span>' : ''}</div></div></div>`;
    const ggrid = items => `<div style="display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px;">${items.join('') || '<div style="font-size: 12px; color: #4A4E63;">Sin votos</div>'}</div>`;
    const tiebox = (which, c, title, sub, lab) => `<div style="border: 1px dashed rgba(245,183,0,0.6); background: rgba(245,183,0,0.06); border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 10px;">
        <div style="display: flex; align-items: baseline; gap: 10px;"><div style="${SGF} font-size: 13px; font-weight: 700; color: #F5B700;">${title}</div><div style="font-size: 11px; color: #9296AD;">${sub}</div></div>
        ${ggrid(c.tie.map(e => { const on = c.sel.includes(e); return `<div style="display: flex; flex-direction: column; gap: 6px; min-width: 0;">${gtile(e)}<button type="button" class="clickable" onclick="clCut(${which}, '${keyAttr(e.key)}', ${c.left})" aria-pressed="${on}" style="padding: 7px 10px; border-radius: 10px; border: 1px solid rgba(245,183,0,0.6); background: ${on ? '#F5B700' : 'transparent'}; color: ${on ? '#12131C' : '#F5B700'}; ${SGF} font-size: 12px; font-weight: 700;">${on ? `✓ ${lab.replace('Al ', 'En el ')}` : lab}</button></div>`; }))}
      </div>`;
    const plural = (n, a, b) => n === 1 ? a : b;
    let gbaHtml;
    if (cl) {
      const g1 = team1.map(gtile).concat(Array.from({ length: Math.max(0, c1.left - c1.sel.length) }, () => slot('Plaza por decidir', `empate a ${c1.p} pts`)));
      const g2 = (c1.tie.length && c1.pending ? Array.from({ length: Math.min(losers, 6) }, (_, i) => slot('Del empate de arriba', i === 0 ? `${plural(losers, 'el que no entre', `los ${losers} que no entren`)}` : '')) : tieLosers.slice(0, 6).map(gtile))
        .concat(c2.fixed.map(gtile), c2.sel.map(gtile), Array.from({ length: Math.max(0, c2.left - c2.sel.length) }, () => slot('Plaza por decidir', `empate a ${c2.p} pts`)));
      gbaHtml = `<div style="display: flex; flex-direction: column; gap: 10px;">${ghead('first', 'Los 6 pokémon con más puntos · voto al 1st Team = 2 pts, voto al 2nd Team = 1 pt', false)}${ggrid(g1)}</div>
        ${c1.tie.length ? tiebox(1, c1, `Empate a ${c1.p} pts en el corte del 1st Team`, `${c1.left} ${plural(c1.left, 'plaza', 'plazas')} para ${c1.tie.length} pokémon · marca ${plural(c1.left, 'quién entra', 'quiénes entran')}; ${plural(losers, 'el otro pasa', `los otros ${losers} pasan`)} al 2nd Team`, 'Al 1st Team') : ''}
        <div style="border-top: 1px solid rgba(255,255,255,0.08);"></div>
        <div style="display: flex; flex-direction: column; gap: 10px;">${ghead('second', 'Los 6 siguientes', false)}${ggrid(g2)}</div>
        ${c2.tie.length ? tiebox(2, c2, `Empate a ${c2.p} pts en el corte del 2nd Team`, `${c2.left} ${plural(c2.left, 'plaza', 'plazas')} para ${c2.tie.length} pokémon · marca ${plural(c2.left, 'quién entra', 'quiénes entran')}`, 'Al 2nd Team') : ''}
        ${others.length ? `<div style="font-size: 11px; color: #9296AD;"><span style="font-weight: 700; color: #D8D9E3;">También con votos:</span> ${others.map(e => `${esc(monName(e.p))} (${e.pts})`).join(' · ')}</div>` : ''}`;
    } else {
      const tieAt = n => gba.length > n && gba[n - 1].pts === gba[n].pts;
      const rest = gba.slice(12);
      gbaHtml = `<div style="display: flex; flex-direction: column; gap: 10px;">${ghead('first', 'Los 6 pokémon con más puntos · voto al 1st Team = 2 pts, voto al 2nd Team = 1 pt', tieAt(6))}${ggrid(gba.slice(0, 6).map(gtile))}</div>
        <div style="border-top: 1px solid rgba(255,255,255,0.08);"></div>
        <div style="display: flex; flex-direction: column; gap: 10px;">${ghead('second', 'Los 6 siguientes', tieAt(12))}${ggrid(gba.slice(6, 12).map(gtile))}</div>
        ${rest.length ? `<div style="font-size: 11px; color: #9296AD;"><span style="font-weight: 700; color: #D8D9E3;">También con votos:</span> ${rest.map(e => `${esc(monName(e.p))} (${e.pts})`).join(' · ')}</div>` : ''}`;
    }

    // ---- Botón "Cerrar premios" y confirmación
    let closeBtn = '', modal = '';
    if (cl) {
      const ready = !pending && !short;
      const lab = short ? 'Cerrar premios · faltan votos' : pending ? `Cerrar premios · ${plural(pending, 'falta 1 empate', `faltan ${pending} empates`)}` : 'Cerrar premios';
      closeBtn = `<button type="button" ${ready ? 'class="clickable" onclick="clAsk(true)"' : 'disabled'} style="margin-left: 12px; padding: 9px 18px; border-radius: 20px; ${ready ? 'border: none; background: #F5B700; color: #12131C;' : 'border: 1px solid rgba(245,183,0,0.5); background: #232640; color: #F5B700; cursor: default;'} ${SGF} font-size: 13px; font-weight: 700; white-space: nowrap;">${lab}</button>`;
      if (cl.ask && ready) {
        cl.final = { ind: Object.fromEntries(IND.map(a => [a, ind[a].win])), first: team1, second: team2 };
        const TAG = '<span style="display: inline-block; margin-top: 3px; padding: 1px 6px; border-radius: 8px; background: rgba(245,183,0,0.14); color: #F5B700; font-size: 9px; font-weight: 700;">empate elegido</span>';
        const tieFirst = new Set(c1.sel), tieSecond = new Set(c2.sel.concat(tieLosers));
        const award = a => { const e = ind[a].win; return `<div style="background: #232640; border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 8px; min-width: 0;">
            <div style="display: flex; align-items: center; gap: 8px;">${badge(a, 34)}<div><div style="${SGF} font-size: 13px; font-weight: 700;">${BADGE[a].name}</div><div style="font-size: 10px; color: #9296AD;">${BADGE[a].sub}</div></div></div>
            <div style="display: flex; align-items: center; gap: 10px;"><div style="position: relative; width: 52px; height: 52px; flex-shrink: 0;"><img src="${sprite(e.p.poke)}" ${onErr} style="width: 52px; height: 52px; object-fit: contain;">${logo(e.p.team, 20, 'position: absolute; bottom: -3px; right: -3px; border: 2px solid #232640;')}</div>
            <div style="min-width: 0;"><div style="font-size: 14px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${esc(monName(e.p))}</div>${ind[a].need ? TAG : ''}</div></div></div>`; };
        const mini = (e, tag) => `<div style="background: #232640; border-radius: 10px; padding: 8px 6px; display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; min-width: 0;">
            <div style="position: relative; width: 48px; height: 48px;"><img src="${sprite(e.p.poke)}" ${onErr} style="width: 48px; height: 48px; object-fit: contain;">${logo(e.p.team, 18, 'position: absolute; bottom: -3px; right: -3px; border: 2px solid #232640;')}</div>
            <div style="font-size: 11px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;">${esc(monName(e.p))}</div>${tag ? TAG : ''}</div>`;
        const tm = (a, list, tags) => `<div style="display: flex; flex-direction: column; gap: 8px;"><div style="display: flex; align-items: center; gap: 8px;">${badge(a, 30)}<div style="${SGF} font-size: 13px; font-weight: 700;">${BADGE[a].name}</div></div>
            <div style="display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px;">${list.map(e => mini(e, tags.has(e))).join('')}</div></div>`;
        modal = `<div onclick="clAsk(false)" style="position: fixed; inset: 0; z-index: 50; background: rgba(10,11,18,0.78); display: flex; align-items: center; justify-content: center; padding: 16px; box-sizing: border-box;">
          <div role="dialog" aria-label="Cerrar los premios" onclick="event.stopPropagation()" style="width: 860px; max-width: 100%; max-height: calc(100vh - 32px); overflow: auto; box-sizing: border-box; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.12); border-radius: 18px; padding: 26px; display: flex; flex-direction: column; gap: 16px; box-shadow: 0 24px 60px rgba(0,0,0,0.5);">
            <div>
              <div style="${SGF} font-size: 22px; font-weight: 700;">¿Cerrar los premios ${j === 'T' ? 'del Total' : `de la Jornada ${j}`}?</div>
              <div style="font-size: 12px; color: #9296AD; margin-top: 4px; line-height: 1.5;">Así quedan con los empates que habéis elegido. Se apuntan en la pestaña Insignias del sheet y aparecen en la web${j === 'T' ? '' : ' (con sus IVs)'}. Si luego hay que corregir algo, se hace en el sheet.</div>
            </div>
            <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px;">${IND.map(award).join('')}</div>
            ${tm('first', team1, tieFirst)}
            ${tm('second', team2, tieSecond)}
            ${cl.msg ? `<div style="font-size: 12px; color: #E63946;">${esc(cl.msg)}</div>` : ''}
            <div style="display: flex; gap: 10px; margin-top: 4px;">
              <button type="button" class="clickable" onclick="clAsk(false)" style="flex: 1; padding: 12px; border: none; border-radius: 12px; background: #232640; color: #D8D9E3; ${SGF} font-size: 14px; font-weight: 700;">Cancelar</button>
              <button type="button" ${cl.busy ? 'disabled' : 'class="clickable" onclick="clSend()"'} style="flex: 1.6; padding: 12px; border: none; border-radius: 12px; background: ${cl.busy ? '#232640' : '#F5B700'}; color: ${cl.busy ? '#4A4E63' : '#12131C'}; ${SGF} font-size: 14px; font-weight: 700;">${cl.busy ? 'Cerrando…' : 'Sí, cerrar premios'}</button>
            </div>
          </div>
        </div>`;
      }
    }
    return `<div style="padding: 22px 64px 40px; display: flex; flex-direction: column; gap: 16px;">
      <div style="background: rgba(76,201,240,0.08); border: 1px solid rgba(76,201,240,0.35); border-radius: 12px; padding: 12px 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <div style="font-size: 20px;">🗳️</div>
          <div>
            <div style="${SGF} font-size: 14px; font-weight: 700; color: #4CC9F0;">Votos ${j === 'T' ? 'del Total' : `de la Jornada ${j}`} revelados · han votado los ${voters.length} equipos</div>
            <div style="font-size: 11px; color: #9296AD; margin-top: 2px;">${cl ? 'Premios individuales: 1º = 3 pts, 2º = 2, 3º = 1. Si hay empate a puntos en un puesto con premio, se elige a mano. Al pulsar «Cerrar premios» los ganadores se apuntan en la pestaña Insignias del sheet.' : 'Premios individuales: 1º = 3 pts, 2º = 2, 3º = 1. Esto es solo el recuento: los premios definitivos ya están apuntados en la pestaña Insignias del sheet.'}</div>
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">${voters.map(v => logo(v, 28, 'border: 2px solid #4CC9F0;')).join('')}${closeBtn}<div class="clickable" onclick="voteClose()" style="font-size: 12px; font-weight: 600; color: #9296AD; margin-left: 12px; white-space: nowrap;">← Volver</div></div>
      </div>
      <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; align-items: start;">${IND.map(card).join('')}</div>
      <div style="background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 20px; display: flex; flex-direction: column; gap: 18px;">
        ${gbaHtml}
      </div>
    </div>${modal}`;
  }
  // Estado del cierre de premios (empates elegidos a mano), por jornada
  function closeState(j) { if (!state.cl || state.cl.j !== j) state.cl = { j, pick: {}, in1: [], in2: [], ask: false, busy: false, msg: '', final: null }; return state.cl; }
  window.clPick = (a, key) => { const cl = state.cl; if (!cl || cl.busy) return; cl.pick[a] = key; render(); };
  window.clCut = (which, key, left) => {
    const cl = state.cl; if (!cl || cl.busy) return; const k = which === 1 ? 'in1' : 'in2'; const arr = cl[k];
    const i = arr.indexOf(key);
    if (i >= 0) arr.splice(i, 1); else { arr.push(key); while (arr.length > left) arr.shift(); }
    if (which === 1) cl.in2 = [];   // si cambia el corte del 1st, el del 2nd se vuelve a elegir
    render();
  };
  window.clAsk = on => { const cl = state.cl; if (!cl || cl.busy) return; cl.ask = !!on; cl.msg = ''; render(); };
  window.clSend = async () => {
    const cl = state.cl; if (!cl || cl.busy || !cl.final) return;
    const obj = e => ({ team: e.p.team, poke: e.p.poke, nick: e.p.nick || '' });
    const f = cl.final; const awards = { first: f.first.map(obj), second: f.second.map(obj) };
    for (const a of ['mvp', 'asist', 'dpoy', 'sexto']) awards[a] = [obj(f.ind[a])];
    cl.busy = true; cl.msg = ''; render();
    try { await recPost({ action: 'premios', scope: sk(cl.j), awards }); }
    catch (err) { cl.busy = false; cl.msg = 'No se han podido cerrar los premios: ' + (err.message || 'error de conexión'); render(); return; }
    const j = cl.j; state.cl = null; state.voteView = null; state.voteDone = `Premios ${j === 'T' ? 'del Total' : `de la Jornada ${j}`} cerrados`;
    window.scrollTo(0, 0); await reloadDB(() => DB.awards.some(a => a.j === j));
  };
  // Vuelve a leer el sheet (p. ej. tras cerrar los premios). Google tarda unos segundos en servir lo nuevo: reintenta hasta que se cumpla "ok"
  async function reloadDB(ok) {
    for (let n = 0; n < 6; n++) {
      try { const nd = await window.RetoData.load(); DB = nd; window.__DB = DB; } catch (err) { /* se reintenta */ }
      if (!ok || ok()) break;
      await new Promise(r => setTimeout(r, 3000));
    }
    render();
  }

  /* =====================================================================
     5-ter · RECOMPENSAS (ruletas por jornada)
     Datos en el Google Sheet a través del mismo Apps Script de la votación
     (hojas Recompensas, Ruletas y Reparto). La página guía con las normas
     de cada puesto, pero no bloquea: siempre deja tirar.
     ===================================================================== */
  const TCOL = { 0: '#E63946', 1: '#F5B700', 2: '#4CC9F0', 3: '#3E8F7E', 4: '#565B78' };
  const TINK = { 0: '#F4F1EA', 1: '#12131C', 2: '#12131C', 3: '#F4F1EA', 4: '#F4F1EA' };
  const RW_DIST = { 1: [7, 7, 4, 1], 2: [3, 7, 6, 3], 3: [1, 5, 8, 5], 4: [0, 3, 8, 8] };   // casillas de tier 1-4 por ruleta (+1 bonus = 20)
  const RW_RAND = [[1, 2], [2, 4], [3, 6], [4, 8]];                                          // ruleta aleatoria: destino, nº de casillas
  const RW_PLAN = { 1: [4, 0], 2: [3, 1], 3: [2, 2], 4: [1, 3] };                             // [a elegir, aleatorias]
  const RW_RULE = { 1: '4 a elegir · máximo 2 por ruleta', 2: '3 a elegir (máximo 2 por ruleta y solo 1 en la Ruleta 1) + 1 aleatoria', 3: '1 a elegir entre R1 y R2, 1 a elegir entre R3 y R4 + 2 aleatorias', 4: '1 a elegir entre R1 y R2 + 3 aleatorias' };
  const rwLimit = pos => ({ 1: pos <= 2 ? 2 : 1, 2: 2 });                                     // máximo total (elegidas + aleatorias) en R1 y R2
  const SGF = "font-family: 'Space Grotesk', sans-serif;";
  const RCARD = 'background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px;';
  const rnd = n => { const a = new Uint32Array(1); const lim = Math.floor(4294967296 / n) * n; do { crypto.getRandomValues(a); } while (a[0] >= lim); return a[0] % n; };
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const k = rnd(i + 1); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  const spread20 = flat => { const out = Array(20); flat.forEach((s, i) => { out[(i * 7) % 20] = s; }); return out; };
  const RAND_SLOTS = (() => { const f = []; for (const [r, n] of RW_RAND) for (let i = 0; i < n; i++) f.push({ tier: r, label: 'Ruleta ' + r, dest: r }); return spread20(f); })();

  const rec = () => VOTE.rec || null;
  const recWheels = j => { const r = rec(); return r && r.wheels && r.wheels[String(j)] ? r.wheels[String(j)] : null; };
  const recGot = (j, team) => { const r = rec(); const x = r && r.rewards && r.rewards[String(j)]; return x && x[team] ? x[team] : null; };
  // Recompensas globales de la jornada: pueden ser varias (en el sheet, separadas por ;)
  const recGlobals = j => { const r = rec(); const g = r && r.global && r.global[String(j)]; return (Array.isArray(g) ? g : String(g || '').split(/\s*[;\n]\s*/)).map(x => String(x).trim()).filter(Boolean); };
  // Recompensas por tier de una jornada: si ya tiene ruletas, las de sus ruletas (no cambia aunque luego se edite el sheet); si no, las del sheet
  function recPool(j) {
    const out = { 1: [], 2: [], 3: [], 4: [] }; const w = recWheels(j);
    if (w) { for (const k of ['1', '2', '3', '4']) for (const s of (w[k] || [])) if (s.tier >= 1 && s.tier <= 4 && !out[s.tier].includes(s.label)) out[s.tier].push(s.label); }
    else if (rec()) for (const p of (rec().pool || [])) if (out[p.tier] && !out[p.tier].includes(p.label)) out[p.tier].push(p.label);
    return out;
  }
  // Anexo: objetos que entran en una recompensa genérica (Mega piedra, Objeto competitivo...)
  const normTxt = x => String(x || '').trim().toLowerCase();
  const anexoOf = label => { const r = rec(); return r && r.anexo ? r.anexo.filter(a => normTxt(a.cat) === normTxt(label)) : []; };
  window.rwAnexo = label => { state.rw.anexo = label || null; render(); };
  function anexoModal() {
    const label = state.rw.anexo; if (!label) return '';
    const items = anexoOf(label); const groups = []; const by = {};
    for (const it of items) { const g = it.group || ''; if (!by[g]) { by[g] = []; groups.push(g); } by[g].push(it); }
    const t = tierOf(state.rw.j, label);
    return `<div onclick="rwAnexo()" style="position: fixed; inset: 0; z-index: 60; background: rgba(10,11,18,0.78); display: flex; align-items: center; justify-content: center; padding: 24px;">
      <div onclick="event.stopPropagation()" style="width: 920px; max-width: 100%; max-height: 100%; box-sizing: border-box; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.12); border-radius: 18px; display: flex; flex-direction: column; box-shadow: 0 24px 60px rgba(0,0,0,0.5);">
        <div style="padding: 20px 24px; border-bottom: 1px solid rgba(255,255,255,0.08); display: flex; align-items: center; justify-content: space-between; gap: 12px;">
          <div><div style="font-size: 11px; color: #9296AD; text-transform: uppercase; letter-spacing: 0.5px;">Anexo · qué entra en esta recompensa</div><div style="display: flex; align-items: center; gap: 10px; margin-top: 2px;"><div style="${SGF} font-size: 22px; font-weight: 700;">${esc(label)}</div>${t ? tchip(t) : ''}<div style="font-size: 12px; color: #9296AD;">${items.length} objetos · quien gana la recompensa elige uno</div></div></div>
          <div class="clickable" onclick="rwAnexo()" style="width: 32px; height: 32px; border-radius: 50%; background: #232640; color: #D8D9E3; display: flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 700; flex-shrink: 0;">✕</div>
        </div>
        <div class="thin-scroll" style="padding: 18px 24px 24px; overflow-y: auto; display: flex; flex-direction: column; gap: 16px;">
          ${groups.map(g => `<div style="display: flex; flex-direction: column; gap: 8px;">
            ${groups.length > 1 || g ? `<div style="${SGF} font-size: 12px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #F5B700;">${esc(g || 'Objetos')} <span style="color: #9296AD; font-weight: 500;">· ${by[g].length}</span></div>` : ''}
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 8px;">${by[g].map(it => `<div style="background: #232640; border-radius: 8px; padding: 6px 10px; display: flex; align-items: center; gap: 8px; min-width: 0;">
              <div style="width: 28px; height: 28px; flex-shrink: 0; display: flex; align-items: center; justify-content: center;">${it.icon ? `<img src="${itemImg(it.icon)}" ${onErr} style="width: 28px; height: 28px; object-fit: contain;">` : ''}</div>
              <div style="font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${esc(it.name)}">${esc(it.name)}</div>
            </div>`).join('')}</div>
          </div>`).join('')}
        </div>
      </div>
    </div>`;
  }
  const tierOf = (j, label) => { const p = recPool(j); for (const t of [1, 2, 3, 4]) if (p[t].includes(label)) return t; return 0; };
  function recDefaultJ() { for (let j = 4; j >= 1; j--) if (DB.jornadas[j - 1] && DB.jornadas[j - 1].done) return j; return 1; }
  const rwKey = (j, team) => `reto-ruletas-${CFG.SHEET_ID || 'local'}-${j}-${team}`;
  const newDraft = () => ({ rows: [], pending: null, boost: false });
  function draftLoad(j, team) {
    try { const d = JSON.parse(localStorage.getItem(rwKey(j, team)) || 'null'); if (d && Array.isArray(d.rows)) return d; } catch (e) { /* nada */ }
    const got = recGot(j, team);   // equipo ya confirmado: se parte de lo confirmado para poder corregirlo
    if (got) return { rows: got.rows.filter(r => r.kind !== 'global').map(r => ({ label: r.label, tier: r.tier, wheel: String(r.wheel), kind: r.kind === 'aleatoria' ? 'aleatoria' : 'elegida', boost: !!r.boost, swap: r.swap || null, note: r.note || '' })), pending: null, boost: false };
    return newDraft();
  }
  const draftSave = () => { const s = state.rw; if (!s.team) return; try { localStorage.setItem(rwKey(s.j, s.team), JSON.stringify(s.draft)); } catch (e) { /* nada */ } };
  const draftPeek = (j, team) => { try { const d = JSON.parse(localStorage.getItem(rwKey(j, team)) || 'null'); return d && Array.isArray(d.rows) ? d : null; } catch (e) { return null; } };
  function rwCounts(d) { const c = { 1: 0, 2: 0, 3: 0, 4: 0 }, ch = { 1: 0, 2: 0, 3: 0, 4: 0 }; let nc = 0, nr = 0; for (const r of d.rows) { c[r.wheel]++; if (r.kind === 'aleatoria') nr++; else { ch[r.wheel]++; nc++; } } return { c, ch, nc, nr }; }
  const rwFull = (pos, d, w) => { const lim = rwLimit(pos)[w]; return !!lim && rwCounts(d).c[w] >= lim; };

  // Avisos (no bloquean): qué norma se saltaría la tirada que se va a hacer
  function rwWarnings(pos, d, w) {
    const { c, ch, nc, nr } = rwCounts(d); const [pc, pr] = RW_PLAN[pos]; const out = [];
    if (w === 'A') {
      if (!d.pending && nr >= pr) out.push(pr ? `Ya has usado tus ${pr} tirada${pr > 1 ? 's' : ''} aleatoria${pr > 1 ? 's' : ''}.` : 'El 1º no tiene tiradas aleatorias.');
      return out;
    }
    const n = +w; const lim = rwLimit(pos)[n];
    if (lim && c[n] >= lim) out.push(`Ya llevas ${c[n]} tirada${c[n] > 1 ? 's' : ''} en la Ruleta ${n}, que es tu máximo.`);
    if (d.pending) {
      if (n < d.pending) out.push(`La aleatoria te mandó a la Ruleta ${d.pending}: la Ruleta ${n} es de mayor rango.`);
      return out;
    }
    if (d.boost) return out;   // repetir tirada por bonus
    if (nc >= pc) out.push(`Ya has usado tus ${pc} tirada${pc > 1 ? 's' : ''} a elegir.${nr < pr ? ' Te quedan aleatorias: tira primero la ruleta "Aleatoria".' : ''}`);
    else if (pos <= 2 && ch[n] >= 2) out.push('Máximo 2 tiradas a elegir por ruleta.');
    else if (pos === 2 && n === 1 && ch[1] >= 1) out.push('El 2º solo puede elegir 1 vez la Ruleta 1.');
    else if (pos >= 3 && n <= 2 && ch[1] + ch[2] >= 1) out.push('Ya has usado tu tirada a elegir entre la Ruleta 1 y la 2.');
    else if (pos === 3 && n >= 3 && ch[3] + ch[4] >= 1) out.push('Ya has usado tu tirada a elegir entre la Ruleta 3 y la 4.');
    return out;
  }
  function rwGuide(pos, d) {
    const { nc, nr } = rwCounts(d); const [pc, pr] = RW_PLAN[pos];
    if (d.boost) return 'Ha salido bonus: vuelve a tirar. Lo que salga se apunta con boost.';
    if (d.pending) return rwFull(pos, d, d.pending) ? `La aleatoria te mandó a la Ruleta ${d.pending}, que ya tienes llena: elige una de menor rango.` : `Tirada aleatoria: tira en la Ruleta ${d.pending}. Si vuelves a tirar la "Aleatoria", sustituye este resultado.`;
    if (nc < pc) return `Te queda${pc - nc > 1 ? 'n' : ''} ${pc - nc} tirada${pc - nc > 1 ? 's' : ''} a elegir.`;
    if (nr < pr) return `Te queda${pr - nr > 1 ? 'n' : ''} ${pr - nr} aleatoria${pr - nr > 1 ? 's' : ''}: tira la ruleta "Aleatoria".`;
    return 'Has hecho todas tus tiradas. Revisa la lista y confirma.';
  }

  /* ---- acciones ---- */
  async function recPost(body) {
    const r = await fetch(VOTE_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    const d = await r.json(); if (!d || !d.ok) throw new Error((d && d.error) || 'El sheet no ha aceptado el envío'); return d;
  }
  window.setRecJ = j => { const s = state.rw; s.j = j; s.anexo = null; s.view = null; s.team = null; s.ask = null; s.msg = ''; s.genAsk = false; render(); };
  window.rwGenerate = async () => {
    const s = state.rw; if (s.busy) return;
    if (!s.genAsk) { s.genAsk = true; render(); return; }
    const pool = { 1: [], 2: [], 3: [], 4: [] }; for (const p of (rec().pool || [])) if (pool[p.tier]) pool[p.tier].push(p.label);
    const wheels = {};
    for (const w of [1, 2, 3, 4]) {
      const flat = [];
      for (let t = 1; t <= 4; t++) {
        const n = RW_DIST[w][t - 1]; if (!n) continue;
        if (!pool[t].length) { s.msg = `No hay recompensas de tier ${t} en la hoja Recompensas del sheet.`; s.genAsk = false; render(); return; }
        let bag = []; for (let i = 0; i < n; i++) { if (!bag.length) bag = shuffle(pool[t]); flat.push({ tier: t, label: bag.pop() }); }
      }
      flat.push({ tier: 0, label: 'BONUS' }); wheels[w] = spread20(flat);
    }
    s.busy = true; s.msg = ''; render();
    try { await recPost({ action: 'ruletas', scope: String(s.j), wheels }); s.genAsk = false; await voteLoad(true); }
    catch (err) { s.msg = 'No se han podido generar las ruletas: ' + (err.message || 'error de conexión'); }
    s.busy = false; render();
  };
  window.rwOpen = () => { const s = state.rw; s.view = 'tirar'; s.team = null; s.ask = null; s.msg = ''; s.last = null; render(); window.scrollTo(0, 0); };
  window.rwClose = () => { const s = state.rw; s.view = null; s.ask = null; render(); window.scrollTo(0, 0); };
  window.rwAsk = t => { state.rw.ask = t; render(); };
  window.rwCancelAsk = () => { state.rw.ask = null; render(); };
  window.rwConfirmTeam = () => { const s = state.rw; s.team = s.ask; s.ask = null; s.draft = draftLoad(s.j, s.team); s.wheel = s.draft.pending ? String(s.draft.pending) : '1'; s.rot = 0; s.last = null; s.msg = ''; s.sure = false; render(); };
  window.rwTab = w => { const s = state.rw; if (s.spinning) return; s.wheel = w; s.rot = 0; render(); };
  window.rwDelete = i => { const s = state.rw; if (s.spinning) return; s.draft.rows.splice(i, 1); s.sure = false; draftSave(); render(); };
  window.rwSpin = () => {
    const s = state.rw; if (s.spinning || !s.team) return;
    const slots = s.wheel === 'A' ? RAND_SLOTS : recWheels(s.j)[s.wheel]; const idx = rnd(20); const off = 2 + rnd(140) / 10;
    const want = ((-(idx * 18 + off)) % 360 + 360) % 360; const delta = ((want - (s.rot % 360)) % 360 + 360) % 360;
    s.rot += 360 * 6 + delta; s.spinning = true;
    const cv = document.getElementById('rw-wheel'); const btn = document.getElementById('rw-spin');
    const ms = (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ? 500 : 4600;
    if (btn) { btn.textContent = 'Girando…'; btn.style.background = '#232640'; btn.style.color = '#4A4E63'; }
    if (cv) { cv.style.transition = `transform ${ms}ms cubic-bezier(0.12, 0.72, 0.08, 1)`; cv.style.transform = `rotate(${s.rot}deg)`; }
    const w = s.wheel;
    setTimeout(() => { s.spinning = false; s.rot = s.rot % 360; rwLand(w, slots[idx]); }, ms + 80);
  };
  function rwLand(w, slot) {
    const s = state.rw; const d = s.draft; const pos = voteOrder(s.j).indexOf(s.team) + 1; s.sure = false;
    if (w === 'A') {
      const replaced = d.pending; d.pending = slot.dest;
      let go = slot.dest; if (rwFull(pos, d, go)) { for (let k = go + 1; k <= 4; k++) if (!rwFull(pos, d, k)) { go = k; break; } }
      s.last = { t: slot.dest, big: `Te toca la Ruleta ${slot.dest}`, small: (replaced ? `Sustituye a la anterior (Ruleta ${replaced}). ` : '') + (rwFull(pos, d, slot.dest) ? 'Ya la tienes llena: puedes elegir una de menor rango.' : 'Ahora tira en ella.') };
      s.wheel = String(go); s.rot = 0;
    } else if (slot.tier === 0) {
      d.boost = true; s.last = { t: 0, chip: 'BONUS', big: 'Bonus: vuelve a tirar', small: 'No es una recompensa. Lo siguiente que te salga se apunta como "Boost + recompensa".' };
    } else {
      const kind = d.pending ? 'aleatoria' : 'elegida'; const boost = !!d.boost;
      d.rows.push({ label: slot.label, tier: slot.tier, wheel: w, kind, boost }); d.boost = false; if (kind === 'aleatoria') d.pending = null;
      s.last = { t: slot.tier, chip: 'Tier ' + slot.tier, big: (boost ? 'Boost + ' : '') + slot.label, small: `Ruleta ${w}${kind === 'aleatoria' ? ' · tirada aleatoria' : ''}` };
    }
    draftSave(); if (state.tab === 'recompensas') render();
  }
  window.rwConfirm = async () => {
    const s = state.rw; if (s.busy || s.spinning || !s.draft.rows.length) return;
    const pos = voteOrder(s.j).indexOf(s.team) + 1; const { nc, nr } = rwCounts(s.draft); const [pc, pr] = RW_PLAN[pos];
    if ((nc !== pc || nr !== pr || s.draft.pending || s.draft.boost) && !s.sure) { s.sure = true; render(); return; }
    const rows = recGlobals(s.j).map(g => ({ label: g, tier: tierOf(s.j, g), wheel: '', kind: 'global', boost: false }));
    for (const r of s.draft.rows) rows.push({ label: r.label, tier: r.tier, wheel: String(r.wheel), kind: r.kind, boost: !!r.boost, swap: r.swap || null, note: r.note || '' });
    s.busy = true; s.msg = ''; render();
    try {
      await recPost({ action: 'recompensas', scope: String(s.j), team: s.team, rows });
      try { localStorage.removeItem(rwKey(s.j, s.team)); } catch (e) { /* nada */ }
      s.busy = false; s.view = null; s.done = `Recompensas de ${s.team} confirmadas`; s.team = null; await voteLoad(true); render(); window.scrollTo(0, 0);
    } catch (err) { s.busy = false; s.msg = 'No se han podido confirmar: ' + (err.message || 'error de conexión') + '. Tus tiradas siguen guardadas en este dispositivo.'; render(); }
  };

  /* ---- piezas ---- */
  const tchip = (t, txt) => `<span style="display: inline-block; padding: 3px 9px; border-radius: 10px; background: ${TCOL[t]}; color: ${TINK[t]}; ${SGF} font-size: 11px; font-weight: 700; white-space: nowrap;">${txt || 'Tier ' + t}</span>`;
  const wchip = txt => `<span style="display: inline-block; padding: 3px 9px; border-radius: 10px; background: #12131C; border: 1px solid rgba(255,255,255,0.12); color: #D8D9E3; ${SGF} font-size: 11px; font-weight: 700; white-space: nowrap;">${esc(txt)}</span>`;
  const BOOSTCHIP = `<span style="display: inline-block; padding: 2px 7px; border-radius: 8px; background: #E63946; color: #F4F1EA; ${SGF} font-size: 10px; font-weight: 700; margin-right: 6px; vertical-align: 1px;">BOOST +</span>`;
  const eyebrow = (t, sub = '') => `<div style="display: flex; align-items: baseline; gap: 10px;"><div style="${SGF} font-size: 13px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #F5B700; white-space: nowrap;">${t}</div><div style="font-size: 11px; color: #9296AD;">${sub}</div></div>`;
  const CAMBCHIP = `<span style="display: inline-block; padding: 2px 7px; border-radius: 8px; background: #4CC9F0; color: #12131C; ${SGF} font-size: 10px; font-weight: 700; margin-right: 6px; vertical-align: 1px;">CAMBIADA</span>`;
  function rewardRow(r, del, act = '', undo = '') {
    const sw = r.swap;
    const where = r.kind === 'global' ? 'Global' : sw ? 'Cambio' : `Ruleta ${r.wheel}`;
    const extra = sw ? `Cambio por tier inferior · antes: ${esc(sw.label)}${sw.tier ? ` (Tier ${sw.tier})` : ''}` : r.kind === 'global' ? 'Recompensa global de la jornada' : r.kind === 'aleatoria' ? 'Tirada aleatoria' : '';
    const x = del !== undefined ? `<div class="clickable" onclick="rwDelete(${del})" title="Eliminar esta recompensa y repetir la tirada" style="width: 22px; height: 22px; border-radius: 50%; border: 1px solid rgba(230,57,70,0.5); color: #E63946; font-size: 12px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">✕</div>` : '';
    return `<div style="display: flex; align-items: center; gap: 10px; background: #232640; border-radius: 10px; padding: 9px 12px;${sw ? ' border: 1px solid rgba(76,201,240,0.45);' : ''}">
        <div style="flex: 1; min-width: 0;"><div style="font-size: 14px; font-weight: 700;">${sw ? (undo ? CAMBCHIP.replace('<span ', `<span ondblclick="${undo}" `) : CAMBCHIP) : ''}${r.boost ? BOOSTCHIP : ''}${esc(r.label)}</div>${extra ? `<div style="font-size: 10px; color: #9296AD; margin-top: 2px;">${extra}</div>` : ''}${r.note ? `<div style="font-size: 10px; color: #F5B700; margin-top: 3px; line-height: 1.35;">↪ ${esc(r.note)}</div>` : ''}${act ? `<div style="margin-top: 5px;">${act}</div>` : ''}</div>
        ${wchip(where)}${r.tier >= 1 && r.tier <= 4 ? tchip(r.tier) : ''}${x}
      </div>`;
  }
  // Varias recompensas globales: una sola fila con todas (si solo hay una, fila normal)
  function globalsRow(list) {
    if (!list.length) return '';
    if (list.length === 1) return rewardRow(list[0]);
    return `<div style="display: flex; align-items: center; gap: 10px; background: #232640; border-radius: 10px; padding: 9px 12px;">
        <div style="flex: 1; min-width: 0;"><div style="font-size: 14px; font-weight: 700;">Recompensas globales</div><div style="font-size: 10px; color: #9296AD; margin-top: 2px;">${list.map(r => esc(r.label)).join(' · ')}</div></div>
        ${wchip('Global')}
      </div>`;
  }
  // Recompensas confirmadas de un equipo; con canSwap, cada una de tier 1-3 lleva "↓ Cambiar"
  const swapUsed = got => !!(got && got.rows.some(r => r.swap));
  function gotRows(j, team, got, canSwap, undo = false) {
    const glob = got.rows.filter(r => r.kind === 'global'), rest = got.rows.filter(r => r.kind !== 'global');
    return globalsRow(glob) + rest.map(r => rewardRow(r, undefined, canSwap && r.tier >= 1 && r.tier <= 3
      ? `<button type="button" class="clickable" onclick="swOpen(${j}, '${esc(team)}', ${r.n})" aria-label="Cambiar ${esc(r.label)} por una tirada de tier ${r.tier + 1}" title="Cambiar por una tirada en la ruleta del Tier ${r.tier + 1}" style="padding: 2px 8px; border-radius: 10px; border: 1px solid rgba(76,201,240,0.5); background: transparent; color: #4CC9F0; ${SGF} font-size: 11px; font-weight: 700; white-space: nowrap;">↓ Cambiar a tier ${r.tier + 1}</button>` : '', undo && r.swap ? `swUndoAsk(${j}, '${esc(team)}', ${r.n})` : '')).join('');
  }
  const planTxt = pos => { const [a, r] = RW_PLAN[pos]; return `${a} a elegir` + (r ? ` + ${r} aleatoria${r > 1 ? 's' : ''}` : ''); };
  function globalCard(j, flex = 1) {
    const gs = recGlobals(j);
    const val = gs.length > 1
      ? `<div style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px;">${gs.map(g => `<span style="display: inline-block; padding: 6px 12px; border-radius: 12px; background: #232640; ${SGF} font-size: 15px; font-weight: 700; white-space: nowrap;">${esc(g)}</span>`).join('')}</div>`
      : `<div style="${SGF} font-size: 20px; font-weight: 700; margin-top: 2px;${gs.length ? '' : ' color: #4A4E63;'}">${gs.length ? esc(gs[0]) : 'Sin definir en el sheet'}</div>`;
    return `<div style="${RCARD} padding: 16px 18px; display: flex; align-items: center; gap: 14px; flex: ${flex};">
        <div style="width: 46px; height: 46px; border-radius: 12px; background: rgba(245,183,0,0.12); border: 1px solid rgba(245,183,0,0.4); display: flex; align-items: center; justify-content: center; font-size: 22px; flex-shrink: 0;">🎁</div>
        <div style="min-width: 0;">
          <div style="font-size: 11px; color: #9296AD; text-transform: uppercase; letter-spacing: 0.5px;">${gs.length > 1 ? 'Recompensas globales de la jornada · iguales para los 4 equipos' : 'Recompensa global de la jornada · igual para los 4 equipos'}</div>
          ${val}
        </div>
      </div>`;
  }

  /* ---- vista principal de la jornada ---- */
  /* =====================================================================
     7b · PROPUESTAS: nuevas normas, cambios y sugerencias que votan los equipos.
     Sale adelante si al cerrar hay más "Sí" que "No". Se cierra al acabar el plazo o cuando han votado los 4.
     ===================================================================== */
  const PR_TYPES = {
    'Nueva norma': ['#F5B700', 'rgba(245,183,0,0.14)', 'Añadir una regla al reglamento'],
    'Modificar norma': ['#4CC9F0', 'rgba(76,201,240,0.12)', 'Cambiar una regla que ya existe'],
    'Quitar norma': ['#E63946', 'rgba(230,57,70,0.12)', 'Eliminar una regla'],
    'Sugerencia': ['#B9BCD6', 'rgba(146,150,173,0.16)', 'Ideas para la web, la organización…']
  };
  const PR_TEAMS = () => ['EGK9', 'FCBM', 'SSUR', 'HWWG'].filter(s => DB.teams[s]).concat(DB.teamOrder.filter(s => !['EGK9', 'FCBM', 'SSUR', 'HWWG'].includes(s)));
  const DAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const prPill = ty => { const c = PR_TYPES[ty] || PR_TYPES.Sugerencia; return `<span style="font-size: 10px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; padding: 3px 9px; border-radius: 10px; color: ${c[0]}; background: ${c[1]}; white-space: nowrap;">${esc(ty)}</span>`; };
  const prDate = s => { const d = new Date(s); return isNaN(d) ? null : d; };
  const prCount = p => { let si = 0, no = 0; for (const v of Object.values(p.votes || {})) { if (v === 'si') si++; else if (v === 'no') no++; } return { si, no, n: si + no }; };
  const prOpen = p => !p.closedAt && prDate(p.closes) && prDate(p.closes).getTime() > Date.now();
  const prEnd = p => prDate(p.closedAt) || prDate(p.closes) || new Date(0);
  const prLeft = ms => { const m = Math.max(1, Math.round(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };
  const prAgo = d => { const m = Math.round((Date.now() - d) / 60000); if (m < 60) return `hace ${Math.max(1, m)} min`; const h = Math.round(m / 60); if (h < 24) return `hace ${h} h`; const dd = Math.round(h / 24); return `hace ${dd} día${dd === 1 ? '' : 's'}`; };
  const prWhen = d => `${DAYS[d.getDay()]} ${fmtDay(d)} a las ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  // Normas del reglamento (pestaña Historia) para el desplegable de "Modificar / Quitar norma"
  function prRules() {
    const out = [];
    for (const reg of ['Nuzlocke', 'VS']) {
      let sec = '';
      for (const r of (DB.rules && DB.rules[reg]) || []) {
        if (r.type === 'Sección') sec = r.text;
        else if (r.type === 'Regla') out.push(`${reg} · ${sec} · ${r.text}`);
      }
    }
    return out;
  }
  const prRuleHead = rule => String(rule || '').split(' · ').slice(0, 2).join(' · ');
  const prRuleText = rule => String(rule || '').split(' · ').slice(2).join(' · ');

  window.prFilter = f => { state.pr.filter = f; render(); };
  window.prType = t => { state.pr.type = t; render(); };
  window.prNew = () => { state.pr.dlg = { kind: 'new', team: null, type: 'Nueva norma', rule: '', title: '', text: '', hours: 24, busy: false, msg: '' }; render(); };
  window.prVote = (id, vote) => { state.pr.dlg = { kind: 'vote', id, vote, team: null, busy: false, msg: '' }; render(); };
  window.prExt = id => { state.pr.dlg = { kind: 'ext', id, busy: false, msg: '' }; render(); };
  window.prClose = () => { state.pr.dlg = null; render(); };
  window.prSet = (k, v, redraw) => { const g = state.pr.dlg; if (!g) return; g[k] = k === 'hours' ? +v : v; if (k === 'type' && !['Modificar norma', 'Quitar norma'].includes(v)) g.rule = ''; g.msg = ''; if (redraw) render(); };
  async function prPost(body) {
    const g = state.pr.dlg; g.busy = true; g.msg = ''; render();
    try {
      const r = await fetch(VOTE_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
      const d = await r.json(); if (!d || !d.ok) throw new Error((d && d.error) || 'El sheet no ha aceptado el envío');
      state.pr.dlg = null; await voteLoad(true); render();
    } catch (err) { g.busy = false; g.msg = 'No se ha podido guardar: ' + (err.message || 'error de conexión'); render(); }
  }
  window.prSend = () => {
    const g = state.pr.dlg; if (!g || g.busy) return;
    if (g.kind === 'new') {
      if (!g.team) { g.msg = 'Elige tu equipo'; return render(); }
      if (!g.title.trim()) { g.msg = 'Ponle un título'; return render(); }
      if (['Modificar norma', 'Quitar norma'].includes(g.type) && !g.rule) { g.msg = 'Elige qué norma'; return render(); }
      return prPost({ action: 'propuesta', team: g.team, type: g.type, rule: g.rule, title: g.title.trim(), text: g.text.trim(), hours: g.hours });
    }
    if (g.kind === 'vote') { if (!g.team) return; return prPost({ action: 'votoPropuesta', id: g.id, team: g.team, vote: g.vote }); }
    if (g.kind === 'ext') return prPost({ action: 'ampliarPropuesta', id: g.id, team: VOTE.propAdmin || 'SSUR' });
  };

  function prVoteRow(sig, v) {
    const [col, txt] = v === 'si' ? ['#4CC9F0', '✓ Sí'] : v === 'no' ? ['#E63946', '✗ No'] : ['#4A4E63', 'Sin votar'];
    return `<div style="display: flex; align-items: center; gap: 8px; padding: 7px 10px; border-radius: 10px; background: #232640;${v ? '' : ' opacity: 0.7;'}">${logo(sig, 22)}<div style="font-family: 'Space Grotesk', sans-serif; font-size: 13px; font-weight: 700; flex: 1;">${esc(sig)}</div><div style="font-size: 12px; font-weight: 700; color: ${col};">${txt}</div></div>`;
  }
  function prOpenCard(p) {
    const SG = "font-family: 'Space Grotesk', sans-serif;";
    const at = prDate(p.at) || new Date(), cl = prDate(p.closes);
    const pct = Math.min(100, Math.max(2, Math.round((Date.now() - at) / Math.max(1, cl - at) * 100)));
    const hours = Math.round((cl - at) / 3600000) - 24 * (p.ext || 0);
    const { si, no, n } = prCount(p); const teams = PR_TEAMS();
    const ref = p.rule && ['Modificar norma', 'Quitar norma'].includes(p.type) ? `<div style="border-left: 3px solid ${PR_TYPES[p.type][0]}; background: #232640; border-radius: 0 10px 10px 0; padding: 9px 12px; font-size: 12px; color: #9296AD; line-height: 1.5;"><b style="color: #D8D9E3;">Norma actual</b> · ${esc(prRuleHead(p.rule))}<br><span style="text-decoration: line-through; text-decoration-color: rgba(230,57,70,0.6);">${esc(prRuleText(p.rule))}</span></div>` : '';
    const btn = (txt, col, bg, on) => `<div class="clickable" onclick="${on}" style="padding: 8px 16px; border-radius: 20px; background: ${bg}; border: 1px solid ${col}; color: ${col}; font-size: 12px; font-weight: 700; white-space: nowrap;">${txt}</div>`;
    return `<div class="card" style="padding: 20px 22px; display: flex; flex-direction: column; gap: 14px;">
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px;">
          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0;">${prPill(p.type)}<span style="font-size: 12px; color: #9296AD;">Propuesta por</span>${logo(p.team, 18)}<span style="font-size: 12px; color: #D8D9E3; font-weight: 600;">${esc(p.team)} · ${esc(T(p.team).coach)}</span><span style="font-size: 12px; color: #4A4E63;">· ${prAgo(at)}</span></div>
          <div style="text-align: right; flex-shrink: 0;"><div style="${SG} font-size: 14px; font-weight: 700; color: #F5B700;">⏱ Cierra en ${prLeft(cl - Date.now())}</div><div style="font-size: 10px; color: #9296AD; margin-top: 2px;">${p.ext ? `Ampliada ${p.ext} ${p.ext === 1 ? 'vez' : 'veces'} (+${24 * p.ext} h)` : `Abierta ${hours} h`} · ${prWhen(cl)}</div></div>
        </div>
        <div style="height: 4px; border-radius: 2px; background: #232640; overflow: hidden; margin-top: -6px;"><div style="width: ${pct}%; height: 100%; background: #F5B700;"></div></div>
        <div style="${SG} font-size: 19px; font-weight: 700; line-height: 1.3;">${esc(p.title)}</div>
        ${ref}
        ${p.text ? `<div style="font-size: 13.5px; color: #D8D9E3; line-height: 1.55; white-space: pre-line;">${esc(p.text)}</div>` : ''}
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">${teams.map(s => prVoteRow(s, (p.votes || {})[s])).join('')}</div>
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 12px; border-top: 1px solid rgba(255,255,255,0.06); flex-wrap: wrap;">
          <div style="font-size: 12px; color: #9296AD;"><b style="color: #4CC9F0;">${si} Sí</b> · <b style="color: #E63946;">${no} No</b> · ${teams.length - n} sin votar · <span style="color: ${si > no ? '#4CC9F0' : '#E63946'}; font-weight: 700;">Ahora mismo ${si > no ? 'saldría adelante' : 'no saldría'}</span></div>
          <div style="display: flex; gap: 8px;">
            ${btn('Votar Sí', '#4CC9F0', 'rgba(76,201,240,0.14)', `prVote('${esc(p.id)}', 'si')`)}
            ${btn('Votar No', '#E63946', 'rgba(230,57,70,0.12)', `prVote('${esc(p.id)}', 'no')`)}
            <div class="clickable" onclick="prExt('${esc(p.id)}')" title="Solo ${esc(VOTE.propAdmin || 'SSUR')} puede ampliar el plazo" style="padding: 8px 14px; border-radius: 20px; background: #232640; color: #9296AD; font-size: 12px; font-weight: 600;">+24 h</div>
          </div>
        </div>
      </div>`;
  }
  function prHistItem(p) {
    const SG = "font-family: 'Space Grotesk', sans-serif;";
    const { si, no } = prCount(p); const ok = si > no; const c = ok ? '#4CC9F0' : '#E63946';
    const norma = p.type !== 'Sugerencia';
    const foot = [];
    if (ok) foot.push(p.applied ? `<span style="color: #4CC9F0; font-weight: 600;">✓ ${norma ? 'Ya está en el reglamento' : 'Hecho'}</span>` : `<span style="color: #F5B700; font-weight: 600;">● ${norma ? 'Pendiente de añadir al reglamento' : 'Pendiente'}</span>`);
    else if (si === no) foot.push('Empate: no sale');
    if (p.rule) foot.push(esc(prRuleHead(p.rule)));
    foot.push(`Propuesta por ${esc(p.team)}`);
    return `<div style="background: #232640; border-radius: 12px; padding: 12px 14px; display: flex; gap: 12px; align-items: flex-start; border-left: 3px solid ${c};" title="${esc(p.text || p.title)}">
        <div style="width: 26px; height: 26px; border-radius: 50%; background: ${hexA(c, 0.15)}; color: ${c}; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; flex-shrink: 0;">${ok ? '✓' : '✗'}</div>
        <div style="flex: 1; min-width: 0;">
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">${prPill(p.type)}<span style="font-size: 11px; color: #9296AD;">${fmtDay(prEnd(p))}</span></div>
          <div style="font-size: 13.5px; font-weight: 600; line-height: 1.35;">${esc(p.title)}</div>
          <div style="font-size: 11px; color: #9296AD; margin-top: 4px;">${foot.join(' · ')}</div>
        </div>
        <div style="text-align: right; flex-shrink: 0;"><div style="${SG} font-size: 15px; font-weight: 700; color: ${c};">${si}–${no}</div><div style="font-size: 10px; color: ${c}; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">${ok ? 'Aprobada' : 'Rechazada'}</div></div>
      </div>`;
  }
  function prDialog() {
    const g = state.pr.dlg; if (!g) return '';
    const SG = "font-family: 'Space Grotesk', sans-serif;";
    const LAB = 'font-size: 11px; color: #9296AD; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px;';
    const box = 'width: 100%; box-sizing: border-box; border-radius: 10px; background: #12131C; border: 1px solid rgba(255,255,255,0.15); padding: 10px 12px; font-size: 13px; line-height: 1.5; color: #F4F1EA; font-family: inherit;';
    const chip = (sig, on, click) => `<div class="clickable" onclick="${click}" style="flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 8px 4px; border-radius: 12px; ${on ? 'border: 2px solid #F5B700; background: rgba(245,183,0,0.10);' : 'border: 1px solid rgba(255,255,255,0.08); background: #232640;'}">${logo(sig, 30)}<div style="${SG} font-size: 12px; font-weight: 700;">${esc(sig)}</div></div>`;
    const close = `<div class="clickable" onclick="prClose()" style="width: 30px; height: 30px; border-radius: 50%; background: #232640; color: #D8D9E3; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 700; flex-shrink: 0;">✕</div>`;
    const go = (txt, can) => `<div ${can && !g.busy ? 'class="clickable" onclick="prSend()"' : ''} style="padding: 12px; border-radius: 12px; background: ${can ? '#F5B700' : '#232640'}; color: ${can ? '#12131C' : '#4A4E63'}; text-align: center; ${SG} font-size: 14px; font-weight: 700;">${g.busy ? 'Guardando…' : txt}</div>`;
    const msg = note => `<div style="font-size: 10.5px; color: ${g.msg ? '#E63946' : '#9296AD'}; text-align: center;">${esc(g.msg || note)}</div>`;
    const wrap = (w, inner) => `<div onclick="prClose()" style="position: fixed; inset: 0; z-index: 50; background: rgba(10,11,18,0.8); display: flex; align-items: flex-start; justify-content: center; padding: 60px 16px; overflow-y: auto;">
      <div onclick="event.stopPropagation()" style="width: ${w}px; max-width: 100%; box-sizing: border-box; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.12); border-radius: 18px; padding: 26px 28px; display: flex; flex-direction: column; gap: 16px; box-shadow: 0 24px 60px rgba(0,0,0,0.5);">${inner}</div></div>`;
    const teams = PR_TEAMS();
    if (g.kind === 'new') {
      const needRule = ['Modificar norma', 'Quitar norma'].includes(g.type);
      const tycard = ty => { const c = PR_TYPES[ty], on = g.type === ty; return `<div class="clickable" onclick="prSet('type', '${ty}', true)" style="flex: 1; padding: 10px 12px; border-radius: 12px; ${on ? `border: 2px solid ${c[0]}; background: ${c[1]};` : 'border: 1px solid rgba(255,255,255,0.08); background: #232640;'}"><div style="font-size: 13px; font-weight: 700; color: ${on ? c[0] : '#F4F1EA'};">${ty}</div><div style="font-size: 10.5px; color: #9296AD; margin-top: 3px; line-height: 1.35;">${c[2]}</div></div>`; };
      const rules = prRules();
      const sel = `<select onchange="prSet('rule', this.value, true)" style="${box} appearance: auto;"><option value="">Elige la norma…</option>${rules.map(r => `<option value="${esc(r)}"${r === g.rule ? ' selected' : ''}>${esc(r.length > 120 ? r.slice(0, 117) + '…' : r)}</option>`).join('')}</select>`;
      const closes = new Date(Date.now() + g.hours * 3600000);
      const hp = h => `<div class="clickable" onclick="prSet('hours', ${h}, true)" style="padding: 7px 16px; border-radius: 16px; ${g.hours === h ? 'background: #F5B700; color: #12131C; font-weight: 700;' : 'background: #232640; color: #9296AD; font-weight: 600;'} font-size: 12px;">${h} h</div>`;
      return wrap(640, `
        <div style="display: flex; align-items: flex-start; justify-content: space-between;"><div><div style="${SG} font-size: 21px; font-weight: 700;">Nueva propuesta</div><div style="font-size: 12px; color: #9296AD; margin-top: 2px;">Se abre la votación en cuanto la publicas</div></div>${close}</div>
        <div><div style="${LAB}">¿Qué equipo eres?</div><div style="display: flex; gap: 8px;">${teams.map(s => chip(s, g.team === s, `prSet('team', '${esc(s)}', true)`)).join('')}</div></div>
        <div><div style="${LAB}">¿Qué quieres proponer?</div><div style="display: flex; gap: 8px; flex-wrap: wrap;">${Object.keys(PR_TYPES).map(tycard).join('')}</div></div>
        ${needRule ? `<div><div style="${LAB}">¿Qué norma?</div>${sel}<div style="font-size: 10.5px; color: #9296AD; margin-top: 5px;">Normas del reglamento de la pestaña Historia (Nuzlocke y VS)</div></div>` : ''}
        <div><div style="${LAB}">Título</div><input type="text" maxlength="140" value="${esc(g.title)}" oninput="prSet('title', this.value)" placeholder="Resume la propuesta en una frase" style="${box}"></div>
        <div><div style="${LAB}">${g.type === 'Sugerencia' ? 'Explícala' : 'Cómo quedaría y por qué'}</div><textarea rows="4" maxlength="2000" oninput="prSet('text', this.value)" placeholder="${g.type === 'Sugerencia' ? 'Qué propones y para qué' : 'Escribe la norma tal como quedaría y el motivo'}" style="${box} resize: vertical;">${esc(g.text)}</textarea></div>
        <div><div style="${LAB}">Tiempo de votación</div><div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">${hp(24)}${hp(48)}${hp(72)}<div style="font-size: 11px; color: #9296AD; margin-left: 6px;">Cierra el ${prWhen(closes)}</div></div></div>
        ${go(g.team ? `Publicar propuesta de ${esc(g.team)}` : 'Elige tu equipo', !!g.team)}
        ${msg('Sale adelante si al cerrar hay más síes que noes. Quien no vota no cuenta.')}`);
    }
    const p = (VOTE.prop || []).find(x => x.id === g.id); if (!p) return '';
    if (g.kind === 'vote') {
      const prev = g.team ? (p.votes || {})[g.team] : '';
      const after = Object.assign({}, p.votes || {}); if (g.team) after[g.team] = g.vote;
      const c = prCount({ votes: after });
      const all = teams.every(s => after[s]);
      const note = !g.team ? 'Tu voto se ve en directo y lo puedes cambiar mientras esté abierta.'
        : prev && prev !== g.vote ? `Ya habías votado ${prev === 'si' ? 'Sí' : 'No'}: lo cambias a ${g.vote === 'si' ? 'Sí' : 'No'}.`
        : all ? `Con este voto votan los ${teams.length}: la propuesta se cierra ya con ${c.si} Sí y ${c.no} No y ${c.si > c.no ? 'sale adelante' : 'no sale'}.`
        : 'Tu voto se ve en directo y lo puedes cambiar mientras esté abierta.';
      const vb = (v, txt, col) => `<div class="clickable" onclick="prSet('vote', '${v}', true)" style="flex: 1; padding: 12px; border-radius: 12px; ${g.vote === v ? `background: ${col}; color: #12131C;` : 'background: #232640; color: #9296AD;'} text-align: center; ${SG} font-size: 14px; font-weight: 700;">${txt}</div>`;
      return wrap(520, `
        <div style="display: flex; align-items: flex-start; justify-content: space-between;"><div><div style="${SG} font-size: 20px; font-weight: 700;">Votar <span style="color: ${g.vote === 'si' ? '#4CC9F0' : '#E63946'};">${g.vote === 'si' ? 'Sí' : 'No'}</span></div><div style="font-size: 12px; color: #9296AD; margin-top: 2px;">«${esc(p.title)}»</div></div>${close}</div>
        <div><div style="${LAB}">¿Qué equipo eres?</div><div style="display: flex; gap: 8px;">${teams.map(s => chip(s, g.team === s, `prSet('team', '${esc(s)}', true)`)).join('')}</div></div>
        <div style="display: flex; gap: 8px;">${vb('si', '✓ Sí', '#4CC9F0')}${vb('no', '✗ No', '#E63946')}</div>
        ${go(g.team ? `Confirmo que soy ${esc(g.team)} · votar ${g.vote === 'si' ? 'Sí' : 'No'}` : 'Elige tu equipo', !!g.team)}
        ${msg(note)}`);
    }
    const adm = VOTE.propAdmin || 'SSUR';
    const nc = new Date((prDate(p.closes) || new Date()).getTime() + 24 * 3600000);
    return wrap(480, `
      <div style="display: flex; align-items: flex-start; justify-content: space-between;"><div><div style="${SG} font-size: 20px; font-weight: 700;">Ampliar 24 h</div><div style="font-size: 12px; color: #9296AD; margin-top: 2px;">«${esc(p.title)}»</div></div>${close}</div>
      <div style="font-size: 13px; color: #D8D9E3; line-height: 1.5;">Solo <b>${esc(T(adm).coach)} (${esc(adm)})</b> puede ampliar el plazo. Pasaría a cerrar el <b>${prWhen(nc)}</b>.</div>
      ${go(`Confirmo que soy ${esc(T(adm).coach)} (${esc(adm)}) · ampliar`, true)}
      ${msg('Se puede ampliar las veces que haga falta mientras esté abierta.')}`);
  }
  function renderPropuestas() {
    const SG = "font-family: 'Space Grotesk', sans-serif;";
    const head = btn => `<div style="padding: 32px 64px 0; display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap;">
        <div><h1 style="margin: 0 0 4px; ${SG} font-size: 32px; font-weight: 700;">Propuestas</h1><div style="font-size: 14px; color: #9296AD;">Nuevas normas, cambios y sugerencias. Cada equipo vota y sale adelante si hay más síes que noes.</div></div>${btn}</div>`;
    const info = msg => `<div class="card" style="margin: 24px 64px; padding: 28px; text-align: center; color: #9296AD; font-size: 14px;">${msg}</div>`;
    if (!VOTE_URL) return head('') + info('Para usar las propuestas hay que conectar la web con el script del sheet (VOTE_URL en js/config.js).');
    voteLoad(false);
    if (!VOTE.data) return head('') + info(VOTE.error ? `No se ha podido conectar con el sheet.<div style="font-size: 11px; margin-top: 6px; color: #4A4E63;">${esc(VOTE.detail || '')}</div>` : 'Cargando propuestas…');
    if (!VOTE.prop) return head('') + info('Falta actualizar el script del sheet para usar las propuestas: pega el Codigo.gs nuevo, ejecuta "configurar" y publica una versión nueva.');
    const all = VOTE.prop;
    const open = all.filter(prOpen).sort((a, b) => prDate(a.closes) - prDate(b.closes));
    const closed = all.filter(p => !prOpen(p)).sort((a, b) => prEnd(b) - prEnd(a));
    const okN = closed.filter(p => { const c = prCount(p); return c.si > c.no; }).length;
    const f = state.pr.filter, ty = state.pr.type;
    const hist = closed.filter(p => { const c = prCount(p); return (f === 'all' || (f === 'ok') === (c.si > c.no)) && (!ty || p.type === ty); });
    const fp = (k, txt) => `<div class="clickable" onclick="prFilter('${k}')" style="padding: 6px 13px; border-radius: 14px; ${f === k ? 'background: #F5B700; color: #12131C; font-weight: 700;' : 'background: #232640; color: #9296AD; font-weight: 600;'} font-size: 12px;">${txt}</div>`;
    const chipI = t => `<span style="padding: 5px 12px; border-radius: 14px; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08);">${t}</span>`;
    const adm = VOTE.propAdmin || 'SSUR';
    return head(`<div class="clickable" onclick="prNew()" style="padding: 11px 20px; border-radius: 22px; background: #F5B700; color: #12131C; ${SG} font-size: 14px; font-weight: 700;">+ Nueva propuesta</div>`) + `
      <div style="padding: 14px 64px 0; display: flex; gap: 8px; flex-wrap: wrap; font-size: 12px; color: #9296AD;">${chipI(`⏱ 24 h de votación, ampliable por ${esc(T(adm).coach)}`)}${chipI('✓ Se aprueba con más síes que noes')}${chipI('✗ Empate o más noes: no sale')}${chipI(`Se cierra antes si votan los ${PR_TEAMS().length}`)}</div>
      <div style="padding: 22px 64px 40px; display: grid; grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr); gap: 24px; align-items: start;">
        <div style="display: flex; flex-direction: column; gap: 16px;">
          <div style="display: flex; align-items: baseline; gap: 10px;"><div style="${SG} font-size: 18px; font-weight: 700;">En votación</div><div style="font-size: 12px; color: #9296AD;">${open.length ? `${open.length} abierta${open.length === 1 ? '' : 's'} · puedes cambiar tu voto hasta que cierre` : 'Ninguna abierta'}</div></div>
          ${open.length ? open.map(prOpenCard).join('') : `<div class="card" style="padding: 28px; text-align: center; color: #9296AD; font-size: 13px;">No hay ninguna propuesta en votación. ¿Tienes una idea? Pulsa <b style="color: #F5B700;">+ Nueva propuesta</b>.</div>`}
        </div>
        <div class="card" style="padding: 20px; display: flex; flex-direction: column; gap: 12px;">
          <div style="display: flex; align-items: baseline; justify-content: space-between;"><div style="${SG} font-size: 18px; font-weight: 700;">Histórico</div><div style="font-size: 12px; color: #9296AD;"><b style="color: #4CC9F0;">${okN}</b> aprobada${okN === 1 ? '' : 's'} · <b style="color: #E63946;">${closed.length - okN}</b> rechazada${closed.length - okN === 1 ? '' : 's'}</div></div>
          <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap;">${fp('all', 'Todas')}${fp('ok', 'Aprobadas')}${fp('ko', 'Rechazadas')}
            <select onchange="prType(this.value)" style="margin-left: auto; padding: 6px 10px; border-radius: 14px; background: #232640; color: #9296AD; border: none; font-size: 12px; font-weight: 600; font-family: inherit;"><option value="">Todos los tipos</option>${Object.keys(PR_TYPES).map(t => `<option value="${t}"${ty === t ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
          <div style="display: flex; flex-direction: column; gap: 8px; max-height: 760px; overflow-y: auto;">${hist.length ? hist.map(prHistItem).join('') : `<div style="font-size: 12px; color: #4A4E63; padding: 18px 0; text-align: center;">${closed.length ? 'Ninguna con este filtro' : 'Todavía no se ha cerrado ninguna propuesta'}</div>`}</div>
        </div>
      </div>${prDialog()}`;
  }
  setInterval(() => { if (state.tab === 'propuestas' && !state.pr.dlg) render(); }, 30000);

  function renderRecompensas() {
    const s = state.rw; const j = s.j;
    const pills = [1, 2, 3, 4].map(k => `<div class="${k === j ? 'pill sel' : (DB.jornadas[k - 1] && DB.jornadas[k - 1].done ? 'pill' : 'pill muted')}" onclick="setRecJ(${k})">Jornada ${k}</div>`).join('');
    const head = sub => `<div class="pagehead tight"><h1>Recompensas</h1><div class="pagesub">${sub}</div></div><div class="pillrow">${pills}</div>`;
    const box = (title, msg) => `<div style="padding: 22px 64px 40px;"><div style="min-height: 420px; ${RCARD} display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; text-align: center;"><div style="${SGF} font-size: 26px; font-weight: 700; color: #4A4E63;">${title}</div><div style="font-size: 13px; color: #9296AD; max-width: 480px;">${msg}</div></div></div>`;
    const sub0 = 'Qué puede tocar en las ruletas y qué se ha llevado cada equipo en cada jornada';
    if (!VOTE_URL) return head(sub0) + box('Recompensas sin conectar', 'Para usar las ruletas hay que instalar el script del Google Sheet y poner su URL en VOTE_URL de js/config.js (guía en votacion/GUIA.md).');
    voteLoad(false);
    if (!rec()) {
      // El script ha respondido pero sin datos de recompensas: está publicada una versión antigua (solo votación)
      if (VOTE.data && !VOTE.error) return head(sub0) + box('Falta actualizar el script del sheet', 'La web ha conectado con el script, pero la versión publicada todavía no incluye las recompensas. En Apps Script: pega el Codigo.gs nuevo, guarda, ejecuta "configurar" y después Implementar → Gestionar implementaciones → lápiz → Versión: Nueva versión → Implementar.');
      if (VOTE.error) return head(sub0) + box('No se ha podido conectar con el sheet', 'Comprueba la URL del script (VOTE_URL en js/config.js) y que su acceso es "Cualquier usuario".' + (VOTE.detail ? ` Detalle: ${esc(VOTE.detail)}` : ''));
      return head(sub0) + box('Cargando recompensas…', 'Puede tardar unos segundos.');
    }
    const wheels = recWheels(j); const done = !!(DB.jornadas[j - 1] && DB.jornadas[j - 1].done); const order = voteOrder(j);
    if (s.view === 'tirar' && wheels) return head(`Jornada ${j} — elige tu equipo y tira según tu puesto`) + rwScreen(j);

    const pool = recPool(j);
    const rules = `<div style="${RCARD} padding: 16px 18px; display: flex; flex-direction: column; gap: 10px; flex: 2.6;">
        <div style="font-size: 11px; color: #9296AD; text-transform: uppercase; letter-spacing: 0.5px;">Tiradas según el puesto en la jornada · es una guía: la página avisa, pero deja tirar</div>
        <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px;">${order.map((t, i) => `
          <div style="background: #232640; border-radius: 10px; padding: 8px 10px; display: flex; align-items: flex-start; gap: 8px;">
            <div style="${SGF} font-size: 14px; font-weight: 700; color: ${i === 0 ? '#F5B700' : '#9296AD'};">${i + 1}º</div>${done ? logo(t, 28) : ''}
            <div style="min-width: 0;">${done ? `<div style="${SGF} font-size: 13px; font-weight: 700;">${esc(t)}</div>` : ''}<div style="font-size: 10px; color: #9296AD; line-height: 1.3;">${RW_RULE[i + 1]}</div></div>
          </div>`).join('')}
        </div>
      </div>`;
    const tierCards = [1, 2, 3, 4].map(t => `<div style="${RCARD} border-top: 3px solid ${TCOL[t]}; padding: 16px; display: flex; flex-direction: column; gap: 8px;">
        <div style="display: flex; align-items: center; justify-content: space-between;"><div style="${SGF} font-size: 16px; font-weight: 700;">Tier ${t}</div><div style="font-size: 11px; color: #9296AD;">${t === 1 ? 'lo mejor' : t === 4 ? 'lo peor' : ''}</div></div>
        ${pool[t].map(x => { const n = anexoOf(x).length; return n ? `<div class="clickable" onclick="rwAnexo('${esc(x).replace(/'/g, '&#39;')}')" title="Ver qué objetos incluye" style="background: #232640; border: 1px solid rgba(245,183,0,0.35); border-radius: 8px; padding: 6px 10px; font-size: 13px; font-weight: 600; display: flex; align-items: center; justify-content: space-between; gap: 8px;"><span>${esc(x)}</span><span style="font-size: 11px; font-weight: 600; color: #F5B700; white-space: nowrap;">ver los ${n} ›</span></div>` : `<div style="background: #232640; border-radius: 8px; padding: 7px 10px; font-size: 13px; font-weight: 600;">${esc(x)}</div>`; }).join('') || '<div style="font-size: 12px; color: #4A4E63;">Sin recompensas</div>'}
      </div>`).join('');
    const probs = `<div style="display: grid; grid-template-columns: 90px repeat(5, minmax(0, 1fr)); gap: 10px 8px; align-items: center;">
        ${['', 'Tier 1', 'Tier 2', 'Tier 3', 'Tier 4', 'Bonus'].map(h => `<div style="font-size: 10px; color: #9296AD; text-transform: uppercase; letter-spacing: 0.5px; text-align: center;">${h}</div>`).join('')}
        ${[1, 2, 3, 4].map(w => `<div style="${SGF} font-size: 13px; font-weight: 700;">Ruleta ${w}</div>${RW_DIST[w].map((n, i) => `<div style="text-align: center;">${n ? tchip(i + 1, n * 5 + '%') : '—'}</div>`).join('')}<div style="text-align: center;">${tchip(0, '5%')}</div>`).join('')}
      </div>`;
    const gold = 'background: rgba(245,183,0,0.08); border: 1px solid rgba(245,183,0,0.35);';
    const btn = (lab, fn, on = true) => `<div ${on ? `class="clickable" onclick="${fn}"` : ''} style="padding: 13px 30px; border-radius: 14px; background: ${on ? '#F5B700' : '#232640'}; color: ${on ? '#12131C' : '#4A4E63'}; ${SGF} font-size: 15px; font-weight: 700;">${lab}</div>`;
    const cta = !done
      ? `<div style="font-size: 30px;">🎡</div><div style="${SGF} font-size: 18px; font-weight: 700; color: #9296AD;">Jornada ${j} sin terminar</div><div style="font-size: 12px; color: #9296AD; max-width: 340px; line-height: 1.5;">Las ruletas se generan cuando se hayan jugado todos los enfrentamientos de la jornada.</div>${btn(`Disponible cuando acabe la Jornada ${j}`, '', false)}`
      : !wheels
        ? `<div style="font-size: 30px;">🎡</div><div style="${SGF} font-size: 18px; font-weight: 700; color: #F5B700;">Jornada ${j} terminada</div><div style="font-size: 12px; color: #D8D9E3; max-width: 340px; line-height: 1.5;">Genera las ruletas de esta jornada: se sortea qué recompensa de cada tier cae en cada casilla. Se hace una sola vez y quedan iguales para los 4 equipos. Si después cambiáis las recompensas en el sheet, solo afecta a las jornadas que aún no tengan ruletas.</div>${btn(s.busy ? 'Generando…' : s.genAsk ? '¿Seguro? Generar ahora' : 'Generar ruletas', 'rwGenerate()', !s.busy)}`
        : `<div style="font-size: 30px;">🎡</div><div style="${SGF} font-size: 18px; font-weight: 700; color: #F5B700;">Ruletas de la Jornada ${j} listas</div><div style="font-size: 12px; color: #D8D9E3; max-width: 340px; line-height: 1.5;">Elige tu equipo, tira según tu puesto y confirma tus recompensas.</div>${btn('Tirar las ruletas', 'rwOpen()')}`;
    const nConf = order.filter(t => recGot(j, t)).length;
    const reparto = wheels ? `${eyebrow('Lo que se ha llevado cada equipo', `Recompensa · ruleta de la que salió · tier · ${nConf === order.length ? '«↓ Cambiar» = cambio por una de tier inferior' : `han confirmado ${nConf} de ${order.length}`}`)}
      <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; align-items: start;">${order.map((t, i) => {
        const got = recGot(j, t); const used = swapUsed(got);
        return `<div style="${RCARD} padding: 16px; display: flex; flex-direction: column; gap: 8px;">
          <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 4px;">
            <div style="${SGF} font-size: 15px; font-weight: 700; color: ${i === 0 ? '#F5B700' : '#9296AD'};">${i + 1}º</div>${logo(t, 40)}
            <div style="flex: 1; min-width: 0;"><div style="display: flex; align-items: baseline; justify-content: space-between; gap: 8px;"><div style="${SGF} font-size: 16px; font-weight: 700;">${esc(t)}</div>${got ? `<div style="font-size: 11px; white-space: nowrap;">${used ? '<span style="color: #4CC9F0; font-weight: 600;">Cambio usado</span>' : '<span style="color: #9296AD;">1 cambio disponible</span>'}</div>` : ''}</div><div style="font-size: 11px; color: #9296AD;">${esc(T(t).coach)} · ${planTxt(i + 1)}</div></div>
          </div>
          ${got ? gotRows(j, t, got, !used, true) : '<div style="font-size: 12px; color: #4A4E63; padding: 6px 0;">Pendiente de tirar y confirmar</div>'}
        </div>`;
      }).join('')}</div>` : '';
    return head(sub0) + `<div style="padding: 22px 64px 40px; display: flex; flex-direction: column; gap: 18px;">
      ${s.done ? `<div style="background: rgba(76,201,240,0.08); border: 1px solid rgba(76,201,240,0.35); border-radius: 12px; padding: 10px 16px; ${SGF} font-size: 13px; font-weight: 700; color: #4CC9F0;">✓ ${esc(s.done)}</div>` : ''}
      ${s.msg ? `<div style="background: rgba(230,57,70,0.08); border: 1px solid rgba(230,57,70,0.4); border-radius: 12px; padding: 10px 16px; font-size: 13px; color: #F4F1EA;">${esc(s.msg)}</div>` : ''}
      ${wheels && nConf < order.length ? `<div style="${gold} border-radius: 12px; padding: 12px 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px;">
        <div style="display: flex; align-items: center; gap: 12px;"><div style="font-size: 20px;">🎡</div><div><div style="${SGF} font-size: 14px; font-weight: 700; color: #F5B700;">Ruletas de la Jornada ${j} generadas · han confirmado ${nConf} de ${order.length} equipos</div><div style="font-size: 11px; color: #9296AD; margin-top: 2px;">Elige tu equipo, tira según tu puesto y confirma tus recompensas.</div></div></div>
        <div class="clickable" onclick="rwOpen()" style="padding: 9px 18px; border-radius: 20px; background: #F5B700; color: #12131C; ${SGF} font-size: 13px; font-weight: 700; white-space: nowrap;">Tirar las ruletas</div>
      </div>` : ''}
      ${wheels && nConf === order.length ? `<div style="display: flex; gap: 18px;">${globalCard(j, 1.4)}
        <div style="flex: 1; background: rgba(76,201,240,0.08); border: 1px solid rgba(76,201,240,0.35); border-radius: 16px; padding: 16px 18px; display: flex; flex-direction: column; justify-content: center; gap: 4px;">
          <div style="${SGF} font-size: 15px; font-weight: 700; color: #4CC9F0;">Recompensas de la Jornada ${j} repartidas</div>
          <div style="font-size: 11px; color: #9296AD; line-height: 1.5;">Cada equipo puede cambiar <b style="color: #D8D9E3;">1 recompensa por jornada</b> por una tirada en la ruleta del tier inmediatamente inferior (botón «↓ Cambiar»). Lo que salga sustituye a la original y queda marcado como cambiada. Las de tier 4 y las globales no se pueden cambiar.</div>
        </div>
      </div>` : `<div style="display: flex; gap: 18px;">${globalCard(j)}${rules}</div>`}
      ${reparto}
      ${eyebrow('Recompensas por tier', (wheels ? `Las que entraron en las ruletas de la Jornada ${j}` : 'Lo que puede tocar en las ruletas · se edita en la hoja Recompensas del sheet') + ' · las marcadas en dorado tienen anexo con la lista de objetos')}
      <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; align-items: start;">${tierCards}</div>
      ${eyebrow('Las ruletas', '4 ruletas de 20 casillas, de mejor a peor · cada casilla es un 5%')}
      <div style="display: flex; gap: 18px; align-items: stretch;">
        <div style="${RCARD} padding: 18px; flex: 1.2;">${probs}
          <div style="font-size: 11px; color: #9296AD; margin-top: 12px; line-height: 1.5;"><b style="color: #D8D9E3;">Bonus:</b> no es una recompensa. Vuelves a tirar y lo siguiente que te salga se apunta como "Boost + recompensa"; cada uno decide cómo usa el boost. Si vuelve a salir bonus se tira otra vez, pero el boost no se acumula.<br><b style="color: #D8D9E3;">Tirada aleatoria:</b> una quinta ruleta decide en cuál tiras (Ruleta 1 10% · Ruleta 2 20% · Ruleta 3 30% · Ruleta 4 40%). Si te manda a una ruleta que ya tienes llena, eliges una de menor rango.<br><b style="color: #D8D9E3;">Máximos:</b> Ruleta 1, 2 tiradas para el 1º y el 2º y 1 para el 3º y el 4º. Ruleta 2, 2 tiradas para todos. Ruletas 3 y 4, sin límite.</div>
        </div>
        <div style="flex: 1; ${done ? gold : RCARD} border-radius: 16px; padding: 22px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center;">${cta}</div>
      </div>
    </div>${anexoModal()}${swModal()}${undoModal()}`;
  }

  /* ---- cambio por tier inferior (1 por equipo y jornada) ----
     El sorteo lo hace el script del sheet (acción "cambio"); la ruleta solo enseña el resultado. */
  window.swOpen = (j, team, n) => {
    const got = recGot(j, team); const r = got && got.rows.find(x => x.n === n); if (!r || swapUsed(got)) return;
    state.rw.sw = { j, team, n, label: r.label, tier: r.tier, wheel: r.wheel, boost: !!r.boost, items: recPool(j)[r.tier + 1] || [], ok: false, busy: false, rot: 0, result: null, msg: '' }; render();
  };
  window.swClose = () => { const sw = state.rw.sw; if (!sw || sw.busy || state.rw.spinning) return; state.rw.sw = null; render(); };
  window.swCheck = v => { const sw = state.rw.sw; if (sw) { sw.ok = !!v; render(); } };
  window.swSpin = async () => {
    const s = state.rw; const sw = s.sw; if (!sw || !sw.ok || sw.busy || s.spinning || sw.result || !sw.items.length) return;
    sw.busy = true; sw.msg = ''; render();
    let d;
    try { d = (await recPost({ action: 'cambio', scope: String(sw.j), team: sw.team, n: sw.n })).cambio; }
    catch (err) { sw.busy = false; sw.msg = 'No se ha podido hacer el cambio: ' + (err.message || 'error de conexión'); render(); return; }
    if (!d) { sw.busy = false; sw.msg = 'El script del sheet no ha devuelto el cambio: ¿está publicada la versión nueva de Codigo.gs?'; render(); return; }
    sw.busy = false; let idx = sw.items.indexOf(d.label); if (idx < 0) { sw.items = sw.items.concat([d.label]); idx = sw.items.length - 1; render(); }
    const seg = 360 / sw.items.length; const off = seg * 0.15 + rnd(Math.max(1, Math.round(seg * 7))) / 10;
    const want = ((-(idx * seg + off)) % 360 + 360) % 360; const delta = ((want - (sw.rot % 360)) % 360 + 360) % 360;
    sw.rot += 360 * 6 + delta; s.spinning = true;
    const cv = document.getElementById('sw-wheel'); const btn = document.getElementById('sw-spin');
    const ms = (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ? 500 : 4600;
    if (btn) { btn.textContent = 'Girando…'; btn.style.background = '#232640'; btn.style.color = '#4A4E63'; }
    if (cv) { cv.style.transition = `transform ${ms}ms cubic-bezier(0.12, 0.72, 0.08, 1)`; cv.style.transform = `rotate(${sw.rot}deg)`; }
    setTimeout(() => { s.spinning = false; sw.rot = sw.rot % 360; sw.result = { label: d.label, tier: d.tier }; render(); voteLoad(true); }, ms + 80);
  };
  // Opción oculta: doble clic en la etiqueta CAMBIADA de la pestaña Recompensas → deshacer ese cambio
  window.swUndoAsk = (j, team, n) => {
    const got = recGot(j, team); const r = got && got.rows.find(x => x.n === n); if (!r || !r.swap) return;
    state.rw.undo = { j, team, n, now: r.label, nowTier: r.tier, before: r.swap.label, beforeTier: r.swap.tier, busy: false, msg: '' }; render();
  };
  window.swUndoClose = () => { const u = state.rw.undo; if (u && u.busy) return; state.rw.undo = null; render(); };
  window.swUndo = async () => {
    const u = state.rw.undo; if (!u || u.busy) return; u.busy = true; u.msg = ''; render();
    try { await recPost({ action: 'deshacerCambio', scope: String(u.j), team: u.team, n: u.n }); }
    catch (err) { u.busy = false; u.msg = 'No se ha podido deshacer: ' + (err.message || 'error de conexión'); render(); return; }
    state.rw.undo = null; state.rw.done = `Cambio de ${u.team} deshecho: vuelve ${u.before}`; await voteLoad(true); render();
  };
  function undoModal() {
    const u = state.rw.undo; if (!u) return '';
    return `<div onclick="swUndoClose()" style="position: fixed; inset: 0; z-index: 50; background: rgba(10,11,18,0.78); display: flex; align-items: center; justify-content: center;">
      <div role="dialog" aria-label="Deshacer un cambio" onclick="event.stopPropagation()" style="width: 460px; max-width: calc(100vw - 32px); box-sizing: border-box; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.12); border-radius: 18px; padding: 26px; display: flex; flex-direction: column; gap: 14px; box-shadow: 0 24px 60px rgba(0,0,0,0.5);">
        <div style="display: flex; align-items: center; gap: 10px;">${logo(u.team, 36)}<div style="${SGF} font-size: 20px; font-weight: 700;">¿Deshacer el cambio de ${esc(u.team)}?</div></div>
        <div style="background: #232640; border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 8px; font-size: 13px;">
          <div style="display: flex; align-items: center; gap: 8px;"><span style="color: #9296AD; width: 56px;">Ahora</span><span style="flex: 1; font-weight: 700; text-decoration: line-through; color: #9296AD;">${esc(u.now)}</span>${u.nowTier ? tchip(u.nowTier) : ''}</div>
          <div style="display: flex; align-items: center; gap: 8px;"><span style="color: #9296AD; width: 56px;">Vuelve</span><span style="flex: 1; font-weight: 700;">${esc(u.before)}</span>${u.beforeTier ? tchip(u.beforeTier) : ''}</div>
        </div>
        <div style="font-size: 12px; color: #9296AD; line-height: 1.5;">${esc(u.team)} recupera su cambio de esta jornada y podrá volver a usarlo.</div>
        ${u.msg ? `<div style="font-size: 12px; color: #E63946;">${esc(u.msg)}</div>` : ''}
        <div style="display: flex; gap: 10px;">
          <button type="button" class="clickable" onclick="swUndoClose()" style="flex: 1; padding: 11px; border: none; border-radius: 12px; background: #232640; color: #D8D9E3; ${SGF} font-size: 13px; font-weight: 700;">Cancelar</button>
          <button type="button" ${u.busy ? 'disabled' : 'class="clickable" onclick="swUndo()"'} style="flex: 1.6; padding: 11px; border: none; border-radius: 12px; background: ${u.busy ? '#232640' : '#F5B700'}; color: ${u.busy ? '#4A4E63' : '#12131C'}; ${SGF} font-size: 13px; font-weight: 700;">${u.busy ? 'Deshaciendo…' : 'Deshacer cambio'}</button>
        </div>
      </div>
    </div>`;
  }
  const shade = (hex, f) => { const v = String(hex).replace('#', ''); const c = i => Math.round(parseInt(v.substr(i, 2), 16) * f).toString(16).padStart(2, '0'); return '#' + c(0) + c(2) + c(4); };
  function swDraw() {
    const cv = document.getElementById('sw-wheel'); const sw = state.rw.sw; if (!cv || !sw || !sw.items.length) return;
    const t = sw.tier + 1; const n = sw.items.length; const seg = 360 / n;
    const ctx = cv.getContext('2d'); const W = cv.width, c = W / 2, R = c - 6; ctx.clearRect(0, 0, W, W);
    sw.items.forEach((lab, i) => {
      const a0 = (i * seg - 90) * Math.PI / 180, a1 = ((i + 1) * seg - 90) * Math.PI / 180;
      ctx.beginPath(); ctx.moveTo(c, c); ctx.arc(c, c, R, a0, a1); ctx.closePath(); ctx.fillStyle = i % 2 ? shade(TCOL[t], 0.8) : TCOL[t]; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#12131C'; ctx.stroke();
      ctx.save(); ctx.translate(c, c); ctx.rotate((a0 + a1) / 2); ctx.fillStyle = TINK[t];
      let size = 34; ctx.font = `700 ${size}px 'Space Grotesk', sans-serif`;
      while (size > 16 && ctx.measureText(lab).width > R - 110) { size--; ctx.font = `700 ${size}px 'Space Grotesk', sans-serif`; }
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(lab, R - 22, 1); ctx.restore();
    });
    ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.lineWidth = 8; ctx.strokeStyle = '#F4F1EA'; ctx.stroke();
  }
  function swModal() {
    const sw = state.rw.sw; if (!sw) return '';
    const t = sw.tier + 1; const spinning = state.rw.spinning; const can = sw.ok && !sw.busy && !spinning && sw.items.length;
    const res = sw.result;
    const action = res
      ? `<div style="border-radius: 14px; padding: 12px 16px; background: #232640; border: 1px solid ${TCOL[res.tier] || TCOL[t]}; display: flex; align-items: center; gap: 12px;">${tchip(res.tier || t)}<div><div style="${SGF} font-size: 18px; font-weight: 700;">${sw.boost ? 'Boost + ' : ''}${esc(res.label)}</div><div style="font-size: 12px; color: #9296AD; margin-top: 2px;">Sustituye a ${esc(sw.label)} · ya está apuntado en el sheet</div></div></div>
        <button type="button" class="clickable" onclick="swClose()" style="padding: 13px; border: none; border-radius: 14px; background: #F5B700; color: #12131C; ${SGF} font-size: 16px; font-weight: 700;">Hecho</button>`
      : `<label style="display: flex; align-items: center; gap: 10px; background: #232640; border-radius: 10px; padding: 10px 12px; font-size: 13px; font-weight: 600; cursor: pointer;"><input type="checkbox" ${sw.ok ? 'checked' : ''} ${spinning || sw.busy ? 'disabled' : ''} onchange="swCheck(this.checked)" style="width: 18px; height: 18px; accent-color: #F5B700; margin: 0;"> Confirmo que soy ${esc(sw.team)}</label>
        <button type="button" id="sw-spin" ${can ? 'class="clickable" onclick="swSpin()"' : 'disabled'} style="padding: 13px; border: none; border-radius: 14px; background: ${can ? '#F5B700' : '#232640'}; color: ${can ? '#12131C' : '#4A4E63'}; ${SGF} font-size: 16px; font-weight: 700;">${sw.busy ? 'Sorteando…' : spinning ? 'Girando…' : 'Tirar'}</button>
        ${sw.msg ? `<div style="font-size: 12px; color: #E63946; line-height: 1.4;">${esc(sw.msg)}</div>` : ''}
        <div style="font-size: 11px; color: #9296AD; line-height: 1.5;">Solo 1 cambio por equipo y jornada y no se puede deshacer. Si la recompensa tenía boost, la nueva lo mantiene.</div>
        <button type="button" class="clickable" onclick="swClose()" style="align-self: flex-start; padding: 0; border: none; background: transparent; color: #9296AD; font-size: 12px; font-weight: 600;">Cancelar</button>`;
    return `<div onclick="swClose()" style="position: fixed; inset: 0; z-index: 50; background: rgba(10,11,18,0.78); display: flex; align-items: center; justify-content: center;">
      <div role="dialog" aria-label="Cambiar una recompensa" onclick="event.stopPropagation()" style="width: 760px; max-width: calc(100vw - 32px); box-sizing: border-box; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.12); border-radius: 18px; padding: 24px; display: flex; gap: 24px; box-shadow: 0 24px 60px rgba(0,0,0,0.5);">
        <div style="position: relative; width: 380px; height: 380px; flex-shrink: 0; margin-top: 10px;">
          <div style="position: absolute; left: 50%; top: -10px; margin-left: -12px; width: 0; height: 0; border-left: 12px solid transparent; border-right: 12px solid transparent; border-top: 24px solid #F4F1EA; z-index: 2;"></div>
          <canvas id="sw-wheel" width="760" height="760" style="position: absolute; inset: 0; width: 100%; height: 100%; border-radius: 50%; transform: rotate(${sw.rot}deg);"></canvas>
          <div style="position: absolute; left: 50%; top: 50%; width: 68px; height: 68px; margin: -34px 0 0 -34px; border-radius: 50%; background: #12131C; border: 3px solid #F4F1EA; box-sizing: border-box; display: flex; align-items: center; justify-content: center; ${SGF} font-size: 18px; font-weight: 700; z-index: 2;">T${t}</div>
        </div>
        <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 12px;">
          <div style="display: flex; align-items: center; gap: 10px;">${logo(sw.team, 36)}<div style="${SGF} font-size: 20px; font-weight: 700;">Cambiar una recompensa</div></div>
          <div style="background: #232640; border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 8px;">
            <div style="font-size: 11px; color: #9296AD; text-transform: uppercase; letter-spacing: 0.5px;">${esc(sw.team)} cambia</div>
            <div style="display: flex; align-items: center; gap: 8px;"><div style="flex: 1; ${SGF} font-size: 16px; font-weight: 700;">${sw.boost ? BOOSTCHIP : ''}${esc(sw.label)}</div>${sw.wheel ? wchip('Ruleta ' + sw.wheel) : ''}${tchip(sw.tier)}</div>
            <div style="font-size: 11px; color: #9296AD;">por una tirada en la ruleta del ${tchip(t)}</div>
          </div>
          <div style="font-size: 12px; color: #D8D9E3; line-height: 1.5;">${sw.items.length ? `La ruleta tiene todas las recompensas de tier ${t} de esta jornada, con la misma probabilidad. Lo que salga sustituye a la recompensa original y queda marcado como «cambiada».` : `No hay recompensas de tier ${t} en esta jornada.`}</div>
          ${action}
        </div>
      </div>
    </div>`;
  }

  /* ---- pantalla de tirar ---- */
  function rwScreen(j) {
    const s = state.rw; const order = voteOrder(j); const me = s.team;
    const chips = order.map((t, i) => {
      const on = t === me; const got = recGot(j, t); const dr = on ? s.draft : draftPeek(j, t);
      const box = on ? 'border: 2px solid #F5B700; background: rgba(245,183,0,0.10); padding: 9px 13px;' : 'border: 1px solid rgba(255,255,255,0.08); background: #232640; padding: 10px 14px;';
      const st = on ? '<span style="color: #F5B700; font-weight: 700;">Tirando ahora</span>' : dr && dr.rows.length ? `<span style="color: #D8D9E3; font-weight: 600;">Sin confirmar</span> <span style="color: #9296AD;">· ${dr.rows.length} en este dispositivo</span>` : got ? '<span style="color: #4CC9F0; font-weight: 600;">✓ Confirmado</span>' : '<span style="color: #9296AD;">Pendiente</span>';
      return `<div class="clickable" onclick="rwAsk('${esc(t)}')" style="flex: 1; display: flex; align-items: center; gap: 10px; border-radius: 12px; ${box}">
        <div style="${SGF} font-size: 14px; font-weight: 700; color: ${i === 0 ? '#F5B700' : '#9296AD'};">${i + 1}º</div>${logo(t, 36)}
        <div style="min-width: 0;"><div style="${SGF} font-size: 15px; font-weight: 700;">${esc(t)} <span style="font-family: 'Work Sans', sans-serif; font-size: 11px; font-weight: 500; color: #9296AD;">· ${esc(T(t).coach)}</span></div><div style="font-size: 11px; margin-top: 1px; white-space: nowrap;">${st}</div></div>
      </div>`;
    }).join('');
    const step1 = `<div style="${RCARD} padding: 16px 18px; display: flex; flex-direction: column; gap: 12px;">
      <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 12px;">${eyebrow('1 · ¿Qué equipo tira?', `En orden de clasificación de la Jornada ${j} · puede tirar cualquier equipo, en el orden que queráis`)}<div class="clickable" onclick="rwClose()" style="font-size: 12px; font-weight: 600; color: #9296AD; white-space: nowrap;">← Volver</div></div>
      <div style="display: flex; gap: 12px;">${chips}</div>
    </div>`;
    let body;
    if (!me) body = `<div style="min-height: 320px; ${RCARD} display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; text-align: center;"><div style="${SGF} font-size: 22px; font-weight: 700; color: #4A4E63;">Elige tu equipo para empezar a tirar</div><div style="font-size: 13px; color: #9296AD; max-width: 480px;">Las tiradas dependen del puesto en la jornada. Tus recompensas no se apuntan en el sheet hasta que pulses "Confirmar recompensas".</div></div>`;
    else {
      const d = s.draft; const pos = order.indexOf(me) + 1; const { c, nc, nr } = rwCounts(d); const [pc, pr] = RW_PLAN[pos]; const lim = rwLimit(pos);
      const tabs = ['1', '2', '3', '4', 'A'].map(w => {
        const on = s.wheel === w; const target = d.pending && String(d.pending) === w;
        const note = w !== 'A' && lim[w] ? ` <span style="font-weight: 500; opacity: 0.75; font-size: 11px;">${c[w]}/${lim[w]}</span>` : '';
        return `<div class="clickable" onclick="rwTab('${w}')" style="padding: 8px 14px; border-radius: 20px; font-size: 13px; ${on ? 'background: #F5B700; color: #12131C; font-weight: 700;' : `background: #1B1D2B; border: 1px solid ${target ? '#F5B700' : 'rgba(255,255,255,0.08)'}; color: #D8D9E3; font-weight: 600;`}">${w === 'A' ? 'Aleatoria' : 'Ruleta ' + w}${note}</div>`;
      }).join('');
      const warns = rwWarnings(pos, d, s.wheel);
      const last = s.last ? `<div style="width: 100%; box-sizing: border-box; border-radius: 14px; padding: 12px 16px; background: #232640; border: 1px solid ${TCOL[s.last.t]}; display: flex; align-items: center; gap: 14px;">${s.last.chip ? tchip(s.last.t, s.last.chip) : ''}<div><div style="${SGF} font-size: 18px; font-weight: 700;">${esc(s.last.big)}</div><div style="font-size: 12px; color: #9296AD; margin-top: 2px;">${esc(s.last.small)}</div></div></div>` : '';
      const left = `<div style="${RCARD} flex: 1.25; min-width: 0; padding: 20px; display: flex; flex-direction: column; align-items: center; gap: 14px;">
        <div style="display: flex; gap: 8px; flex-wrap: wrap; justify-content: center;">${tabs}</div>
        <div style="position: relative; width: 460px; height: 460px; max-width: 100%;">
          <div style="position: absolute; left: 50%; top: -8px; margin-left: -13px; width: 0; height: 0; border-left: 13px solid transparent; border-right: 13px solid transparent; border-top: 26px solid #F4F1EA; z-index: 2;"></div>
          <canvas id="rw-wheel" width="920" height="920" style="position: absolute; inset: 0; width: 100%; height: 100%; border-radius: 50%; transform: rotate(${s.rot}deg);"></canvas>
          <div style="position: absolute; left: 50%; top: 50%; width: 76px; height: 76px; margin: -38px 0 0 -38px; border-radius: 50%; background: #12131C; border: 3px solid #F4F1EA; box-sizing: border-box; display: flex; align-items: center; justify-content: center; ${SGF} font-size: 20px; font-weight: 700; z-index: 2;">${s.wheel === 'A' ? '?' : 'R' + s.wheel}</div>
        </div>
        <div id="rw-spin" class="clickable" onclick="rwSpin()" style="padding: 13px 34px; border-radius: 14px; background: #F5B700; color: #12131C; ${SGF} font-size: 16px; font-weight: 700;">${s.wheel === 'A' ? 'Tirar para ver en qué ruleta' : d.boost ? 'Tirar con boost' : 'Tirar'}</div>
        ${warns.length ? `<div style="font-size: 12px; color: #F5B700; text-align: center; max-width: 440px;"><b>Aviso:</b> ${warns.map(esc).join(' ')} Puedes tirar igualmente.</div>` : `<div style="font-size: 12px; color: #9296AD; text-align: center;">${s.wheel === 'A' ? 'Decide en qué ruleta haces tu tirada aleatoria' : d.pending ? 'Cuenta como tirada aleatoria' : d.boost ? 'Repite la tirada del bonus' : 'Cuenta como tirada a elegir'}</div>`}
        ${last}
      </div>`;
      const off = nc !== pc || nr !== pr || d.pending || d.boost; const can = d.rows.length > 0 && !s.busy;
      const cnt = (n, tot, lab, hi) => `<div style="background: #232640; border-radius: 12px; padding: 10px 12px;${hi ? ' border: 1px solid #F5B700;' : ''}"><div style="${SGF} font-size: 22px; font-weight: 700;${n > tot ? ' color: #E63946;' : hi ? ' color: #F5B700;' : ''}">${n} <span style="font-size: 13px; color: #9296AD; font-weight: 500;">de ${tot}</span></div><div style="font-size: 11px; color: #9296AD;">${lab}</div></div>`;
      const gs = recGlobals(j).map(g => ({ label: g, tier: tierOf(j, g), wheel: '', kind: 'global' }));
      const right = `<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 16px;">
        <div style="${RCARD} padding: 18px; display: flex; flex-direction: column; gap: 12px;">
          ${eyebrow('2 · Tus tiradas', `${esc(me)} quedó ${pos}º: ${RW_RULE[pos]}`)}
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">${cnt(nc, pc, 'tiradas a elegir hechas', !d.pending && !d.boost && nc < pc)}${cnt(nr, pr, 'tiradas aleatorias hechas', !!d.pending || (nc >= pc && nr < pr))}</div>
          <div style="font-size: 12px; color: #F4F1EA; font-weight: 600;">${esc(rwGuide(pos, d))}</div>
        </div>
        <div style="${RCARD} padding: 18px; display: flex; flex-direction: column; gap: 8px;">
          ${eyebrow('Lo que llevas', 'Sin confirmar todavía')}
          ${globalsRow(gs)}
          ${d.rows.map((r, i) => rewardRow(r, i)).join('')}
          ${d.rows.length ? '' : '<div style="border: 1px dashed rgba(255,255,255,0.18); border-radius: 10px; padding: 9px 12px; color: #4A4E63; font-size: 13px;">Tu primera tirada…</div>'}
          <div ${can ? 'class="clickable" onclick="rwConfirm()"' : ''} style="margin-top: 6px; padding: 12px; border-radius: 12px; background: ${can ? (off && !s.sure ? '#232640' : '#F5B700') : '#232640'}; color: ${can ? (off && !s.sure ? '#F4F1EA' : '#12131C') : '#4A4E63'}; border: 1px solid ${can && off && !s.sure ? '#F5B700' : 'transparent'}; text-align: center; ${SGF} font-size: 14px; font-weight: 700;">${s.busy ? 'Confirmando…' : s.sure ? 'Confirmar igualmente' : 'Confirmar recompensas'}</div>
          <div style="font-size: 10px; color: ${s.msg ? '#E63946' : s.sure ? '#F5B700' : '#9296AD'}; text-align: center; line-height: 1.4;">${s.msg ? esc(s.msg) : s.sure ? `Tus tiradas no coinciden con las de tu puesto (${planTxt(pos)}). Pulsa otra vez para confirmar así.` : `Si ha habido un error, elimina la fila con la ✕ y repite esa tirada.<br>Al confirmar, las recompensas se apuntan en el sheet y aparecen en la ficha del equipo.${recGot(j, me) ? `<br>${esc(me)} ya había confirmado: al confirmar de nuevo se sustituyen sus recompensas.` : ''}`}</div>
        </div>
      </div>`;
      body = `<div style="display: flex; gap: 24px; align-items: flex-start;">${left}${right}</div>`;
    }
    let modal = '';
    if (s.ask) {
      const t = T(s.ask); const pos = order.indexOf(s.ask) + 1;
      modal = `<div onclick="rwCancelAsk()" style="position: fixed; inset: 0; z-index: 50; background: rgba(10,11,18,0.78); display: flex; align-items: center; justify-content: center;">
        <div onclick="event.stopPropagation()" style="width: 460px; max-width: calc(100vw - 32px); box-sizing: border-box; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.12); border-radius: 18px; padding: 28px; display: flex; flex-direction: column; align-items: center; gap: 14px; text-align: center; box-shadow: 0 24px 60px rgba(0,0,0,0.5);">
          ${logo(t.sig, 72, `border: 3px solid ${t.color};`)}
          <div style="${SGF} font-size: 22px; font-weight: 700;">¿Eres ${esc(t.sig)}?</div>
          <div style="font-size: 13px; color: #D8D9E3; line-height: 1.5;">Vas a tirar como <b>${esc(t.name)}</b> (${esc(t.coach)}), ${pos}º de la jornada.</div>
          <div style="font-size: 11px; color: #9296AD; line-height: 1.5; background: #232640; border-radius: 10px; padding: 10px 12px;">${RW_RULE[pos]}.${recGot(j, s.ask) ? `<br>${esc(t.sig)} ya confirmó sus recompensas: puedes revisarlas y volver a confirmar.` : ''}</div>
          <div style="display: flex; gap: 10px; width: 100%; margin-top: 4px;">
            <div class="clickable" onclick="rwCancelAsk()" style="flex: 1; padding: 11px; border-radius: 12px; background: #232640; color: #D8D9E3; ${SGF} font-size: 13px; font-weight: 700;">Cancelar</div>
            <div class="clickable" onclick="rwConfirmTeam()" style="flex: 1.6; padding: 11px; border-radius: 12px; background: #F5B700; color: #12131C; ${SGF} font-size: 13px; font-weight: 700;">Confirmo que soy ${esc(t.sig)}</div>
          </div>
        </div>
      </div>`;
    }
    return `<div style="padding: 22px 64px 40px; display: flex; flex-direction: column; gap: 16px;">${step1}${body}</div>${modal}`;
  }
  // Dibuja la ruleta en el canvas (se llama después de pintar la página)
  function rwDraw() {
    const cv = document.getElementById('rw-wheel'); if (!cv) return; const s = state.rw;
    const slots = s.wheel === 'A' ? RAND_SLOTS : (recWheels(s.j) || {})[s.wheel]; if (!slots) return;
    const ctx = cv.getContext('2d'); const W = cv.width, c = W / 2, R = c - 6; ctx.clearRect(0, 0, W, W);
    slots.forEach((sl, i) => {
      const a0 = (i * 18 - 90) * Math.PI / 180, a1 = ((i + 1) * 18 - 90) * Math.PI / 180; const t = s.wheel === 'A' ? sl.tier : sl.tier;
      ctx.beginPath(); ctx.moveTo(c, c); ctx.arc(c, c, R, a0, a1); ctx.closePath(); ctx.fillStyle = TCOL[t] || TCOL[4]; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#12131C'; ctx.stroke();
      ctx.save(); ctx.translate(c, c); ctx.rotate((a0 + a1) / 2); ctx.fillStyle = TINK[t] || '#F4F1EA';
      let size = t === 0 ? 30 : 25; ctx.font = `${t === 0 ? 700 : 600} ${size}px 'Space Grotesk', sans-serif`;
      while (size > 15 && ctx.measureText(sl.label).width > R - 110) { size--; ctx.font = `600 ${size}px 'Space Grotesk', sans-serif`; }
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(sl.label, R - 16, 1); ctx.restore();
    });
    ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.lineWidth = 6; ctx.strokeStyle = '#F4F1EA'; ctx.stroke();
  }
  /* =====================================================================
     6 · HISTORIA
     ===================================================================== */
  function rulesHtml(which) {
    const list = DB.rules[which] || [];
    let html = `<div style="font-size: 15px; font-weight: 700; font-family: 'Space Grotesk', sans-serif; color: #F4F1EA;">Reglamento ${which}</div>`;
    let bullets = []; let firstSec = true;
    const flush = () => { if (bullets.length) { html += `<div style="display: flex; flex-direction: column; gap: 6px;">${bullets.join('')}</div>`; bullets = []; } };
    let table = [];   // filas seguidas de tipo "Tabla" con celdas separadas por "|": la primera es la cabecera
    const flushTable = () => {
      if (!table.length) return;
      const n = Math.max(...table.map(r => r.length)); const cols = `grid-template-columns: minmax(0, 1.25fr) repeat(${n - 1}, minmax(0, 1fr));`;
      html += `<div class="rules-table">${table.map((r, i) => `<div class="${i ? 'rules-table-row' : 'rules-table-head'}" style="${cols} gap: 10px;">${Array.from({ length: n }, (_, k) => `<div style="${k ? 'text-align: center;' : (i ? 'font-weight: 600;' : '')}">${esc(r[k] || '')}</div>`).join('')}</div>`).join('')}</div>`;
      table = [];
    };
    for (const r of list) {
      if (r.type === 'Tabla' && r.text.includes('|')) { flush(); table.push(r.text.split('|').map(x => x.trim())); continue; }
      flushTable();
      if (r.type === 'Regla') { bullets.push(`<div class="rule"><span>•</span>${esc(r.text)}</div>`); continue; }
      flush();
      if (r.type === 'Sección') { html += `<div style="font-size: 13px; font-weight: 700; color: #F5B700;${firstSec ? '' : ' margin-top: 4px;'}">${esc(r.text)}</div>`; firstSec = false; }
      else if (r.type === 'Subsección') html += `<div style="font-size: 11px; letter-spacing: 0.5px; text-transform: uppercase; color: #9296AD; font-weight: 600; margin-top: 2px;">${esc(r.text)}</div>`;
      else if (r.type === 'Tabla') html += /punto/i.test(r.text) ? pointsTable() : levelsTable();
    }
    flush(); flushTable();
    return html;
  }
  function levelsTable() {
    const rows = Object.keys(DB.levels).sort((a, b) => a - b).map(j => `<div class="rules-table-row"><div>${j}</div><div style="text-align: right; font-weight: 600;">${DB.levels[j]}</div></div>`).join('');
    return `<div class="rules-table"><div class="rules-table-head"><div>Jornada</div><div style="text-align: right;">Nivel</div></div>${rows}</div>`;
  }
  function pointsTable() {
    const rows = Object.entries(DB.points).map(([k, v]) => `<div class="rules-table-row"><div>${esc(k)}</div><div style="text-align: right; font-weight: 600;${/^victoria/i.test(k) ? ' color: #F5B700;' : ''}">${v}</div></div>`).join('');
    return `<div class="rules-table"><div class="rules-table-head"><div>Resultado</div><div style="text-align: right;">Puntos</div></div>${rows}</div>`;
  }
  function renderHistoria() {
    const paras = DB.historia.paras.map((p, i, arr) => `<div style="font-size: 14px; line-height: 1.7; color: #D8D9E3;${i === arr.length - 1 && arr.length > 1 && p.length < 80 ? ' font-weight: 600;' : ''}">${esc(p)}</div>`).join('');
    const pill = (k, lab) => k === state.rules
      ? `<a onclick="setRules('${k}')" style="padding: 8px 16px; border-radius: 20px; background: #F5B700; color: #12131C; font-size: 13px; font-weight: 700;">${lab}</a>`
      : `<a onclick="setRules('${k}')" style="padding: 8px 16px; border-radius: 20px; background: #232640; color: #9296AD; font-size: 13px; font-weight: 600;">${lab}</a>`;
    const gal = DB.gallery.map((g, i) => `
      <div style="display: flex; flex-direction: column; gap: 6px;">
        <div class="clickable" onclick="openPhoto(${i})" title="Pulsa para ver la foto completa" style="aspect-ratio: 4/3; background: #232640; border-radius: 10px; overflow: hidden; cursor: zoom-in;"><img src="${A}/galeria/${encodeURIComponent(g.file)}" ${onErr} style="width: 100%; height: 100%; object-fit: cover;"></div>
        <div style="font-size: 11px; color: #9296AD;">${esc([g.date, g.title].filter(Boolean).join(' · '))}</div>
        ${g.quote ? `<div style="font-size: 12px;">"${esc(g.quote.replace(/^["“«]|["”»]$/g, ''))}"</div>` : ''}
      </div>`).join('');
    const galBody = DB.gallery.length
      ? `<div class="thin-scroll" style="flex: 1; min-height: 0; overflow-y: auto; padding-right: 8px;"><div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px;">${gal}</div></div>`
      : `<div style="font-size: 13px; color: #4A4E63; padding: 20px 0;">Todavía no hay fotos en la galería</div>`;
    return `
    <div style="padding: 22px 64px 40px; display: flex; gap: 28px; align-items: stretch; height: 900px; box-sizing: content-box;">
      <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 20px; min-height: 0;">
        <div style="flex-shrink: 0; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 28px; display: flex; flex-direction: column; gap: 14px;">
          <div style="font-family: 'Space Grotesk', sans-serif; font-size: 20px; font-weight: 700;">${esc(DB.historia.title)}</div>
          ${paras}
        </div>
        <!-- Galería debajo del texto: 2 fotos por fila, el resto con scroll -->
        <div style="${state.galOpen ? 'flex: 1; min-height: 0;' : 'flex-shrink: 0;'} background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 22px 28px; display: flex; flex-direction: column; gap: 14px;">
          <div onclick="toggleGal()" style="display: flex; align-items: center; gap: 10px; cursor: pointer; flex-shrink: 0;">
            <div style="font-size: 14px; color: #F5B700; font-weight: 700;">${state.galOpen ? '▾' : '▸'}</div>
            <div style="font-family: 'Space Grotesk', sans-serif; font-size: 20px; font-weight: 700;">Galería</div>
            <div style="font-size: 12px; color: #9296AD;">— ${state.galOpen ? 'pulsa una foto para verla completa' : 'toca para desplegar'}</div>
          </div>
          ${state.galOpen ? galBody : ''}
        </div>
      </div>
      <div style="flex: 1; min-width: 0; background: #1B1D2B; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 28px; display: flex; flex-direction: column; gap: 18px; min-height: 0;">
        <div style="display: flex; gap: 8px; flex-shrink: 0;">${pill('Nuzlocke', 'Reglas Nuzlocke')}${pill('VS', 'Reglas VS')}</div>
        <div class="thin-scroll rules-scroll" style="flex: 1; min-height: 0; overflow-y: auto; padding-right: 10px; display: flex; flex-direction: column; gap: 14px;">${rulesHtml(state.rules)}</div>
      </div>
    </div>`;
  }
  window.setRules = k => { state.rules = k; render(); };
  window.toggleGal = () => { state.galOpen = !state.galOpen; render(); };
  // Visor de fotos: la foto entera (sin recortar), con flechas para pasar a la anterior o la siguiente
  let photoIdx = 0;
  function photoKeys(ev) { if (ev.key === 'Escape') closePhoto(); else if (ev.key === 'ArrowRight') stepPhoto(1); else if (ev.key === 'ArrowLeft') stepPhoto(-1); }
  function paintPhoto() {
    const m = document.getElementById('photo-modal'); if (!m) return; const g = DB.gallery[photoIdx]; const n = DB.gallery.length;
    const arrow = (d, ch) => n > 1 ? `<div class="clickable" onclick="event.stopPropagation(); stepPhoto(${d})" style="position: absolute; top: 50%; ${d < 0 ? 'left' : 'right'}: 18px; margin-top: -24px; width: 48px; height: 48px; border-radius: 50%; background: rgba(27,29,43,0.9); border: 1px solid rgba(255,255,255,0.15); color: #F4F1EA; font-size: 24px; display: flex; align-items: center; justify-content: center; user-select: none;">${ch}</div>` : '';
    const cap = [g.date, g.title].filter(Boolean).join(' · ');
    m.innerHTML = `
      <div class="clickable" onclick="closePhoto()" style="position: absolute; top: 16px; right: 18px; width: 40px; height: 40px; border-radius: 50%; background: rgba(27,29,43,0.9); border: 1px solid rgba(255,255,255,0.15); color: #F4F1EA; font-size: 17px; font-weight: 700; display: flex; align-items: center; justify-content: center;">✕</div>
      ${arrow(-1, '‹')}${arrow(1, '›')}
      <div onclick="event.stopPropagation()" style="display: flex; flex-direction: column; align-items: center; gap: 12px; max-width: 100%; max-height: 100%;">
        <img src="${A}/galeria/${encodeURIComponent(g.file)}" style="max-width: min(1280px, calc(100vw - 160px)); max-height: calc(100vh - 150px); object-fit: contain; border-radius: 10px; background: #232640;">
        <div style="text-align: center; max-width: 900px;">
          ${cap ? `<div style="font-size: 12px; color: #9296AD;">${esc(cap)}${n > 1 ? ` · ${photoIdx + 1} de ${n}` : ''}</div>` : ''}
          ${g.quote ? `<div style="font-size: 15px; margin-top: 4px;">"${esc(g.quote.replace(/^["“«]|["”»]$/g, ''))}"</div>` : ''}
        </div>
      </div>`;
  }
  window.openPhoto = i => {
    closePhoto(); photoIdx = i;
    const m = document.createElement('div'); m.id = 'photo-modal';
    m.style.cssText = 'position: fixed; inset: 0; z-index: 100; background: rgba(8,9,14,0.92); display: flex; align-items: center; justify-content: center; padding: 24px; box-sizing: border-box;';
    m.onclick = closePhoto; document.body.appendChild(m); document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', photoKeys); paintPhoto();
  };
  window.stepPhoto = d => { const n = DB.gallery.length; photoIdx = (photoIdx + d + n) % n; paintPhoto(); };
  window.closePhoto = () => { const m = document.getElementById('photo-modal'); if (m) m.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', photoKeys); };

  /* ---------------- arranque ---------------- */
  async function start() {
    try {
      DB = await window.RetoData.load();
      window.__DB = DB;
      const nombre = DB.nombre || '';
      document.getElementById('brand-text').textContent = nombre ? (/^liga\b/i.test(nombre) ? nombre.toUpperCase() : `LIGA ${nombre.toUpperCase()}`) : 'LIGA POKÉMON';
      document.title = nombre ? (/^liga\b/i.test(nombre) ? nombre : `Liga ${nombre}`) : 'Liga Pokémon';
      state.team = DB.teamOrder[0];
      window.addEventListener('hashchange', route);
      route();
    } catch (err) {
      console.error(err);
      document.getElementById('app').innerHTML = `<div class="loading"><div class="loading-title">No se han podido cargar los datos</div>
        <div class="loading-sub">${esc(err.message)}</div>
        <div class="loading-sub">Revisa que <code>js/config.js</code> tiene el ID del sheet y que el sheet está compartido como <code>Cualquier persona con el enlace · Lector</code>.</div></div>`;
    }
  }
  start();
})();
