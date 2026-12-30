/* ===== 다음 스펙업 추천 =====
   장비마다 '다음 한 단계'의 능력치 차이를 구하고(강화는 공식 캐릭터 API 조회, 돌파는 고정값),
   강화 시뮬레이터의 공식 확률표로 평균 비용을, 스펙 계산기의 식으로 예상 딜 상승을 계산한다. */
const UP = { c: null, name: '', rows: [], runes: [], done: [], failed: [], est: null, skipped: [], token: 0 };
// 공식 스탯 이름 → 장비 비교 계산기의 입력 키 (여기 없는 스탯은 딜 계산에 넣지 않는다)
const UP_STAT_KEY = {
  '공격력': 'attack', '추가 공격력': 'addatk', '최대 공격력': 'maxatk',
  '피해 증폭%': 'dmg', '무기 피해 증폭%': 'weapon', '치명타 피해 증폭%': 'critdmg', '전후방 피해 증폭%': 'fb', '전방 피해 증폭%': 'front', '후방 피해 증폭%': 'back',
  '강타%': 'smash', '완벽%': 'perfect', 'PVE 피해 증폭%': 'pve', '보스 피해 증폭%': 'boss', '공격력 증가%': 'atkinc', '다단 히트 적중%': 'multihit'
};
// 돌파 한 단계의 능력치는 부위마다 고정이라 조회하지 않고 이 값을 쓴다 (11/11 업데이트 노트)
const UP_BRK = (() => {
  const o = {}, put = (cats, v) => cats.split(' ').forEach(c => { o[c] = v; });
  put('대검 장검 단검 활 법서 보주 전곤 법봉 가더 권갑', { '공격력': 30, '피해 증폭%': 1 });
  put('목걸이 귀걸이 반지 팔찌 브로치', { '공격력': 20, '피해 증폭%': 1, '방어력': 40 });
  put('인장', { '무기 피해 증폭%': 1 }); put('아뮬렛', { 'PVE 피해 증폭%': 1 });
  put('투구 견갑 상의 하의 장갑 신발 망토', { '방어력': 80, '생명력': 80, '생명력 증가%': 1, '피해 내성%': 1 });
  put('허리띠', { '피해 내성%': 1 });
  return o;
})();
// 강화해도 방어력·생명력만 오르는 부위 (조회 생략)
const UP_NO_DMG = new Set(['투구', '견갑', '상의', '하의', '장갑', '신발', '망토', '허리띠']);
// 룬 강화(특수 강화 확률표): [성공 확률, 키나, 강화석]. 실패하면 룬이 파괴된다
const UP_RUNE = [[100, 5000, 200], [80, 9070, 290], [66, 19700, 520], [50, 40000, 800], [33, 84900, 1120], [25, 147000, 1470], [20, 233000, 1860], [15, 379000, 2270], [12, 563000, 2700], [10, 793000, 3170]];
const UP_PRICE_IDS = { '돌파석 (유일)': 'up_p_u', '돌파석 (영웅)': 'up_p_e', '상급 돌파석 (영웅)': 'up_p_h' };
const UP_PRICE_KEY = 'buson2-upgrade-prices';

function upKina(n) {
  n = Math.round(n || 0);
  if (n < 10000) return n.toLocaleString('ko-KR');
  const man = Math.round(n / 10000), eok = Math.floor(man / 10000), rest = man % 10000;
  return eok ? eok.toLocaleString('ko-KR') + '억' + (rest ? ' ' + rest.toLocaleString('ko-KR') + '만' : '') : man.toLocaleString('ko-KR') + '만';
}
function upRound(v) { return Math.round(v * 100) / 100; }

// 기본 능력치를 '이름(% 여부)' → 합계로 모은다 (기본 + 강화 + 돌파)
function upStatMap(d) {
  const out = {};
  (d.mainStats || []).forEach(m => {
    const pct = String(m.value).includes('%') || String(m.extra).includes('%');
    const base = m.minValue ? (specNum(m.minValue) + specNum(m.value)) / 2 : specNum(m.value);
    const k = m.name + (pct ? '%' : '');
    out[k] = (out[k] || 0) + base + specNum(m.extra);
  });
  return out;
}
function upDiff(now, next) {
  const a = upStatMap(now), b = upStatMap(next), out = {};
  Object.keys(b).forEach(k => { const v = upRound(b[k] - (a[k] || 0)); if (v) out[k] = v; });
  return out;
}
function upStepOf(it, d) {
  const e = Number(it.enchantLevel) || 0, x = Number(it.exceedLevel) || 0;
  if (e < (Number(d.maxEnchantLevel) || 0)) return { type: 'enh', from: e, to: e + 1, query: e + x + 1 };
  if (x < (Number(d.maxExceedEnchantLevel) || 0)) return { type: 'brk', from: x, to: x + 1, query: e + x + 1 };
  return null;
}
// 공식 확률표에서 다음 단계의 한 줄을 찾는다 (없으면 null)
function upCostRow(cat, grade, level, step) {
  if (step.type === 'brk') {
    const i = EN_DATA.b.m[cat]?.[grade];
    return i === undefined ? null : { row: EN_DATA.b.t[i]?.[step.from] || null, lv: '' };
  }
  const m = EN_DATA.m[cat]?.[grade]; if (!m) return null;
  const lv = m['공통'] !== undefined ? '공통' : String(level);
  return m[lv] === undefined ? null : { row: EN_DATA.t[m[lv]]?.[step.from] || null, lv };
}

async function upSearch() {
  const kw = ($('#up_kw').value || '').trim(), box = $('#up_results');
  if (!kw) { box.innerHTML = '<div class="cc-empty">닉네임을 입력해주세요.</div>'; return; }
  box.innerHTML = '<div class="cc-empty">전체 서버에서 찾는 중...</div>';
  try {
    const list = (await charSearchAllServers(kw, Number($('#up_race').value) || 1, window.AION2_SERVERS_LIST || [])).slice(0, 20);
    if (!list.length) { box.innerHTML = '<div class="cc-empty">검색 결과가 없습니다. 종족을 바꿔 다시 찾아보세요.</div>'; return; }
    UP.list = list;
    box.innerHTML = list.map((c, i) => `<button type="button" class="cc-result" onclick="upPick(UP.list[${i}])">
      <b>${charDvEsc(cleanCharName(c.name))}</b><span>${charDvEsc(c.serverName)} · Lv.${c.level ?? '-'}</span></button>`).join('');
  } catch (e) {
    console.error(e);
    box.innerHTML = `<div class="cc-empty">${charErrText(e, '캐릭터를 검색하지 못했습니다. 잠시 후 다시 시도해주세요.')}</div>`;
  }
}

function upFromDetail(c) {
  document.querySelector('.tab[data-page="upgrade"]')?.click();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  upPick(c);
}

async function upPick(c) {
  const token = ++UP.token, picked = $('#up_picked'), out = $('#up_out'), name = cleanCharName(c.name);
  const say = t => { if (token === UP.token) picked.innerHTML = `<div class="cc-empty">${charDvEsc(t)}</div>`; };
  $('#up_results').innerHTML = ''; out.innerHTML = ''; UP.c = null; if (typeof dvInit === 'function') dvInit();
  say(name + ' 정보를 불러오는 중...');
  try {
    const [b, data] = await Promise.all([charLoadBasics(c), enLoad()]);
    if (!data) throw new Error('강화 데이터 없음');
    const r = await specCollectStats(c, b, (d, t) => say(`${name} 장비를 읽는 중... (${d}/${t})`));
    // 다음 단계가 남은 장비만 한 단계 올린 능력치를 조회
    const items = r.gear.map((it, i) => ({ it, d: r.details[i], slot: CC_SLOT_LABEL[it.slotPosName] || it.slotPosName || '' }));
    if (items.length && items.every(x => !x.d)) throw Date.now() < CHAR_BLOCK_UNTIL ? charLimitError() : new Error('장비 조회 실패');
    const todo = [], done = [], failed = [];
    items.forEach(x => {
      if (!x.d) { failed.push(x); return; }
      x.step = upStepOf(x.it, x.d);
      x.cat = String(x.d.categoryName || '').replace(/\(.*\)/, '').trim();
      if (x.step) x.diff = x.step.type === 'brk' ? UP_BRK[x.cat] : UP_NO_DMG.has(x.cat) ? {} : undefined;
      (x.step ? todo : done).push(x);
    });
    let n = 0; const ask = todo.filter(x => !x.diff);
    await charMapLimit(ask, 6, async x => {
      const d = await charApi({ mode: 'item', id: x.it.id, enchantLevel: x.step.query, characterId: b.cid, serverId: b.sid, slotPos: x.it.slotPos });
      if ((d.mainStats || []).length) x.diff = upDiff(x.d, d);
      say(`${name} 다음 단계 능력치를 확인하는 중... (${++n}/${ask.length})`);
    });
    if (token !== UP.token) return;
    const rows = [], runes = [];
    todo.forEach(x => {
      if (!x.diff) { failed.push(x); return; }
      const cat = x.cat, grade = x.d.gradeName || charGradeOf(x.it.grade)[0];
      const row = { slot: x.slot, name: x.it.name, cat, grade, color: charGradeOf(x.it.grade)[1], level: x.d.level, step: x.step, diff: x.diff };
      if (cat === '룬') { row.rune = UP_RUNE[x.step.from] || null; runes.push(row); return; }
      const cost = upCostRow(cat, grade, x.d.level, x.step);
      if (cost && cost.row) {
        const st = enStage(cost.row); row.lv = cost.lv; row.tries = st.tries; row.cap = st.cap; row.kina = st.tries * cost.row[2];
        row.mats = {}; enAddMats(row.mats, cost.row, st.tries);
      }
      rows.push(row);
    });
    Object.assign(UP, { c, name, rows, runes, done, failed, skipped: r.skipped, est: upEstimate(r, b, items), wing: b.petwing?.wing || null, boards: b.info.daevanion?.boardList || [] });
    if (typeof upxHead === 'function') upxHead();
    const p = b.info.profile || {};
    picked.innerHTML = `<div class="cc-card">
      ${p.profileImage ? `<img src="${charDvEsc(p.profileImage)}" alt="" onerror="this.remove()">` : ''}
      <div><div class="cc-card-name">${charDvEsc(p.characterName || name)}</div>
      <div class="cc-card-sub">${charDvEsc(c.serverName || '')} · ${charDvEsc(p.className || '')} · Lv.${p.characterLevel ?? c.level ?? '-'}</div>
      <div class="cc-card-cp">전투력 ${Number(p.combatPower || 0).toLocaleString('ko-KR')}</div></div>
    </div>`;
    upBasisOptions(); upRender();
  } catch (e) {
    console.error(e);
    say(charErrText(e, '캐릭터 정보를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.'));
  }
}

// 스탯창 값을 모를 때 쓰는 추정치: 장비·마석·각인·데바니온·칭호·아르카나에 적힌 값만 합친다
function upEstimate(r, b, items) {
  const FLAT = new Set(['공격력', '추가 공격력']); let flat = 0;
  const addFlat = (name, v) => { if (FLAT.has(name) && !String(v).includes('%')) flat += specNum(v); };
  items.forEach(({ d }) => {
    if (!d) return;
    const m = upStatMap(d); flat += (m['공격력'] || 0) + (m['추가 공격력'] || 0);
    (d.subStats || []).forEach(s => addFlat(s.name, s.value));
    (d.magicStoneStat || []).forEach(s => addFlat(s.name, s.value));
  });
  r.arcana.forEach((it, i) => (r.details[r.gear.length + i]?.mainStats || []).forEach(s => { addFlat(s.name, s.value); addFlat(s.name, s.extra); }));
  FLAT.forEach(k => { flat += Number(r.dvStats?.[k]) || 0; });
  (b.info.title?.titleList || []).forEach(t => [...(t.equipStatList || []), ...(t.statList || [])].forEach(e => {
    const m = String(e.desc || '').match(/^(.*?)\s*\+\s*([\d.,]+)$/); if (m) addFlat(m[1].trim(), m[2]);
  }));
  const stat = t => Number((b.info.stat?.statList || []).find(s => s.type === t)?.value) || 0;
  const w = (items.find(x => Number(x.it.slotPos) === 1)?.d?.mainStats || []).find(m => m.id === 'WeaponFixingDamage' && !m.exceed);
  const pct = n => r.sum[n]?.total || 0;
  const e = { destroy: stat('Destruction'), power: stat('STR'), atkExtra: r.atk?.total || 0, weaponMin: w ? specNum(w.minValue) : 0, weaponMax: w ? specNum(w.value) : 0,
    dmg: pct('피해 증폭'), weapon: pct('무기 피해 증폭'), critDmg: pct('치명타 피해 증폭'), fb: pct('전후방 피해 증폭'), front: pct('전방 피해 증폭'), back: pct('후방 피해 증폭'),
    smash: pct('강타'), perfect: pct('완벽'), multihit: pct('다단 히트 적중'), pve: pct('PVE 피해 증폭'), boss: pct('보스 피해 증폭') };
  e.attackOn = flat * (1 + (e.destroy * 0.1 + e.power * 0.1 + e.atkExtra) / 100);
  return e;
}

// 계산 기준 목록: 공식 정보 추정 / 스펙 계산기 현재 입력값 / 저장 슬롯
function upBasisOptions() {
  const sel = $('#up_basis'); if (!sel) return;
  const prev = sel.value, now = parseNum($('#sp_attack_on').value), opts = [];
  if (now > 0) opts.push(['spec', `스펙 계산기 현재 입력값 (공격력 ${nf(now)})`]);
  for (let i = 1; i <= SPEC_SLOT_COUNT; i++) {
    const d = readSpecSlot(i); if (parseNum(d.sp_attack_on) > 0) opts.push(['slot' + i, `저장 ${i} · ${readSpecSlotName(i) || '스펙 계산기 저장값'} (공격력 ${nf(parseNum(d.sp_attack_on))})`]);
  }
  opts.push(['est', '공식 정보로 추정 (장비·데바니온 등의 합계)']);
  sel.innerHTML = opts.map(([v, t]) => `<option value="${v}">${charDvEsc(t)}</option>`).join('');
  sel.value = opts.some(o => o[0] === prev) ? prev : opts[0][0];
}
function upSpec() {
  const v = $('#up_basis').value;
  if (v === 'spec') return getSpec();
  if (v.startsWith('slot')) return specFromSnapshot(readSpecSlot(Number(v.slice(4))));
  return { ...getSpec(), ...UP.est };
}

// 능력치 차이 → 예상 딜 상승 % (스펙 계산기의 혼합 딜 기준)
function upGain(s, diff) {
  const add = {}; Object.entries(diff).forEach(([k, v]) => { const key = UP_STAT_KEY[k]; if (key) add[key] = v; });
  if (!Object.keys(add).length) return 0;
  const adj = gearCompareAdjustedSpec(s, {}, add), d = adj.delta;
  const before = totalMultiplier(s).mixedTotal, after = totalMultiplier(adj.spec, d.attack, d.addatk, d.maxatk).mixedTotal;
  const multi = add.multihit ? multihitExpected(s.multihit + add.multihit) / multihitExpected(s.multihit) : 1;
  return before > 0 ? (after * multi / before - 1) * 100 : 0;
}
function upDiffText(diff) {
  const one = ([k, v]) => `${charDvEsc(k.replace(/%$/, ''))} ${v > 0 ? '+' : ''}${v.toLocaleString('ko-KR')}${k.endsWith('%') ? '%' : ''}`;
  const used = [], rest = [];
  Object.entries(diff).forEach(e => (UP_STAT_KEY[e[0]] ? used : rest).push(one(e)));
  return { used: used.join(' · '), rest: rest.join(' · ') };
}
function upCostOf(r) {
  let total = r.kina; const missing = [], parts = [];
  Object.entries(r.mats).forEach(([n, q]) => {
    const id = UP_PRICE_IDS[n], p = id ? parseNum($('#' + id).value) : 0;
    if (p > 0) total += q * p; else if (id) missing.push(n);
    parts.push(`${charDvEsc(n)} ${rcNum(q)}개${p > 0 ? ` (${upKina(q * p)})` : ''}`);
  });
  return { total, missing, parts };
}
function upStepText(r) { return `${r.step.type === 'brk' ? '돌파 ' : '강화 +'}${r.step.from} → ${r.step.type === 'brk' ? '' : '+'}${r.step.to}`; }

function upRender() {
  const out = $('#up_out'); if (typeof dvQueue === 'function') dvQueue(); if (!out || !UP.c) return;
  const s = upSpec(), est = $('#up_basis').value === 'est', sort = $('#up_sort').value, round = v => upRound(v).toLocaleString('ko-KR');
  if (!(s.attackOn > 0)) { out.innerHTML = '<div class="up-warn">공격력을 알 수 없어 계산하지 못했습니다. 스펙 계산기에 스탯창 공격력을 넣고 다시 와주세요.</div>'; return; }
  const all = UP.rows.map((r, i) => ({ ...r, i, gain: upGain(s, r.diff), cost: r.mats ? upCostOf(r) : null }));
  const list = all.filter(r => r.gain > 0.0005 && r.cost), noCost = all.filter(r => r.gain > 0.0005 && !r.cost), noGain = all.filter(r => !(r.gain > 0.0005));
  if (typeof upExtraRows === 'function') list.push(...upExtraRows(s));
  list.forEach(r => { r.per = r.cost.total / r.gain; });
  list.sort((a, b) => sort === 'gain' ? b.gain - a.gain || a.per - b.per : sort === 'cost' ? a.cost.total - b.cost.total || b.gain - a.gain : a.per - b.per);
  const missing = [...new Set(list.flatMap(r => r.cost.missing))];
  const env = `${s.direction === 'front' ? '전방' : '후방'} ${round(s.fbRate)}%${s.solo ? ' · 1인 모드' : ''} · 치명타율 ${round(s.critRate)}% · 보스 강타 저항 ${round(s.smashResist)}%${s.partyDmg || s.partySmash ? ' · 파티 버프 반영' : ' · 파티 버프 없음'}`;

  let html = `<div class="up-base"><b>계산에 쓴 스탯${est ? ' (추정)' : ''}</b> 공격력 ${nf(s.attackOn)} · 피해 증폭 ${round(s.dmg)}% · 무기 피해 증폭 ${round(s.weapon)}% · 치명타 피해 증폭 ${round(s.critDmg)}% · PVE ${round(s.pve)}% · 보스 ${round(s.boss)}% · 강타 ${round(s.smash)}% · 완벽 ${round(s.perfect)}%<br>
    <b>전투 환경</b> ${env} <a href="/spec/" style="color:#91a7ff" onclick="document.querySelector('.tab[data-page=spec]').click();window.scrollTo(0,0);return false">스펙 계산기에서 바꾸기 →</a>
    ${est ? '<br>공식 정보에는 펫·날개·스킬 패시브 몫이 없어 실제 스탯창보다 낮게 잡힙니다. 그만큼 예상 딜이 실제보다 조금 높게 나올 수 있습니다. 스탯창 값을 스펙 계산기에 넣고 "내 스탯"을 바꾸면 더 정확합니다.' : '<br>불러온 캐릭터의 스탯창 값이 맞는지 확인하세요. 다른 캐릭터를 볼 때는 "내 스탯"을 공식 정보 추정으로 바꾸면 됩니다.'}</div>`;
  if (missing.length) html += `<div class="up-warn"><b>${missing.map(charDvEsc).join(', ')}</b> 시세를 넣지 않아 그만큼 비용이 빠져 있습니다. 거래소 시세를 넣으면 순위가 정확해집니다.</div>`;

  html += list.length ? `<div class="up-list">${list.map((r, k) => {
    const hide = k >= 12 && !UP.all; if (r.extra) return upExtraHtml(r, k, hide);
    const t = upDiffText(r.diff), c = r.cost;
    return `<div class="up-row ${k === 0 ? 'best' : ''}${hide ? ' hide' : ''}">
      <div class="up-rank">${k + 1}</div>
      <div><div class="up-slot">${charDvEsc(r.slot)} · ${charDvEsc(r.grade)}</div>
        <div class="up-name" style="color:${r.color}">${charDvEsc(r.name)}</div>
        <div class="up-step"><span class="tag ${r.step.type}">${upStepText(r)}</span>${t.used}${t.rest ? ` <i>· ${t.rest}</i>` : ''}</div></div>
      <div class="up-gain"><small>예상 딜</small><b>+${r.gain.toFixed(2)}%</b></div>
      <div class="up-cost"><small>평균 비용${c.missing.length ? ' (시세 제외)' : ''}</small><b>${upKina(c.total)} 키나</b>
        <span>키나 ${upKina(r.kina)}${c.parts.length ? ' + ' + c.parts.join(' · ') : ''}<br>평균 ${r.tries.toFixed(1)}회 시도${r.cap > 1 ? ` · 늦어도 ${r.cap}회째 성공` : ''}</span></div>
      <div class="up-per"><small>딜 1%당</small><b>${upKina(r.per)} 키나</b></div>
      <button type="button" class="up-sim" onclick="upOpenSim(${r.i})">강화 시뮬</button>
    </div>`;
  }).join('')}</div>${list.length > 12 ? `<button type="button" class="wg-more" onclick="UP.all=!UP.all;upRender()">${UP.all ? '12위까지만 보기' : `나머지 ${list.length - 12}개도 보기`}</button>` : ''}` : '<div class="up-warn">지금 장비에서는 한 단계 올려 딜이 오르는 강화·돌파가 없습니다.</div>';
  if (typeof upExtraNotice === 'function') html = html.replace('<div class="up-list">', upExtraNotice() + '<div class="up-list">');

  const li = r => { const t = upDiffText(r.diff); return `<li><b>${charDvEsc(r.slot)}</b> ${upStepText(r)} — ${[t.used, t.rest].filter(Boolean).join(' · ') || (UP_NO_DMG.has(r.cat) ? '방어력·생명력' : '이번 단계는 오르는 능력치 없음')}${r.cost ? ` · 평균 ${upKina(r.cost.total)} 키나` : ''}</li>`; };
  if (noCost.length) html += `<div class="up-warn"><b>공식 확률표에서 비용을 찾지 못한 강화</b><br>${noCost.map(r => `${charDvEsc(r.slot)} ${charDvEsc(r.name)} ${upStepText(r)}: 예상 딜 +${r.gain.toFixed(2)}%`).join('<br>')}</div>`;
  if (UP.runes.length) html += `<details class="up-more" open><summary>룬 강화는 순위에서 뺐습니다 (실패하면 파괴)</summary><ul>${UP.runes.map(r => { const t = upDiffText(r.diff); return `<li><b>${charDvEsc(r.slot)}</b> ${charDvEsc(r.name)} ${upStepText(r)} — ${[t.used, t.rest].filter(Boolean).join(' · ')} · 예상 딜 +${upGain(s, r.diff).toFixed(2)}%${r.rune ? ` · 성공 확률 ${r.rune[0]}% · 1회 ${upKina(r.rune[1])} 키나` : ''}</li>`; }).join('')}</ul></details>`;
  if (noGain.length) html += `<details class="up-more"><summary>딜 계산에 잡히지 않는 강화 ${noGain.length}개 (방어구·관통 등)</summary><ul>${noGain.map(li).join('')}</ul></details>`;
  if (UP.done.length) html += `<details class="up-more"><summary>더 올릴 단계가 없는 장비 ${UP.done.length}개</summary><ul>${UP.done.map(x => `<li><b>${charDvEsc(x.slot)}</b> ${ccItemText(x.it)}</li>`).join('')}</ul></details>`;
  if (UP.failed.length) html += `<div class="up-warn">불러오지 못한 장비: ${UP.failed.map(x => charDvEsc(x.slot)).join(', ')}. 캐릭터를 다시 고르면 다시 시도합니다.</div>`;
  if (est && UP.skipped.some(t => t.startsWith('데바니온 효과'))) html += '<div class="up-warn">데바니온 효과를 불러오지 못해 추정 스탯이 더 낮게 잡혔습니다. 캐릭터를 다시 고르면 다시 시도합니다.</div>';
  out.innerHTML = html;
}

function upPrices() {
  try { localStorage.setItem(UP_PRICE_KEY, JSON.stringify(Object.values(UP_PRICE_IDS).map(id => parseNum($('#' + id).value)))); } catch (e) {}
  upRender();
}
// 강화 시뮬레이터를 같은 장비·단계로 연다
async function upOpenSim(i) {
  const r = UP.rows[i]; if (!r || !await enLoad()) return;
  document.querySelector('.tab[data-page="enh"]')?.click();
  await enInit();
  EN.group = Object.keys(EN_DATA.groups).find(g => EN_DATA.groups[g].includes(r.cat)) || EN.group; EN.cat = r.cat; EN.grade = r.grade; EN.lv = r.lv || '';
  const price = (from, to) => { const v = parseNum($('#' + from).value); if (v) $('#' + to).value = v.toLocaleString('ko-KR'); };
  price(r.grade === '유일' ? 'up_p_u' : 'up_p_e', 'en_price'); price('up_p_h', 'en_price2');
  enSetMode(r.step.type === 'brk' ? 'brk' : 'enh');
  $('#en_group').value = EN.group; $('#en_from').value = r.step.from; $('#en_to').value = r.step.to; enSetRange();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function upOpen() { upBasisOptions(); upRender(); }
(function () {
  try { const p = JSON.parse(localStorage.getItem(UP_PRICE_KEY) || '[]'); Object.values(UP_PRICE_IDS).forEach((id, i) => { if (Number(p[i]) > 0) $('#' + id).value = Number(p[i]).toLocaleString('ko-KR'); }); } catch (e) {}
  upBasisOptions();
})();
