/* ===== 날개 강화 계산기 =====
   자료: NC 확률정보 '날개 강화 확률' · '날개 강화 단계별 보유 효과' (2026-12-23 갱신본)
   보유 효과는 장착하지 않아도 적용되고, 42종 모두 강화 효과가 +1마다 같은 폭으로 오른다 (840줄·1,020줄 전부 확인)
   실패하면 재료만 잃고 단계는 유지되는 것으로 계산한다 (공식 표에 실패 벌칙이 없음) */
const WG_GRADES = ['유일', '전승', '희귀'];
// [이름, 등급, +10까지 오르는 능력치, +10 수치, 처음부터 있는 보유 효과] — 비행력은 뺐다
const WG_LIST = [
  ['투사의 날개',0,'무기 피해 증폭%',2,{'충격계 적중%':2.5,'피해 내성%':1}],
  ['악몽의 날개',0,'강타%',2,{'보스 공격력':30,'보스 방어력':250}],
  ['허상의 메아리 날개',0,'최대 공격력',40,{'강타%':0.5,'완벽%':1}],
  ['일깨운 긍지의 날개',0,'후방 피해 증폭%',2,{'생명력':50,'추가 공격력':10}],
  ['숲 정령의 날개',0,'PVE 피해 증폭%',3,{'보스 공격력':30,'피해 내성%':1}],
  ['공허의 탈리스라 날개',0,'추가 공격력',30,{'추가 방어력':100,'추가 회피':20}],
  ['검은 파편의 날개',0,'관통',300,{'막기':10,'추가 회피':20}],
  ['구원받은 타락의 날개',0,'전방 피해 증폭%',2,{'PVE 방어력':150,'전방 방어력':150}],
  ['황혼을 두른 날개',0,'PVP 공격력',40,{'PVP 방어력':150,'생명력':50}],
  ['데바의 최상급 날개',0,'추가 공격력',30,{'관통':100,'추가 명중':20}],
  ['드라마타 둥지의 날개',0,'피해 증폭%',2,{'추가 공격력':10,'추가 명중':20}],
  ['크로메데의 날개',0,'치명타',50,{'생명력':50,'생명력 자연 회복':50}],
  ['어둠의 장막 날개',0,'PVE 공격력',40,{'보스 방어력':300,'피해 증폭%':1}],
  ['무아의 날개',0,'추가 명중',50,{'막기':10,'추가 방어력':100}],
  ['아크 데바의 태동하는 날개',0,'PVE 공격력',40,{'생명력':500,'추가 명중':20}],
  ['아크 데바의 깨어난 날개',0,'PVE 피해 내성%',2,{'생명력':500,'추가 방어력':100}],
  ['카이시넬의 날개',0,'피해 내성%',2,{'추가 방어력':100,'추가 회피':20}],
  ['속박의 날개',0,'보스 피해 내성%',2,{'보스 공격력':30,'보스 방어력':250}],
  ['뒤틀린 공허의 날개',0,'무기 피해 증폭%',2,{'생명력':50,'생명력 자연 회복':50}],
  ['별의 축복 날개',0,'치명타',50,{'생명력':50,'추가 방어력':100}],
  ['잠식된 금빛 날개',0,'전방 피해 증폭%',2,{'생명력 자연 회복':50,'전방 공격력':15}],
  ['찬란한 사랑의 날개',0,'PVE 공격력',40,{'정신력':100,'추가 방어력':100}],
  ['푸른 파도의 날개',0,'PVE 피해 증폭%',3,{'치명타 저항':20,'후방 치명타 저항':40}],
  ['봄 꽃 나비의 날개',0,'추가 명중',50,{'막기':10,'추가 공격력':10}],
  ['봄빛 잎사귀 날개',0,'전방 치명타',50,{'막기':10,'추가 방어력':100}],
  ['바람잎의 하늘빛 날개',0,'후방 치명타',50,{'생명력':50,'추가 방어력':100}],
  ['화려한 황금 문양 날개',0,'치명타',50,{'정신력 자연 회복':50,'추가 방어력':100}],
  ['고대 아울라우의 날개',0,'PVE 공격력',40,{'추가 명중':20,'후방 공격력':10}],
  ['푸른 전광의 날개',0,'무기 피해 증폭%',2,{'막기':10,'피해 증폭%':1}],
  ['타락한 황금깃의 날개',0,'후방 피해 증폭%',2,{'생명력':50,'추가 방어력':100}],
  ['푸른 나비의 날개',0,'치명타',50,{'추가 명중':20,'추가 회피':20}],
  ['용사의 날개',1,'상태이상 저항%',2,{'충격계 저항%':2.5}],
  ['데바의 상급 날개',1,'치명타 저항',50,{'추가 방어력':100}],
  ['정복자의 날개',1,'추가 회피',50,{'보스 공격력':10}],
  ['정령의 날개',1,'PVE 방어력',400,{'추가 방어력':100}],
  ['봉인의 날개',1,'막기',50,{'생명력':50}],
  ['영광의 날개',1,'받는 치유량%',3,{'정신력 소모량 감소%':1}],
  ['오드의 날개',1,'재생%',2,{'추가 방어력':100}],
  ['아울라우의 날개',2,'생명력 자연 회복',50,{'생명력':50}],
  ['데바의 중급 날개',2,'생명력',500,{'추가 공격력':10}],
  ['보라꽃나비 날개',2,'생명력 자연 회복',50,{'생명력':50}],
  ['요정의 꿈 날개',2,'생명력',500,{'추가 공격력':10}],
];
// 강화 한 단계: [기본 성공률, 키나, 조율석(유일), 강화석, 성공률 +10%p마다 키나, 조율석, 강화석]
const WG_COST = [
  [[100, 240000, 2, 800], [100, 480000, 4, 1600], [100, 720000, 6, 2400], [90, 840000, 7, 3200, 120000, 1, 800], [80, 960000, 8, 4000, 160000, 1, 800], [50, 1200000, 10, 4800, 240000, 2, 1600], [50, 1250000, 10, 4800, 260000, 2, 1600], [50, 1300000, 10, 4800, 300000, 2, 1600], [40, 1400000, 12, 6000, 400000, 3, 3000], [30, 1500000, 12, 6000, 500000, 4, 3000]],
  [[100, 150000, 2, 480], [100, 290000, 3, 960], [100, 440000, 4, 1440], [100, 510000, 5, 1920], [100, 580000, 5, 2400], [100, 720000, 6, 2880], [100, 750000, 6, 2880], [100, 780000, 6, 2880], [100, 840000, 8, 3600], [100, 900000, 8, 3600]],
  [[100, 84000, 1, 280], [100, 170000, 2, 560], [100, 260000, 3, 840], [100, 300000, 3, 1120], [100, 340000, 3, 1400], [100, 420000, 4, 1680], [100, 440000, 4, 1680], [100, 460000, 4, 1680], [100, 490000, 5, 2100], [100, 530000, 5, 2100]]
];
const WG_MAX = 10, WG_KEY = 'buson2-wings', WG_COLOR = ['#ffd166', '#6fb7ff', '#8df0bd'];
// 딜에 영향은 있지만 비율로 바꾸는 공식이 공개되지 않아 계산하지 않는 능력치
const WG_UNKNOWN = new Set(['치명타', '전방 치명타', '후방 치명타', '추가 명중', '관통']);
// 스탯을 모르는 사람에게 쓰는 예시 스탯
const WG_EXAMPLE = { attackOn: 7000, destroy: 100, power: 100, atkExtra: 12, weaponMin: 0, weaponMax: 0, dmg: 60, weapon: 30, critDmg: 50, fb: 20, front: 5, back: 5, smash: 60, perfect: 20, multihit: 20, pve: 40, boss: 30 };
const WG_TITLES = [
  { name: '천지창조', g: 0, n: 15, eff: '장착하면 PVE 피해 증폭 5.5% · 강타 4% · 추가 명중 90', stats: { 'PVE 피해 증폭%': 5.5, '강타%': 4 } },
  { name: '나를 따르라', g: 1, n: 5, eff: '장착하면 PVE 공격력 21 · 관통 180', stats: { 'PVE 공격력': 21 } },
  { name: '떨어지진 않아요', g: 2, n: 3, eff: '장착하면 행동력 145', stats: {} }
];
const WGS = { lv: {}, rate: 'auto', basis: '', j: 0, g: 0 };
const wgEl = id => document.getElementById(id);
const wgWing = n => WG_LIST.find(w => w[0] === n);
const wgTouched = () => Object.keys(WGS.lv).length > 0;
// 아무것도 고르지 않았으면 모두 +0으로 본다. 고른 뒤에는 고르지 않은 날개를 없는 것(-1)으로 본다
const wgLv = n => WGS.lv[n] ?? (wgTouched() ? -1 : 0);

/* 비용 */
function wgPrice() { return { j: WGS.j, g: WGS.g }; }
// 조율석 값은 날개 강화 탭과 스펙업 추천 탭이 같이 쓴다
function wgSetPrice(k, v, from) {
  WGS[k] = Math.max(0, parseNum(v)); wgSave();
  [`wg_${k}`, `up_p_${k}`, `dg_p_${k}`].forEach(id => { const e = wgEl(id); if (e && id !== from) e.value = WGS[k] ? nf(WGS[k]) : ''; });
  if (wgEl('wg_main')?.dataset.ready) wgShow();
  upRender();
}
// 목표 단계 to로 올리는 한 단계의 평균 비용. rate: auto(가장 싼 성공률) / max(100%) / base(기본 확률)
function wgStep(g, to, price, rate) {
  const [p, k, j, s, dk = 0, dj = 0, ds = 0] = WG_COST[g][to - 1]; let best = null;
  for (let e = 0; p + e * 10 <= 100; e++) {
    if (rate === 'base' && e || rate === 'max' && p + e * 10 < 100) continue;
    const q = (p + e * 10) / 100, r = { p: p + e * 10, k: (k + e * dk) / q, j: (j + e * dj) / q, s: (s + e * ds) / q };
    r.total = r.k + r.j * price.j + r.s * price.g; if (!best || r.total < best.total - 1) best = r;
  }
  return best;
}
function wgSum(g, from, to, price, rate) {
  const o = { k: 0, j: 0, s: 0, total: 0, low: 100 };
  for (let t = from + 1; t <= to; t++) { const c = wgStep(g, t, price, rate); o.k += c.k; o.j += c.j; o.s += c.s; o.total += c.total; o.low = Math.min(o.low, c.p); }
  return o;
}

/* 딜 */
// 보스전 기준: PVE·보스 공격력은 추가 공격력처럼, 전방·후방 공격력은 방향 유지율만큼 추가 공격력으로 본다
function wgDiff(stats, s) {
  const main = Math.min(100, Math.max(0, s.fbRate)) / 100, front = s.direction === 'front' ? main : 1 - main, o = {};
  const flat = { 'PVE 공격력': 1, '보스 공격력': 1, '전방 공격력': front, '후방 공격력': 1 - front };
  Object.entries(stats).forEach(([k, v]) => { if (flat[k] !== undefined) o['추가 공격력'] = (o['추가 공격력'] || 0) + v * flat[k]; else if (UP_STAT_KEY[k]) o[k] = (o[k] || 0) + v; });
  return o;
}
const wgGain = (s, stats) => upGain(s, wgDiff(stats, s));
const wgIsDmg = k => !!UP_STAT_KEY[k] || ['PVE 공격력', '보스 공격력', '전방 공격력', '후방 공격력'].includes(k);
// 고르는 화면의 순서: 같은 능력치끼리 모은다
const WG_ORDER = ['강타%', '무기 피해 증폭%', 'PVE 피해 증폭%', '피해 증폭%', '후방 피해 증폭%', '전방 피해 증폭%', '최대 공격력', 'PVE 공격력', '추가 공격력'];
const wgKind = w => wgIsDmg(w[2]) ? 0 : WG_UNKNOWN.has(w[2]) ? 1 : 2;
function wgAdd(list) { const o = {}; list.forEach(x => Object.entries(x).forEach(([k, v]) => { o[k] = (o[k] || 0) + v; })); return o; }
const wgUp = (w, steps) => ({ [w[2]]: w[3] * steps / WG_MAX });

function wgSpec() {
  const v = WGS.basis;
  if (v === 'spec') return getSpec();
  if (v.startsWith('slot')) return specFromSnapshot(readSpecSlot(Number(v.slice(4))));
  if (v === 'est' && UP.est) return { ...getSpec(), ...UP.est };
  return { ...getSpec(), ...WG_EXAMPLE };
}
function wgBasisOptions() {
  const opts = [], now = parseNum($('#sp_attack_on').value);
  if (now > 0) opts.push(['spec', `스펙 계산기 입력값 (공격력 ${nf(now)})`]);
  for (let i = 1; i <= SPEC_SLOT_COUNT; i++) { const d = readSpecSlot(i), a = parseNum(d.sp_attack_on); if (a > 0) opts.push(['slot' + i, `저장 ${i} · ${readSpecSlotName(i) || '스펙 저장값'} (공격력 ${nf(a)})`]); }
  if (UP.est && UP.est.attackOn > 0) opts.push(['est', `스펙업 추천에서 불러온 ${UP.name} (추정)`]);
  opts.push(['ex', '예시 스탯']);
  // 예시 스탯은 직접 고른 게 아니면, 내 스탯이 생기는 대로 그쪽으로 바꾼다
  if (!opts.some(o => o[0] === WGS.basis) || WGS.basis === 'ex' && !WGS.picked) WGS.basis = opts[0][0];
  wgEl('wg_basis').innerHTML = opts.map(([v, t]) => `<option value="${v}" ${v === WGS.basis ? 'selected' : ''}>${charDvEsc(t)}</option>`).join('');
}

/* 추천 순서: 날개마다 [지금 → +5], [+5 → +10] 두 구간으로 나누고 딜 1%당 비용이 낮은 순으로 세운다.
   강타처럼 보스 저항을 넘겨야 효과가 생겨 뒷구간이 더 좋으면 한 구간으로 합친다 */
function wgSegments(s, price, rate) {
  const out = [];
  WG_LIST.forEach(w => {
    const c = wgLv(w[0]); if (c < 0 || c >= WG_MAX || wgKind(w)) return;
    const G = L => L <= c ? 0 : wgGain(s, wgUp(w, L - c)), seg = (a, b) => { const cost = wgSum(w[1], a, b, price, rate), gain = G(b) - G(a); return { w, from: a, to: b, cost, gain, per: gain > 1e-6 ? cost.total / gain : Infinity }; };
    if (c >= 5) { out.push(seg(c, 10)); return; }
    const a = seg(c, 5), b = seg(5, 10);
    if (b.per < a.per) out.push(seg(c, 10)); else out.push(a, b);
  });
  return out.sort((a, b) => a.per - b.per || b.gain - a.gain);
}
// 예산 안에서 한 단계씩, 비용 대비 딜이 가장 많이 오르는 쪽부터 올린다
function wgPlan(s, price, rate, budget) {
  const L = WG_LIST.filter(w => !wgKind(w) && wgLv(w[0]) >= 0 && wgLv(w[0]) < WG_MAX).map(w => {
    const c = wgLv(w[0]), cost = [], gain = []; for (let l = 0; l <= WG_MAX; l++) { cost.push(l <= c ? 0 : cost[l - 1] + wgStep(w[1], l, price, rate).total); gain.push(l <= c ? 0 : wgGain(s, wgUp(w, l - c))); }
    return { w, c, l: c, cost, gain };
  });
  let left = budget;
  for (; ;) {
    let best = null;
    L.forEach(x => { for (let t = x.l + 1; t <= WG_MAX; t++) { const d = x.cost[t] - x.cost[x.l]; if (d > left) break; const r = (x.gain[t] - x.gain[x.l]) / d; if (r > 1e-15 && (!best || r > best.r * (1 + 1e-9))) best = { x, t, d, r }; } });
    if (!best) break; best.x.l = best.t; left -= best.d;
  }
  const up = L.filter(x => x.l > x.c);
  return { up, spent: budget - left, gain: up.length ? wgGain(s, wgAdd(up.map(x => wgUp(x.w, x.l - x.c)))) : 0 };
}
// 조건에 맞는 날개 n종을 +10으로 만드는 가장 싼 조합 (비용이 같으면 딜이 더 오르는 쪽). 모자란 날개는 구해서 +0부터 올리는 것으로 더한다
function wgTitle(T, s, price, rate) {
  const all = WG_LIST.filter(w => w[1] === T.g && wgLv(w[0]) >= 0).map(w => { const c = wgLv(w[0]); return { w, c, cost: wgSum(w[1], c, WG_MAX, price, rate), gain: wgKind(w) ? 0 : wgGain(s, wgUp(w, WG_MAX - c)) }; });
  all.sort((a, b) => a.cost.total - b.cost.total || b.gain - a.gain); const pick = all.slice(0, T.n), lack = Math.max(0, T.n - all.length), full = wgSum(T.g, 0, WG_MAX, price, rate), sum = k => pick.reduce((t, x) => t + x.cost[k], 0) + lack * full[k];
  return { done: all.filter(x => x.c >= WG_MAX).length, lack, pick, k: sum('k'), j: sum('j'), s: sum('s'), total: sum('total'), gain: wgGain(s, wgAdd(pick.map(x => wgUp(x.w, WG_MAX - x.c)))), title: wgGain(s, T.stats) };
}

/* 화면 */
const wgVal = (k, v) => `${k.replace('%', '')} ${Number(v.toFixed(2)).toLocaleString('ko-KR')}${k.endsWith('%') ? '%' : ''}`;
const wgName = w => `<b style="color:${WG_COLOR[w[1]]}">${w[0]}</b>`;
const wgMats = c => `조율석(유일) ${gwNum(c.j)}개 · 강화석 ${gwNum(c.s)}개`;
function wgSave() { try { localStorage.setItem(WG_KEY, JSON.stringify({ lv: WGS.lv, rate: WGS.rate, basis: WGS.basis, j: WGS.j, g: WGS.g })); } catch (e) { } }
function wgLoad() {
  try {
    const d = JSON.parse(localStorage.getItem(WG_KEY) || '{}');
    WG_LIST.forEach(w => { const v = d.lv?.[w[0]]; if (Number.isInteger(v) && v >= -1 && v <= WG_MAX) WGS.lv[w[0]] = v; });
    if (['auto', 'max', 'base'].includes(d.rate)) WGS.rate = d.rate; if (typeof d.basis === 'string') WGS.basis = d.basis;
    if (d.j > 0) WGS.j = Number(d.j); if (d.g > 0) WGS.g = Number(d.g);
  } catch (e) { }
}

const WG_HTML = `
<div class="so-box">
  <h3>1. 가진 날개와 강화 단계</h3>
  <div class="so-tools"><span>한꺼번에 고르기</span><button type="button" onclick="wgFill(0)">딜 날개 모두 +0</button><button type="button" onclick="wgFill(5)">모두 +5</button><button type="button" onclick="wgFill(-1)">전부 지우기</button></div>
  <div id="wg_list"></div>
  <div class="so-sub">날개는 <b>장착하지 않아도</b> 가진 것만으로 보유 효과가 붙습니다. 고른 내용은 이 브라우저에만 저장됩니다.</div>
</div>
<div class="so-box">
  <h3>2. 계산 기준</h3>
  <div class="en-fields wg-fields">
    <div><label>내 스탯</label><select id="wg_basis" onchange="WGS.picked=true;wgSet('basis',this.value)"></select></div>
    <div><label>조율석(유일) 1개 값 (키나)</label><input id="wg_j" type="text" class="num-comma" inputmode="numeric" placeholder="예: 300,000" oninput="wgSetPrice('j',this.value,'wg_j')"></div>
    <div><label>강화석 1개 값 (키나, 선택)</label><input id="wg_g" type="text" class="num-comma" inputmode="numeric" placeholder="모으고 있으면 비워 두세요" oninput="wgSetPrice('g',this.value,'wg_g')"></div>
    <div><label>성공률 설정</label><select id="wg_rate" onchange="wgSet('rate',this.value)"><option value="auto">평균 비용이 가장 싸게 (추천)</option><option value="max">항상 100%로</option><option value="base">항상 기본 확률로</option></select></div>
  </div>
  <div id="wg_env" class="so-sub"></div>
</div>
<div class="so-box">
  <h3>3. 다음에 올릴 날개</h3>
  <div id="wg_rank"></div>
  <div class="gw-money"><div><label>쓸 수 있는 키나 (선택)</label><input id="wg_budget" type="text" class="num-comma" inputmode="numeric" placeholder="예: 100,000,000" oninput="wgBudget()"></div><div class="gw-budget" id="wg_budget_out"></div></div>
</div>
<div class="so-box">
  <h3>4. 날개 타이틀까지 남은 비용</h3>
  <div id="wg_title"></div>
</div>
<div class="so-box">
  <h3>5. 성공률을 올릴까, 그냥 누를까 (유일 날개)</h3>
  <div id="wg_odds"></div>
</div>
<div class="note" style="margin-top:14px;">
  기준: NC 아이온2 확률정보 &gt; <a href="https://probability.plaync.com/aion2/view" target="_blank" rel="noopener" style="color:#91a7ff">날개 강화 확률 · 날개 강화 단계별 보유 효과</a>(2026-12-23 갱신본). 성공 확률, 재료, 능력치는 공식 표 그대로입니다. 실패하면 재료만 잃고 단계는 그대로인 것으로 계산했습니다(공식 표에 실패 벌칙이 따로 없습니다).
  <br><b>예상 딜</b>은 보스전 기준으로 스펙 계산기와 같은 식을 씁니다. PVE 공격력과 보스 공격력은 추가 공격력처럼, 전방·후방 공격력은 방향 유지율만큼만 넣은 근사값입니다. 치명타·명중·관통은 비율로 바꾸는 공식이 공개되지 않아 계산에서 뺐습니다. 그래서 이런 날개가 쓸모없다는 뜻은 아닙니다.
  <br><b>들어가지 않는 것</b>: 장착 효과(강화해도 오르지 않습니다), PVP, 방어 능력치의 가치. 장비 강화·돌파, 주신의 기원과 한 순위로 비교하려면 <a href="#upgrade" style="color:#91a7ff" onclick="document.querySelector('.tab[data-page=upgrade]').click();window.scrollTo(0,0);return false">스펙업 추천</a>을 쓰세요. 규칙과 예시 표는 <a href="/wing/" style="color:#91a7ff">날개 강화 가이드</a>에 있습니다.
</div>`;

function wingInit() {
  const root = wgEl('wg_main'); if (!root) return;
  if (!root.dataset.ready) {
    root.innerHTML = WG_HTML; root.dataset.ready = '1';
    if (WGS.j) wgEl('wg_j').value = nf(WGS.j); if (WGS.g) wgEl('wg_g').value = nf(WGS.g);
    wgEl('wg_rate').value = WGS.rate;
  }
  wgBasisOptions(); wgList(); wgShow();
}
// kinds: 보여줄 묶음 수 (날개 강화 탭은 3묶음 모두, 스펙업 추천은 딜 날개만)
function wgList(id = 'wg_list', kinds = 3) {
  const box = wgEl(id); if (!box) return;
  const names = ['강화하면 딜이 오르는 날개', '치명타 · 명중 · 관통 날개 (딜 계산에는 안 넣음)', '방어 · 생존 · PVP 날개'].slice(0, kinds), open = [...box.querySelectorAll('details')].map(d => d.open);
  box.innerHTML = names.map((t, i) => {
    const L = WG_LIST.filter(w => wgKind(w) === i).sort((a, b) => a[1] - b[1] || WG_ORDER.indexOf(a[2]) - WG_ORDER.indexOf(b[2])), h = `<div class="wg-grid">${L.map(w => {
      const v = WGS.lv[w[0]] ?? -1, id = WG_LIST.indexOf(w);
      return `<label class="${v >= 0 ? 'on' : ''}">${wgName(w)}<small>+10이면 ${wgVal(w[2], w[3])}</small><select aria-label="${w[0]} 강화 단계" onchange="wgPick(${id},Number(this.value))"><option value="-1">없음</option>${Array.from({ length: 11 }, (_, l) => `<option value="${l}" ${l === v ? 'selected' : ''}>+${l}</option>`).join('')}</select></label>`;
    }).join('')}</div>`;
    return i ? `<details class="up-more" ${open[i - 1] ? 'open' : ''}><summary>${t} ${L.length}종</summary>${h}</details>` : `<div class="so-group"><b>${t} ${L.length}종</b></div>${h}`;
  }).join('');
}
function wgPick(i, v) { WGS.lv[WG_LIST[i][0]] = v; if (Object.values(WGS.lv).every(x => x < 0)) WGS.lv = {}; wgChanged(); }
function wgChanged() { wgSave(); if (wgEl('wg_main')?.dataset.ready) { wgList(); wgShow(); } if (typeof upxChanged === 'function') upxChanged(); }
function wgFill(v) { if (v < 0) WGS.lv = {}; else WG_LIST.filter(w => !wgKind(w)).forEach(w => { WGS.lv[w[0]] = v; }); wgChanged(); }
function wgSet(k, v) { WGS[k] = v; wgSave(); wgShow(); }

function wgShow() {
  const s = wgSpec(), price = wgPrice(), rate = WGS.rate, r2 = v => Number(v.toFixed(2)).toLocaleString('ko-KR'), ex = WGS.basis === 'ex';
  wgEl('wg_env').innerHTML = `${ex ? '<b>예시 스탯</b>으로 계산하고 있습니다. 스펙 계산기에 스탯창 값을 넣으면 내 순서가 나옵니다. ' : ''}공격력 ${nf(s.attackOn)} · 피해 증폭 ${r2(s.dmg)}% · 무기 피해 증폭 ${r2(s.weapon)}% · 강타 ${r2(s.smash)}% · ${s.direction === 'front' ? '전방' : '후방'} ${r2(s.fbRate)}% · 보스 강타 저항 ${r2(s.smashResist)}% <a href="#spec" style="color:#91a7ff" onclick="document.querySelector('.tab[data-page=spec]').click();window.scrollTo(0,0);return false">스펙 계산기에서 바꾸기 →</a>`;
  const list = wgSegments(s, price, rate), good = list.filter(x => x.gain > 1e-4), zero = list.filter(x => x.gain <= 1e-4), touched = wgTouched();
  let h = touched ? '' : '<div class="so-sub" style="margin:0 0 10px">아직 날개를 고르지 않아 <b>모두 +0으로 갖고 있다고 보고</b> 계산한 순서입니다. 1번에서 가진 날개를 고르면 내 순서로 바뀝니다.</div>';
  if (!price.j) h += '<div class="up-warn" style="margin:0 0 10px">조율석(유일) 값을 넣지 않아 비용에 키나만 들어 있습니다. 2번에 값을 넣으면 실제에 가까워집니다.</div>';
  h += good.length ? `<div class="wg-rank">${good.map((x, i) => `<div class="${i === 0 ? 'best' : ''}${i >= 10 && !WGS.all ? ' hide' : ''}">
      <i>${i + 1}</i><div>${wgName(x.w)} <span>+${x.from} → +${x.to}</span><small>${wgVal(x.w[2], x.w[3] * (x.to - x.from) / WG_MAX)} 증가</small></div>
      <div class="g"><b>+${x.gain.toFixed(2)}%</b><small>예상 딜</small></div>
      <div><b>${gwKina(x.cost.total)}</b><small>${price.j || price.g ? `키나 ${gwKina(x.cost.k)} · ` : ''}${wgMats(x.cost)}</small></div>
      <div class="p"><b>${gwKina(x.per)}</b><small>딜 1%당</small></div></div>`).join('')}</div>${good.length > 10 ? `<button type="button" class="wg-more" onclick="WGS.all=!WGS.all;wgShow()">${WGS.all ? '10위까지만 보기' : `나머지 ${good.length - 10}개도 보기`}</button>` : ''}`
    : `<div class="so-sub">${touched ? '고른 날개 중에 강화해서 딜이 더 오르는 것이 없습니다.' : ''}</div>`;
  h += '<div class="so-sub">+5까지와 +10까지를 따로 비교합니다. 비용 대비 딜이 좋은 순서이니 위에서부터 올리면 됩니다.</div>';
  if (zero.length) h += `<div class="so-sub"><b>지금 스탯으로는 효과가 0인 날개</b>: ${[...new Set(zero.map(x => x.w[0]))].join(', ')}. 강타는 보스 강타 저항(${r2(s.smashResist)}%)을 넘어야 효과가 나기 시작합니다.</div>`;
  if (touched) {
    const none = WG_LIST.filter(w => wgLv(w[0]) < 0).map(w => ({ w, gain: wgGain(s, w[4]) })).filter(x => x.gain > 1e-4).sort((a, b) => b.gain - a.gain).slice(0, 6);
    if (none.length) h += `<details class="up-more"><summary>아직 없는 날개 중 얻기만 해도 딜이 오르는 것</summary><ul>${none.map(x => `<li>${wgName(x.w)} 예상 딜 +${x.gain.toFixed(2)}% <span style="color:#7f8ca3">(${Object.entries(x.w[4]).filter(([k]) => wgIsDmg(k)).map(([k, v]) => wgVal(k, v)).join(' · ')})</span></li>`).join('')}</ul></details>`;
  }
  wgEl('wg_rank').innerHTML = h;

  wgEl('wg_title').innerHTML = `<div class="wg-titles">${WG_TITLES.map(T => {
    const t = wgTitle(T, s, price, rate), ok = t.done >= T.n;
    return `<div><b>${T.name}</b><small>${WG_GRADES[T.g]} 날개 ${T.n}종 +10</small><p>${T.eff}</p>${ok ? '<div class="so-done">✅ 조건을 채웠습니다.</div>' : `<strong>${gwKina(t.total)} 키나</strong><small>${price.j || price.g ? `키나 ${gwKina(t.k)} · ` : ''}${wgMats(t)}</small><small>+10 완성 ${t.done} / ${T.n}종${t.lack ? ` · 아직 없는 <u>${t.lack}종</u>은 +0부터 올리는 비용만 넣음(날개 값 제외)` : ''}</small>${t.gain > 1e-4 ? `<small>${t.lack ? '가진 ' : ''}날개의 강화 효과로 딜 +${t.gain.toFixed(2)}%</small>` : ''}`}${t.title > 1e-4 ? `<small>타이틀 효과 딜 +${t.title.toFixed(2)}% <em>(다른 타이틀을 안 꼈을 때와 비교)</em></small>` : ''}</div>`;
  }).join('')}</div><div class="so-sub">가진 날개 중 가장 싸게 완성되는 조합으로 계산합니다. 타이틀 조건과 효과는 공식 표에 없어 <a href="https://www.inven.co.kr/board/aion2/6444/2434" target="_blank" rel="noopener" style="color:#91a7ff">인벤 날개 강화 가이드</a>를 따랐습니다. 지금 낀 타이틀이 있으면 바꾸는 만큼만 이득입니다.</div>`;

  const T = [4, 5, 6, 7, 8, 9, 10].map(l => ({ l, a: wgStep(0, l, price, 'base'), b: wgStep(0, l, price, 'max'), c: wgStep(0, l, price, 'auto') })), sa = wgSum(0, 0, 10, price, 'base').total, sb = wgSum(0, 0, 10, price, 'max').total;
  const bad = wgUnlucky(price), d = (sb / sa - 1) * 100;
  wgEl('wg_odds').innerHTML = `<table class="wg-odds"><thead><tr><th>단계</th><th>기본 확률</th><th>평균 비용</th><th>100%로 누르면</th><th>싼 쪽</th></tr></thead><tbody>${T.map(x => `<tr><td>+${x.l}</td><td>${x.a.p}%</td><td>${gwKina(x.a.total)}</td><td>${gwKina(x.b.total)}</td><td>${Math.abs(x.a.total - x.b.total) < x.a.total * .002 ? '같음' : x.c.p + '%'}</td></tr>`).join('')}</tbody></table>
    <div class="so-sub">0에서 +10까지 기본 확률로 누르면 평균 <b>${gwKina(sa)}</b> 키나이고, 운이 나쁜 10명 중 1명은 <b>${gwKina(bad)}</b> 키나 넘게 듭니다. 항상 100%로 맞추면 <b>${gwKina(sb)}</b> 키나로 ${Math.abs(d) < .5 ? '거의 같습니다' : `${Math.abs(d).toFixed(0)}% ${d > 0 ? '비싸지만' : '싸고'} 실패가 없습니다`}. +3까지는 원래 100%이고, 전승·희귀 날개는 +10까지 모두 100%입니다.</div>`;
  wgBudget();
}
// 기본 확률로 +10까지 눌렀을 때 10명 중 1명이 넘기는 비용 (2만 번 굴림)
function wgUnlucky(price) {
  const rnd = gwRng(20261224), N = 20000, a = new Float64Array(N), c = WG_COST[0].map(([p, k, j, s]) => [p / 100, k + j * price.j + s * price.g]);
  for (let i = 0; i < N; i++) { let t = 0; for (const [p, v] of c) { do t += v; while (rnd() >= p); } a[i] = t; }
  return a.sort()[Math.floor(N * .9)];
}
function wgBudget() {
  const out = wgEl('wg_budget_out'), b = parseNum(wgEl('wg_budget').value); if (!(b > 0)) { out.innerHTML = '넣으면 어느 날개를 몇 강까지 올리는 게 좋은지 알려줍니다.'; return; }
  const p = wgPlan(wgSpec(), wgPrice(), WGS.rate, b);
  out.innerHTML = p.up.length ? `<b>딜 +${p.gain.toFixed(2)}%</b>평균 ${gwKina(p.spent)} 키나로 ${p.up.sort((x, y) => (y.gain[y.l] - x.gain[x.l])).map(x => `${x.w[0]} <u>+${x.c}→+${x.l}</u>`).join(', ')}` : '이 키나로는 올릴 수 있는 단계가 없습니다.';
}

wgLoad();
// 스펙 계산기에 다녀오면 바뀐 스탯으로 다시 계산한다
document.querySelector('.tab[data-page="enh"]')?.addEventListener('click', () => { if (wgEl('wg_main')?.dataset.ready && wgEl('wg_main').style.display !== 'none') wingInit(); });
if (location.hash === '#wing' && typeof enSetMode === 'function') enSetMode('wing');
