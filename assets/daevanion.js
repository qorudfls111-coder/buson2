/* ===== 스펙업 추천: 데바니온 다음 포인트 =====
   보드 자료(노드 위치·효과·찍은 여부)는 공식 캐릭터 정보에서 읽는다.
   규칙(공식 가이드북 '데바니온'): 찍은 노드의 동서남북 1칸만 찍을 수 있다. 네자칸~루미엘은 데바니온 포인트를 같이 쓰고, 아리엘부터는 보드마다 전용 결정을 쓴다.
   노드 값은 일반 1 · 희귀 2 · 전승 3 · 유일 4 (모두 더하면 보드 최대치 210 · 232와 같다)
   주어진 포인트로 딜이 가장 높은 길을 보드 전체에서 빠짐없이 따진다 */
const DV_COST = { Common: 1, Rare: 2, Legend: 3, Unique: 4 }, DV_N = 15, DV_MAX = 60, DV_CAP = 12000, DV_SUB = 2500, DV_BONUS = 1000, DV_KEY = "buson2-daevanion";
const DV_SHARED = ['네자칸', '지켈', '바이젤', '트리니엘', '루미엘'], DV_OWN = ['아리엘', '마르쿠탄', '유스티엘'];
const DV_WANT = /^(전투 속도|재시전 시간 감소) /;   // 딜로 바꾸는 값이 없어 직접 고르게 하는 능력치 (스킬 레벨도 같다)
const DV = { boards: [], pts: { shared: 10 }, want: new Set(), sol: new Map(), show: '' };

/* ---- 보드 읽기 ---- */
function dvBoard(name, id, nodeList) {
  const at = new Array(DV_N * DV_N).fill(null);
  nodeList.forEach(n => {
    if (n.type === 'None' || n.row < 1 || n.col < 1 || n.row > DV_N || n.col > DV_N) return;
    const fx = (n.effectList || []).flatMap(e => String(e.desc).split('/')).map(t => t.trim()).filter(Boolean);
    at[(n.row - 1) * DV_N + n.col - 1] = { i: (n.row - 1) * DV_N + n.col - 1, root: n.type === 'Start' || !!Number(n.open), start: n.type === 'Start', cost: DV_COST[n.grade] || 0, grade: n.grade, fx, skill: n.type === 'SkillLevel', key: id + ':' + n.nodeId };
  });
  return { name, id, at };
}
const dvNear = i => { const c = i % DV_N, o = []; if (i >= DV_N) o.push(i - DV_N); if (i < DV_N * (DV_N - 1)) o.push(i + DV_N); if (c) o.push(i - 1); if (c < DV_N - 1) o.push(i + 1); return o; };
// 찍은 곳에서 각 노드까지 드는 가장 적은 포인트
function dvDist(at) {
  const d = at.map(n => n && n.root ? 0 : Infinity), todo = d.map((x, i) => x === 0 ? i : -1).filter(i => i >= 0);
  while (todo.length) { let b = 0; for (let k = 1; k < todo.length; k++) if (d[todo[k]] < d[todo[b]]) b = k; const i = todo.splice(b, 1)[0]; for (const j of dvNear(i)) if (at[j] && d[i] + at[j].cost < d[j]) { d[j] = d[i] + at[j].cost; if (!todo.includes(j)) todo.push(j); } }
  return d;
}

/* ---- 가장 좋은 길 찾기 ----
   칸을 왼쪽 위부터 하나씩 지나며 '이번 줄에서 어느 노드끼리 이어져 있나'만 기억한다.
   같은 상태로 모이면 포인트마다 딜이 더 높은 쪽만 남기고, 남은 포인트로 찍은 노드까지 이어질 수 없는 길은 버린다.
   돌려주는 값 best[p] = p포인트를 쓸 때의 최대 딜(적게 쓰고도 같으면 비움), pick[p] = 그때 찍는 노드 */
// 쓸모 있는 칸만: 딜 노드로 가는 길에 놓이지 않는 노드는 뺀다
function dvUseful(at, val, N) {
  const d = dvDist(at), t = dvDist(at.map((n, i) => n && { cost: n.cost, root: val[i] > 0 && !n.root }));   // t: 가장 가까운 딜 노드까지 (자기 값 포함)
  const k = at.map((n, i) => !n ? 0 : n.root ? 1 : d[i] <= N && (val[i] > 0 || d[i] + t[i] - n.cost <= N) ? 2 : 0);
  for (let again = true; again;) { again = false; k.forEach((x, i) => { if (x === 2 && !(val[i] > 0) && dvNear(i).filter(j => k[j]).length < 2) { k[i] = 0; again = true; } }); }
  return k;
}
// 한 줄을 끝낸 뒤, 칸 a에서 아래쪽만 지나 칸 b(또는 아래쪽의 찍은 노드)까지 드는 가장 적은 포인트
function dvBelow(at, kind, row) {
  const from = (row + 1) * DV_N, D = [];
  for (let a = 0; a < DV_N; a++) {
    const d = new Map(), todo = [], out = Array(DV_N + 1).fill(Infinity); D.push(out);
    const see = (j, v) => { if (j >= from && kind[j] && v < (d.get(j) ?? Infinity)) { d.set(j, v); todo.push(j); } };
    if (kind[from - DV_N + a]) see(from + a, kind[from + a] === 1 ? 0 : at[from + a]?.cost);
    while (todo.length) { const i = todo.pop(), v = d.get(i); if (kind[i] === 1) { out[DV_N] = Math.min(out[DV_N], v); continue; } if (i < from + DV_N) out[i - from] = Math.min(out[i - from], v); for (const j of dvNear(i)) see(j, v + (kind[j] === 1 ? 0 : at[j]?.cost)); }
  }
  return D;
}
function dvSolve(at, val, N, cap = Infinity) {
  const kind = dvUseful(at, val, N), last = kind.lastIndexOf(2);
  const none = () => ({ best: [0].concat(Array(N).fill(-Infinity)), pick: Array(N + 1).fill(null) });
  dvSolve.peak = 0; if (last < 0) return none();
  let S = new Map([['0'.repeat(DV_N), none()]]);
  const put = (T, lab, best, pick, add, gain, node) => {
    // 번호를 앞에서부터 다시 매겨 같은 모양을 하나로 모은다. 1은 이미 찍은 노드와 이어진 길
    let key = '', nx = 2; const m = [0, 1]; for (let c = 0; c < DV_N; c++) { const l = lab[c]; if (l > 1 && !m[l]) m[l] = nx++; key += String.fromCharCode(48 + (m[l] || 0)); }
    let t = T.get(key); if (!t) T.set(key, t = { best: Array(N + 1).fill(-Infinity), pick: Array(N + 1).fill(null) });
    for (let p = add; p <= N; p++) { const v = best[p - add] + gain; if (v > t.best[p]) { t.best[p] = v; t.pick[p] = node >= 0 ? { i: node, prev: pick[p - add] } : pick[p - add]; } }
  };
  const end = Math.min(DV_N * DV_N, (Math.floor(last / DV_N) + 2) * DV_N);
  for (let i = 0; i < end; i++) {
    const c = i % DV_N, T = new Map(), k = kind[i];
    for (const [key, s] of S) {
      const lab = Array.from(key, x => x.charCodeAt(0) - 48), up = lab[c], left = c ? lab[c - 1] : 0;
      if (k !== 1) {   // 비워 둔다. 위쪽 길이 여기서 끊기는데 다른 칸으로도 안 이어지면 버린다
        lab[c] = 0; if (up < 2 || lab.includes(up)) put(T, lab, s.best, s.pick, 0, 0, -1); lab[c] = up;
      }
      if (k) {
        const to = k === 1 || up === 1 || left === 1 ? 1 : up || left || 60;
        for (let q = 0; q < DV_N; q++) if (lab[q] && (lab[q] === up || lab[q] === left)) lab[q] = to;
        lab[c] = to; k === 1 ? put(T, lab, s.best, s.pick, 0, 0, -1) : put(T, lab, s.best, s.pick, at[i].cost, val[i], i);
      }
    }
    const D = c === DV_N - 1 && i + 1 < end ? dvBelow(at, kind, (i - c) / DV_N) : null;
    for (const [key, s] of T) {
      let need = 0;
      if (D) for (let l = 2; key.includes(String.fromCharCode(48 + l)); l++) { let m = Infinity; const ch = String.fromCharCode(48 + l); for (let a = 0; a < DV_N; a++) if (key[a] === ch) { m = Math.min(m, D[a][DV_N]); for (let b = 0; b < DV_N; b++) if (key[b] !== '0' && key[b] !== ch) m = Math.min(m, D[a][b]); } need = Math.max(need, m); }
      let best = -Infinity, live = false;   // 포인트를 더 쓰고도 딜이 안 오르는 쪽도 버린다
      for (let p = 0; p <= N; p++) { if (p + need <= N && s.best[p] > best + 1e-12) { best = s.best[p]; live = true; } else { s.best[p] = -Infinity; s.pick[p] = null; } }
      if (!live) T.delete(key);
    }
    S = T; dvSolve.peak = Math.max(dvSolve.peak, S.size); if (S.size > cap) return null;
  }
  const r = none(); r.best[0] = -Infinity;
  for (const [key, s] of S) if (!/[^01]/.test(key)) for (let p = 0; p <= N; p++) if (s.best[p] > r.best[p]) { r.best[p] = s.best[p]; r.pick[p] = s.pick[p]; }
  return r;
}
// 여러 보드가 포인트를 나눠 쓸 때 어느 보드에 몇 포인트를 쓸지
function dvShare(sols, N) {
  let best = [0].concat(Array(N).fill(-Infinity)), from = [];
  sols.forEach(s => { const b = Array(N + 1).fill(-Infinity), f = Array(N + 1).fill(0); for (let p = 0; p <= N; p++) for (let q = 0; q <= p; q++) { const v = best[p - q] + s.best[q]; if (v > b[p]) { b[p] = v; f[p] = q; } } best = b; from.push(f); });
  return { best, use(p) { const o = []; for (let k = sols.length - 1; k >= 0; k--) { const q = from[k][p]; o[k] = q; p -= q; } return o; } };
}
const dvPicked = x => { const o = []; for (; x; x = x.prev) o.push(x.i); return o; };
// 찍는 순서: 이미 찍은 곳에서 가까운 것부터, 포인트당 딜이 좋은 노드로 가는 길을 한 묶음으로
function dvOrder(at, val, picked) {
  const left = new Set(picked), sub = at.map((n, i) => n && (n.root || left.has(i)) ? { ...n } : null), out = [];
  while (left.size) {
    const d = dvDist(sub); let b = null;
    for (const i of left) {
      const path = dvPath(sub, d, i), v = path.reduce((t, j) => t + val[j], 0) / path.reduce((t, j) => t + sub[j].cost, 0);
      if (!b || v > b.v + 1e-12 || Math.abs(v - b.v) < 1e-12 && path.length < b.path.length) b = { v, path };
    }
    b.path.forEach(j => { left.delete(j); sub[j].root = true; }); out.push(b);
  }
  return out;
}
// 찍은 곳에서 노드 i까지 가장 싼 길 (찍는 순서대로)
function dvPath(at, d, i) { const o = []; while (!at[i].root) { o.push(i); const back = d[i] - at[i].cost; i = dvNear(i).find(j => at[j] && d[j] === back); } return o.reverse(); }
// 보드 하나의 답. 너무 많이 비어 있어 한 번에 다 따질 수 없으면(rough) 어림으로 길을 고르고 dvPolish로 다듬는다
function dvBoardPlan(at, val, N) {
  const r = dvSolve(at, val, N, DV_CAP); if (r) return r;
  const out = { best: [0].concat(Array(N).fill(-Infinity)), pick: Array(N + 1).fill(null), rough: true };
  const keep = (p, v, x) => { if (v > out.best[p] + 1e-12) { out.best[p] = v; out.pick[p] = x; } };
  for (const size of [12, 8, 5]) { const q = size < N && dvSolve(at, val, size, DV_SUB); if (q) { q.best.forEach((v, p) => keep(p, v, q.pick[p])); break; } }
  // 처음 향할 노드를 하나씩 바꿔 가며, 그다음부터는 포인트당 딜이 가장 좋은 길을 이어 붙인다
  const d0 = dvDist(at), max = Math.max(...val), first = val.map((v, i) => v >= max * .2 && d0[i] > 0 && d0[i] <= N ? i : -1).filter(i => i >= 0);
  for (const f of [-1, ...first]) {
    const A = at.map(n => n && { ...n }); let used = 0, base = 0, chain = null, go = f >= 0 ? dvPath(A, d0, f) : null;
    for (;;) {
      if (!go) {
        const d = dvDist(A); let top = 0;
        A.forEach((n, i) => { if (!n || n.root || !(val[i] > 0) || d[i] > N - used) return; const path = dvPath(A, d, i), v = path.reduce((t, j) => t + val[j], 0) / d[i]; if (v > top) { top = v; go = path; } });
        if (!go) break;
      }
      go.forEach(i => { used += A[i].cost; base += val[i]; A[i].root = true; chain = { i, prev: chain }; }); keep(used, base, chain); go = null;
    }
  }
  return out;
}
// 고른 길에서 가지 하나를 떼고, 그만큼의 포인트로 다시 빠짐없이 풀어 더 나으면 바꾼다
function dvPolish(at, val, picked, N) {
  const cost = l => l.reduce((t, i) => t + at[i].cost, 0), sum = l => l.reduce((t, i) => t + val[i], 0); let tries = 0;
  for (let better = true; better && tries < 40;) {
    better = false; const seen = new Set(), cuts = [];
    for (const x of picked) {   // x를 떼면 같이 떨어지는 노드
      const on = new Set(picked), ok = new Set(), todo = []; on.delete(x); at.forEach((n, i) => { if (n && n.root) todo.push(i); });
      while (todo.length) for (const j of dvNear(todo.pop())) if (on.has(j) && !ok.has(j)) { ok.add(j); todo.push(j); }
      const rest = picked.filter(i => ok.has(i)), room = N - cost(rest), key = rest.slice().sort((a, b) => a - b).join(); if (room <= 16 && !seen.has(key)) { seen.add(key); cuts.push({ rest, room }); }
    }
    for (const c of cuts.sort((a, b) => b.room - a.room)) {
      if (++tries > 40) break; const on = new Set(c.rest), q = dvSolve(at.map((n, i) => n && on.has(i) ? { ...n, root: true } : n), val, c.room, DV_SUB); if (!q) continue;
      let top = 0; q.best.forEach((v, p) => { if (v > q.best[top]) top = p; });
      if (sum(c.rest) + q.best[top] > sum(picked) + 1e-9) { picked = [...c.rest, ...dvPicked(q.pick[top])]; better = true; break; }
    }
  }
  return picked;
}

/* ---- 화면 ---- */
const dvStat = t => { const m = t.match(/^(.*?)\s*\+\s*([\d.,]+)\s*(%?)$/); return m ? { [m[1].trim() + m[3]]: Number(m[2].replace(/,/g, '')) } : {}; };
const dvName = t => t.replace(/\s*\+\s*[\d.,]+\s*%?$/, '').trim();
const dvWantKey = n => n.skill ? n.fx.map(dvName)[0] : (n.fx.find(t => DV_WANT.test(t)) || '').replace(/\s*\+.*$/, '');
const dvFull = b => b.at.every(n => !n || n.root);
function dvLoad() { try { const d = JSON.parse(localStorage.getItem(DV_KEY) || '{}'); Object.entries(d.pts || {}).forEach(([k, v]) => { v = Math.floor(Number(v)); if (v >= 0) DV.pts[k] = Math.min(DV_MAX, v); }); (d.want || []).forEach(w => DV.want.add(String(w))); } catch (e) {} }
function dvSave() { try { localStorage.setItem(DV_KEY, JSON.stringify({ pts: DV.pts, want: [...DV.want] })); } catch (e) {} }
const dvPts = k => DV.pts[k] ?? 10;
function dvSetPts(k, v) { DV.pts[k] = Math.max(0, Math.min(DV_MAX, Math.floor(parseNum(v)) || 0)); dvSave(); dvQueue(); }
function dvToggle(btn) { const w = btn.dataset.w; DV.want.has(w) ? DV.want.delete(w) : DV.want.add(w); btn.classList.toggle('on', DV.want.has(w)); dvSave(); dvWantHead(); dvQueue(); }
function dvWantHead() { const el = document.getElementById('dv_want_h'); if (el) { const on = [...document.querySelectorAll('#dv_want button.on')].map(b => b.dataset.w); el.textContent = on.length ? on.join(', ') : '고르지 않음 (딜만 계산)'; } }

// 캐릭터를 새로 불러오면 보드를 다시 읽고 입력 칸을 그린다
function dvInit() {
  const box = document.getElementById('dv_box'); if (!box) return; const c = UP.c; DV.c = c; DV.boards = [];
  if (!c) { box.innerHTML = '<div class="cc-empty">위에서 캐릭터를 불러오면 찍은 노드를 읽어 다음 포인트를 추천합니다.</div>'; return; }
  (UP.boards || []).forEach(b => { const d = CHAR_DV_CACHE.get(charIdOf(c) + '|' + b.id); if (Number(b.open) > 0 && Array.isArray(d?.nodeList) && [...DV_SHARED, ...DV_OWN].includes(b.name)) DV.boards.push(dvBoard(b.name, b.id, d.nodeList)); });
  if (!DV.boards.length) { box.innerHTML = '<div class="cc-empty">데바니온 보드 정보를 불러오지 못했습니다. 캐릭터를 다시 불러와 주세요.</div>'; return; }
  const shared = DV.boards.filter(b => DV_SHARED.includes(b.name)), own = DV.boards.filter(b => DV_OWN.includes(b.name)), full = DV.boards.filter(dvFull).map(b => b.name);
  const field = (k, label, sub) => `<div><label for="dv_p_${k}">${label}<small>${sub}</small></label><input id="dv_p_${k}" inputmode="numeric" value="${dvPts(k)}" oninput="dvSetPts('${k}',this.value)"></div>`;
  const cnt = {}; DV.boards.forEach(b => b.at.forEach(n => { const w = n && !n.root && dvWantKey(n); if (w) cnt[w] = (cnt[w] || 0) + 1; }));
  const names = Object.keys(cnt).sort((a, b) => DV_WANT.test(b + ' ') - DV_WANT.test(a + ' ') || cnt[b] - cnt[a] || a.localeCompare(b, 'ko'));
  box.innerHTML = `<div class="dv-pts">${shared.some(b => !dvFull(b)) ? field('shared', '쓸 데바니온 포인트', `${shared.map(b => b.name).join('·')} 공용 (최대 ${DV_MAX})`) : ''}${own.filter(b => !dvFull(b)).map(b => field(b.name, `쓸 결정: ${b.name}`, `${b.name} 전용 (최대 ${DV_MAX})`)).join('')}</div>
    ${full.length ? `<div class="so-sub">이미 다 찍은 보드: ${full.join(', ')}</div>` : ''}
    ${names.length ? `<details class="up-more"><summary>🎯 먼저 챙길 스킬·속도 <span id="dv_want_h"></span></summary><div class="dv-want" id="dv_want">${names.map(w => `<button type="button" class="${DV.want.has(w) ? 'on' : ''}" data-w="${charDvEsc(w)}" onclick="dvToggle(this)">${charDvEsc(w)}${cnt[w] > 1 ? ` <i>×${cnt[w]}</i>` : ''}</button>`).join('')}</div><div class="so-sub">스킬 레벨, 전투 속도, 재시전 시간 감소는 딜로 바꾸는 값이 공개되지 않아 직접 골라야 합니다. 고르면 포인트가 되는 만큼 먼저 찍고, 남는 포인트로 딜을 올립니다. ×2는 아직 안 찍은 노드 수입니다.</div></details>` : ''}
    <div id="dv_out"></div>`;
  dvWantHead();
}
function dvQueue() { clearTimeout(DV.timer); DV.timer = setTimeout(dvRun, 120); }
async function dvRun() {
  if (DV.c !== UP.c) dvInit();
  const out = document.getElementById('dv_out'); if (!out || !UP.c) return;
  const run = DV.run = (DV.run || 0) + 1, s = upSpec(); if (!(s.attackOn > 0)) { out.innerHTML = '<div class="up-warn">공격력을 알 수 없어 계산하지 못했습니다.</div>'; return; }
  const memo = {}, gain = fx => fx in memo ? memo[fx] : memo[fx] = wgGain(s, wgAdd(fx.split('|').map(dvStat)));
  const todo = DV.boards.filter(b => !dvFull(b)).map(b => ({ b, N: dvPts(DV_SHARED.includes(b.name) ? 'shared' : b.name) })).filter(x => x.N > 0);
  for (const x of todo) {
    x.deal = x.b.at.map(n => n && !n.root && !n.skill ? Math.max(0, Math.log1p(gain(n.fx.join('|')) / 100)) : 0);
    x.val = x.b.at.map((n, i) => x.deal[i] < 1e-7 && !(n && DV.want.has(dvWantKey(n))) ? 0 : x.deal[i] + (n && !n.root && DV.want.has(dvWantKey(n)) ? DV_BONUS : 0));
    const key = [x.b.id, charIdOf(UP.c), x.N, x.val.map(v => v ? v.toPrecision(9) : 0).join()].join('|');
    if (!DV.sol.has(key)) { out.classList.add('busy'); await new Promise(r => setTimeout(r)); if (run !== DV.run) return; if (DV.sol.size > 40) DV.sol.clear(); DV.sol.set(key, dvBoardPlan(x.b.at, x.val, x.N)); }
    x.r = DV.sol.get(key);
  }
  if (run !== DV.run) return; out.classList.remove('busy');
  // 포인트를 같이 쓰는 보드끼리 나누고, 보드마다 찍는 순서를 정한 뒤 포인트당 딜이 좋은 묶음부터 한 줄로 세운다
  const groups = [], shared = todo.filter(x => DV_SHARED.includes(x.b.name));
  const make = (title, list, N) => {
    const S = dvShare(list.map(x => x.r), N); let top = 0; S.best.forEach((v, p) => { if (v > S.best[top] + 1e-12) top = p; });
    const use = S.use(top), legs = [], steps = []; let used = 0;
    list.forEach((x, k) => {   // 어림으로 고른 보드는 나눠 받은 포인트 안에서 다듬는다
      let p = dvPicked(x.r.pick[use[k]]); if (x.r.rough && p.length) p = x.r.fix?.[use[k]] || ((x.r.fix = x.r.fix || {})[use[k]] = dvPolish(x.b.at, x.val, p, use[k]));
      used += p.reduce((t, i) => t + x.b.at[i].cost, 0); legs.push(dvOrder(x.b.at, x.val, p).map(g => ({ ...g, x })));
    });
    while (legs.some(l => l.length)) steps.push(legs.filter(l => l.length).sort((a, b) => b[0].v - a[0].v)[0].shift());
    // 지금 포인트로는 못 닿지만, 모아서 가면 포인트당 딜이 훨씬 좋은 노드
    const now = steps.reduce((t, g) => t + g.path.reduce((q, i) => q + g.x.deal[i], 0), 0) / (used || 1); let save = null;
    list.forEach(x => { const d = dvDist(x.b.at); x.b.at.forEach((n, i) => { if (!(x.deal[i] > 0) || d[i] <= N || d[i] === Infinity) return; const path = dvPath(x.b.at, d, i), v = path.reduce((t, j) => t + x.deal[j], 0) / d[i]; if (v > Math.max(now * 1.2, save?.v || 0)) save = { v, p: d[i], b: x.b, n, g: wgGain(s, wgAdd(path.flatMap(j => x.b.at[j].skill ? [] : x.b.at[j].fx.map(dvStat)))) }; }); });
    groups.push({ title, N, used, steps, save, rough: list.some(x => x.r.rough) });
  };
  if (shared.length) make('데바니온 포인트', shared, shared[0].N);
  todo.filter(x => !shared.includes(x)).forEach(x => make(`결정: ${x.b.name}`, [x], x.N));
  // 고른 스킬 가운데 이번 포인트로는 한 곳도 못 찍는 것과, 가장 가까운 노드까지 드는 포인트
  const got = new Set(groups.flatMap(g => g.steps.flatMap(st => st.path.map(i => dvWantKey(st.x.b.at[i]))))), near = {};
  DV.boards.forEach(b => { const d = dvDist(b.at); b.at.forEach((n, i) => { const w = n && !n.root && dvWantKey(n); if (w && DV.want.has(w) && !got.has(w) && d[i] < (near[w]?.p ?? Infinity)) near[w] = { p: d[i], b: b.name }; }); });
  dvDraw(out, s, groups, Object.entries(near));
}
function dvDraw(out, s, groups, far) {
  const maps = new Map(), pct = v => (v * 100).toFixed(2); let html = '';
  for (const g of groups) {
    let sum = {}, before = 0, no = 0;
    const rows = g.steps.map(st => {
      const at = st.x.b.at, pts = st.path.reduce((t, i) => t + at[i].cost, 0), end = at[st.path[st.path.length - 1]], on = [], way = {};
      st.path.forEach(i => { const n = at[i], m = maps.get(st.x.b) || maps.set(st.x.b, new Map()).get(st.x.b); m.set(i, ++no); on.push(no); n.fx.forEach(t => { if (!n.skill) sum = wgAdd([sum, dvStat(t)]); if (n !== end) way[t] = (way[t] || 0) + 1; }); });
      const now = wgGain(s, sum) / 100, add = (1 + now) / (1 + before) - 1; before = now;
      return `<div class="dv-row"><div class="dv-no">${on.length > 1 ? `${on[0]}~${on[on.length - 1]}` : on[0]}</div><div><div class="dv-to"><b>${charDvEsc(st.x.b.name)}</b> <span class="g-${end.grade.toLowerCase()}">${end.fx.map(charDvEsc).join(' / ')}</span></div>${Object.keys(way).length ? `<div class="dv-way">가는 길: ${Object.entries(way).map(([t, k]) => charDvEsc(t) + (k > 1 ? ` ×${k}` : '')).join(', ')}</div>` : ''}</div><div class="dv-pt">${pts}포인트</div><div class="dv-gain${add > 5e-5 ? '' : ' no'}">${add > 5e-5 ? `+${pct(add)}%` : '딜 계산 없음'}</div></div>`;
    }).join('');
    const left = g.N - g.used, all = DV.boards.filter(b => g.title === '데바니온 포인트' ? DV_SHARED.includes(b.name) : g.title.endsWith(b.name));
    html += `<div class="dv-group"><div class="dv-head"><b>${g.title} ${g.N}</b>${rows ? `<span>예상 딜 +${pct(before)}% · ${g.used}포인트 사용</span>` : ''}</div>${rows}
      ${!rows ? `<div class="so-sub">이 포인트로 닿는 곳에는 딜로 계산되는 노드가 없습니다. ${all.some(b => b.at.some(n => n && !n.root && dvWantKey(n))) ? '위에서 먼저 챙길 스킬을 고르거나 치명타 노드를 보세요.' : '치명타나 생존 노드를 보세요.'}</div>` : left ? `<div class="so-sub">남는 ${left}포인트로는 딜이 더 오르지 않습니다. 모아 두거나 치명타·생존 노드에 쓰세요.</div>` : ''}
      ${g.save ? `<div class="dv-save">💡 <b>${g.save.p}포인트까지 모으면 더 좋습니다.</b> ${g.save.b.name}의 ${g.save.n.fx.map(charDvEsc).join(' / ')} 노드까지 가면 딜이 +${g.save.g.toFixed(2)}% 오릅니다. 포인트당 딜이 ${rows && before > 0 ? `위 추천의 ${(g.save.v / (Math.log1p(before) / g.used)).toFixed(1)}배입니다.` : '가장 좋은 길입니다.'}</div>` : ''}
      ${g.rough ? '<div class="so-sub">아직 많이 비어 있는 보드가 있어 모든 길을 다 비교하지는 못했습니다. 조금 더 나은 길이 있을 수 있습니다.</div>' : ''}</div>`;
  }
  if (far.length) html += `<div class="up-warn">이번 포인트로는 못 찍는 것: ${far.map(([w, x]) => `<b>${charDvEsc(w)}</b> (가장 가까운 곳 ${x.b}, ${x.p}포인트)`).join(', ')}. 먼저 찍고 싶으면 다른 선택을 끄거나 포인트를 늘려 보세요.</div>`;
  const list = [...maps.keys()]; if (!list.some(b => b.name === DV.show)) DV.show = list.sort((a, b) => maps.get(b).size - maps.get(a).size)[0]?.name || '';
  if (list.length) html += `<div class="dv-maps"><div class="so-tools">${list.map(b => `<button type="button" class="${b.name === DV.show ? 'on' : ''}" onclick="DV.show='${b.name}';dvRun()">${b.name}</button>`).join('')}</div>${dvMap(list.find(b => b.name === DV.show), maps)}
    <div class="dv-legend"><span class="on">찍은 노드</span><span class="go">찍을 순서</span><span>안 찍은 노드</span></div></div>`;
  out.innerHTML = html || '<div class="so-sub">쓸 포인트를 넣으면 찍을 곳을 보여줍니다.</div>';
}
function dvMap(b, maps) {
  const m = maps.get(b);
  return `<div class="dv-map" role="img" aria-label="${b.name} 보드에서 찍을 위치">${b.at.map((n, i) => !n ? '<i></i>' : n.start ? '<i class="st">★</i>' : `<i class="g-${n.grade.toLowerCase()} ${n.root ? 'on' : m.has(i) ? 'go' : ''}" title="${charDvEsc(n.fx.join(' / '))}">${m.get(i) || ''}</i>`).join('')}</div>`;
}
dvLoad(); dvInit();
