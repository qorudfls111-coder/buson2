/* 주신의 기원 시뮬레이터 (강화·마석 탭 > 주신의 기원, #giwon)
   수치: NC 아이온2 확률정보 > 주신의 기원 (2026-12-23 갱신본)
   공식 가이드북 '아르카나 > 주신의 기원' 게임 화면: 겸손 1회당 +15%p(최대 45), 기원의 향 +10%p, 총애 4 침묵 시 75%로 최대 1개 유실
   나머지 단계의 유실 확률은 공략 글, 총애 7 이상은 자료가 없어 100%
   총애 3 이상에서 겸손 → 그 단계 효과를 받고 총애 1 (완성 기물 수치로 검산: 겸손 12 + 간절 8 성배 +1050) */

// 총애 0~10 단계별 공통값. 키나는 성배·양피지 기준이고 나침반은 절반
const GW_P = [15, 20, 25, 30, 45, 40, 30, 20, 15, 10, 10];
const GW_KINA = [150, 150, 150, 150, 200, 250, 300, 350, 400, 450, 500].map(v => v * 10000);
const GW_MARK = [3, 3, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const GW_LOSE = [0, 1, 1, 1, 1, 2, 2, 3, 3, 3, 3];
const GW_LOSE_P = [0, .5, .5, .5, .75, .9, 1, 1, 1, 1, 1];
const GW_H_KINA = 1000000, GW_MAX = 20, GW_BOOST = 15, GW_INC = 10;

// low: 총애 0~2, opt: 총애 3~5 수치 (6 이상은 2배), pow: 권능(5 이상), god: 주신의 가호(7 이상)
const GW_PIECES = {
  '성배': {
    rate: 1, base: [['추가 방어력', 50]], hum: s => 30 + 10 * s, des: s => 10 + 10 * s,
    low: [['봉혼석 추가 피해', 5], ['추가 방어력', 50], ['전방 방어력', 50], ['후방 방어력', 50], ['생명력 자연 회복', 50], ['생명력', 100]],
    opt: [['정의[네자칸]', 5], ['피해 내성', 1, '%'], ['무기 피해 내성', 1, '%'], ['봉혼석 추가 피해', 20], ['완벽', 1, '%'], ['추가 방어력', 200], ['전방 방어력', 200], ['후방 방어력', 200], ['생명력 자연 회복', 150], ['생명력', 300]],
    pow: ['성배의 권능 · PVE 공격력', '성배의 권능 · PVP 공격력'],
    god: ['네자칸의 가호 · 추가 공격력', '네자칸의 가호 · 무기 피해 증폭', '네자칸의 가호 · 완벽'],
    want: ['정의[네자칸]', '봉혼석 추가 피해', '완벽', '성배의 권능 · PVE 공격력', '네자칸의 가호 · 추가 공격력', '네자칸의 가호 · 무기 피해 증폭', '네자칸의 가호 · 완벽'], need: 2
  },
  '양피지': {
    rate: 1, base: [['추가 공격력', 5]], hum: s => 3 + s, des: s => 1 + s,
    low: [['관통', 50], ['추가 공격력', 3], ['전방 공격력', 5], ['후방 공격력', 5], ['정신력 자연 회복', 5], ['정신력', 10]],
    opt: [['파괴[지켈]', 5], ['피해 증폭', 1, '%'], ['무기 피해 증폭', 1, '%'], ['관통', 200], ['완벽 저항', 1, '%'], ['추가 공격력', 10], ['전방 공격력', 15], ['후방 공격력', 15], ['정신력 자연 회복', 20], ['정신력', 50]],
    pow: ['양피지의 권능 · PVE 방어력', '양피지의 권능 · PVP 방어력'],
    god: ['지켈의 가호 · 추가 방어력', '지켈의 가호 · 무기 피해 내성', '지켈의 가호 · 완벽 저항'],
    want: ['파괴[지켈]', '피해 증폭', '무기 피해 증폭', '추가 공격력', '후방 공격력', '양피지의 권능 · PVE 방어력'], need: 3
  },
  '나침반': {
    rate: .5, base: [['치명타', 3], ['치명타 저항', 3]], hum: s => 3 + (s >> 1), des: s => 1 + (s >> 1),
    low: [['재생 관통', .5, '%'], ['치명타 공격력', 5], ['관통', 50], ['최대 공격력', 5], ['생명력', 100], ['정신력', 10]],
    opt: [['죽음[트리니엘]', 5], ['보스 피해 증폭', 1, '%'], ['치명타 피해 증폭', 1, '%'], ['다단 히트 저항', 1, '%'], ['재생 관통', 2, '%'], ['치명타 공격력', 15], ['관통', 200], ['최대 공격력', 15], ['생명력', 300], ['정신력', 50]],
    pow: ['나침반의 권능 · PVE 방어력', '나침반의 권능 · PVP 방어력'],
    god: ['트리니엘의 가호 · 추가 방어력', '트리니엘의 가호 · 치명타 피해 내성', '트리니엘의 가호 · 다단 히트 저항'],
    want: ['죽음[트리니엘]', '보스 피해 증폭', '치명타 피해 증폭', '치명타 공격력', '최대 공격력', '나침반의 권능 · PVE 방어력'], need: 3
  }
};

/* ---- 규칙 ---- */
// 총애 s에서 응답했을 때 나올 수 있는 가호 (k: 0 일반, 1 권능, 2 주신의 가호)
function gwPool(P, s) {
  if (s < 3) return P.low.map(([n, v, u]) => ({ n, v, u: u || '', k: 0, s, low: 1 }));
  const x = s >= 6 ? 2 : 1, list = P.opt.map(([n, v, u]) => ({ n, v: v * x, u: u || '', k: 0, s }));
  if (s >= 5) P.pow.forEach(n => list.push({ n, v: 1, u: 'Lv', k: 1, s }));
  if (s >= 7) P.god.forEach(n => list.push({ n, v: 1, u: 'Lv', k: 2, s }));
  return list;
}
// 같은 총애 단계에서 가진 가호는 다시 안 나오고, 권능과 주신의 가호는 기물마다 하나씩만 붙는다
function gwFree(P, s, held) {
  return gwPool(P, s).filter(o => o.k ? !held.some(h => h.k === o.k) : !held.some(h => h.s === s && h.n === o.n));
}
function gwRate(s, boost, inc) { return Math.min(100, GW_P[s] + boost * GW_BOOST + (inc ? GW_INC : 0)) / 100; }
function gwAfterHumble(s, boost) { return s >= 3 ? [1, 1] : [s + 1, Math.min(3, boost + 1)]; }
const gwCell = (s, boost) => s <= 3 ? s * 4 + boost : 12 + s;   // (총애, 쌓인 확률) → 0~22
const GW_CELLS = []; for (let s = 0; s <= 10; s++) for (let b = 0; b <= (s <= 3 ? Math.min(3, s) : 0); b++) GW_CELLS.push([s, b, gwCell(s, b)]);

/* ---- 가장 싼 방법 계산 ----
   상태 = 누른 횟수, 총애, 쌓인 확률, 원하는 가호 w개, 다른 가호 u개, 권능 q, 주신의 가호 r (0 없음 / 1 원하는 것 / 2 다른 것)
   마지막 20번째에서 거꾸로 내려오며 '목표 기물 하나를 완성할 때까지 앞으로 드는 평균 키나'가 가장 작은 행동을 고른다.
   처음부터 다시 하는 비용 C도 답의 일부라서 C가 맞아떨어질 때까지 반복한다.
   같은 총애 단계의 가호는 중복되지 않는데 어느 단계에서 나왔는지는 상태에 없으므로, 남은 후보 수(left)를
   실제 규칙으로 굴려 잰 평균으로 바꿔 가며 다시 푼다 (gwBest). */
const GW_W = 11, GW_U = 13, GW_FL = 9, GW_N = GW_W * GW_U * GW_FL;
const gwIdx = (w, u, q, r) => ((Math.min(w, GW_W - 1) * GW_U + Math.min(u, GW_U - 1)) * 3 + q) * 3 + r;
function gwSetup(name, want) {
  const P = GW_PIECES[name], has = n => want.includes(n);
  return { P, kw: P.opt.filter(o => has(o[0])).length, kq: P.pow.filter(has).length, kr: P.god.filter(has).length };
}
function gwGoalOk(g, w, q, r) { return w + (q === 1) + (r === 1) >= g.need && (!g.mustQ || q === 1) && (!g.mustR || r === 1); }
// left[s][w*GW_U+u] = [남은 원하는 가호 수, 남은 다른 가호 수]. 재기 전에는 총애 3에서 70%, 4에서 30%가 나왔다고 보고 시작
function gwLeft(kw, seen) {
  return Array.from({ length: 11 }, (_, s) => Array.from({ length: GW_W * GW_U }, (_, i) => {
    const w = Math.floor(i / GW_U), u = i % GW_U, x = seen && seen[s][i]; if (x && x[2] >= 40) return [x[0] / x[2], x[1] / x[2]];
    const f = s === 3 ? .7 : s === 4 ? .3 : s > 4 ? .1 : 0; return [Math.max(0, kw - f * w), Math.max(0, 10 - kw - f * u)];
  }));
}
function gwBest(name, want, goal, inc) {
  const { kw } = gwSetup(name, want); let sol = gwSolve(name, want, goal, inc, gwLeft(kw));
  for (let i = 0; i < 3 && sol.ok; i++) {
    const seen = Array.from({ length: 11 }, () => Array.from({ length: GW_W * GW_U }, () => [0, 0, 0])), rnd = gwRng(7 + i), o = {}, pick = gwPick(sol);
    for (let n = 0; n < 15000; n++) gwRunPiece(name, want, inc, pick, rnd, o, seen);
    sol = gwSolve(name, want, goal, inc, gwLeft(kw, seen));
  }
  return sol;
}
const gwPick = sol => (t, s, bo, w, u, q, r) => sol.act[t][gwCell(s, bo) * GW_N + gwIdx(w, u, q, r)];
function gwSolve(name, want, goal, inc, left) {
  const { P, kq, kr } = gwSetup(name, want), hk = GW_H_KINA * P.rate, dk = GW_KINA.map(v => v * P.rate);
  const cells = 23, V = [], B = [], act = [];
  for (let t = 0; t <= GW_MAX; t++) { V.push(new Float64Array(cells * GW_N)); B.push(new Float64Array(cells * GW_N)); act.push(new Uint8Array(cells * GW_N)); }
  const states = [];
  for (let w = 0; w < GW_W; w++) for (let u = 0; u < GW_U; u++) for (let q = 0; q < 3; q++) for (let r = 0; r < 3; r++) states.push([w, u, q, r, w + u + (q > 0) + (r > 0), gwIdx(w, u, q, r)]);
  const lost = [0, 1, 2, 3].map(() => [new Float64Array(GW_N), new Float64Array(GW_N)]);
  const alive = t => states.filter(x => x[4] <= t);
  const byT = Array.from({ length: GW_MAX + 1 }, (_, t) => alive(t));
  let C = 1e13, tries = 0, fail = 1;
  for (; tries < 40; tries++) {
    for (const [w, , q, r, , i] of states) { const ok = gwGoalOk(goal, w, q, r); for (const [, , c] of GW_CELLS) { V[GW_MAX][c * GW_N + i] = ok ? 0 : C; B[GW_MAX][c * GW_N + i] = ok ? 0 : 1; } }
    for (let t = GW_MAX - 1; t >= 0; t--) {
      const v1 = V[t + 1], b1 = B[t + 1];
      // 침묵 뒤(총애 0)에 가호 L개를 무작위로 잃었을 때의 평균값
      for (let L = 0; L < 4; L++) for (const [w, u, q, r, n, i] of byT[t]) {
        if (!L || !n) { lost[L][0][i] = v1[i]; lost[L][1][i] = b1[i]; continue; }
        const A = lost[L - 1]; let a = 0, b = 0;
        if (w) { const j = gwIdx(w - 1, u, q, r); a += w * A[0][j]; b += w * A[1][j]; }
        if (u) { const j = gwIdx(w, u - 1, q, r); a += u * A[0][j]; b += u * A[1][j]; }
        if (q) { const j = gwIdx(w, u, 0, r); a += A[0][j]; b += A[1][j]; }
        if (r) { const j = gwIdx(w, u, q, 0); a += A[0][j]; b += A[1][j]; }
        lost[L][0][i] = a / n; lost[L][1][i] = b / n;
      }
      for (const [s, bo, c] of GW_CELLS) {
        if (s > t) continue;
        const [hs, hb] = gwAfterHumble(s, bo), ho = gwCell(hs, hb) * GW_N, p = gwRate(s, bo, inc), up = gwCell(Math.min(10, s + 1), 0) * GW_N;
        const L = GW_LOSE[s], lp = GW_LOSE_P[s], nq = s >= 5 ? 2 : 0, nr = s >= 7 ? 3 : 0, o = c * GW_N;
        for (const [w, u, q, r, , i] of byT[t]) {
          let best = hk + v1[ho + i], bb = b1[ho + i], a = 0;
          let gv, gb;
          if (s < 3) { const j = up + gwIdx(w, u + 1, q, r); gv = v1[j]; gb = b1[j]; }
          else {
            const [a1, a2] = left[s][w * GW_U + u], m = a1 + a2 + (q ? 0 : nq) + (r ? 0 : nr), jw = up + gwIdx(w + 1, u, q, r), ju = up + gwIdx(w, u + 1, q, r);
            gv = a1 * v1[jw] + a2 * v1[ju]; gb = a1 * b1[jw] + a2 * b1[ju];
            if (nq && !q) { const x = up + gwIdx(w, u, 1, r), y = up + gwIdx(w, u, 2, r); gv += kq * v1[x] + (2 - kq) * v1[y]; gb += kq * b1[x] + (2 - kq) * b1[y]; }
            if (nr && !r) { const x = up + gwIdx(w, u, q, 1), y = up + gwIdx(w, u, q, 2); gv += kr * v1[x] + (3 - kr) * v1[y]; gb += kr * b1[x] + (3 - kr) * b1[y]; }
            gv /= m; gb /= m;
          }
          const dv = dk[s] + p * gv + (1 - p) * (lp * lost[L][0][i] + (1 - lp) * lost[0][0][i]);
          if (dv < best) { best = dv; bb = p * gb + (1 - p) * (lp * lost[L][1][i] + (1 - lp) * lost[0][1][i]); a = 1; }
          if (t > 0 && C < best) { best = C; bb = 1; a = 2; }
          V[t][o + i] = best; B[t][o + i] = bb; act[t][o + i] = a;
        }
      }
    }
    fail = B[0][0]; if (fail > 1 - 1e-9) return { ok: false };
    const next = (V[0][0] - fail * C) / (1 - fail); // 시도당 비용 / 성공 확률
    if (Math.abs(next - C) < Math.max(1, C * 1e-9)) { C = next; break; }
    C = next;
  }
  const at = (t, s, bo, w, u, q, r) => {
    const i = gwIdx(w, u, q, r); if (t >= GW_MAX) return { act: gwGoalOk(goal, w, q, r) ? 3 : 2, h: Infinity, d: Infinity, reset: C };
    const c = gwCell(s, bo) * GW_N, v1 = V[t + 1], [hs, hb] = gwAfterHumble(s, bo), p = gwRate(s, bo, inc), up = gwCell(Math.min(10, s + 1), 0) * GW_N;
    const loss = (w, u, q, r, L) => { const n = w + u + (q > 0) + (r > 0); if (!L || !n) return v1[gwIdx(w, u, q, r)]; return ((w ? w * loss(w - 1, u, q, r, L - 1) : 0) + (u ? u * loss(w, u - 1, q, r, L - 1) : 0) + (q ? loss(w, u, 0, r, L - 1) : 0) + (r ? loss(w, u, q, 0, L - 1) : 0)) / n; };
    let g = v1[up + gwIdx(w, u + 1, q, r)];
    if (s >= 3) {
      const nq = s >= 5 && !q ? 2 : 0, nr = s >= 7 && !r ? 3 : 0, [a1, a2] = left[s][Math.min(w, GW_W - 1) * GW_U + Math.min(u, GW_U - 1)];
      g = a1 * v1[up + gwIdx(w + 1, u, q, r)] + a2 * g;
      if (nq) g += kq * v1[up + gwIdx(w, u, 1, r)] + (2 - kq) * v1[up + gwIdx(w, u, 2, r)];
      if (nr) g += kr * v1[up + gwIdx(w, u, q, 1)] + (3 - kr) * v1[up + gwIdx(w, u, q, 2)];
      g /= a1 + a2 + nq + nr;
    }
    const lp = GW_LOSE_P[s];
    return { act: act[t][c + i], h: hk + v1[gwCell(hs, hb) * GW_N + i], d: dk[s] + p * g + (1 - p) * (lp * loss(w, u, q, r, GW_LOSE[s]) + (1 - lp) * v1[i]), reset: C };
  };
  return { ok: true, C, chance: 1 - fail, tries, act, at };
}

/* ---- 실제 규칙 그대로 굴리기 ---- */
function gwRng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// 기물 한 개. pick(t, 총애, 쌓인 확률, w, u, q, r) → 0 겸손 / 1 간절 / 2 초기화
function gwRunPiece(name, want, inc, pick, rnd, out, seen) {
  const { P, kw: KW } = gwSetup(name, want), W = P.opt.map(o => want.includes(o[0]) ? 1 : 0), Q = P.pow.map(n => want.includes(n) ? 1 : 2), R = P.god.map(n => want.includes(n) ? 1 : 2);
  let s = 0, bo = 0, w = 0, u = 0, q = 0, r = 0, low = 0; const held = [];
  out.k = 0; out.m = 0; out.i = 0; out.base = P.base[0][1]; out.t = 0; out.full = false;
  for (let t = 0; t < GW_MAX; t++) {
    const a = pick(t, s, bo, w, u, q, r); if (a === 2) return finish();
    if (a === 0) { out.k += GW_H_KINA * P.rate; out.m += 1; out.base += P.hum(s);[s, bo] = gwAfterHumble(s, bo); }
    else {
      out.k += GW_KINA[s] * P.rate; out.m += GW_MARK[s]; if (inc) out.i++;
      if (rnd() < gwRate(s, bo, inc)) {
        out.base += P.des(s);
        const n = s < 3 ? 6 : 10, nq = s >= 5 && !q ? 2 : 0, nr = s >= 7 && !r ? 3 : 0; let used = 0;
        for (const h of held) if (h[0] === s && h[1] < 10) used++;
        if (seen && s >= 3) { const c = seen[s][Math.min(w, GW_W - 1) * GW_U + Math.min(u, GW_U - 1)]; let g = 0; for (const h of held) if (h[0] === s && h[1] < 10 && W[h[1]]) g++; c[0] += KW - g; c[1] += 10 - KW - used + g; c[2]++; }
        let x = Math.floor(rnd() * (n - used + nq + nr));
        if (n - used + nq + nr > 0) {
          if (x < n - used) { let id = -1; do { id++; if (!held.some(h => h[0] === s && h[1] === id)) x--; } while (x >= 0); held.push([s, id]); if (s < 3) { u++; low++; } else W[id] ? w++ : u++; }
          else if (x < n - used + nq) { const j = x - (n - used); held.push([s, 10 + j]); q = Q[j]; }
          else { const j = x - (n - used + nq); held.push([s, 12 + j]); r = R[j]; }
        }
        s = Math.min(10, s + 1);
      } else {
        if (GW_LOSE[s] && rnd() < GW_LOSE_P[s]) for (let l = GW_LOSE[s]; l > 0 && held.length; l--) {
          const [[hs, id]] = held.splice(Math.floor(rnd() * held.length), 1);
          if (id >= 12) r = 0; else if (id >= 10) q = 0; else if (hs < 3) { u--; low--; } else W[id] ? w-- : u--;
        }
        s = 0;
      }
      bo = 0;
    }
    out.t++;
  }
  out.full = true; return finish();
  function finish() { out.w = w; out.u = u; out.q = q; out.r = r; out.good = w + (q === 1) + (r === 1); out.held = held.length - low; out.list = held; return out; }
}
// 고정 순서: 겸손 3번 뒤 간절을 최대 d번 이어서 누르고 다시 겸손
const gwPattern = d => (t, s) => s < 3 || s - 3 >= d ? 0 : 1;
function gwPatternStats(name, want, goal, inc, d, runs) {
  const rnd = gwRng(20261224 + d), o = {}, sum = { k: 0, m: 0, i: 0, base: 0, held: 0, good: 0, pow: 0, ok: 0 }, pick = gwPattern(d);
  for (let n = 0; n < runs; n++) { gwRunPiece(name, want, inc, pick, rnd, o); sum.k += o.k; sum.m += o.m; sum.i += o.i; sum.base += o.base; sum.held += o.held; sum.good += o.good; sum.pow += o.q > 0; sum.ok += gwGoalOk(goal, o.w, o.q, o.r); }
  for (const k in sum) sum[k] /= runs; return sum;
}
// 가장 싼 방법으로 목표 기물이 나올 때까지 (기물을 계속 새로 시작하며 굴린다)
function gwPlanStats(name, want, goal, inc, sol, maxPieces, seed) {
  const rnd = gwRng(seed || 20261225), o = {}, pick = gwPick(sol);
  const totals = []; let cur = 0, k = 0, m = 0, inc2 = 0, base = 0, good = 0, held = 0, pow = 0, n = 0, reset = 0;
  for (; n < maxPieces && totals.length < 6000; n++) {
    gwRunPiece(name, want, inc, pick, rnd, o); cur += o.k; k += o.k; m += o.m; inc2 += o.i; if (!o.full) reset++;
    if (o.full && gwGoalOk(goal, o.w, o.q, o.r)) { totals.push(cur); cur = 0; base += o.base; good += o.good; held += o.held; pow += o.q > 0; }
  }
  const z = totals.length; totals.sort((a, b) => a - b);
  return { n, z, chance: z / n, mean: k / z, marks: m / z, inc: inc2 / z, pieces: n / z, reset: reset / z, base: base / z, good: good / z, held: held / z, pow: pow / z, each: k / n, totals };
}
function gwQuant(st, p) { return st.z >= 200 ? st.totals[Math.min(st.z - 1, Math.ceil(st.z * p) - 1)] : st.each * Math.max(1, Math.ceil(Math.log(1 - p) / Math.log(1 - Math.min(.999999, st.chance)))); }
function gwWithin(st, budget) {
  if (st.z < 200) return 1 - Math.pow(1 - st.chance, budget / st.each);
  let a = 0, b = st.z; while (a < b) { const c = a + b >> 1; st.totals[c] <= budget ? a = c + 1 : b = c; } return a / st.z;
}

/* ---- 화면 ---- */
const GW_KEY = 'buson2-giwon', GWS = { piece: '양피지', want: {}, need: {}, must: {}, inc: true, cur: null, sum: null, sol: null, plan: null, token: 0, my: { t: 0, s: 0, b: 0, w: 0, u: 0, q: 0, r: 0 } };
const gwEsc = t => String(t ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const gwEl = id => document.getElementById(id);
function gwKina(n) {
  if (!isFinite(n)) return '-'; if (!n) return '0'; const man = Math.round(n / 10000); if (man < 10000) return man.toLocaleString('ko-KR') + '만';
  const e = Math.floor(man / 10000), rest = man - e * 10000; return n >= 1e10 ? Math.round(n / 1e8).toLocaleString('ko-KR') + '억' : e.toLocaleString('ko-KR') + '억' + (rest ? ' ' + rest.toLocaleString('ko-KR') + '만' : '');
}
const gwNum = (n, d) => n.toLocaleString('ko-KR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
const gwPct = p => (p >= .9995 ? '100' : p < .001 && p > 0 ? '0.1 미만' : (p * 100).toFixed(p < .1 ? 1 : 0)) + '%';
const gwVal = o => o.u === 'Lv' ? 'Lv +1' : '+' + o.v + o.u;
const gwWant = () => GWS.want[GWS.piece];
function gwGoal() { const m = GWS.must[GWS.piece]; return { need: GWS.need[GWS.piece], mustQ: m === 'pow', mustR: m === 'god' }; }
function gwFresh() { return { t: 0, s: 0, b: 0, held: [], base: GW_PIECES[GWS.piece].base.map(b => b[1]), k: 0, m: 0, i: 0, log: [], last: null }; }
function gwFlags(held) {
  const W = gwWant(), f = { w: 0, u: 0, q: 0, r: 0 };
  held.forEach(h => { const hit = !h.low && W.includes(h.n); h.k === 1 ? f.q = hit ? 1 : 2 : h.k === 2 ? f.r = hit ? 1 : 2 : hit ? f.w++ : f.u++; }); return f;
}
function gwSave() { try { localStorage.setItem(GW_KEY, JSON.stringify({ piece: GWS.piece, want: GWS.want, need: GWS.need, must: GWS.must, inc: GWS.inc })); } catch (e) { } }

function giwonInit() {
  const root = gwEl('gw_main'); if (!root) return;
  if (!root.dataset.ready) {
    Object.keys(GW_PIECES).forEach(n => { GWS.want[n] = GW_PIECES[n].want.slice(); GWS.need[n] = GW_PIECES[n].need; GWS.must[n] = ''; });
    try {
      const d = JSON.parse(localStorage.getItem(GW_KEY) || '{}'); if (GW_PIECES[d.piece]) GWS.piece = d.piece; if (typeof d.inc === 'boolean') GWS.inc = d.inc;
      Object.keys(GW_PIECES).forEach(n => {
        const P = GW_PIECES[n], names = P.opt.map(o => o[0]).concat(P.pow, P.god);
        if (Array.isArray(d.want?.[n])) GWS.want[n] = d.want[n].filter(x => names.includes(x));
        if (d.need?.[n] >= 1 && d.need[n] <= 8) GWS.need[n] = Math.floor(d.need[n]); if (['', 'pow', 'god'].includes(d.must?.[n])) GWS.must[n] = d.must[n];
      });
    } catch (e) { }
    root.innerHTML = GW_HTML; root.dataset.ready = '1'; GWS.cur = gwFresh(); GWS.sum = { k: 0, m: 0, i: 0, done: 0, reset: 0 };
  }
  gwRender();
}
const GW_HTML = `
<div class="so-box">
  <h3>1. 기물과 원하는 가호</h3>
  <div class="gw-pieces" id="gw_pieces"></div>
  <div id="gw_chips"></div>
  <div class="gw-goal">
    <label>목표 <select id="gw_need" onchange="gwSet('need',Number(this.value))"></select></label>
    <label>꼭 있어야 하는 것 <select id="gw_must" onchange="gwSet('must',this.value)"></select></label>
    <label class="so-check"><input type="checkbox" id="gw_inc" onchange="gwSet('inc',this.checked)"> 간절한 기원마다 기원의 향 쓰기 (+${GW_INC}%p)</label>
  </div>
  <div class="so-sub">초록색이 원하는 가호입니다. 눌러서 바꾸세요. 처음 골라 둔 것은 PVE 딜 기준 예시입니다. 총애 0~2에서 나오는 작은 가호(추가 공격력 3 등)는 세지 않고, 총애 6 이상에서 나와 수치가 2배인 가호도 1개로 셉니다.</div>
</div>
<div class="so-box">
  <h3>2. 직접 눌러보기</h3>
  <div id="gw_sim"></div>
</div>
<div class="so-box">
  <h3>3. 목표 기물 하나까지 드는 비용</h3>
  <div id="gw_plan"></div>
  <div class="gw-money"><div><label>쓸 수 있는 키나 (선택)</label><input id="gw_budget" type="text" class="num-comma" inputmode="numeric" placeholder="예: 200,000,000" oninput="gwBudget()"></div><div class="gw-budget" id="gw_budget_out"></div></div>
</div>
<div class="so-box">
  <h3>4. 게임에서 누르던 기물 이어서 물어보기</h3>
  <div class="en-fields gw-my" id="gw_my"></div>
  <div id="gw_my_out"></div>
</div>
<div class="note" style="margin-top:14px;">
  기준: NC 아이온2 확률정보 &gt; <a href="https://probability.plaync.com/aion2/view?probCategoryId=6af3c60adb19cde47609a93a" target="_blank" rel="noopener" style="color:#91a7ff">주신의 기원</a>(2026-12-23 갱신본). 응답 확률, 비용, 가호 종류와 수치, 잃는 개수는 공식 표 그대로입니다.
  <br><b>확률표에 없는 값</b>: 겸손한 기원 1회당 +15%p(최대 +45%p), 기원의 향 +10%p, 총애 4에서 침묵할 때 75% 확률로 가호를 잃는 것은 <a href="https://aion2.plaync.com/ko-kr/guidebook/view?title=%EC%95%84%EB%A5%B4%EC%B9%B4%EB%82%98" target="_blank" rel="noopener" style="color:#91a7ff">공식 가이드북</a>의 게임 화면으로 확인했습니다. 다른 단계의 유실 확률(총애 1~3은 50%, 5는 90%, 6은 100%)은 공략 글을 따랐고, 총애 7 이상은 자료가 없어 100%로 계산했습니다. 게임에는 "최대 2개", "최대 3개"로 나오는데 여기서는 늘 그 수만큼 잃는 것으로 봅니다.
  <br><b>초기화</b>: 이미 쓴 키나와 성흔은 돌아오지 않고, 초기화 자체에는 비용이 없는 것으로 계산했습니다. 추천 옆의 평균 키나는 계산값이라 3번에서 직접 굴린 결과와 몇 % 차이 날 수 있습니다. 규칙 설명과 예시 표는 <a href="/giwon/" style="color:#91a7ff">주신의 기원 가이드</a>에 있습니다.
</div>`;

function gwRender() {
  const P = GW_PIECES[GWS.piece], W = gwWant();
  gwEl('gw_pieces').innerHTML = Object.keys(GW_PIECES).map(n => `<button type="button" class="${n === GWS.piece ? 'on' : ''}" onclick="gwPiece('${n}')"><b>${n}</b><small>${GW_PIECES[n].rate < 1 ? '치명타 · 키나 절반' : GW_PIECES[n].base[0][0]}</small></button>`).join('');
  const chip = (n, sub) => `<button type="button" class="so-chip ${W.includes(n) ? 'on' : ''}" aria-pressed="${W.includes(n)}" data-n="${gwEsc(n)}" onclick="gwToggle(this.dataset.n)">${gwEsc(n)}<small>${sub}</small></button>`;
  const part = (t, h) => `<div class="so-group"><b>${t}</b><div>${h}</div></div>`;
  gwEl('gw_chips').innerHTML = part('가호 효과 (총애 3부터, 6부터는 수치 2배)', P.opt.map(([n, v, u]) => chip(n, '+' + v + (u || ''))).join('')) + part('기물의 권능 (총애 5부터, 기물마다 하나)', P.pow.map(n => chip(n, 'Lv +1')).join('')) + part('주신의 가호 (총애 7부터, 기물마다 하나)', P.god.map(n => chip(n, 'Lv +1')).join(''));
  gwEl('gw_need').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8].map(v => `<option value="${v}" ${v === GWS.need[GWS.piece] ? 'selected' : ''}>원하는 가호 ${v}개 이상</option>`).join('');
  gwEl('gw_must').innerHTML = [['', '없음'], ['pow', '고른 권능'], ['god', '고른 주신의 가호']].map(([v, t]) => `<option value="${v}" ${v === GWS.must[GWS.piece] ? 'selected' : ''}>${t}</option>`).join('');
  gwEl('gw_inc').checked = GWS.inc;
  gwMyForm(); gwSim(); gwCalc();
}
function gwPiece(n) { if (n === GWS.piece) return; GWS.piece = n; GWS.cur = gwFresh(); GWS.sum = { k: 0, m: 0, i: 0, done: 0, reset: 0 }; gwSave(); gwRender(); }
function gwToggle(n) { const W = gwWant(), i = W.indexOf(n); i < 0 ? W.push(n) : W.splice(i, 1); gwSave(); gwRender(); }
function gwSet(key, v) { if (key === 'inc') GWS.inc = v; else GWS[key][GWS.piece] = v; gwSave(); gwRender(); }

const GW_ACT = ['겸손한 기원', '간절한 기원', '초기화하고 새로 시작', '완성'];
function gwAdvice(t, s, b, f) {
  if (!GWS.sol) return '<div class="so-sub">추천 계산 중...</div>';
  if (!GWS.sol.ok) return '';
  const x = GWS.sol.at(t, s, b, f.w, f.u, f.q, f.r), met = gwGoalOk(gwGoal(), f.w, f.q, f.r);
  if (x.act === 3) return '<div class="so-done">✅ 목표를 채운 기물을 완성했습니다.</div>';
  const why = met ? (x.act === 0 ? '이미 목표를 채웠으니 남은 횟수는 가호를 잃지 않는 겸손한 기원으로 마무리하는 게 안전합니다.' : '')
    : x.act === 2 ? (t >= GW_MAX ? '20번을 다 썼지만 목표에 못 미쳤습니다.' : '남은 횟수로 목표를 채우기보다 새로 시작하는 편이 평균 비용이 적습니다.')
      : x.act === 1 ? `응답 확률 ${gwPct(gwRate(s, b, GWS.inc))}` : s < 3 ? '간절한 기원의 확률을 먼저 올리세요.' : '총애를 여기서 끊고 확률을 다시 쌓는 게 낫습니다.';
  const row = (i, v) => `<span class="${x.act === i ? 'on' : ''}">${['겸손', '간절', '초기화'][i]} <b>${gwKina(v)}</b></span>`;
  return `<div class="so-tip">👉 추천: <b>${GW_ACT[x.act]}</b> <span>${why}</span>${t < GW_MAX ? `<div class="gw-opts"><small>다음에 누를 것별, 목표 기물 완성까지 앞으로 드는 평균 키나</small>${row(0, x.h)}${row(1, x.d)}${t ? row(2, x.reset) : ''}</div>` : ''}</div>`;
}

/* 직접 눌러보기 */
function gwSim() {
  const P = GW_PIECES[GWS.piece], c = GWS.cur, S = GWS.sum, end = c.t >= GW_MAX, W = gwWant(), f = gwFlags(c.held), p = gwRate(c.s, c.b, GWS.inc), lose = GW_LOSE[c.s];
  const held = c.held.map((h, i) => ({ h, i })).sort((a, b) => b.h.k - a.h.k || a.i - b.i).map(({ h }) => `<span class="so-chip ${!h.low && W.includes(h.n) ? 'on' : ''} ${h === c.last ? 'gw-new' : ''}">${gwEsc(h.n)}<small>${gwVal(h)} · 총애 ${h.s}</small></span>`).join('');
  gwEl('gw_sim').innerHTML = `
    <div class="gw-state">
      <div><span>기원</span><b>${c.t} / ${GW_MAX}</b></div>
      <div><span>총애</span><b>${c.s}</b><i class="gw-pips">${Array.from({ length: 10 }, (_, i) => `<u class="${i < c.s ? 'on' : ''}"></u>`).join('')}</i></div>
      <div><span>쌓인 확률</span><b>+${c.b * GW_BOOST}%p</b></div>
      ${P.base.map((b, i) => `<div><span>${b[0]}</span><b>+${gwNum(c.base[i])}</b></div>`).join('')}
    </div>
    <div class="gw-held">${held || '<span class="so-sub">아직 붙은 가호가 없습니다.</span>'}</div>
    <div class="gw-btns">
      <button type="button" onclick="gwPress(0)" ${end ? 'disabled' : ''}><b>겸손한 기원</b><span>100% · ${P.base.map(b => b[0]).join('/')} +${P.hum(c.s)}</span><small>${gwKina(GW_H_KINA * P.rate)} 키나 · 성흔 1${c.s >= 3 ? ' · 총애 1로 초기화' : ''}</small></button>
      <button type="button" class="risk" onclick="gwPress(1)" ${end ? 'disabled' : ''}><b>간절한 기원</b><span>${gwPct(p)} · ${P.base.map(b => b[0]).join('/')} +${P.des(c.s)}, 가호 1개</span><small>${gwKina(GW_KINA[c.s] * P.rate)} 키나 · 성흔 ${GW_MARK[c.s]}${GWS.inc ? ' · 향 1' : ''} · ${lose ? `침묵하면 ${Math.round(GW_LOSE_P[c.s] * 100)}% 확률로 가호 ${lose}개 잃음` : '침묵해도 가호를 잃지 않음'}</small></button>
    </div>
    <div id="gw_adv">${gwAdvice(c.t, c.s, c.b, f)}</div>
    <div class="rc-actions" style="margin:10px 0 0">
      <button type="button" class="btn primary" onclick="gwAuto()">${end ? '새 기물로 ' : ''}추천대로 끝까지</button>
      <button type="button" class="btn secondary" onclick="gwReset()">${end ? '새 기물 시작' : '초기화'}</button>
      <button type="button" class="btn secondary" onclick="gwClear()">기록 지우기</button>
    </div>
    <div class="so-sub">이번 기물: ${gwKina(c.k)} 키나 · 성흔 ${c.m} · 향 ${c.i}<br>누적: ${gwKina(S.k + c.k)} 키나 · 성흔 ${gwNum(S.m + c.m)} · 향 ${gwNum(S.i + c.i)} · 완성 ${S.done + (end ? 1 : 0)}개 · 중간 초기화 ${S.reset}번</div>
    ${c.log.length ? `<ol class="gw-log">${c.log.slice().reverse().map(x => `<li class="${x.c}">${x.t}</li>`).join('')}</ol>` : ''}`;
}
function gwStep(a) {
  const P = GW_PIECES[GWS.piece], c = GWS.cur, s = c.s; c.last = null; c.t++;
  const say = (t, cls) => c.log.push({ t: `<b>${c.t}번째</b> ${t}`, c: cls });
  if (!a) {
    c.k += GW_H_KINA * P.rate; c.m += 1; c.base = c.base.map(v => v + P.hum(s));[c.s, c.b] = gwAfterHumble(s, c.b);
    say(`겸손 · +${P.hum(s)}${s >= 3 ? ` · 총애 ${s} → 1` : ''}`, ''); return;
  }
  const p = gwRate(s, c.b, GWS.inc); c.k += GW_KINA[s] * P.rate; c.m += GW_MARK[s]; if (GWS.inc) c.i++; c.b = 0;
  if (Math.random() < p) {
    c.base = c.base.map(v => v + P.des(s)); const free = gwFree(P, s, c.held), g = free[Math.floor(Math.random() * free.length)];
    if (g) { c.held.push(g); c.last = g; } c.s = Math.min(10, s + 1);
    say(`간절 응답 (${gwPct(p)}) · +${P.des(s)}${g ? ` · ${gwEsc(g.n)} ${gwVal(g)}` : ''}`, 'ok'); return;
  }
  const gone = []; if (GW_LOSE[s] && Math.random() < GW_LOSE_P[s]) for (let l = GW_LOSE[s]; l > 0 && c.held.length; l--) gone.push(c.held.splice(Math.floor(Math.random() * c.held.length), 1)[0]);
  c.s = 0; say(`간절 침묵 (${gwPct(p)}) · ${gone.length ? '잃음: ' + gone.map(g => gwEsc(g.n)).join(', ') : '잃은 가호 없음'}`, 'bad');
}
function gwPress(a) { if (GWS.cur.t < GW_MAX) { gwStep(a); gwSim(); } }
function gwReset() { const c = GWS.cur, S = GWS.sum; S.k += c.k; S.m += c.m; S.i += c.i; if (c.t >= GW_MAX) S.done++; else if (c.t) S.reset++; GWS.cur = gwFresh(); gwSim(); }
function gwClear() { GWS.cur = gwFresh(); GWS.sum = { k: 0, m: 0, i: 0, done: 0, reset: 0 }; gwSim(); }
function gwAuto() {
  if (!GWS.sol?.ok) return; if (GWS.cur.t >= GW_MAX) gwReset();
  // 추천이 초기화면 새 기물로 이어서, 목표를 채운 기물이 나오면 멈춘다
  for (let g = 0; g < 20000; g++) {
    const c = GWS.cur, f = gwFlags(c.held); if (c.t >= GW_MAX && gwGoalOk(gwGoal(), f.w, f.q, f.r)) break;
    const a = c.t >= GW_MAX ? 2 : GWS.sol.at(c.t, c.s, c.b, f.w, f.u, f.q, f.r).act;
    if (a === 2) { const S = GWS.sum; S.k += c.k; S.m += c.m; S.i += c.i; c.t >= GW_MAX ? S.done++ : S.reset++; GWS.cur = gwFresh(); } else gwStep(a);
  }
  gwSim();
}

/* 목표까지 비용 */
function gwCalc() {
  const token = ++GWS.token, box = gwEl('gw_plan'), want = gwWant(), goal = gwGoal(), st = gwSetup(GWS.piece, want); GWS.sol = null; GWS.plan = null; gwBudget();
  const bad = !want.length ? '원하는 가호를 하나 이상 고르세요.' : goal.mustQ && !st.kq ? '꼭 있어야 하는 것이 "고른 권능"입니다. 위에서 권능을 하나 이상 고르세요.' : goal.mustR && !st.kr ? '꼭 있어야 하는 것이 "고른 주신의 가호"입니다. 위에서 주신의 가호를 하나 이상 고르세요.' : '';
  if (bad) { GWS.sol = { ok: false }; box.innerHTML = `<div class="cc-empty">${bad}</div>`; gwSim(); gwMyShow(); return; }
  box.innerHTML = '<div class="cc-empty">계산 중...</div>';
  setTimeout(() => {
    if (token !== GWS.token) return;
    GWS.sol = gwBest(GWS.piece, want, goal, GWS.inc); gwSim(); gwMyShow();
    if (!GWS.sol.ok) { box.innerHTML = '<div class="cc-empty">이 목표는 20번 안에 맞출 수 없습니다. 목표 개수를 낮춰주세요.</div>'; return; }
    setTimeout(() => { if (token !== GWS.token) return; GWS.plan = gwPlanStats(GWS.piece, want, goal, GWS.inc, GWS.sol, 60000); gwShow(); }, 10);
  }, 10);
}
function gwShow() {
  const r = GWS.plan, P = GW_PIECES[GWS.piece], want = gwWant(), goal = gwGoal(), box = gwEl('gw_plan');
  if (r.z < 30) { box.innerHTML = `<div class="so-tip">6만 번 새로 시작해도 ${r.z}번밖에 성공하지 못할 만큼 드문 목표입니다. 계산으로는 평균 <b>${gwKina(GWS.sol.C)} 키나</b>쯤 듭니다. 목표 개수를 낮추는 걸 권합니다.</div>`; gwBudget(); return; }
  const rows = [[0, '겸손만 20번'], [1, '겸손 3 + 간절 1'], [2, '겸손 3 + 간절 2'], [3, '겸손 3 + 간절 3'], [8, '겸손 3 + 침묵할 때까지']].map(([d, t]) => [t, gwPatternStats(GWS.piece, want, goal, GWS.inc, d, 20000)]);
  const cols = ['목표 1개까지', '목표 달성', '기물당 키나', P.base[0][0], '남는 가호', '원하는 가호', '권능 확률'];
  const tr = (t, x, cost, ok, cls) => `<tr class="${cls || ''}"><td>${t}</td>${[cost, ok, gwKina(x.k), '+' + gwNum(x.base), x.held.toFixed(1) + '개', x.good.toFixed(1) + '개', gwPct(x.pow)].map((v, i) => `<td data-label="${cols[i]}">${v}</td>`).join('')}</tr>`;
  box.innerHTML = `<div class="rc-stats">
      <div class="rc-stat"><span>평균 비용</span><b>${gwKina(r.mean)} 키나</b><small>성흔 ${gwNum(r.marks)}개${GWS.inc ? ` · 향 ${gwNum(r.inc)}개` : ''}</small></div>
      <div class="rc-stat"><span>절반은 이 안에 성공</span><b>${gwKina(gwQuant(r, .5))} 키나</b></div>
      <div class="rc-stat"><span>운이 나쁠 때 (10명 중 1명)</span><b>${gwKina(gwQuant(r, .9))} 이상</b></div>
      <div class="rc-stat"><span>새로 시작하는 횟수</span><b>평균 ${r.pieces < 10 ? r.pieces.toFixed(1) : gwNum(r.pieces)}번째에 완성</b><small>완성품 ${P.base[0][0]} 평균 +${gwNum(r.base)}</small></div>
    </div>
    <div class="so-sub" style="margin:0 0 10px">매번 평균 비용이 가장 적은 선택(겸손·간절·초기화)을 따라 목표 기물이 나올 때까지 굴린 결과입니다. 2번의 "추천"이 그 선택입니다.</div>
    <div class="an-calc-wrap"><table class="an-calc-table gw-table"><thead><tr><th>누르는 방법</th>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>
      ${rows.map(([t, x]) => tr(t, x, x.ok ? gwKina(x.k / x.ok) : '-', gwPct(x.ok))).join('')}
      ${tr('추천대로 (중간 초기화)', { k: r.each, base: r.base, held: r.held, good: r.good, pow: r.pow }, gwKina(r.mean), gwPct(r.chance), 'an-calc-met')}
    </tbody></table></div>
    <div class="so-sub">위 다섯 줄은 중간에 초기화하지 않고 20번을 다 눌렀을 때이고, 가호 개수는 총애 3 이상에서 나온 것만 셉니다. "추천대로" 줄의 ${P.base[0][0]}·가호·권능은 목표를 채운 완성품의 평균입니다.</div>`;
  gwBudget();
}
function gwBudget() {
  const out = gwEl('gw_budget_out'), v = Number(String(gwEl('gw_budget').value).replace(/[^0-9]/g, '')) || 0; if (!out) return;
  out.innerHTML = !v ? '<span>키나를 넣으면 그 안에 목표 기물이 나올 확률을 보여줍니다.</span>' : GWS.plan && GWS.plan.z ? `<span>${gwKina(v)} 키나 안에 목표 기물이 나올 확률</span><b>${gwPct(gwWithin(GWS.plan, v))}</b>` : '<span>계산 중...</span>';
}

/* 게임에서 누르던 기물 */
function gwMyForm() {
  const m = GWS.my, sel = (k, label, list) => `<div><label>${label}</label><select onchange="gwMy('${k}',Number(this.value))">${list.map(([v, t]) => `<option value="${v}" ${v === m[k] ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`;
  const seq = (a, b, f) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, f(a + i)]);
  m.s = Math.min(m.s, m.t, 10); const maxB = m.s <= 3 ? m.s : 0; m.b = Math.min(m.b, maxB);
  gwEl('gw_my').innerHTML = sel('t', '지금까지 누른 횟수', seq(0, 19, v => v + '번')) + sel('s', '지금 총애', seq(0, Math.min(10, m.t), v => '총애 ' + v)) + sel('b', '겸손으로 쌓인 확률', seq(0, maxB, v => `+${v * GW_BOOST}%p`))
    + sel('w', '원하는 가호 (권능 제외)', seq(0, 10, v => v + '개')) + sel('u', '그 밖의 가호', seq(0, 10, v => v + '개')) + sel('q', '권능', [[0, '없음'], [1, '원하는 권능'], [2, '다른 권능']]) + sel('r', '주신의 가호', [[0, '없음'], [1, '원하는 가호'], [2, '다른 가호']]);
  gwMyShow();
}
function gwMy(k, v) { GWS.my[k] = v; if (k === 's') GWS.my.b = v <= 3 ? Math.min(3, v) : 0; gwMyForm(); }
function gwMyShow() {
  const m = GWS.my, out = gwEl('gw_my_out'); if (!out) return;
  if (!m.t) { out.innerHTML = '<div class="so-sub">누른 횟수부터 고르면 다음에 무엇을 누를지 알려줍니다. 위 1번에서 고른 기물과 목표를 기준으로 합니다.</div>'; return; }
  if (m.w + m.u + (m.q > 0) + (m.r > 0) > m.t) { out.innerHTML = '<div class="so-sub">가호 개수가 누른 횟수보다 많습니다. 값을 다시 확인해 주세요.</div>'; return; }
  out.innerHTML = gwAdvice(m.t, m.s, m.b, m);
}

if (location.hash === '#giwon' && typeof enSetMode === 'function') enSetMode('giwon');
