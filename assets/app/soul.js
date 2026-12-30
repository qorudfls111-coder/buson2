/* ===== 영혼 조율 계산기 =====
   NC 공식 '영혼 각인 옵션 부여 확률'로 목표 옵션까지 필요한 조율석 개수를 시뮬레이션으로 구한다.
   조율은 지금 붙은 옵션(바꾸는 줄 포함)을 빼고 다시 뽑는다. 공식 표의 확정 옵션 장비를 보면
   빠진 확률은 같은 묶음 안에서만 나뉘므로 일반 스탯 80% · 스킬 20%를 유지한 채 재분배한다 */
const SO_POOL = (() => {
  const armor = '민첩:3.2,체력:3.2,의지:3.2,공격력:3.2,치명타:4,명중:4,방어력:4,회피:4,치명타 방어력:4.8,후방 방어력:4,치명타 저항:4.8,막기:4.56,정신력:4.56,생명력:4.56,정신력 자연 회복:4.56,생명력 자연 회복:4.56,전방 방어력:4';
  const acc = '지식:3.2,비행력:4,공격력:5.6,치명타:5.6,명중:5.6,방어력:5.6,회피:5.6,치명타 저항:6.8,막기:7.2,정신력:7.2,생명력:7.2,정신력 자연 회복:7.6,생명력 자연 회복:7.6';
  const raw = {
    '무기': '전투 속도:3.2,무기 피해 증폭:3.2,상태이상 적중:3.2,피해 증폭:1.6,다단 히트 적중:4.8,위력:4.8,정확:5.6,공격력:5.6,치명타:5.6,치명타 공격력:6.4,후방 공격력:5.6,명중:6.4,막기:5.6,정신력:6.4,생명력:6.4,전방 공격력:5.6',
    '상의': '피해 증폭:2.4,상태이상 저항:2.4,재생:1.2,철벽:1.2,강타:1.2,방어력 증가:1.2,강타 저항:1.2,' + armor,
    '하의': '피해 내성:2.4,상태이상 저항:2.4,완벽:1.2,철벽:1.2,방어력 증가:1.2,공격력 증가:1.2,강타 저항:1.2,' + armor,
    '투구': '받는 치유량:2.4,상태이상 저항:2.4,강타:1.2,철벽:1.2,철벽 관통:1.2,공격력 증가:1.2,완벽 저항:1.2,' + armor,
    '견갑': '치명타 피해 증폭:2.4,상태이상 저항:2.4,재생:1.2,철벽:1.2,공격력 증가:1.2,방어력 증가:1.2,철벽 관통:1.2,' + armor,
    '장갑': '전투 속도:2.4,상태이상 저항:2.4,완벽:1.2,재생:1.2,강타 저항:1.2,방어력 증가:1.2,철벽 관통:1.2,' + armor,
    '신발': '이동 속도:2.4,상태이상 저항:2.4,완벽:1.2,재생:1.2,철벽:1.2,방어력 증가:1.2,완벽 저항:1.2,' + armor,
    '망토': '치명타 피해 내성:2.4,상태이상 저항:2.4,강타:1.2,완벽:1.2,재생:1.2,공격력 증가:1.2,무기 피해 내성:1.2,' + armor,
    '목걸이': '공격력 증가:1.2,' + acc,
    '귀걸이': '완벽:1.2,' + acc,
    '반지': '지식:3.2,비행력:4,공격력:5.6,치명타:5.6,명중:5.6,방어력:5.6,회피:5.6,치명타 저항:7.2,막기:7.2,정신력:7.2,생명력:7.2,정신력 자연 회복:8,생명력 자연 회복:8',
    '팔찌': '정의[네자칸]:10,자유[바이젤]:10,환상[카이시넬]:10,생명[유스티엘]:10,시간[시엘]:10,파괴[지켈]:10,죽음[트리니엘]:10,지혜[루미엘]:10,운명[마르쿠탄]:10,공간[이스라펠]:10',
    '인장': '추가 공격력:5,최대 공격력:5,치명타 공격력:7,보스 공격력:7,방어력:5,치명타 방어력:5,보스 방어력:7,생명력:13.5,봉혼석 추가 피해:13.5,PVP 공격력:8,PVE 공격력:8,PVP 방어력:8,PVE 방어력:8',
    '브로치': '위력:7,민첩:7,지식:7,체력:7,정확:7,의지:7,명중:9,회피:9,치명타:10,치명타 저항:10,막기:10,막기 관통:10'
  };
  raw['가더'] = raw['무기'];
  const out = {};
  Object.keys(raw).forEach(k => { out[k] = raw[k].split(',').map(t => { const i = t.lastIndexOf(':'); return [t.slice(0, i), Number(t.slice(i + 1))]; }); });
  return out;
})();
const SO_KINDS = ['무기', '가더', '상의', '하의', '투구', '견갑', '장갑', '신발', '망토', '목걸이', '귀걸이', '반지', '팔찌', '인장', '브로치'];
const SO_WEAPONS = new Set(['대검', '장검', '단검', '활', '법서', '보주', '전곤', '법봉', '권갑']);
// 무기·가더·반지에는 액티브 스킬, 방어구·목걸이·귀걸이에는 패시브 스킬이 붙는다 (직업별 합계 20%)
const SO_ACTIVE = {
  '검성': '예리한 일격,도약 찍기,내려찍기,발목 베기,공중 결박,파멸의 맹타,절단의 맹타,유린의 검,돌진 일격,분쇄 파동,검기 난무,충격 해제',
  '수호성': '맹렬한 일격,포획,섬멸,심판,쇠약의 맹타,징벌,연속 난타,방패 강타,방패 돌격,비호의 일격,섬광 난무,충격 해제',
  '궁성': '저격,올가미 화살,송곳 화살,파열 화살,폭발의 덫,속사,조준 화살,표적 화살,제압 화살,광풍 화살,화살 난사,충격 해제',
  '살성': '빠른 베기,암습,심장 찌르기,회오리 베기,그림자 낙하,문양 폭발,기습,맹수의 포효,침투,섬광 베기,폭풍 난무,충격 해제',
  '정령성': '냉기 충격,소환: 불의 정령,협공: 저주,소환: 땅의 정령,공간 지배,원소 융합,화염 전소,소환: 물의 정령,영혼의 절규,소환: 바람의 정령,연속 난사,충격 해제',
  '마도성': '불꽃 화살,불꽃 작살,불꽃 폭발,빙결 폭발,집중의 기원,지옥의 화염,얼음 사슬,혹한의 바람,빙결,겨울의 속박,화염 난사,충격 해제',
  '치유성': '대지의 응보,약화의 낙인,고통의 연쇄,단죄,쾌유의 광휘,벽력,심판의 번개,신성한 기운,재생의 빛,치유의 빛,벼락 난사,충격 해제',
  '호법성': '격파쇄,돌진 격파,파동격,열파격,암격쇄,회전격,백열격,타격쇄,진동쇄,쾌유의 주문,질풍 난무,충격 해제',
  '권성': '연격,폭주,연환권,회전각,폭렬권,승천타,비각,질풍격,태풍 연타,지면 강타,철산고,충격 해제'
};
const SO_PASSIVE = {
  '검성': '생존 자세,피의 흡수,공격 준비,파괴 충동,생존 의지,보호의 갑옷,약점 파악,충격 적중,노련한 반격,살기 파열',
  '수호성': '체력 강화,단죄의 가호,수호의 인장,모욕의 포효,격앙,비호의 방패,철벽 방어,충격 적중,생존 의지,고통 차단',
  '궁성': '경계의 눈,바람의 활력,사냥꾼의 결의,속박의 눈,회생의 계약,집중 포화,집중의 눈,저항의 결의,근접 사격,사냥꾼의 혼',
  '살성': '육감 극대화,독 바르기,강습 자세,기습 자세,회생의 계약,빈틈 노리기,배후 강타,충격 적중,방어 균열,각오',
  '정령성': '정령 타격,정령 강림,정령 회생,정령 교감,원소 결집,정령 보호,침식,정신 집중,연속 역류,회생의 계약',
  '마도성': '불의 표식,냉기 소환,냉기의 로브,저항의 은혜,회생의 계약,대지의 로브,불꽃의 로브,정기 흡수,강화의 은혜,생기 증발',
  '치유성': '따뜻한 가호,주신의 은총,불사의 장막,집중의 기도,생존 의지,주신의 가호,치유력 강화,회복 차단,찬란한 가호,대지의 은총',
  '호법성': '생명의 축복,보호진,공격 준비,격노의 주문,생존 의지,십자 방어,고취의 주문,충격 적중,대지의 약속,바람의 약속',
  '권성': '정신 전환,정면 돌파,폭주 증폭,충격타,회생의 계약,전선 유지,위세,충격 적중,거대한 분노,경량화'
};
const SO_NO_SKILL = new Set(['팔찌', '인장', '브로치']), SO_USE_ACTIVE = new Set(['무기', '가더', '반지']);
// 딜에 관련된 옵션 (목록 앞쪽에 모아 보여준다)
const SO_DEAL = new Set(['전투 속도', '무기 피해 증폭', '피해 증폭', '치명타 피해 증폭', '공격력 증가', '강타', '완벽', '다단 히트 적중', '위력', '정확', '공격력', '치명타', '치명타 공격력', '후방 공격력', '전방 공격력', '명중', '철벽 관통', '추가 공격력', '최대 공격력', '보스 공격력', 'PVE 공격력', '봉혼석 추가 피해', '시간[시엘]', '파괴[지켈]', '환상[카이시넬]', '지혜[루미엘]', '죽음[트리니엘]', '정의[네자칸]']);
// 모든 직업이 같은 부위의 PVE 우선순위 (인벤 챕터 1-2 가이드, 2026-12-03)
function soPreset() {
  const w = ['전투 속도', '무기 피해 증폭', '피해 증폭', '위력', '정확', '다단 히트 적중', '공격력'];
  return { '무기': w, '가더': w, '브로치': ['위력', '정확', '명중', '치명타', '체력'],
    '팔찌': ['시간[시엘]', '파괴[지켈]', '환상[카이시넬]', '지혜[루미엘]'].concat(SO.grade === '유일' ? ['죽음[트리니엘]', '정의[네자칸]'] : ['정의[네자칸]', '죽음[트리니엘]']),
    '인장': ['최대 공격력', '추가 공격력', 'PVE 공격력', '보스 공격력', '치명타 공격력', '봉혼석 추가 피해'] }[SO.kind] || null;
}
const SO_SAVE_KEY = 'buson2-soul-prices', SO_UNIQUE_PER_HERO = 3, SO_HERO_KINA = 700000;
const SO_SLOT = { MainHand: '무기', SubHand: '가더', Torso: '상의', Pants: '하의', Helmet: '투구', Shoulder: '견갑', Gloves: '장갑', Boots: '신발', Cape: '망토', Necklace: '목걸이', Earring1: '귀걸이', Earring2: '귀걸이', Ring1: '반지', Ring2: '반지', Bracelet1: '팔찌', Bracelet2: '팔찌', Seal1: '인장', Seal2: '인장', Brooch1: '브로치', Brooch2: '브로치' };
// lines: 줄마다 붙은 옵션 이름 ('' = 무작위로 시작), need 0 = 고른 옵션 전부
const SO = { kind: '무기', cls: '궁성', n: 5, grade: '영웅', lines: ['', '', '', '', ''], targets: [], need: 0, item: '', res: null, roll: null, token: 0, pick: 0, char: null, gear: [] };

function soPool() {
  const list = SO_POOL[SO.kind].map(([n, w]) => ({ n, w, s: 0 }));
  if (!SO_NO_SKILL.has(SO.kind)) {
    const names = (SO_USE_ACTIVE.has(SO.kind) ? SO_ACTIVE : SO_PASSIVE)[SO.cls].split(',');
    names.forEach(n => list.push({ n, w: 20 / names.length, s: 1 }));
  }
  return list;
}
function soNeed() { const max = Math.min(SO.targets.length, SO.lines.length); return SO.need > 0 ? Math.min(SO.need, max) : max; }
function soRng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// 목표까지의 조율 횟수를 runs번 굴려 본다. 매번 '다음에 목표가 나올 확률'이 가장 높아지는 줄을 바꾼다
function soSim(pool, lines, targets, need, runs, maxSteps) {
  const M = pool.length, L = lines.length, W = pool.map(o => o.w), SK = pool.map(o => o.s), idx = new Map(pool.map((o, i) => [o.n, i]));
  const isT = new Uint8Array(M); targets.forEach(n => { if (idx.has(n)) isT[idx.get(n)] = 1; });
  const start = lines.map(n => n ? (idx.has(n) ? idx.get(n) : -2) : -1);
  let S0 = 0, K0 = 0; for (let i = 0; i < M; i++) SK[i] ? K0 += W[i] : S0 += W[i];
  const tot = S0 + K0, maxSkill = Math.max(1, SO.n), rnd = soRng(20261214);
  const on = new Uint8Array(M), cur = new Int16Array(L), tries = [], stage = new Float64Array(need + 1);
  let AS, AK, MS, MK, skills, steps = 0, ready = 0;
  const put = i => { on[i] = 1; if (SK[i]) { AK -= W[i]; skills++; if (isT[i]) MK -= W[i]; } else { AS -= W[i]; if (isT[i]) MS -= W[i]; } };
  const drop = i => { on[i] = 0; if (SK[i]) { AK += W[i]; skills--; } else AS += W[i]; };
  const draw = full => {
    const g = !full && AK > 1e-6 && (AS < 1e-6 || rnd() * tot < K0) ? 1 : 0;
    let r = rnd() * (g ? AK : AS), last = -1;
    for (let i = 0; i < M; i++) if (SK[i] === g && !on[i]) { last = i; r -= W[i]; if (r < 0) break; }
    return last;
  };
  const chance = (as, ak) => (ak > 1e-6 ? (as > 1e-6 ? S0 / tot * MS / as + K0 / tot * MK / ak : MK / ak) : MS / as);
  for (let r = 0; r < runs && steps < maxSteps; r++) {
    on.fill(0); AS = S0; AK = K0; MS = 0; MK = 0; skills = 0;
    for (let i = 0; i < M; i++) if (isT[i]) SK[i] ? MK += W[i] : MS += W[i];
    let hits = 0, t = 0;
    for (let l = 0; l < L; l++) { cur[l] = start[l]; if (cur[l] >= 0) { put(cur[l]); hits += isT[cur[l]]; } }
    for (let l = 0; l < L; l++) if (cur[l] === -1) { cur[l] = draw(skills >= maxSkill); put(cur[l]); hits += isT[cur[l]]; }
    if (hits >= need) ready++;
    while (hits < need) {
      let best = -1, bp = -1;
      for (let l = 0; l < L; l++) {
        const c = cur[l]; if (c >= 0 && isT[c]) continue;
        // 확률이 낮은 옵션을 내보낼수록 다음 조율에서 빠지는 확률이 커져 목표가 나오기 쉽다
        const p = c < 0 ? chance(AS, AK) : SK[c] ? chance(AS, AK + W[c]) : chance(AS + W[c], AK);
        if (best < 0 || p > bp) { best = l; bp = p; }
      }
      const c = cur[best], full = skills - (c >= 0 && SK[c] ? 1 : 0) >= maxSkill, k = draw(full);
      if (c >= 0) drop(c);
      put(k); cur[best] = k; t++; steps++;
      if (isT[k]) { hits++; stage[hits] += t; }
      if (t > 200000) break;
    }
    tries.push(t);
  }
  tries.sort((a, b) => a - b);
  const mean = tries.reduce((s, v) => s + v, 0) / tries.length;
  return { tries, mean, ready: ready / tries.length, stage: Array.from(stage, v => v / tries.length) };
}
function soSolve(targets, need, maxSteps) {
  const pool = soPool(), pilot = soSim(pool, SO.lines, targets, need, 200, 400000);
  return soSim(pool, SO.lines, targets, need, Math.max(1000, Math.min(20000, Math.floor(maxSteps / (pilot.mean + 1)))), maxSteps * 2);
}
function soPct(res, q) { return res.tries[Math.min(res.tries.length - 1, Math.ceil(res.tries.length * q) - 1)]; }
function soWithin(res, n) { let a = 0, b = res.tries.length; while (a < b) { const m = a + b >> 1; res.tries[m] <= n ? a = m + 1 : b = m; } return a / res.tries.length; }

// 지금 옵션에서 다음에 바꿀 줄 (계산과 같은 규칙)
function soNextLine(names) {
  const pool = soPool(), find = n => pool.find(o => o.n === n); let best = -1, bp = -1;
  const rate = skip => {
    const other = names.filter((_, i) => i !== skip), free = pool.filter(o => !other.includes(o.n));
    const grp = s => { const g = free.filter(o => o.s === s), all = g.reduce((t, o) => t + o.w, 0); return [all, g.filter(o => SO.targets.includes(o.n)).reduce((t, o) => t + o.w, 0)]; };
    const [a, x] = grp(0), [b, y] = grp(1); return b > 1e-6 ? 0.8 * x / a + 0.2 * y / b : x / a;
  };
  names.forEach((n, i) => { if (SO.targets.includes(n)) return; const p = find(n) ? rate(i) : rate(-1); if (best < 0 || p > bp) { best = i; bp = p; } });
  return best;
}
function soDrawName(names, line) {
  const pool = soPool(), free = pool.filter(o => !names.includes(o.n)), other = names.filter((n, i) => i !== line);
  const full = other.filter(n => pool.some(o => o.n === n && o.s)).length >= Math.max(1, SO.n);
  let g = free.filter(o => o.s === 1); const st = free.filter(o => o.s === 0);
  if (!g.length || full || Math.random() >= 0.2) g = st;
  let r = Math.random() * g.reduce((t, o) => t + o.w, 0);
  for (const o of g) { r -= o.w; if (r < 0) return o.n; }
  return g[g.length - 1].n;
}

/* ---- 화면 ---- */
function soOpts(sel, list, val, label) { sel.innerHTML = list.map(v => `<option value="${charDvEsc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${charDvEsc(label ? label(v) : v)}</option>`).join(''); }
function soInit() {
  if (!$('#so_kind').options.length) {
    soOpts($('#so_kind'), SO_KINDS, SO.kind); soOpts($('#so_cls'), Object.keys(SO_ACTIVE), SO.cls);
    try { const p = JSON.parse(localStorage.getItem(SO_SAVE_KEY) || '{}'); ['so_p_u', 'so_p_f'].forEach(id => { if (p[id]) $('#' + id).value = Number(p[id]).toLocaleString('ko-KR'); }); } catch (e) {}
    SO.targets = (soPreset() || []).slice(0, 4);
  }
  soRender();
}
function soField(key, v) {
  if (key === 'kind') { SO.kind = v; SO.n = SO_NO_SKILL.has(v) ? (SO.grade === '유일' ? 4 : 5) : SO.n; }
  if (key === 'cls') SO.cls = v;
  if (key === 'grade') { SO.grade = v; SO.n = v === '유일' ? 4 : 5; }
  if (key === 'n') SO.n = Number(v);
  const bind = $('#so_bind').checked ? 1 : 0;
  SO.item = ''; SO.need = 0; SO.lines = Array(SO.n + bind).fill('');
  if (key === 'kind' || key === 'cls') SO.targets = (soPreset() || []).slice(0, 4);
  soRender();
}
function soBind(on) {
  const want = SO.n + (on ? 1 : 0);
  while (SO.lines.length > want) SO.lines.pop();
  while (SO.lines.length < want) SO.lines.push('');
  soRender();
}
function soLine(i, v) { SO.lines[i] = v; soRender(); }
function soToggle(i) {
  const n = soPool()[i].n, at = SO.targets.indexOf(n);
  at < 0 ? SO.targets.push(n) : SO.targets.splice(at, 1); SO.need = 0; soRender();
}
function soUsePreset() { const p = soPreset(); if (p) { SO.targets = p.slice(0, SO.lines.length); SO.need = 0; soRender(); } }
function soKeepNow() { const pool = soPool(); SO.targets = SO.lines.filter(n => pool.some(o => o.n === n && (o.s || SO_DEAL.has(n)))); SO.need = 0; soRender(); }
function soClear() { SO.targets = []; SO.need = 0; soRender(); }

function soRender() {
  const pool = soPool(), L = SO.lines.length;
  $('#so_kind').value = SO.kind; $('#so_cls').value = SO.cls; $('#so_cls').disabled = SO_NO_SKILL.has(SO.kind);
  const grades = ['영웅', '유일'].concat(['영웅', '유일'].includes(SO.grade) ? [] : [SO.grade]);
  soOpts($('#so_grade'), grades, SO.grade); soOpts($('#so_n'), [1, 2, 3, 4, 5, 6], SO.n, v => v + '줄');
  $('#so_bind').checked = L > SO.n;
  $('#so_item').innerHTML = SO.item ? `🎯 <b>${charDvEsc(SO.item)}</b>의 지금 옵션을 불러왔습니다. 아래에서 바꿀 수 있습니다.` : '줄을 "무작위"로 두면 새로 각인한 장비에서 시작하는 것으로 계산합니다.';
  $('#so_lines').innerHTML = SO.lines.map((n, i) => {
    const free = pool.filter(o => o.n === n || !SO.lines.includes(o.n)), known = !n || pool.some(o => o.n === n);
    return `<label class="${n && SO.targets.includes(n) ? 'hit' : ''}"><small>${i + 1}번째 줄${i >= SO.n ? ' (영혼 결속)' : ''}</small>
      <select onchange="soLine(${i},this.value)"><option value="">무작위</option>${known ? '' : `<option selected value="${charDvEsc(n)}">${charDvEsc(n)} (표에 없음)</option>`}${free.map(o => `<option value="${charDvEsc(o.n)}" ${o.n === n ? 'selected' : ''}>${o.s ? '[스킬] ' : ''}${charDvEsc(o.n)}</option>`).join('')}</select></label>`;
  }).join('');
  const chip = (o, i) => `<button type="button" class="so-chip ${SO.targets.includes(o.n) ? 'on' : ''} ${SO.lines.includes(o.n) ? 'cur' : ''}" onclick="soToggle(${i})">${charDvEsc(o.n)}<small>${o.s ? (20 / pool.filter(x => x.s).length).toFixed(2) : o.w}%</small></button>`;
  const part = (title, f) => { const h = pool.map((o, i) => f(o) ? chip(o, i) : '').join(''); return h ? `<div class="so-group"><b>${title}</b><div>${h}</div></div>` : ''; };
  $('#so_chips').innerHTML = part('딜 옵션', o => !o.s && SO_DEAL.has(o.n)) + part(`${charDvEsc(SO.cls)} 스킬 (Lv +1)`, o => o.s) + part('방어·기타', o => !o.s && !SO_DEAL.has(o.n));
  $('#so_preset').style.display = soPreset() ? '' : 'none';
  $('#so_keep').style.display = SO.lines.some(Boolean) ? '' : 'none';
  const max = Math.min(SO.targets.length, L);
  $('#so_need_wrap').style.display = SO.targets.length ? '' : 'none';
  $('#so_need').innerHTML = Array.from({ length: max }, (_, i) => max - i).map(v => `<option value="${v}" ${v === soNeed() ? 'selected' : ''}>${v}개</option>`).join('');
  $('#so_need_label').textContent = `고른 옵션 ${SO.targets.length}개 중`;
  SO.roll = null; soRollRender(); soCalc();
}

function soCost(n) {
  const u = parseNum($('#so_p_u').value) || 0, fee = parseNum($('#so_p_f').value) || 0, hero = SO.grade === '영웅';
  return { stones: n, unique: hero ? n * SO_UNIQUE_PER_HERO : n, kina: n * fee + (hero ? n * SO_HERO_KINA : 0) + (hero ? n * SO_UNIQUE_PER_HERO : n) * u, priced: u > 0 };
}
const soNum = n => (n < 10 ? Math.round(n * 10) / 10 : Math.round(n)).toLocaleString('ko-KR');
function soStone() { return ['영웅', '유일'].includes(SO.grade) ? `조율석 (${SO.grade})` : `같은 등급 장비`; }

function soCalc() {
  const box = $('#so_result'), token = ++SO.token, need = soNeed(); SO.res = null;
  if (!need) { box.innerHTML = '<div class="cc-empty">원하는 옵션을 하나 이상 고르세요.</div>'; return; }
  if (SO.lines.every(Boolean) && SO.lines.filter(n => SO.targets.includes(n)).length >= need) {
    box.innerHTML = '<div class="so-done">✅ 지금 옵션으로 이미 목표를 채웠습니다.</div>'; return;
  }
  box.innerHTML = '<div class="cc-empty">계산 중...</div>';
  setTimeout(() => {
    if (token !== SO.token) return;
    SO.res = soSolve(SO.targets, need, 2000000);
    // 옵션 하나를 포기하면 얼마나 줄어드는지
    SO.drop = SO.targets.length > 1 && SO.targets.length === need
      ? SO.targets.filter(n => !SO.lines.includes(n)).map(n => ({ n, mean: soSolve(SO.targets.filter(x => x !== n), need - 1, 250000).mean })).sort((a, b) => a.mean - b.mean) : [];
    soShow();
  }, 10);
}
function soShow() {
  const r = SO.res; if (!r) return;
  try { localStorage.setItem(SO_SAVE_KEY, JSON.stringify({ so_p_u: parseNum($('#so_p_u').value) || 0, so_p_f: parseNum($('#so_p_f').value) || 0 })); } catch (e) {}
  const need = soNeed(), avg = soCost(r.mean), p90 = soPct(r, 0.9), bad = soCost(p90), hero = SO.grade === '영웅', tunable = ['영웅', '유일'].includes(SO.grade);
  const have = Math.max(0, Math.floor(parseNum($('#so_have').value) || 0)), name = soStone();
  const extra = c => !tunable ? '' : hero ? `유일 조율석 ${soNum(c.unique)}개 + ${upKina(c.stones * SO_HERO_KINA)} 키나로 변환` : `파편으로 만들면 ${soNum(c.stones * 12)}개 + ${upKina(c.stones * 100000)} 키나`;
  const kina = c => tunable && c.priced ? `<b>${upKina(c.kina)} 키나</b>` : '';
  const from = SO.lines.every(n => !n) ? 0 : SO.lines.filter(n => SO.targets.includes(n)).length;
  const steps = []; for (let k = from + 1; k <= need; k++) steps.push(`<tr><td>${k}개째</td><td>${soNum(r.stage[k])}개</td><td>+${soNum(r.stage[k] - (k > 1 ? r.stage[k - 1] : 0))}개</td></tr>`);
  const next = SO.lines.every(Boolean) ? soNextLine(SO.lines) : -1;
  const save = (SO.drop || []).length > 1 ? SO.drop[0] : null, junk = SO.lines.filter(n => !SO.targets.includes(n)).length;
  $('#so_result').innerHTML = `<div class="rc-stats">
      <div class="rc-stat"><span>평균 ${name}</span><b>${soNum(r.mean)}개</b>${kina(avg)}<small>${extra(avg)}</small></div>
      <div class="rc-stat"><span>절반은 이 안에 성공</span><b>${soNum(soPct(r, 0.5))}개</b></div>
      <div class="rc-stat"><span>운이 나쁠 때 (10명 중 1명)</span><b>${soNum(p90)}개 이상</b>${kina(bad)}<small>${extra(bad)}</small></div>
      <div class="rc-stat"><span>${have ? `가진 ${have.toLocaleString('ko-KR')}개로 성공할 확률` : '가진 조율석으로 성공할 확률'}</span><b>${have ? (soWithin(r, have) * 100).toFixed(1) + '%' : '개수를 입력하세요'}</b></div>
    </div>
    ${next >= 0 ? `<div class="so-tip">👉 지금은 <b>${next + 1}번째 줄 (${charDvEsc(SO.lines[next])})</b>${junk > 1 ? '부터 바꾸세요. 목표가 아닌 줄 중 나올 확률이 낮은 옵션부터 바꿔야 그다음 조율에서 목표가 나올 확률이 조금 더 높습니다.' : '만 바꾸면 됩니다.'}</div>` : ''}
    ${save && r.mean - save.mean > 0.5 ? `<div class="so-tip">💡 가장 비싼 옵션은 <b>${charDvEsc(save.n)}</b>입니다. 이 옵션 하나를 포기하면 평균 ${soNum(save.mean)}개로 줄어듭니다 (−${soNum(r.mean - save.mean)}개).</div>` : ''}
    ${steps.length > 1 ? `<div class="an-calc-wrap m-fit m-tight" style="margin-top:12px"><table class="an-calc-table so-steps"><thead><tr><th>목표 옵션</th><th>처음부터 평균</th><th>이번 몫</th></tr></thead><tbody>${steps.join('')}</tbody></table></div>` : ''}
    ${r.ready > 0.00005 && !from ? `<div class="so-sub">새로 각인(초기화)했을 때 목표가 한 번에 나올 확률: ${(r.ready * 100).toFixed(r.ready < 0.01 ? 2 : 1)}%</div>` : ''}`;
}

/* 직접 조율해보기 */
function soRollStart() {
  const names = SO.lines.slice(); names.forEach((n, i) => { if (!n) names[i] = soDrawName(names, i); });
  SO.roll = { lines: names, n: 0, last: -1 };
}
function soRollDone() { return SO.roll && soNeed() > 0 && SO.roll.lines.filter(n => SO.targets.includes(n)).length >= soNeed(); }
function soTune(i) {
  if (!SO.roll) soRollStart(); else { SO.roll.lines[i] = soDrawName(SO.roll.lines, i); SO.roll.n++; SO.roll.last = i; }
  soRollRender();
}
function soRoll(auto) {
  if (!soNeed()) { alert('원하는 옵션을 먼저 골라주세요.'); return; }
  if (!SO.roll || soRollDone()) { soRollStart(); if (!auto) { soRollRender(); return; } }
  let g = 0; do { if (soRollDone()) break; const i = soNextLine(SO.roll.lines); SO.roll.lines[i] = soDrawName(SO.roll.lines, i); SO.roll.n++; SO.roll.last = i; } while (auto && ++g < 20000);
  soRollRender();
}
function soRollRender() {
  const box = $('#so_roll'); if (!SO.roll) { box.innerHTML = '<div class="cc-empty">"조율 1회"를 누르면 시작합니다. 줄을 직접 눌러 그 줄만 바꿀 수도 있습니다.</div>'; return; }
  const c = soCost(SO.roll.n);
  box.innerHTML = `<div class="so-roll-lines">${SO.roll.lines.map((n, i) => `<button type="button" class="${SO.targets.includes(n) ? 'hit' : ''} ${i === SO.roll.last ? 'last' : ''}" onclick="soTune(${i})">${charDvEsc(n)}</button>`).join('')}</div>
    <div class="so-sub">조율 ${SO.roll.n.toLocaleString('ko-KR')}회${c.priced && SO.roll.n && ['영웅', '유일'].includes(SO.grade) ? ' · ' + upKina(c.kina) + ' 키나' : ''}${soRollDone() ? ' · <b class="en-ok">목표 달성!</b>' : ''}</div>`;
}

/* 캐릭터에서 불러오기 */
async function soSearch() {
  const kw = ($('#so_kw').value || '').trim(), box = $('#so_results'); $('#so_gear').innerHTML = '';
  if (!kw) { box.innerHTML = '<div class="cc-empty">닉네임을 입력해주세요.</div>'; return; }
  box.innerHTML = '<div class="cc-empty">전체 서버에서 찾는 중...</div>';
  try {
    SO.list = (await charSearchAllServers(kw, Number($('#so_race').value) || 1, window.AION2_SERVERS_LIST || [])).slice(0, 12);
    box.innerHTML = SO.list.length ? SO.list.map((c, i) => `<button type="button" class="cc-result" onclick="soPickChar(SO.list[${i}])"><b>${charDvEsc(cleanCharName(c.name))}</b><span>${charDvEsc(c.serverName)} · Lv.${c.level ?? '-'}</span></button>`).join('')
      : '<div class="cc-empty">검색 결과가 없습니다. 종족을 바꿔 다시 찾아보세요.</div>';
  } catch (e) {
    console.error(e); box.innerHTML = `<div class="cc-empty">${charErrText(e, '캐릭터를 검색하지 못했습니다. 잠시 후 다시 시도해주세요.')}</div>`;
  }
}
async function soPickChar(c) {
  const box = $('#so_gear'), mine = ++SO.pick; $('#so_results').innerHTML = ''; box.innerHTML = '<div class="cc-empty">장비를 불러오는 중...</div>';
  try {
    const b = await charLoadBasics(c); if (mine !== SO.pick) return; SO.char = b; SO.gear = b.list.filter(it => SO_SLOT[it.slotPosName]);
    const cls = b.info.profile?.className; if (SO_ACTIVE[cls]) SO.cls = cls;
    box.innerHTML = `<div class="so-sub" style="margin:0 0 7px"><b>${charDvEsc(b.info.profile?.characterName || cleanCharName(c.name))}</b> · ${charDvEsc(cls || '')} — 계산할 장비를 고르세요.</div><div class="so-gear">${SO.gear.map((it, i) => `<button type="button" data-i="${i}" onclick="soPickGear(${i})" style="color:${charGradeOf(it.grade)[1]}"><small>${charDvEsc(CC_SLOT_LABEL[it.slotPosName] || SO_SLOT[it.slotPosName])}</small>${charDvEsc(it.name)}</button>`).join('')}</div><div id="so_gear_msg"></div>`;
  } catch (e) {
    console.error(e); box.innerHTML = `<div class="cc-empty">${charErrText(e, '캐릭터 정보를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.')}</div>`;
  }
}
async function soPickGear(i) {
  const mine = ++SO.pick, it = SO.gear[i], msg = $('#so_gear_msg'), say = t => { msg.innerHTML = t ? `<div class="cc-empty">${t}</div>` : ''; };
  document.querySelectorAll('#so_gear .so-gear button').forEach(b => b.classList.toggle('on', b.dataset.i === String(i)));
  say('옵션을 불러오는 중...');
  try {
    const d = await charItemDetail(SO.char, it), cat = String(d.categoryName || '').replace(/\(.*\)/, '').trim(); if (mine !== SO.pick) return;
    const kind = SO_WEAPONS.has(cat) ? '무기' : SO_POOL[cat] ? cat : SO_SLOT[it.slotPosName];
    if (!d.subStatRandom || !d.subStatCount) { say(`${charDvEsc(it.name)}은(는) 옵션이 고정된 장비라 조율할 수 없습니다.`); return; }
    const subs = [...(d.subStats || []), ...(d.subSkills || [])].sort((a, b) => (a.added ? 1 : 0) - (b.added ? 1 : 0)).map(s => s.name);
    SO.kind = kind; SO.grade = d.gradeName || '영웅'; SO.n = Number(d.subStatCount); SO.item = it.name; SO.need = 0;
    SO.lines = subs.length ? subs : Array(SO.n).fill('');
    while (SO.lines.length < SO.n) SO.lines.push('');
    const p = soPreset();
    if (p) SO.targets = p.slice(0, SO.lines.length); else { const pool = soPool(); SO.targets = SO.lines.filter(n => pool.some(o => o.n === n && (o.s || SO_DEAL.has(n)))); }
    say(''); soRender();
    if (!p) msg.innerHTML = '<div class="cc-empty">지금 붙은 딜 옵션과 스킬은 "유지"로 미리 골라 뒀습니다. 아래에서 새로 원하는 옵션을 더 고르거나 빼세요.</div>';
  } catch (e) { console.error(e); if (mine === SO.pick) say(charErrText(e, '장비 옵션을 불러오지 못했습니다. 잠시 후 다시 시도해주세요.')); }
}
function soFromDetail(c) {
  document.querySelector('.tab[data-page="enh"]')?.click(); enSetMode('soul');
  window.scrollTo({ top: 0, behavior: 'smooth' }); soPickChar(c);
}

