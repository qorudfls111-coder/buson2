/* ===== BUSON2 공식 AION2 캐릭터 검색 ===== */

const CHAR_API = 'https://gdunbidwaksdddgfkbcw.supabase.co/functions/v1/smooth-api';
// 공식 서버는 짧은 시간에 요청이 몰리면 조회를 막는다(429).
// 같은 조회는 5분 동안 다시 보내지 않고, 연속으로 막히면 20초 동안은 요청을 더 보내지 않는다
const CHAR_API_CACHE = new Map(), CHAR_API_TTL = 5 * 60 * 1000;
let CHAR_LIMIT_HITS = 0, CHAR_BLOCK_UNTIL = 0;
function charLimitError() { const e = new Error('캐릭터 조회 제한'); e.limited = true; return e; }
function charErrText(e, fallback) { return e?.limited ? '공식 캐릭터 서버에 요청이 몰려 잠시 조회가 막혔습니다. 몇 분 뒤에 다시 시도해주세요.' : fallback; }
async function charFetchJson(query) {
  if (Date.now() < CHAR_BLOCK_UNTIL) throw charLimitError();
  const r = await fetch(CHAR_API + '?' + query);
  const j = await r.json().catch(() => null);
  if (r.status === 429 || j?.status === 429) {
    if (++CHAR_LIMIT_HITS >= 3) CHAR_BLOCK_UNTIL = Date.now() + 20000;
    throw charLimitError();
  }
  if (!r.ok || !j) throw new Error('캐릭터 조회 실패');
  CHAR_LIMIT_HITS = 0;
  return j;
}
function charApi(params) {
  const q = new URLSearchParams(params); q.sort();
  const key = q.toString(), hit = CHAR_API_CACHE.get(key);
  if (hit && Date.now() - hit.t < CHAR_API_TTL) return hit.p;
  const p = charFetchJson(key).then(j => { if (j.success === false) CHAR_API_CACHE.delete(key); return j; }, e => { CHAR_API_CACHE.delete(key); throw e; });
  CHAR_API_CACHE.set(key, { t: Date.now(), p });
  return p;
}
async function charMapLimit(arr, limit, fn) {
  const out = new Array(arr.length); let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, arr.length) }, async () => {
    while (next < arr.length) { const k = next++; try { out[k] = await fn(arr[k], k); } catch (e) { out[k] = null; } }
  }));
  return out;
}
async function charSearchServer(keyword, race, serverId) {
  const json = await charApi({ keyword, race, serverId });
  if (!json.success) throw new Error('캐릭터 조회 실패');
  return Array.isArray(json.data?.list) ? json.data.list : [];
}
// 서버를 고르지 않으면 해당 종족의 모든 서버를 조회해 합친다
// (중계 함수가 serverId 없이 검색을 지원하면 한 번의 요청으로 끝난다)
async function charSearchAllServers(keyword, race, allServers, onProgress) {
  try {
    const json = await charApi({ keyword, race });
    if (json.success && Array.isArray(json.data?.list)) return charSortResults(json.data.list, keyword);
  } catch (e) { if (e.limited) throw e; }
  const servers = allServers.filter(s => s.race === Number(race));
  let done = 0;
  const lists = await charMapLimit(servers, 7, async s => {
    const list = await charSearchServer(keyword, race, s.id);
    onProgress && onProgress(++done, servers.length);
    return list;
  });
  if (lists.every(l => l === null)) throw Date.now() < CHAR_BLOCK_UNTIL ? charLimitError() : new Error('캐릭터 조회 실패');
  return charSortResults(lists.flat().filter(Boolean), keyword);
}
function charSortResults(list, keyword) {
  const plain = t => String(t || '').replace(/<[^>]+>/g, '');
  const key = String(keyword).trim();
  return list.sort((a, b) =>
    (plain(b.name) === key) - (plain(a.name) === key) ||
    (Number(b.level) || 0) - (Number(a.level) || 0));
}

/* 검색한 캐릭터 → 버스온2 계산기 연결 */
function charIdOf(c) { let id = c.characterId || ''; try { id = decodeURIComponent(id); } catch (e) {} return id; }
async function charLoadBasics(c) {
  const cid = charIdOf(c), sid = String(c.serverId);
  const [info, eq] = await Promise.all([
    charApi({ mode: 'info', characterId: cid, serverId: sid }),
    charApi({ mode: 'equipment', characterId: cid, serverId: sid })
  ]);
  return { cid, sid, info, list: eq.equipment?.equipmentList || [], skills: eq.skill?.skillList || [], petwing: eq.petwing || null };
}
function charItemDetail(b, it) {
  // 공식 API는 강화 + 돌파를 더한 값을 enchantLevel로 받아야 돌파 효과까지 알려준다
  return charApi({ mode: 'item', id: it.id, enchantLevel: (Number(it.enchantLevel) || 0) + (Number(it.exceedLevel) || 0), characterId: b.cid, serverId: b.sid, slotPos: it.slotPos });
}
function charBusy(btn, on, text) {
  if (on) { btn.dataset.label = btn.textContent; btn.textContent = text || '불러오는 중...'; btn.disabled = true; }
  else { btn.textContent = btn.dataset.label || btn.textContent; btn.disabled = false; }
}

// 스펙 계산기의 % 입력칸 ← 공식 스탯 이름
const SPEC_IMPORT_FIELDS = [
  ['sp_dmg', '피해 증폭'], ['sp_weapon', '무기 피해 증폭'], ['sp_critdmg', '치명타 피해 증폭'],
  ['sp_fb', '전후방 피해 증폭'], ['sp_front', '전방 피해 증폭'], ['sp_back', '후방 피해 증폭'], ['sp_smash', '강타'],
  ['sp_perfect', '완벽'], ['sp_multihit', '다단 히트 적중'], ['sp_pve', 'PVE 피해 증폭'], ['sp_boss', '보스 피해 증폭']
];
const SPEC_IMPORT_STATS = new Set(SPEC_IMPORT_FIELDS.map(f => f[1]));
function specNum(v) { const n = parseFloat(String(v ?? '').replace(/[^\d.\-]/g, '')); return Number.isFinite(n) ? n : 0; }
// "피해 증폭 +10%" / "PVE 피해 증폭 +5.5%" 형태
function specParsePlus(desc) { const m = String(desc || '').match(/^(.*?)\s*\+\s*([\d.,]+)\s*%$/); return m ? [m[1].trim(), specNum(m[2])] : null; }

// 장비·마석·데바니온·칭호·아르카나 세트·주신 스탯에서 % 스탯을 모은다 (출처별 내역 포함)
async function specCollectStats(c, b, onProgress) {
  const sum = {}; const add = (stat, src, v) => {
    if (!SPEC_IMPORT_STATS.has(stat) || !v) return;
    sum[stat] = sum[stat] || { total: 0, src: {} };
    sum[stat].total += v; sum[stat].src[src] = (sum[stat].src[src] || 0) + v;
  };
  // 파괴·위력을 뺀 '공격력 증가 %' (데바니온 + 장비 각인 + 칭호)
  const atk = { total: 0, src: {} };
  const addAtk = (src, v) => { if (!v) return; atk.total += v; atk.src[src] = (atk.src[src] || 0) + v; };
  const skipped = []; let dvStats = null;
  const gear = b.list.filter(it => Number(it.slotPos) < 40);
  const arcana = b.list.filter(it => Number(it.slotPos) >= 41);
  let done = 0; const total = gear.length + arcana.length;
  const details = await charMapLimit([...gear, ...arcana], 6, async it => { const d = await charItemDetail(b, it); onProgress && onProgress(++done, total); return d; });
  gear.forEach((it, i) => {
    const d = details[i]; if (!d) return;
    (d.mainStats || []).forEach(m => {
      if (!String(m.value).includes('%') && !String(m.extra).includes('%')) return;
      const v = specNum(m.value) + specNum(m.extra);
      if (m.name === '공격력 증가') addAtk('장비 기본', v);
      else add(m.name, m.exceed ? '돌파' : '장비 기본', v);
    });
    (d.surpassStats || []).forEach(m => { if (String(m.value).includes('%')) add(m.name, '잠재력', specNum(m.value)); });
    (d.subStats || []).forEach(m => {
      if (!String(m.value).includes('%')) return;
      if (m.name === '공격력 증가') addAtk('영혼 각인', specNum(m.value));
      else add(m.name, '영혼 각인', specNum(m.value));
    });
    // 마석의 증폭 계열 수치는 +100 = 1%
    (d.magicStoneStat || []).forEach(m => { if (/증폭/.test(m.name)) add(m.name, '마석', specNum(m.value) / 100); });
  });
  // 열쇠·모래시계·주사위·등불에 붙은 스탯 옵션
  arcana.forEach((it, i) => (details[gear.length + i]?.mainStats || []).forEach(m => {
    if (String(m.value).includes('%') || String(m.extra).includes('%')) add(m.name, '아르카나 옵션', specNum(m.value) + specNum(m.extra));
  }));
  const sets = new Map();
  arcana.forEach((it, i) => { const s = details[gear.length + i]?.set; if (s && s.id && !sets.has(s.id)) sets.set(s.id, s); });
  sets.forEach(s => (s.bonuses || []).forEach(bn => {
    if (Number(bn.degree) > Number(s.equippedCount)) return;
    (bn.descriptions || []).join(', ').split(',').map(x => x.trim()).forEach(part => {
      const m = part.match(/^(.*?)\s*(-?[\d.]+)%(?:\s*증가)?$/);
      if (!m) return;
      if (/때|동안|시 /.test(m[1])) {
        const stat = m[1].replace(/^.*(?:때|동안)\s*/, '').trim();
        if (!SPEC_IMPORT_STATS.has(stat)) return;
        // '생명력이 N% 이상일 때'처럼 전투 중 대부분 켜져 있는 조건은 포함, 그 외 조건은 제외
        if (/이상일 때/.test(m[1])) add(stat, '아르카나 세트(조건부)', specNum(m[2]));
        else skipped.push(`${s.name} ${bn.degree}세트: ${part} (조건부라 제외)`);
        return;
      }
      add(m[1].trim(), '아르카나 세트', specNum(m[2]));
    });
  }));
  (b.info.title?.titleList || []).forEach(t => [...(t.equipStatList || []), ...(t.statList || [])].forEach(e => { const p = specParsePlus(e.desc); if (!p) return; if (p[0] === '공격력 증가') addAtk('칭호', p[1]); else add(p[0], '칭호', p[1]); }));
  (b.info.stat?.statList || []).forEach(st => (st.statSecondList || []).forEach(x => { const p = specParsePlus(x); if (p) add(p[0], '주신 스탯', p[1]); }));
  try {
    const dv = await charFetchDaevanion(c, b.info.daevanion?.boardList || []);
    if (dv) {
      Object.entries(dv.stats).forEach(([k, v]) => {
        if (!k.endsWith(' (%)')) return;
        if (k === '공격력 증가 (%)') addAtk('데바니온', v); else add(k.replace(' (%)', ''), '데바니온', v);
      });
      atk.ok = true; dvStats = dv.stats;
    } else skipped.push('데바니온 효과 (불러오기 실패)');
  } catch (e) { skipped.push('데바니온 효과 (불러오기 실패)'); }
  return { sum, atk, skipped, gear, arcana, details, dvStats };
}

function specRenderImportReport(name, r) {
  const box = document.getElementById('sp_import_report'); if (!box) return;
  const round = v => Math.round(v * 100) / 100;
  const rows = SPEC_IMPORT_FIELDS.map(([id, stat]) => {
    const s = r.sum[stat];
    const detail = s ? Object.entries(s.src).map(([k, v]) => `<span>${k} ${round(v)}%</span>`).join('') : '<span class="none">해당 없음</span>';
    return `<tr><th>${stat}</th><td><b>${s ? round(s.total) : 0}%</b></td><td class="sp-imp-src">${detail}</td></tr>`;
  }).join('');
  const atkRow = r.atk?.ok ? `<tr><th>공격력 증가<br><small style="color:#8fa6bd;font-weight:600">파괴·위력 제외</small></th><td><b>${round(r.atk.total)}%</b></td><td class="sp-imp-src">${Object.entries(r.atk.src).map(([k, v]) => `<span>${k} ${round(v)}%</span>`).join('') || '<span class="none">해당 없음</span>'}<span>→ 입력칸에 자동으로 넣음</span></td></tr>` : '';
  box.innerHTML = `<div class="sp-imp">
    <div class="sp-imp-head"><b>📋 ${charDvEsc(name)} % 스탯 참고표 (공식 정보 합산)</b><button type="button" onclick="document.getElementById('sp_import_report').innerHTML=''">닫기</button></div>
    <div class="an-calc-wrap m-fit"><table class="sp-imp-table"><thead><tr><th>스탯</th><th>공식 정보 합계</th><th>출처별 내역</th></tr></thead><tbody>${atkRow}${rows}</tbody></table></div>
    <div class="sp-imp-note">
      <b>% 입력칸에는 게임 스탯창(스탯 정보 → 세부 스탯) 값을 그대로 넣어주세요.</b> 이 표는 공식 캐릭터 정보로 모은 값이라 <b>스킬 패시브 효과, 펫(종족 이해도) 옵션, 날개 효과, 장착하지 않은 칭호의 보유 효과</b>가 빠져 실제보다 낮습니다. 게임 값과의 차이가 곧 이 출처들의 몫이니, 어디서 올랐는지 확인하는 용도로 쓰세요.<br>
      돌파 효과(11/11부터 피해 증폭)와 잠재력도 출처별로 나눠 보여줍니다. 마석의 증폭 수치는 +100 = 1%로 계산했습니다. 아르카나 세트의 "생명력 N% 이상일 때" 효과는 포함했고, 신석 효과(확률 발동)는 제외했습니다.
      ${r.skipped.length ? '<br>제외: ' + r.skipped.map(charDvEsc).join(' · ') : ''}
    </div></div>`;
}

async function charImportToSpec(c, btn) {
  charBusy(btn, true);
  try {
    const b = await charLoadBasics(c);
    const stats = b.info.stat?.statList || [];
    const statOf = t => Number(stats.find(s => s.type === t)?.value) || 0;
    let wmin = 0, wmax = 0;
    const weapon = b.list.find(it => Number(it.slotPos) === 1);
    if (weapon) {
      const d = await charItemDetail(b, weapon);
      const w = (d?.mainStats || []).find(m => m.id === 'WeaponFixingDamage' && !m.exceed);
      if (w) { wmin = parseNum(w.minValue); wmax = parseNum(w.value); }
    }

    const r = await specCollectStats(c, b, (d, t) => { btn.textContent = '장비 옵션 모으는 중... (' + d + '/' + t + ')'; });
    const put = (id, v) => { const el = document.getElementById(id); if (el) { el.value = String(v); if (el.classList.contains('num-comma') || el.classList.contains('money')) formatMoneyInput(el); } };
    put('sp_power', statOf('STR'));
    put('sp_destroy', statOf('Destruction'));
    if (wmin) put('sp_weapon_min', wmin);
    if (wmax) put('sp_weapon_max', wmax);
    if (r.atk?.ok) put('sp_atk_inc', Math.round(r.atk.total * 10) / 10);
    if (typeof hcFromStats === 'function') hcFromStats(stats, b.info.profile?.className);
    const name = cleanCharName(c.name);
    specRenderImportReport(name, r);
    document.querySelector('.tab[data-page="spec"]')?.click();
    try { if (typeof calcSpec === 'function') calcSpec(); } catch (e) { console.warn(e); }
    document.getElementById('sp_import_report')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    alert(name + '의 위력·파괴·주무기 공격력' + (r.atk?.ok ? '·그 외 공격력 증가 %' : '') + '를 스펙 계산기에 넣었습니다.\n\n' +
      '스탯창 공격력과 피해 증폭·강타 같은 % 스탯은 게임 스탯창(세부 스탯) 값을 직접 넣어주세요. 위쪽 참고표에서 장비·마석·데바니온 등 출처별 몫을 확인할 수 있습니다.');
  } catch (e) {
    console.error(e);
    alert(charErrText(e, '캐릭터 정보를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.'));
  } finally { charBusy(btn, false); }
}

const CHAR_ARCANA_TYPES = [['성배', 'grail'], ['양피지', 'parchment'], ['나침반', 'compass'], ['종', 'bell'], ['거울', 'mirror'], ['천칭', 'scale']];
// 공식 장비 슬롯 번호 → 아르카나 계산기 장비 칸 (투구·견갑·상의·하의·장갑·망토·신발 / 목걸이·귀걸이1·2 / 반지1·2)
const CHAR_GEAR_SLOTS = { 3: ['armor', 0], 4: ['armor', 1], 5: ['armor', 2], 6: ['armor', 3], 7: ['armor', 4], 19: ['armor', 5], 8: ['armor', 6], 10: ['accessory', 0], 11: ['accessory', 1], 12: ['accessory', 2], 13: ['ring', 0], 14: ['ring', 1] };
/* ===== 캐릭터 비교 ===== */
const CC = { a: null, b: null };
const CC_SLOT_LABEL = { MainHand: '주무기', SubHand: '보조무기', Helmet: '투구', Shoulder: '견갑', Torso: '흉갑', Pants: '각반', Gloves: '장갑', Boots: '장화', Cape: '망토', Necklace: '목걸이', Earring1: '귀걸이 1', Earring2: '귀걸이 2', Ring1: '반지 1', Ring2: '반지 2', Bracelet1: '팔찌 1', Bracelet2: '팔찌 2', Brooch1: '브로치 1', Brooch2: '브로치 2', Belt: '허리띠', Pendant: '펜던트', Amulet: '아뮬렛', Rune1: '룬 1', Rune2: '룬 2', Seal1: '인장 1', Seal2: '인장 2' };
const CC_MAIN_STATS = [['STR', '위력'], ['DEX', '민첩'], ['AGI', '정확'], ['WIS', '의지'], ['INT', '지식'], ['CON', '체력']];
const CC_GOD_STATS = [['Justice', '정의[네자칸]'], ['Freedom', '자유[바이젤]'], ['Illusion', '환상[카이시넬]'], ['Life', '생명[유스티엘]'], ['Time', '시간[시엘]'], ['Destruction', '파괴[지켈]'], ['Death', '죽음[트리니엘]'], ['Wisdom', '지혜[루미엘]'], ['Destiny', '운명[마르쿠탄]'], ['Space', '공간[이스라펠]']];

async function ccSearch(slot) {
  const kw = (document.getElementById('cc_kw_' + slot).value || '').trim();
  const race = Number(document.getElementById('cc_race_' + slot).value) || 1;
  const box = document.getElementById('cc_results_' + slot);
  if (!kw) { box.innerHTML = '<div class="cc-empty">닉네임을 입력해주세요.</div>'; return; }
  box.innerHTML = '<div class="cc-empty">전체 서버에서 찾는 중...</div>';
  try {
    const list = (await charSearchAllServers(kw, race, window.AION2_SERVERS_LIST || [])).slice(0, 20);
    if (!list.length) { box.innerHTML = '<div class="cc-empty">검색 결과가 없습니다.</div>'; return; }
    window['__cc_list_' + slot] = list;
    box.innerHTML = list.map((c, i) => `<button type="button" class="cc-result" onclick="ccPick('${slot}', window['__cc_list_${slot}'][${i}])">
      <b>${charDvEsc(cleanCharName(c.name))}</b><span>${charDvEsc(c.serverName)} · Lv.${c.level ?? '-'}</span></button>`).join('');
  } catch (e) {
    console.error(e);
    box.innerHTML = `<div class="cc-empty">${charErrText(e, '캐릭터를 검색하지 못했습니다. 잠시 후 다시 시도해주세요.')}</div>`;
  }
}

async function ccPick(slot, c) {
  document.getElementById('cc_results_' + slot).innerHTML = '';
  const box = document.getElementById('cc_picked_' + slot);
  box.innerHTML = `<div class="cc-empty">${charDvEsc(cleanCharName(c.name))} 정보를 불러오는 중...</div>`;
  try {
    const b = await charLoadBasics(c);
    CC[slot] = { c, ...b };
    const p = b.info.profile || {};
    box.innerHTML = `<div class="cc-card">
      ${p.profileImage ? `<img src="${charDvEsc(p.profileImage)}" alt="" onerror="this.remove()">` : ''}
      <div><div class="cc-card-name">${charDvEsc(p.characterName || cleanCharName(c.name))}</div>
      <div class="cc-card-sub">${charDvEsc(c.serverName || '')} · ${charDvEsc(p.className || '')} · Lv.${p.characterLevel ?? c.level ?? '-'}</div>
      <div class="cc-card-cp">전투력 ${Number(p.combatPower || 0).toLocaleString('ko-KR')}</div></div>
      <button type="button" class="cc-clear" onclick="ccClear('${slot}')" title="지우기">✕</button>
    </div>`;
  } catch (e) {
    console.error(e);
    CC[slot] = null;
    box.innerHTML = `<div class="cc-empty">${charErrText(e, '캐릭터 정보를 불러오지 못했습니다.')}</div>`;
  }
  ccRender();
}
function ccClear(slot) {
  CC[slot] = null;
  document.getElementById('cc_picked_' + slot).innerHTML = '<div class="cc-empty">비교할 캐릭터를 검색해서 고르세요.</div>';
  ccRender();
}
function ccAddFromDetail(c) {
  const slot = !CC.a ? 'a' : (!CC.b ? 'b' : 'b');
  document.querySelector('.tab[data-page="charcmp"]')?.click();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  ccPick(slot, c);
}

// 숫자 비교 행: 큰 쪽 강조, 차이(B − A) 표시
function ccNumRow(label, a, b, unit) {
  const na = Number(a), nb = Number(b), ok = Number.isFinite(na) && Number.isFinite(nb);
  const fmt = v => Number.isFinite(Number(v)) ? Number(v).toLocaleString('ko-KR') + (unit || '') : (v ?? '-');
  const d = ok ? nb - na : null;
  return `<tr><th>${label}</th>
    <td class="${ok && na > nb ? 'win' : ''}">${fmt(a)}</td>
    <td class="${ok && nb > na ? 'win' : ''}">${fmt(b)}</td>
    <td class="cc-diff ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d === null ? '' : d === 0 ? '=' : (d > 0 ? '+' : '') + (Math.round(d * 100) / 100).toLocaleString('ko-KR') + (unit || '')}</td></tr>`;
}
function ccTextRow(label, a, b, scoreA, scoreB) {
  return `<tr><th>${label}</th><td class="${scoreA > scoreB ? 'win' : ''}">${a || '-'}</td><td class="${scoreB > scoreA ? 'win' : ''}">${b || '-'}</td><td></td></tr>`;
}
function ccSection(title, rows) {
  const A = cleanCharName(CC.a.info.profile?.characterName || CC.a.c.name), B = cleanCharName(CC.b.info.profile?.characterName || CC.b.c.name);
  return `<div class="cc-sec-title">${title}</div><div class="an-calc-wrap m-fit"><table class="cc-table">
    <thead><tr><th>항목</th><th><span class="cc-badge a">A</span> ${charDvEsc(A)}</th><th><span class="cc-badge b">B</span> ${charDvEsc(B)}</th><th>차이 (B−A)</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}
function ccItemText(it) {
  if (!it) return '';
  const [, color] = charGradeOf(it.grade);
  return `<span style="color:${color};font-weight:800">${Number(it.enchantLevel) > 0 ? '+' + it.enchantLevel + ' ' : ''}${charDvEsc(it.name)}</span>${Number(it.exceedLevel) > 0 ? ` <small class="cc-exceed">돌파 ${it.exceedLevel}</small>` : ''}`;
}
function ccRender() {
  const box = document.getElementById('cc_result');
  if (!box) return;
  if (!CC.a || !CC.b) { box.innerHTML = CC.a || CC.b ? '<div class="cc-empty" style="margin-top:14px">나머지 한 캐릭터도 골라주세요.</div>' : ''; return; }
  const A = CC.a, B = CC.b, pa = A.info.profile || {}, pb = B.info.profile || {};
  const stat = (x, t) => Number((x.info.stat?.statList || []).find(s => s.type === t)?.value) || 0;
  const dvSum = x => (x.info.daevanion?.boardList || []).reduce((t, b) => t + (Number(b.open) > 0 ? Number(b.openNodeCount) || 0 : 0), 0);
  let html = '';

  html += ccSection('📋 기본 정보',
    ccTextRow('서버 · 직업', `${charDvEsc(A.c.serverName || '')} · ${charDvEsc(pa.className || '')}`, `${charDvEsc(B.c.serverName || '')} · ${charDvEsc(pb.className || '')}`, 0, 0) +
    ccNumRow('레벨', pa.characterLevel, pb.characterLevel) +
    ccNumRow('전투력', pa.combatPower, pb.combatPower) +
    ccNumRow('아이템 레벨', stat(A, 'ItemLevel'), stat(B, 'ItemLevel')) +
    ccNumRow('데바니온 개방 노드', dvSum(A), dvSum(B)) +
    ccNumRow('보유 칭호', A.info.title?.ownedCount || 0, B.info.title?.ownedCount || 0) +
    ccTextRow('날개', ccItemText(A.petwing?.wing), ccItemText(B.petwing?.wing), Number(A.petwing?.wing?.enchantLevel) || 0, Number(B.petwing?.wing?.enchantLevel) || 0) +
    ccNumRow('펫 레벨', A.petwing?.pet?.level ?? '-', B.petwing?.pet?.level ?? '-'));

  html += ccSection('💪 주요 스탯', CC_MAIN_STATS.map(([t, n]) => ccNumRow(n, stat(A, t), stat(B, t))).join(''));
  html += ccSection('✨ 주신 스탯', CC_GOD_STATS.map(([t, n]) => ccNumRow(n, stat(A, t), stat(B, t))).join(''));

  const bySlot = x => Object.fromEntries(x.list.map(it => [it.slotPosName, it]));
  const ea = bySlot(A), eb = bySlot(B);
  const score = it => it ? (Number(it.enchantLevel) || 0) + (Number(it.exceedLevel) || 0) * 10 : -1;
  html += ccSection('🛡️ 장비 (강화 · 돌파)', Object.keys(CC_SLOT_LABEL).filter(k => ea[k] || eb[k])
    .map(k => ccTextRow(CC_SLOT_LABEL[k], ccItemText(ea[k]), ccItemText(eb[k]), score(ea[k]), score(eb[k]))).join(''));
  const arc = x => x.list.filter(it => Number(it.slotPos) >= 41).sort((p, q) => Number(p.slotPos) - Number(q.slotPos));
  const aa = arc(A), ab = arc(B);
  if (aa.length || ab.length) {
    html += ccSection('🔮 아르카나', Array.from({ length: Math.max(aa.length, ab.length) }, (_, i) =>
      ccTextRow('아르카나 ' + (i + 1), ccItemText(aa[i]), ccItemText(ab[i]), score(aa[i]), score(ab[i]))).join(''));
  }

  if (pa.className && pa.className === pb.className) {
    const cat = { Active: '액티브', Passive: '패시브', Dp: 'DP' };
    const lv = (x, n) => Number(x.skills.find(s => s.name === n)?.skillLevel) || 0;
    const names = A.skills.filter(s => cat[s.category]).map(s => s);
    html += ccSection('📜 스킬 레벨 (' + charDvEsc(pa.className) + ')', names.map(s => ccNumRow(`<small class="cc-cat">${cat[s.category]}</small> ${charDvEsc(s.name)}`, lv(A, s.name), lv(B, s.name))).join(''));
  } else {
    html += `<div class="cc-sec-title">📜 스킬 레벨</div><div class="cc-empty">직업이 달라서(${charDvEsc(pa.className || '-')} / ${charDvEsc(pb.className || '-')}) 스킬 레벨 비교는 생략합니다.</div>`;
  }

  const boards = x => Object.fromEntries((x.info.daevanion?.boardList || []).map(b => [b.name, b]));
  const ba = boards(A), bb = boards(B), bnames = [...new Set([...Object.keys(ba), ...Object.keys(bb)])];
  if (bnames.length) html += ccSection('🌟 데바니온 보드 (개방 노드)', bnames.map(n => ccNumRow(n,
    Number(ba[n]?.open) > 0 ? Number(ba[n].openNodeCount) || 0 : 0, Number(bb[n]?.open) > 0 ? Number(bb[n].openNodeCount) || 0 : 0)).join(''));

  box.innerHTML = `<div class="cc-legend">초록색 칸이 더 높은 쪽입니다. 장비는 돌파 단계를 먼저, 그다음 강화 단계를 비교합니다.</div>` + html;
}
// 칭호 (info 응답의 title: 장착 칭호 3종 + 보유 수)
const CHAR_GRADE = { Common: ['일반', '#dfe6f2'], Rare: ['희귀', '#3ecf6e'], Legend: ['전설', '#4da1ff'], Unique: ['유일', '#ffb020'], Epic: ['영웅', '#ff7a1a'], Special: ['특수', '#c38bff'] };
function charGradeOf(g) { return CHAR_GRADE[g] || [g || '', '#c9d3e6']; }
function charTitleHtml(title) {
  const list = title?.titleList || [];
  if (!list.length && !title?.ownedCount) return '';
  const catName = { Attack: '⚔️ 공격', Defense: '🛡️ 방어', Etc: '✨ 기타' };
  const cards = list.map(t => {
    const [gName, gColor] = charGradeOf(t.grade);
    const pct = Math.max(0, Math.min(100, Number(t.ownedPercent) || 0));
    return `<div class="char-title-card" style="--gc:${gColor}">
      <div class="char-title-cat">${catName[t.equipCategory] || charDvEsc(t.equipCategory)} 칭호 <span>${gName}</span></div>
      <div class="char-title-name">${charDvEsc(t.name)}</div>
      ${(t.equipStatList || []).length ? `<div class="char-title-lbl">장착 효과</div><div class="char-title-fx">${t.equipStatList.map(e => `<span>${charDvEsc(e.desc)}</span>`).join('')}</div>` : ''}
      ${(t.statList || []).length ? `<div class="char-title-lbl">보유 효과</div><div class="char-title-fx own">${t.statList.map(e => `<span>${charDvEsc(e.desc)}</span>`).join('')}</div>` : ''}
      <div class="char-title-own">이 분류 보유 ${t.ownedCount}/${t.totalCount}<i><b style="width:${pct}%"></b></i>${pct}%</div>
    </div>`;
  }).join('');
  const total = Number(title?.totalCount) || 0;
  return `<div class="char-dv-box char-title-box">
    <div class="char-skill-head">🏷️ 칭호 <span class="char-dv-sum">보유 ${Number(title?.ownedCount || 0).toLocaleString('ko-KR')}${total ? ' / ' + total.toLocaleString('ko-KR') : ''}개</span></div>
    ${cards ? `<div class="char-title-grid">${cards}</div>` : '<div class="char-dv-note">장착한 칭호가 없습니다.</div>'}
  </div>`;
}
// 펫 · 날개 (equipment 응답의 petwing)
function charPetWingHtml(pw) {
  if (!pw || !(pw.pet || pw.wing || pw.wingSkin)) return '';
  const card = (label, it, sub) => {
    if (!it) return '';
    const [gName, gColor] = charGradeOf(it.grade);
    return `<div class="char-pw-card" style="--gc:${gColor}">
      ${it.icon ? `<img src="${charDvEsc(it.icon)}" alt="" loading="lazy" onerror="this.remove()">` : ''}
      <div><div class="char-pw-label">${label}${it.grade ? ` · <span>${gName}</span>` : ''}</div>
      <div class="char-pw-name">${Number(it.enchantLevel) > 0 ? `<em>+${it.enchantLevel}</em> ` : ''}${charDvEsc(it.name)}</div>
      ${sub ? `<div class="char-pw-sub">${sub}</div>` : ''}</div>
    </div>`;
  };
  return `<div style="font-size:16px;font-weight:800;color:#fff;margin-top:22px;margin-bottom:12px;">🐾 펫 · 날개</div>
    <div class="char-pw-grid">
      ${card('펫', pw.pet, pw.pet?.level ? 'Lv.' + pw.pet.level : '')}
      ${card('날개', pw.wing, '')}
      ${card('날개 외형', pw.wingSkin, '')}
    </div>`;
}

// 데바니온: 신별 보드 탭 + 선택한 보드의 노드 배치(공식 row/col 좌표)
function charDvEsc(t) { return String(t ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }
function charDaevanionHtml(boards) {
  if (!boards.length) return '';
  const nodes = boards.filter(b => Number(b.open) > 0).reduce((t, b) => t + (Number(b.openNodeCount) || 0), 0);
  const total = boards.reduce((t, b) => t + (Number(b.totalNodeCount) || 0), 0);
  return `<div class="char-dv-box">
    <div class="char-skill-head">🌟 데바니온 <span class="char-dv-sum">개방 노드 ${nodes.toLocaleString('ko-KR')} / ${total.toLocaleString('ko-KR')}</span></div>
    <div class="char-dv-tabs">${boards.map(b => {
      const isOpen = Number(b.open) > 0, pct = Math.max(0, Math.min(100, Number(b.openPercent) || 0));
      return `<button type="button" class="char-dv-tab ${pct >= 100 ? 'full' : ''}" data-board="${charDvEsc(b.id)}" ${isOpen ? '' : 'disabled'}>
        <b>${charDvEsc(b.name)}</b><span>${isOpen ? `${b.openNodeCount}/${b.totalNodeCount}` : '잠김'}</span><i style="width:${isOpen ? pct : 0}%"></i></button>`;
    }).join('')}</div>
    <div class="char-dv-legend"><span class="g-common">일반</span><span class="g-rare">희귀</span><span class="g-legend">전설</span><span class="g-unique">유일</span><span class="closed">미개방</span></div>
    <div id="char-dv-board" class="char-dv-board"><div class="char-dv-note">보드를 고르면 노드 배치를 보여줍니다.</div></div>
    <div class="char-dv-effects" id="char-dv-effects">
      <button type="button" id="char-dv-more" class="char-skill-go">전체 보드 효과 합계 보기 (스킬 레벨·스탯)</button>
    </div>
  </div>`;
}

const CHAR_DV_CACHE = new Map();
function charDvSplit(desc) {
  const m = String(desc || '').match(/^(.*?)\s*(\+\s*[\d.,]+\s*%?)$/);
  return m ? [m[1].trim(), m[2].replace(/\s+/g, '')] : [String(desc || ''), ''];
}
function charDvGridHtml(d, boardName) {
  const all = d.nodeList || [];
  if (!all.length) return '<div class="char-dv-note">노드 정보가 없습니다.</div>';
  const rows = all.map(n => Number(n.row)), cols = all.map(n => Number(n.col));
  const r0 = Math.min(...rows), c0 = Math.min(...cols), nc = Math.max(...cols) - c0 + 1;
  const cells = all.filter(n => n.type && n.type !== 'None').map(n => {
    const pos = `grid-row:${Number(n.row) - r0 + 1};grid-column:${Number(n.col) - c0 + 1}`;
    if (n.type === 'Start') return `<div class="char-dv-node start" style="${pos}" title="${charDvEsc(n.name)}">★</div>`;
    const desc = (n.effectList || []).map(e => e.desc).filter(Boolean).join(', ') || n.name;
    const [label, value] = charDvSplit(desc);
    const grade = String(n.grade || 'Common').toLowerCase();
    return `<div class="char-dv-node g-${charDvEsc(grade)} ${Number(n.open) ? 'on' : 'closed'} ${n.type === 'SkillLevel' ? 'skill' : ''}" style="${pos}" title="${charDvEsc((n.type === 'SkillLevel' ? n.name : desc) + (Number(n.open) ? '' : ' (미개방)'))}">
      <span>${charDvEsc(label)}</span>${value ? `<b>${charDvEsc(value)}</b>` : ''}</div>`;
  }).join('');
  const skills = (d.openSkillEffectList || []).map(e => e.desc).filter(Boolean);
  return `<div class="char-dv-grid-wrap"><div class="char-dv-grid2" style="grid-template-columns:repeat(${nc},minmax(0,1fr));min-width:${nc * 50 + (nc - 1) * 4}px">${cells}</div></div>
    ${skills.length ? `<div class="char-dv-board-skills"><b>${charDvEsc(boardName)}에서 오른 스킬</b> ${skills.map(t => `<span class="char-dv-chip">${charDvEsc(t)}</span>`).join('')}</div>` : ''}`;
}
async function charShowDaevanionBoard(c, boardId) {
  const box = document.getElementById('char-dv-board'); if (!box) return;
  document.querySelectorAll('.char-dv-tab').forEach(t => t.classList.toggle('active', t.dataset.board === String(boardId)));
  const tab = document.querySelector(`.char-dv-tab[data-board="${boardId}"]`);
  const name = tab ? tab.querySelector('b').textContent : '';
  const key = charIdOf(c) + '|' + boardId;
  box.innerHTML = '<div class="char-dv-note">보드 정보를 불러오는 중...</div>';
  try {
    let d = CHAR_DV_CACHE.get(key);
    if (!d) { d = await charApi({ mode: 'daevanion', characterId: charIdOf(c), serverId: String(c.serverId), boardId }); CHAR_DV_CACHE.set(key, d); }
    if (!d || !Array.isArray(d.nodeList)) throw new Error('no data');
    box.innerHTML = charDvGridHtml(d, name);
  } catch (e) {
    console.error(e);
    box.innerHTML = '<div class="char-dv-note">데바니온 보드 정보를 불러오지 못했습니다.</div>';
  }
}
// 보드별 상세(개방 노드 효과)를 모아 합산. 중계 함수가 mode=daevanion 을 지원해야 동작한다.
async function charFetchDaevanion(c, boards) {
  const cid = charIdOf(c), sid = String(c.serverId);
  const openBoards = boards.filter(b => Number(b.open) > 0);
  const details = await charMapLimit(openBoards, 4, async b => {
    const key = cid + '|' + b.id;
    if (CHAR_DV_CACHE.has(key)) return CHAR_DV_CACHE.get(key);
    const d = await charApi({ mode: 'daevanion', characterId: cid, serverId: sid, boardId: b.id });
    CHAR_DV_CACHE.set(key, d); return d;
  });
  if (!details.some(d => d && (Array.isArray(d.openSkillEffectList) || Array.isArray(d.openStatEffectList)))) return null;
  const skills = {}, stats = {};
  const add = (map, desc) => {
    const m = String(desc || '').match(/^(.*?)\s*\+\s*([\d.,]+)\s*(%?)$/);
    if (!m) return;
    const key = m[1].trim() + (m[3] ? ' (%)' : '');
    map[key] = (map[key] || 0) + Number(m[2].replace(/,/g, ''));
  };
  details.forEach(d => {
    (d?.openSkillEffectList || []).forEach(e => add(skills, e.desc));
    (d?.openStatEffectList || []).forEach(e => add(stats, e.desc));
  });
  return { skills, stats };
}

async function charLoadDaevanionEffects(c, boards, btn) {
  const box = document.getElementById('char-dv-effects');
  if (!box) return;
  charBusy(btn, true);
  try {
    const r = await charFetchDaevanion(c, boards);
    if (!r) {
      box.innerHTML = '<div class="char-dv-note">데바니온 상세 효과는 중계 서버 업데이트 후 볼 수 있습니다.</div>';
      return;
    }
    const fmt = (map, pct) => Object.entries(map).sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `<span class="char-dv-chip">${k.replace(' (%)', '')} <b>+${Math.round(v * 100) / 100}${k.endsWith(' (%)') ? '%' : ''}</b></span>`).join('');
    box.innerHTML = `
      <button type="button" class="char-skill-go char-dv-toggle" aria-expanded="true">▲ 전체 보드 효과 합계 접기</button>
      <div class="char-dv-effects-body">
        <div class="char-skill-title">스킬 레벨 상승 <span>${Object.keys(r.skills).length}개</span></div>
        <div class="char-dv-chips">${fmt(r.skills) || '<span class="char-dv-note">없음</span>'}</div>
        <div class="char-skill-title">스탯 합계</div>
        <div class="char-dv-chips">${fmt(r.stats) || '<span class="char-dv-note">없음</span>'}</div>
      </div>`;
    const toggle = box.querySelector('.char-dv-toggle'), body = box.querySelector('.char-dv-effects-body');
    toggle.addEventListener('click', () => {
      const open = body.hidden;
      body.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? '▲ 전체 보드 효과 합계 접기' : '▼ 전체 보드 효과 합계 펼치기';
      if (!open) box.closest('.char-dv-box')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  } catch (e) {
    console.error(e);
    box.innerHTML = '<div class="char-dv-note">데바니온 상세 정보를 불러오지 못했습니다.</div>';
  } finally { if (document.body.contains(btn)) charBusy(btn, false); }
}

// 캐릭터 스킬 레벨 (공식 캐릭터 정보의 skillList: Active / Passive / Dp)
function charSkillHtml(list) {
  const groups = [['Active', '⚔️ 액티브 스킬'], ['Passive', '🛡️ 패시브 스킬'], ['Dp', '✨ DP 스킬']];
  const esc = t => String(t ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const body = groups.map(([cat, title]) => {
    const skills = list.filter(s => s.category === cat);
    if (!skills.length) return '';
    return `<div class="char-skill-title">${title} <span>${skills.length}개</span></div>
      <div class="char-skill-grid">${skills.map(s => {
        const lv = Number(s.skillLevel) || 0;
        const tier = lv >= 20 ? 'hi' : lv >= 15 ? 'mid' : lv > 0 ? 'lo' : 'zero';
        const off = !Number(s.acquired) || lv === 0;
        const unequipped = cat !== 'Passive' && Number(s.acquired) && !Number(s.equip);
        return `<div class="char-skill ${off ? 'off' : ''}" title="${esc(s.name)} Lv.${lv}${unequipped ? ' · 미장착' : ''}">
          ${s.icon ? `<img src="${esc(s.icon)}" alt="" loading="lazy" onerror="this.remove()">` : ''}
          <span class="char-skill-name">${esc(s.name)}${unequipped ? '<small>미장착</small>' : ''}</span>
          <b class="char-skill-lv ${tier}">${off && !Number(s.acquired) ? '미습득' : 'Lv.' + lv}</b>
        </div>`;
      }).join('')}</div>`;
  }).join('');
  if (!body) return '';
  return `<div class="char-skill-box">
    <div class="char-skill-head">📜 스킬 레벨 <button type="button" class="char-skill-go" onclick="document.getElementById('char-to-arcana')?.click()">아르카나 계산기로 불러오기 →</button></div>
    ${body}
  </div>`;
}

function cleanCharName(n) { return String(n || '').replace(/<[^>]+>/g, ''); }

async function charImportToArcana(c, btn) {
  charBusy(btn, true);
  try {
    const b = await charLoadBasics(c);
    const job = b.info.profile?.className || '';
    if (typeof ARCANA_JOBS === 'undefined' || !ARCANA_JOBS.includes(job)) { alert('아르카나 계산기에서 지원하지 않는 직업입니다: ' + (job || '알 수 없음')); return; }
    const cards = b.list
      .filter(it => Number(it.slotPos) >= 41)
      .map(it => ({ it, type: (CHAR_ARCANA_TYPES.find(([suffix]) => String(it.name).endsWith(suffix)) || [])[1] }))
      .filter(x => x.type);
    const gears = b.list.filter(it => CHAR_GEAR_SLOTS[Number(it.slotPos)]);
    const targets = [...cards.map(x => x.it), ...gears];
    let done = 0;
    const details = await charMapLimit(targets, 6, async it => { const d = await charItemDetail(b, it); btn.textContent = '불러오는 중... (' + (++done) + '/' + targets.length + ')'; return d; });

    const newCards = cards.map((x, i) => {
      const skills = (details[i]?.subSkills || []).slice(0, 4)
        .map(s => ({ name: s.name, lv: String(Math.min(AN_SKILL_LEVEL_MAX, Math.max(1, Number(s.level) || 1))) }));
      return skills.length ? { id: 'c' + Date.now() + i + Math.random().toString(36).slice(2, 6), type: x.type, level: '5', memo: x.it.name, skills } : null;
    }).filter(Boolean);
    const equip = anEmptyEquip();
    gears.forEach((it, j) => {
      const [cat, idx] = CHAR_GEAR_SLOTS[Number(it.slotPos)];
      equip[cat][idx] = [...new Set((details[cards.length + j]?.subSkills || []).map(s => s.name).filter(Boolean))];
    });
    if (!newCards.length && gears.every((_, j) => !(details[cards.length + j]?.subSkills || []).length)) {
      alert('불러올 아르카나 카드나 장비 스킬 정보가 없습니다.'); return;
    }
    // 실제 스킬 레벨에서 장비·아르카나 몫을 빼고 남는 만큼을 스킬 포인트(최대 10) → 데바니온(최대 4) 순으로 채운다
    const pool = ARCANA_SKILLS[job] || { active: [], passive: [] };
    const arcSum = {};
    newCards.forEach(cd => cd.skills.forEach(s => { arcSum[s.name] = (arcSum[s.name] || 0) + Number(s.lv); }));
    const gearCount = (name, isActive) => {
      const cnt = arr => arr.reduce((t, a) => t + ((a || []).includes(name) ? 1 : 0), 0);
      return isActive ? cnt(equip.ring) : cnt(equip.armor) + cnt(equip.accessory);
    };
    let dvExact = null;
    try { dvExact = await charFetchDaevanion(c, b.info.daevanion?.boardList || []); } catch (e) {}
    const base = {}; let mismatch = 0;
    [...pool.active.map(n => [n, true]), ...pool.passive.map(n => [n, false])].forEach(([n, isActive]) => {
      const official = b.skills.find(s => s.name === n);
      if (!official) return;
      const rest = (Number(official.skillLevel) || 0) - gearCount(n, isActive) - (arcSum[n] || 0);
      // 데바니온 상세를 받아오면 실제 데바니온 레벨, 아니면 스킬 포인트를 먼저 채운 나머지로 추정
      const dv = dvExact ? Math.max(0, Math.min(AN_DV_MAX, dvExact.skills[n] || 0)) : Math.max(0, Math.min(AN_DV_MAX, rest - AN_SP_MAX));
      const sp = Math.max(0, Math.min(AN_SP_MAX, rest - dv));
      if (rest < 0 || rest > AN_SP_MAX + AN_DV_MAX) mismatch++;
      base[n] = { sp, dv };
    });

    const old = anLoadCards(job);
    if (old.length && !confirm(job + ' 아르카나 계산기에 저장된 카드 ' + old.length + '장과 장비 스킬 설정을\n' + cleanCharName(c.name) + '의 카드 ' + newCards.length + '장·장비 스킬로 바꿀까요?')) return;

    try { localStorage.setItem(anStorageKey(job), JSON.stringify(newCards)); localStorage.setItem(anEquipKey(job), JSON.stringify(equip)); localStorage.setItem(anBaseKey(job), JSON.stringify(base)); } catch (e) {}
    AN_CURRENT_JOB = job;
    document.querySelector('.tab[data-page="arcana"]')?.click();
    if (!AN_INITED) anInit();
    anSwitchJob(job);
    AN_CARDS = newCards; AN_EQUIP = equip; AN_BASE = base;
    anRenderCardList(); anRenderEquipPanel(); anRenderCalcTable();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    alert(cleanCharName(c.name) + '(' + job + ')의 아르카나 카드 ' + newCards.length + '장과 장비 스킬을 불러왔습니다.\n실제 스킬 레벨과 합계가 맞도록 스킬마다 스킬 포인트·데바니온을 채웠습니다.' +
      (mismatch ? '\n\n※ ' + mismatch + '개 스킬은 장비·아르카나 외의 효과(칭호·기타 장비 등)가 있어 합계가 실제 레벨과 다를 수 있습니다.' : ''));
  } catch (e) {
    console.error(e);
    alert(charErrText(e, '캐릭터 정보를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.'));
  } finally { charBusy(btn, false); }
}

(function () {

  const raceEl = document.getElementById('char-race');
  const serverEl = document.getElementById('char-server');
  const keywordEl = document.getElementById('char-keyword');
  const searchBtn = document.getElementById('char-search-btn');
  const statusEl = document.getElementById('char-search-status');
  const resultsEl = document.getElementById('char-search-results');

  if (!raceEl || !serverEl || !keywordEl || !searchBtn || !statusEl || !resultsEl) {
    console.warn('캐릭터 검색 UI를 찾지 못했습니다.');
    return;
  }

  function cleanCharacterName(value) {
    const temp = document.createElement('div');
    temp.innerHTML = value || '';
    return temp.textContent || '';
  }

function getProfileImage(url) {
  if (!url) return '';

  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }

  return (
    'https://gdunbidwaksdddgfkbcw.supabase.co/functions/v1/smooth-api' +
    '?image=' +
    encodeURIComponent(url)
  );
}
  function raceName(race) {
    if (Number(race) === 1) return '천족';
    if (Number(race) === 2) return '마족';
    return '알 수 없음';
  }
  function getStatIcon(name) {

  const icons = {
    "위력": "👊",
    "민첩": "🪽",
    "정확": "◉",
    "의지": "✦",
    "지식": "📖",
    "체력": "♥"
  };

  return icons[name] || "◆";
}
 function getStatEffect(name, value) {

  const percent = (value / 10).toFixed(1);

  const effects = {

    "위력": [
      `공격력 증가 +${percent}%`
    ],

    "민첩": [
      `회피 증가 +${percent}%`,
      `막기 증가 +${percent}%`,
      `치명타 저항 증가 +${percent}%`
    ],

    "정확": [
      `명중 증가 +${percent}%`,
      `치명타 증가 +${percent}%`
    ],

    "의지": [
      `상태이상 저항 +${percent}%`
    ],

    "지식": [
      `상태이상 적중 +${percent}%`
    ],

    "체력": [
      `생명력 증가 +${percent}%`
    ]

  };


  if (!effects[name]) return '';

  return effects[name].join('<br>');
}
function className(pcId) {
  const id = Number(pcId);

  if (id >= 5 && id <= 8) return '검성';
  if (id >= 9 && id <= 12) return '수호성';
  if (id >= 13 && id <= 16) return '궁성';
  if (id >= 17 && id <= 20) return '살성';
  if (id >= 21 && id <= 24) return '정령성';
  if (id >= 25 && id <= 28) return '마도성';
  if (id >= 29 && id <= 32) return '치유성';
  if (id >= 33 && id <= 36) return '호법성';
  if (id >= 45 && id <= 48) return '권성';

  return '직업 정보 없음';
}

function renderCharacters(list) {
  resultsEl.innerHTML = '';

  resultsEl.style.display = 'grid';
  resultsEl.style.gridTemplateColumns = 'repeat(auto-fill, minmax(280px, 1fr))';
  resultsEl.style.gap = '12px';

  if (!Array.isArray(list) || list.length === 0) {
    const empty = document.createElement('div');

    empty.style.gridColumn = '1 / -1';
    empty.style.padding = '26px';
    empty.style.textAlign = 'center';
    empty.style.border = '1px solid #263043';
    empty.style.borderRadius = '14px';
    empty.style.background = '#0b1421';
    empty.style.color = 'var(--muted)';

    empty.textContent = '검색된 캐릭터가 없습니다.';

    resultsEl.appendChild(empty);
    return;
  }

  list.forEach(character => {
    const card = document.createElement('div');
    card.className = 'char-result-card';

    card.style.display = 'flex';
    card.style.alignItems = 'center';
    card.style.gap = '14px';
    card.style.padding = '15px';
    card.style.minHeight = '96px';
    card.style.border = '1px solid #2b3950';
    card.style.borderRadius = '14px';
    card.style.background = 'linear-gradient(145deg, #101b2b, #0b1420)';
    card.style.cursor = 'pointer';
    card.style.transition = 'transform .15s ease, border-color .15s ease, background .15s ease';

    card.addEventListener('mouseenter', () => {
      card.style.transform = 'translateY(-2px)';
      card.style.borderColor = '#5c7cff';
      card.style.background = 'linear-gradient(145deg, #14233a, #0c1726)';
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
      card.style.borderColor = '#2b3950';
      card.style.background = 'linear-gradient(145deg, #101b2b, #0b1420)';
    });

    const imageWrap = document.createElement('div');

    imageWrap.style.width = '68px';
    imageWrap.style.height = '68px';
    imageWrap.style.flex = '0 0 68px';
    imageWrap.style.borderRadius = '12px';
    imageWrap.style.overflow = 'hidden';
    imageWrap.style.background = '#07101d';
    imageWrap.style.border = '1px solid #34445f';

    const image = document.createElement('img');

    image.src = getProfileImage(character.profileImageUrl);
    image.alt = cleanCharacterName(character.name);
    image.loading = 'lazy';

    image.style.width = '100%';
    image.style.height = '100%';
    image.style.objectFit = 'cover';
    image.style.display = 'block';

    image.onerror = function () {
      this.style.display = 'none';
    };

    imageWrap.appendChild(image);

    const info = document.createElement('div');
    info.style.minWidth = '0';
    info.style.flex = '1';

    const name = document.createElement('div');
    name.textContent = cleanCharacterName(character.name);

    name.style.fontSize = '17px';
    name.style.fontWeight = '900';
    name.style.color = '#ffffff';
    name.style.whiteSpace = 'nowrap';
    name.style.overflow = 'hidden';
    name.style.textOverflow = 'ellipsis';

    const serverLine = document.createElement('div');

    serverLine.style.marginTop = '6px';
    serverLine.style.fontSize = '13px';
    serverLine.style.color = '#9fb1ca';

    serverLine.textContent =
      (character.serverName || '서버 정보 없음') +
      ' · ' +
      raceName(character.race);

    const bottom = document.createElement('div');

    bottom.style.display = 'flex';
    bottom.style.alignItems = 'center';
    bottom.style.gap = '8px';
    bottom.style.marginTop = '8px';
    bottom.style.flexWrap = 'wrap';

    const level = document.createElement('span');
    level.textContent = 'Lv.' + (character.level ?? '-');

    level.style.padding = '3px 8px';
    level.style.borderRadius = '999px';
    level.style.background = '#172741';
    level.style.border = '1px solid #30496d';
    level.style.color = '#8eb8ff';
    level.style.fontSize = '12px';
    level.style.fontWeight = '800';

    const classInfo = document.createElement('span');
    classInfo.textContent = className(character.pcId);

    classInfo.style.fontSize = '12px';
    classInfo.style.color = '#7f91aa';

    bottom.appendChild(level);
    bottom.appendChild(classInfo);

    info.appendChild(name);
    info.appendChild(serverLine);
    info.appendChild(bottom);
card.addEventListener('click', () => {

    const detail = document.querySelector('#character-detail');

});
    card.appendChild(imageWrap);
    card.appendChild(info);

card.addEventListener('click', async function () {

  // 선택한 캐릭터만 남기기
resultsEl.querySelectorAll('.char-result-card').forEach(otherCard => {
  if (otherCard !== card) {
    otherCard.style.display = 'none';
  }
});

card.style.display = 'flex';
  statusEl.textContent =
    cleanCharacterName(character.name) +
    ' · ' +
    character.serverName +
    ' 캐릭터를 선택했습니다.';

  let detailEl = document.getElementById('char-detail-panel');

  if (!detailEl) {
    detailEl = document.createElement('div');
    detailEl.id = 'char-detail-panel';

    detailEl.style.marginTop = '16px';
    detailEl.style.padding = '20px';
    detailEl.style.border = '1px solid #263043';
    detailEl.style.borderRadius = '14px';
    detailEl.style.background = '#0b1421';

    resultsEl.insertAdjacentElement('afterend', detailEl);
  }

  detailEl.innerHTML = `
    <div class="equipment-tooltip-body tooltip-mobile-fix" style="display:flex;gap:18px;align-items:center;">
      <img
        src="${getProfileImage(character.profileImageUrl)}"
        alt="${cleanCharacterName(character.name)}"
        style="
          width:88px;
          height:88px;
          object-fit:cover;
          border-radius:14px;
          border:1px solid #304762;
        "
      >

      <div>
        <div style="font-size:22px;font-weight:800;margin-bottom:6px;">
          ${cleanCharacterName(character.name)}
        </div>

        <div style="color:#9fb0c7;margin-bottom:5px;">
          ${character.serverName} · ${raceName(character.race)}
        </div>

        <div class="tooltip-columns tooltip-mobile-fix" style="display:flex;gap:18px;align-items:center;">
          <span style="
            background:#15315a;
            color:#9ec5ff;
            border:1px solid #315687;
            padding:3px 8px;
            border-radius:999px;
            font-size:12px;
          ">
            Lv.${character.level ?? '-'}
          </span>

          <span style="color:#c8d3e1;">
            ${className(character.pcId)}
          </span>
          <button
  type="button"
  id="char-share-btn"
  style="
    margin-top:12px;
    padding:8px 14px;
    border:1px solid #365b8a;
    border-radius:8px;
    background:#132844;
    color:#9ec5ff;
    font-size:13px;
    font-weight:800;
    cursor:pointer;
  "
>
  🔗 세팅 공유
</button>
        </div>
        <div class="char-import-btns">
          <button type="button" id="char-to-spec">📊 스펙 계산기로 보내기</button>
          <button type="button" id="char-to-upgrade">📈 다음 스펙업 추천</button>
          <button type="button" id="char-to-soul">🔯 영혼 조율 계산</button>
          <button type="button" id="char-to-arcana">🔮 아르카나 계산기로 불러오기</button>
          <button type="button" id="char-to-compare">⚖️ 비교에 추가</button>
        </div>
      </div>
    </div>

    <div id="char-detail-data" style="
      margin-top:18px;
      padding-top:16px;
      border-top:1px solid #263043;
      color:#9fb0c7;
    ">
      캐릭터 상세 정보를 불러오는 중...
    </div>
  `;
  const shareBtn = document.getElementById('char-share-btn');

if (shareBtn) {
  shareBtn.addEventListener('click', async function () {
    const params = new URLSearchParams();

    params.set('share', '1');
    params.set('race', String(character.race || ''));
    params.set('serverId', String(character.serverId || ''));
    params.set('keyword', cleanCharacterName(character.name));
    params.set('characterId', character.characterId || '');

    const shareUrl =
      window.location.origin +
      window.location.pathname +
      '?' +
      params.toString();

    try {
      await navigator.clipboard.writeText(shareUrl);

      const oldText = shareBtn.textContent;
      shareBtn.textContent = '✅ 링크 복사 완료';

      setTimeout(() => {
        shareBtn.textContent = oldText;
      }, 1800);

    } catch (error) {
      console.error(error);

      prompt(
        '아래 링크를 복사해주세요.',
        shareUrl
      );
    }
  });
}

  document.getElementById('char-to-spec')?.addEventListener('click', function () { charImportToSpec(character, this); });
  document.getElementById('char-to-upgrade')?.addEventListener('click', function () { upFromDetail(character); });
  document.getElementById('char-to-soul')?.addEventListener('click', function () { soFromDetail(character); });
  document.getElementById('char-to-arcana')?.addEventListener('click', function () { charImportToArcana(character, this); });
  document.getElementById('char-to-compare')?.addEventListener('click', function () { ccAddFromDetail(character); });

  const dataEl = document.getElementById('char-detail-data');

  try {
    let characterId = character.characterId || '';

    try {
      characterId = decodeURIComponent(characterId);
    } catch (e) {}

    const data = await charApi({
      mode: 'info',
      characterId: characterId,
      serverId: String(character.serverId)
    });

    const profile = data.profile || {};
    const statList = data.stat?.statList || [];

    const itemLevel =
      statList.find(stat => stat.type === 'ItemLevel')?.value ?? '-';

    const mainStatTypes = ['STR', 'DEX', 'AGI', 'WIS', 'INT', 'CON'];

    const mainStats = mainStatTypes
      .map(type => statList.find(stat => stat.type === type))
      .filter(Boolean);
    const godStats = statList.filter(stat =>
  [
    'Justice',
    'Freedom',
    'Illusion',
    'Life',
    'Time',
    'Destruction',
    'Death',
    'Wisdom',
    'Destiny',
    'Space'
  ].includes(stat.type)
);

    dataEl.innerHTML = `
      <div style="
        display:grid;
        grid-template-columns:repeat(6,1fr);
        gap:10px;
        margin-bottom:18px;
      ">
        <div style="
          padding:14px;
          background:#101d2d;
          border:1px solid #263d59;
          border-radius:12px;
        ">
          <div style="font-size:12px;color:#7f91aa;margin-bottom:5px;">
            전투력
          </div>
          <div style="font-size:20px;font-weight:800;color:#fff;">
            ${Number(profile.combatPower || 0).toLocaleString()}
          </div>
        </div>

        <div style="
          padding:14px;
          background:#101d2d;
          border:1px solid #263d59;
          border-radius:12px;
        ">
          <div style="font-size:12px;color:#7f91aa;margin-bottom:5px;">
            아이템 레벨
          </div>
          <div style="font-size:20px;font-weight:800;color:#fff;">
            ${Number(itemLevel).toLocaleString()}
          </div>
        </div>
      </div>

<div style="
font-size:18px;
font-weight:900;
color:#ffffff;
margin-top:25px;
margin-bottom:15px;
text-align:left;
">
주요 스탯
</div>

<div style="
display:grid;
grid-template-columns:repeat(3, minmax(150px,1fr));
justify-content:center;
gap:12px;
">
        ${mainStats.map(stat => `
          <div style="
            padding:20px 12px;
            text-align:center;
            background:#101d2d;
            border:1px solid #263d59;
            border-radius:10px;
            min-height:75px;
          ">
<div style="
display:flex;
align-items:center;
justify-content:center;
gap:6px;
font-size:15px;
color:#a9bdd8;
margin-bottom:6px;
font-weight:800;
">
<span style="
font-size:18px;
">
${getStatIcon(stat.name)}
</span>
${stat.name}
</div>

            <div style="
              font-size:26px;
              font-weight:800;
              color:#fff;
            ">
              ${stat.value}
              <div style="
              font-size:15px;
              color:#b8d4ff;
              margin-top:10px;
              ">
              ${getStatEffect(stat.name, stat.value)}
              </div>
            </div>
          </div>
        `).join('')}
<div style="
font-size:18px;
font-weight:900;
color:#fff;
margin-top:25px;
margin-bottom:15px;
text-align:left;
grid-column:1/-1;
">
주신 스탯
</div>

<div style="
display:grid;
grid-template-columns:repeat(5,165px);
gap:12px;
margin-top:15px;
width:100%;
margin-left:0;
">

${godStats.map(stat => `
<div style="
padding:20px 12px;
min-height:170px;
background:
linear-gradient(145deg, #162840, #0b1525);
border:1px solid #38547a;
border-radius:14px;
text-align:center;
box-shadow:
0 4px 12px rgba(0,0,0,0.25),
inset 0 0 20px rgba(80,140,255,0.05);
transition:all .2s ease;
">

<div style="
font-size:12px;
color:#a9bdd8;
margin-bottom:8px;
font-weight:800;
letter-spacing:-0.3px;
white-space:nowrap;
">
${stat.name}
</div>

<div style="
font-size:22px;
font-weight:900;
color:#ffffff;
text-shadow:
0 0 10px rgba(90,160,255,0.35);
">
${stat.value}
</div>

    ${
      stat.statSecondList
        ? `
          <div style="
            margin-top:8px;
            font-size:12px;
            color:#9fb1ca;
            line-height:1.5;
          ">
            ${stat.statSecondList.join('<br>')}
          </div>
        `
        : ''
    }

  </div>
`).join('')}

      </div>
    `;
    dataEl.insertAdjacentHTML('beforeend', charTitleHtml(data.title) + charDaevanionHtml(data.daevanion?.boardList || []));
    document.getElementById('char-dv-more')?.addEventListener('click', function () { charLoadDaevanionEffects(character, data.daevanion?.boardList || [], this); });
    document.querySelectorAll('.char-dv-tab').forEach(t => t.addEventListener('click', () => charShowDaevanionBoard(character, t.dataset.board)));
    const firstDvTab = document.querySelector('.char-dv-tab:not([disabled])');
    if (firstDvTab) charShowDaevanionBoard(character, firstDvTab.dataset.board);
    // ===== 캐릭터 장비 정보 =====
    const equipmentData = await charApi({
      mode: 'equipment',
      characterId: characterId,
      serverId: String(character.serverId)
    }).catch(() => null);

    if (equipmentData) {

      const equipmentList =
        equipmentData.equipment?.equipmentList || [];

      // 주신 스탯(41~50)는 다음 단계에서 따로 표시
const normalEquipment = equipmentList.filter(
  item => Number(item.slotPos) < 40
);
      const arcanaEquipment = equipmentList.filter(
    item => item.slotPosName?.startsWith("Arcana")
);

const armorSlots = [
  'MainHand',
  'SubHand',
  'Helmet',
  'Shoulder',
  'Torso',
  'Pants',
  'Gloves',
  'Boots',
  'Cape'
];

const accessorySlots = [
  'Necklace',
  'Earring1',
  'Earring2',
  'Ring1',
  'Ring2',
  'Bracelet1',
  'Bracelet2',
  'Brooch1',
  'Brooch2',
  'Belt',
  'Rune1',
  'Rune2',
  'Amulet',
  'Pendant',
  'Seal1',
  'Seal2'
];

const armorEquipment = normalEquipment.filter(
  item => armorSlots.includes(item.slotPosName)
);

const accessoryEquipment = normalEquipment.filter(
  item => accessorySlots.includes(item.slotPosName)
);
function getEquipmentSlotName(slotPosName) {
  const map = {
    MainHand: '주무기',
    SubHand: '보조무기',
    Helmet: '투구',
    Shoulder: '견갑',
    Torso: '흉갑',
    Pants: '각반',
    Gloves: '장갑',
    Boots: '장화',
    Cape: '망토',

    Necklace: '목걸이',
    Earring1: '귀걸이',
    Earring2: '귀걸이',
    Ring1: '반지',
    Ring2: '반지',
    Bracelet1: '팔찌',
    Bracelet2: '팔찌',
    Brooch1: '브로치',
    Brooch2: '브로치',
    Belt: '허리띠',
    Rune1: '룬',
    Rune2: '룬',
    Amulet: '아뮬렛',
    Pendant: '펜던트',
    Seal1: '인장',
    Seal2: '인장',
    Arcana1: '아르카나',
Arcana2: '아르카나',
Arcana3: '아르카나',
Arcana4: '아르카나',
Arcana5: '아르카나',
Arcana6: '아르카나',
Arcana7: '아르카나',
Arcana8: '아르카나',
Arcana9: '아르카나',
Arcana10: '아르카나'
  };

  return map[slotPosName] || slotPosName || '';
}
function buildEquipmentHtml(list) {
  return list.map(item => {
    const enchant =
      Number(item.enchantLevel) > 0
        ? `+${item.enchantLevel}`
        : '';

    const exceed =
      Number(item.exceedLevel) > 0
        ? `<span style="
            font-size:11px;
            color:#68b5ff;
            margin-left:5px;
          ">
            돌파 ${item.exceedLevel}
          </span>`
        : '';

    // 공식 아이템 상세 API는
    // 강화 20 + 돌파 5 = enchantLevel 25 형태로 요청함
    const detailEnchantLevel =
      Number(item.enchantLevel || 0) +
      Number(item.exceedLevel || 0);

    return `
      <div
        class="buson2-equipment-item"
        data-item-id="${item.id}"
        data-slot-pos="${item.slotPos}"
        data-enchant-level="${detailEnchantLevel}"
        style="
          display:flex;
          align-items:center;
          gap:10px;
          padding:10px;
          background:#101d2d;
          border:1px solid #263d59;
          border-radius:10px;
          min-width:0;
          cursor:pointer;
          position:relative;
        "
      >
        <img
          src="${item.icon || ''}"
          alt="${item.name || ''}"
          style="
            width:46px;
            height:46px;
            object-fit:cover;
            border-radius:7px;
            flex-shrink:0;
          "
        >

        <div style="min-width:0;">
          <div style="
            font-size:13px;
            font-weight:700;
            color:#fff;
            overflow:hidden;
            text-overflow:ellipsis;
            white-space:nowrap;
          ">
            ${
              enchant
                ? `<span style="color:#ff9b5c;">${enchant}</span> `
                : ''
            }${item.name || '장비'}
          </div>

          <div style="
            margin-top:4px;
            font-size:11px;
            color:#8094ad;
          ">
            ${getEquipmentSlotName(item.slotPosName)}
            ${exceed}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

const armorHtml = buildEquipmentHtml(armorEquipment);
const accessoryHtml = buildEquipmentHtml(accessoryEquipment);
      dataEl.insertAdjacentHTML(
        'beforeend',
        `
          <div style="
            margin-top:22px;
            padding-top:18px;
            border-top:1px solid #263043;
          ">
           <div style="
  font-size:16px;
  font-weight:800;
  color:#fff;
  margin-bottom:12px;
">
  무기 / 방어구
</div>

<div style="
  display:grid;
  grid-template-columns:repeat(auto-fit,minmax(260px,1fr));
  gap:8px;
">
  ${armorHtml}
</div>

<div style="
  font-size:16px;
  font-weight:800;
  color:#fff;
  margin-top:22px;
  margin-bottom:12px;
">
  악세서리
</div>

<div style="
  display:grid;
  grid-template-columns:repeat(auto-fit,minmax(260px,1fr));
  gap:8px;
">
  ${accessoryHtml}
</div>
<div style="
  font-size:16px;
  font-weight:800;
  color:#fff;
  margin-top:22px;
  margin-bottom:12px;
">
  🔮 아르카나
</div>

<div style="
  display:grid;
  grid-template-columns:repeat(auto-fit,minmax(260px,1fr));
  gap:8px;
">
${arcanaEquipment.length
? buildEquipmentHtml(arcanaEquipment)
: `
<div style="
padding:16px;
border:1px solid #263d59;
border-radius:12px;
background:#0d131c;
">
아르카나 정보 없음
</div>
`
}
</div>
${charPetWingHtml(equipmentData.petwing)}
${charSkillHtml(equipmentData.skill?.skillList || [])}
          </div>
        `
      );
     // ===== 장비 마우스오버 상세 툴팁 =====
const equipmentTooltipCache = new Map();

document.querySelectorAll('.buson2-equipment-item').forEach(card => {
  let isHovering = false;

  card.addEventListener('mouseenter', async function () {
    isHovering = true;

    const itemId = this.dataset.itemId;
    const slotPos = this.dataset.slotPos;
    const enchantLevel = this.dataset.enchantLevel;

// 기존 툴팁 확인
const oldTooltip = document.getElementById('buson2-equipment-tooltip');

// 고정된 툴팁이 있으면 다른 아이템 hover 무시
if (oldTooltip?.dataset.pinned === 'true') {
  isHovering = false;
  return;
}

// 고정이 아니면 기존 툴팁 제거
oldTooltip?.remove();

    const tooltip = document.createElement('div');
    tooltip.id = 'buson2-equipment-tooltip';

    tooltip.style.cssText = `
      position:fixed;
      z-index:99999;
      width:min(620px, calc(100vw - 30px));
      max-height:80vh;
      overflow-y:auto;
      padding:16px;
      background:#0d1728;
      border:1px solid #304766;
      border-radius:12px;
      box-shadow:0 18px 50px rgba(0,0,0,.55);
      color:#fff;
      font-size:13px;
      pointer-events:auto;
    `;

    tooltip.innerHTML = `
      <div style="color:#8fa9c8;">
        아이템 옵션을 불러오는 중...
      </div>
    `;

    document.body.appendChild(tooltip);
tooltip.addEventListener('mouseleave', function (event) {
  const next = event.relatedTarget;

  // 옵션창 → 원래 아이템으로 이동하면 유지
  if (next && card.contains(next)) return;

  setTimeout(() => {
    if (tooltip.dataset.pinned === 'true') return;
    if (tooltip.matches(':hover') || card.matches(':hover')) return;
    tooltip.remove();
  }, 300);
});

    const positionTooltip = () => {
      const rect = card.getBoundingClientRect();

      let left = rect.right + 12;
      let top = rect.top;

      if (left + tooltip.offsetWidth > window.innerWidth - 10) {
        left = rect.left - tooltip.offsetWidth - 12;
      }

      if (left < 10) left = 10;

      if (top + tooltip.offsetHeight > window.innerHeight - 10) {
        top = window.innerHeight - tooltip.offsetHeight - 10;
      }

      if (top < 10) top = 10;

      tooltip.style.left = `${left}px`;
      tooltip.style.top = `${top}px`;
    };

    positionTooltip();

    try {
      const cacheKey =
        `${itemId}-${enchantLevel}-${character.serverId}-${slotPos}`;

      let item;

      if (equipmentTooltipCache.has(cacheKey)) {
        item = equipmentTooltipCache.get(cacheKey);
      } else {
        item = await charApi({
          mode: 'item',
          id: itemId,
          enchantLevel: enchantLevel,
          characterId: characterId,
          serverId: String(character.serverId),
          slotPos: slotPos
        });
        equipmentTooltipCache.set(cacheKey, item);
      }

      if (!isHovering) {
        tooltip.remove();
        return;
      }

const isArcanaStatType =
  Number(slotPos) >= 41 &&
  Number(slotPos) <= 50 &&
  Number(item.subStatCount) > 0 &&
  Number(item.subSkillCountMax) === 0;

function buildMainStatHtml(stats) {
  return stats.map(stat => {
    let value = '';

    if (stat.minValue) {
      value = `${stat.minValue} ~ ${stat.value}`;
    } else {
      value = stat.value || '';
    }

    if (
      stat.extra &&
      stat.extra !== '0' &&
      stat.extra !== '0%'
    ) {
      value += ` <span style="color:#53a7ff;">(+${String(stat.extra).replace(/^\+/, '')})</span>`;
    }

    return `
      <div style="
        display:flex;
        justify-content:space-between;
        gap:14px;
        margin-bottom:7px;
      ">
        <span style="color:#aebed1;">${stat.name}</span>
        <span style="font-weight:700;">${value}</span>
      </div>
    `;
  }).join('');
}

const itemMainStats = item.mainStats || [];

const mainStats = buildMainStatHtml(
  isArcanaStatType
    ? itemMainStats.slice(0, 1)
    : itemMainStats
);

const arcanaStats = isArcanaStatType
  ? buildMainStatHtml(itemMainStats.slice(1))
  : '';

      const subStats = (item.subStats || []).map(stat => `
        <div style="
          display:flex;
          justify-content:space-between;
          gap:14px;
          margin-bottom:7px;
        ">
          <span style="color:#aebed1;">${stat.name}</span>
          <span style="color:#67b8ff;font-weight:700;">
            ${stat.value}
          </span>
        </div>
      `).join('');
function getMagicStoneStyle(grade) {
  switch (grade) {

    case 'Rare':
      return {
        border: '#22c55e',
        color: '#86efac'
      };

    case 'Legend':
      return {
        border: '#3b82f6',
        color: '#93c5fd'
      };

    case 'Unique':
      return {
        border: '#eab308',
        color: '#fde047'
      };

    case 'Epic':
      return {
        border: '#f97316',
        color: '#fdba74'
      };

    default:
      return {
        border: '#294868',
        color: '#ffffff'
      };
  }
}
const magicStats = (item.magicStoneStat || []).map(stat => {
  const stoneStyle = getMagicStoneStyle(stat.grade);

  return `
    <div style="
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:10px;
      padding:6px 8px;
      margin-bottom:6px;
      background:#122438;
      border:1px solid ${stoneStyle.border};
      border-radius:6px;
    ">
      <span style="color:${stoneStyle.color};">
        ${stat.name}
      </span>

      <span style="
        color:${stoneStyle.color};
        font-weight:800;
      ">
        ${stat.value}
      </span>
    </div>
  `;
}).join('');

      const godStone = (item.godStoneStat || []).map(stat => `
        <div style="
          margin-top:12px;
          padding:12px;
          border:1px solid #304766;
          border-radius:8px;
          background:#101c2d;
        ">
          <div style="
            display:flex;
            align-items:center;
            gap:10px;
            color:#ffd36b;
            font-weight:800;
            margin-bottom:7px;
          ">
            ${
              stat.icon
                ? `<img src="${stat.icon}" style="width:34px;height:34px;border-radius:5px;">`
                : ''
            }
            ${stat.name}
          </div>

          <div style="
            color:#aebed1;
            font-size:12px;
            line-height:1.55;
            white-space:pre-line;
          ">${stat.desc || ''}</div>
        </div>
      `).join('');

      tooltip.innerHTML = `
        <div style="
          display:flex;
          gap:12px;
          align-items:center;
          padding-bottom:13px;
          margin-bottom:13px;
          border-bottom:1px solid #263d59;
        ">
          <img
            src="${item.icon || ''}"
            style="
              width:54px;
              height:54px;
              object-fit:cover;
              border-radius:8px;
            "
          >

          <div>
            <div style="
              font-size:16px;
              font-weight:900;
              color:#ff9857;
            ">
              +${
  Math.min(
    Number(item.enchantLevel || 0),
    Number(item.maxEnchantLevel || item.enchantLevel || 0)
  )
} ${item.name || ''}

${
  Number(item.enchantLevel || 0) > Number(item.maxEnchantLevel || 0)
    ? `<span style="
        margin-left:6px;
        color:#68b5ff;
        font-size:12px;
        font-weight:700;
      ">
        돌파 ${
          Number(item.enchantLevel || 0) -
          Number(item.maxEnchantLevel || 0)
        }
      </span>`
    : ''
}
            </div>

            <div style="
              color:#74c6ff;
              margin-top:5px;
              font-size:12px;
            ">
              ${item.gradeName || ''}
              · 아이템 레벨 ${item.level || '-'}
              ${
                item.levelValue
                  ? `(+${item.levelValue})`
                  : ''
              }
            </div>

            ${
              item.soulBindRate
                ? `
                  <div style="
                    color:#75d2ff;
                    margin-top:4px;
                    font-size:12px;
                  ">
                    영혼 각인 ${item.soulBindRate}%
                  </div>
                `
                : ''
            }
          </div>
        </div>

        <div style="
          display:grid;
          grid-template-columns:${(Number(slotPos) >= 41 && Number(slotPos) <= 50) ? '0.9fr 1fr 1.45fr' : (item.subSkills?.length ? '1fr 1fr' : '1fr')};
          gap:10px;
        ">

          <div style="
            padding:11px;
            background:#101c2d;
            border:1px solid #263d59;
            border-radius:8px;
          ">
            <div style="
              color:#b997ff;
              font-weight:800;
              margin-bottom:10px;
            ">
              기본 옵션
            </div>

            ${mainStats || '<div style="color:#71849c;">없음</div>'}
            ${(item.surpassStats || []).length ? `<div style="margin-top:9px;padding-top:9px;border-top:1px dashed #263d59;color:#8df0bd;font-size:12px;font-weight:800;">잠재력</div>${item.surpassStats.map(stat => `<div style="display:flex;justify-content:space-between;gap:14px;margin-top:6px;"><span style="color:#aebed1;">${stat.name}</span><span style="color:#8df0bd;font-weight:700;">${stat.value}</span></div>`).join('')}` : ''}
          </div>
${item.subSkills?.length ? `
  <div style="
    padding:11px;
    background:#101c2d;
    border:1px solid #263d59;
    border-radius:8px;
    margin-top:10px;
  ">

    <div style="
      color:#b997ff;
      font-weight:800;
      margin-bottom:10px;
    ">
      스킬 옵션
    </div>

    ${item.subSkills.map(skill => `
      <div style="
        display:flex;
        align-items:center;
        gap:8px;
        color:#d9e5ff;
        font-size:13px;
        margin-bottom:8px;
      ">

        <img src="${skill.icon}"
          style="
            width:28px;
            height:28px;
            border-radius:6px;
            border:1px solid #263d59;
          ">

        <span>
          ${skill.name}
          <span style="color:#ff8a3d;">
            +${skill.level}
          </span>
        </span>

      </div>
    `).join('')}

  </div>

` : arcanaStats ? `

  <div style="
    padding:11px;
    background:#101c2d;
    border:1px solid #263d59;
    border-radius:8px;
    margin-top:10px;
  ">

    <div style="
      color:#b997ff;
      font-weight:800;
      margin-bottom:10px;
    ">
      스탯 옵션
    </div>

    ${arcanaStats}

  </div>

` : ''}
${item.set?.bonuses?.length ? `
<div style="
  padding:11px;
  background:#101c2d;
  border:1px solid #263d59;
  border-radius:8px;
  margin-top:10px;
  grid-column:${(Number(slotPos) >= 41 && Number(slotPos) <= 50) ? 'auto' : '1 / -1'};
  ${(Number(slotPos) < 41 || Number(slotPos) > 50) ? 'max-height:320px; overflow-y:auto;' : ''}
">

<div style="
color:#ffb86b;
font-weight:800;
margin-bottom:10px;
">
세트 효과 - ${item.set.name}
</div>
${item.set.items?.length ? `
<div style="
padding:11px;
background:#101c2d;
border:1px solid #263d59;
border-radius:8px;
margin-top:10px;
">

<div style="
color:#b997ff;
font-weight:800;
margin-bottom:10px;
">
세트 아이템
</div>

${item.set.items.map(setItem => `
<div style="
display:grid;
grid-template-columns:1fr 1fr;
align-items:center;
padding:4px 6px;
background:#101c2d;
border-radius:6px;
">

<span>
${setItem.name}
</span>

<span style="
color:${setItem.equipped ? '#ffb84d':'#778899'};
font-size:12px;
">
${setItem.equipped ? '착용중':'미착용'}
</span>

</div>
`).join('')}
${item.set.bonuses.map(set => `
<div style="
margin-bottom:10px;
">

<div style="
color:#7fb4ff;
font-weight:700;
font-size:13px;
margin-bottom:4px;
">
${set.degree} 세트 효과
</div>

${set.descriptions.map(desc => `
<div style="
color:#d9e5ff;
font-size:13px;
line-height:1.5;
">
${desc}
</div>
`).join('')}

</div>
`).join('')}

</div>

</div>
` : ''}

</div>
` : ''}
${!(Number(slotPos) >= 41 && Number(slotPos) <= 50) ? `
<div style="
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:10px;
  margin-top:10px;
  grid-column:1 / -1;
">
          <div style="
            padding:11px;
            background:#101c2d;
            border:1px solid #263d59;
            border-radius:8px;
          ">
            <div style="
              color:#b997ff;
              font-weight:800;
              margin-bottom:10px;
            ">
              영혼 각인
            </div>

            ${subStats || '<div style="color:#71849c;">없음</div>'}
          </div>

          <div style="
            padding:11px;
            background:#101c2d;
            border:1px solid #263d59;
            border-radius:8px;
          ">
            <div style="
              color:#b997ff;
              font-weight:800;
              margin-bottom:10px;
            ">
              마석 각인
            </div>

            ${magicStats || '<div style="color:#71849c;">없음</div>'}
          </div>
          </div>
` : ''}
        </div>

        ${godStone}
      `;
      // 옵션창 고정 버튼
tooltip.dataset.pinned = 'false';

const pinButton = document.createElement('button');
pinButton.type = 'button';
pinButton.textContent = '📌 고정';

pinButton.style.cssText = `
  position:absolute;
  top:12px;
  right:12px;
  z-index:10;
  padding:5px 9px;
  border:1px solid #365272;
  border-radius:7px;
  background:#16263a;
  color:#b9d7ff;
  font-size:12px;
  font-weight:700;
  cursor:pointer;
`;

pinButton.addEventListener('click', function (event) {
  event.preventDefault();
  event.stopPropagation();

  const pinned = tooltip.dataset.pinned === 'true';

  tooltip.dataset.pinned = pinned ? 'false' : 'true';
  pinButton.textContent = pinned ? '📌 고정' : '📍 고정 해제';

  pinButton.style.color = pinned ? '#b9d7ff' : '#ffd166';
  pinButton.style.borderColor = pinned ? '#365272' : '#d6a936';
});

tooltip.appendChild(pinButton);

      positionTooltip();

    } catch (error) {
      console.error(error);

      tooltip.innerHTML = `
        <div style="color:#ff8e8e;">
          아이템 옵션을 불러오지 못했습니다.
        </div>
      `;

      positionTooltip();
    }
  });

card.addEventListener('mouseleave', function (event) {
  isHovering = false;

  const tooltip = document.getElementById('buson2-equipment-tooltip');
  const next = event.relatedTarget;

  if (!tooltip) return;

  // 아이템 → 현재 옵션창으로 이동하면 유지
  if (next && tooltip.contains(next)) return;

setTimeout(() => {
  // 이 아이템에서 열었던 툴팁이 이미 교체됐으면 아무것도 하지 않음
  if (!tooltip.isConnected) return;

  // 고정 상태면 닫지 않음
  if (tooltip.dataset.pinned === 'true') return;

  if (
    card.matches(':hover') ||
    tooltip.matches(':hover')
  ) return;

  tooltip.remove();
}, 300);
});
  card.addEventListener('click', function (event) {
  if (!window.matchMedia('(hover: none)').matches) return;

  event.preventDefault();
  event.stopPropagation();

  // 모바일에서는 터치 시 mouseenter 로직을 강제로 실행
  const mouseEnterEvent = new Event('mouseenter');
  card.dispatchEvent(mouseEnterEvent);
});
}); 
      // 모바일: 장비 밖을 터치하면 툴팁 닫기
document.addEventListener('click', function (event) {
  if (!window.matchMedia('(hover: none)').matches) return;

  if (
    !event.target.closest('.buson2-equipment-item') &&
    !event.target.closest('#buson2-equipment-tooltip')
  ) {
    document.getElementById('buson2-equipment-tooltip')?.remove();
  }
});
    }
  } catch (error) {
    console.error(error);

    dataEl.innerHTML = `
      <div style="color:#ff8181;">
        ${charErrText(error, '캐릭터 상세 정보를 불러오지 못했습니다.')}
      </div>
    `;
  }
});

    resultsEl.appendChild(card);
    const shareParams = new URLSearchParams(window.location.search);
const shareCharacterId = shareParams.get('characterId');

if (
  shareParams.get('share') === '1' &&
  shareCharacterId &&
  String(character.characterId) === String(shareCharacterId)
) {
  setTimeout(() => {
    card.click();
  }, 100);
}
  });
}

  const RECENT_CHAR_KEY = 'buson2_recent_characters';
  const RECENT_CHAR_LIMIT = 10;

  function getRaceName(race) {
    return Number(race) === 1 ? '천족' : '마족';
  }

  function getSelectedServerName() {
    const option = serverEl.options[serverEl.selectedIndex];
    return option ? option.textContent : '전체 서버';
  }

  function buildOfficialCharacterSearchUrl(item) {
    const params = new URLSearchParams();
    params.set('race', String(item.race));
    if (item.serverId) params.set('serverId', String(item.serverId));
    params.set('keyword', item.keyword);

    return 'https://aion2.plaync.com/ko-kr/characters/index?' + params.toString();
  }

  function loadRecentCharacters() {
    try {
      const saved = JSON.parse(localStorage.getItem(RECENT_CHAR_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch (e) {
      return [];
    }
  }

  function saveRecentCharacter(item) {
    const recent = loadRecentCharacters().filter(old => !(
      String(old.keyword).toLowerCase() === String(item.keyword).toLowerCase() &&
      String(old.race) === String(item.race) &&
      String(old.serverId || '') === String(item.serverId || '')
    ));

    recent.unshift(item);
    localStorage.setItem(
      RECENT_CHAR_KEY,
      JSON.stringify(recent.slice(0, RECENT_CHAR_LIMIT))
    );
  }

  function deleteRecentCharacter(index) {
    const recent = loadRecentCharacters();
    recent.splice(index, 1);
    localStorage.setItem(RECENT_CHAR_KEY, JSON.stringify(recent));
    renderRecentCharacters();
  }

  function renderRecentCharacters() {
    const recent = loadRecentCharacters();
    resultsEl.innerHTML = '';

    if (recent.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'char-empty';
      empty.textContent = '최근 검색한 캐릭터가 없습니다.';
      resultsEl.appendChild(empty);
      statusEl.textContent = '캐릭터명을 입력한 뒤 검색해주세요.';
      return;
    }

    statusEl.textContent =
      '최근 검색 캐릭터 ' + recent.length + '개 · 카드를 누르면 AION2 공식 검색 결과가 열립니다.';

    recent.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'char-result-card';

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'char-delete-btn';
      deleteBtn.title = '최근 검색에서 삭제';
      deleteBtn.setAttribute('aria-label', item.keyword + ' 최근 검색 삭제');
      deleteBtn.textContent = '×';

      deleteBtn.addEventListener('click', function (event) {
        event.stopPropagation();
        deleteRecentCharacter(index);
      });

      const name = document.createElement('div');
      name.className = 'char-result-name';
      name.textContent = item.keyword;

      const meta = document.createElement('div');
      meta.className = 'char-result-meta';
      meta.textContent =
        getRaceName(item.race) + ' · ' + (item.serverName || '전체 서버');

      const badge = document.createElement('span');
      badge.className = 'char-recent-badge';
      badge.textContent = '최근 검색';

      card.appendChild(deleteBtn);
      card.appendChild(name);
      card.appendChild(meta);
      card.appendChild(badge);
// 선택한 캐릭터만 남기기
resultsEl.querySelectorAll('.char-result-card').forEach(otherCard => {
  if (otherCard !== card) {
    otherCard.style.display = 'none';
  }
});

card.style.display = 'flex';

      resultsEl.appendChild(card);
    });
  }

async function searchCharacter() {
  const keyword = keywordEl.value.trim();
  const race = Number(raceEl.value);
  const serverId = serverEl.value;

  if (!keyword) {
    statusEl.textContent = '캐릭터 닉네임을 입력해주세요.';
    keywordEl.focus();
    return;
  }

  statusEl.textContent = serverId
    ? 'AION2 공식 캐릭터 정보를 검색하고 있습니다...'
    : '전체 서버에서 "' + keyword + '"을(를) 찾고 있습니다...';
  resultsEl.innerHTML = '';

  searchBtn.disabled = true;
  searchBtn.textContent = '검색 중...';

  try {
    const list = serverId
      ? await charSearchServer(keyword, race, serverId)
      : await charSearchAllServers(keyword, race, AION2_SERVERS, (done, total) => {
          statusEl.textContent = '전체 서버에서 찾는 중... (' + done + '/' + total + ')';
        });

    renderCharacters(list);

    if (list.length > 0) {
      const item = {
        keyword,
        race,
        serverId,
        serverName: getSelectedServerName(),
        searchedAt: Date.now()
      };

      saveRecentCharacter(item);

      statusEl.textContent =
        '검색 결과 ' + list.length + '명을 찾았습니다.';
    } else {
      statusEl.textContent =
        (serverId ? '해당 서버에서' : '전체 서버에서') + ' "' + keyword + '" 검색 결과가 없습니다.';
    }

  } catch (error) {
    console.error(error);

    resultsEl.innerHTML = '';
    statusEl.textContent =
      charErrText(error, '캐릭터 정보를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.');

  } finally {
    searchBtn.disabled = false;
    searchBtn.textContent = '검색';
  }
}

const AION2_SERVERS = [
  { race: 1, id: 1001, name: '시엘' },
  { race: 1, id: 1002, name: '네자칸' },
  { race: 1, id: 1003, name: '바이젤' },
  { race: 1, id: 1004, name: '카이시넬' },
  { race: 1, id: 1005, name: '유스티엘' },
  { race: 1, id: 1006, name: '아리엘' },
  { race: 1, id: 1007, name: '프레기온' },
  { race: 1, id: 1008, name: '메스람타에다' },
  { race: 1, id: 1009, name: '히타니에' },
  { race: 1, id: 1010, name: '나니아' },
  { race: 1, id: 1011, name: '타하바타' },
  { race: 1, id: 1012, name: '루터스' },
  { race: 1, id: 1013, name: '페르노스' },
  { race: 1, id: 1014, name: '다미누' },
  { race: 1, id: 1015, name: '카사카' },
  { race: 1, id: 1016, name: '바카르마' },
  { race: 1, id: 1017, name: '챈가룽' },
  { race: 1, id: 1018, name: '코치룽' },
  { race: 1, id: 1019, name: '이슈타르' },
  { race: 1, id: 1020, name: '티아마트' },
  { race: 1, id: 1021, name: '포에타' },

  { race: 2, id: 2001, name: '이스라펠' },
  { race: 2, id: 2002, name: '지켈' },
  { race: 2, id: 2003, name: '트리니엘' },
  { race: 2, id: 2004, name: '루미엘' },
  { race: 2, id: 2005, name: '마르쿠탄' },
  { race: 2, id: 2006, name: '아스펠' },
  { race: 2, id: 2007, name: '에레슈키갈' },
  { race: 2, id: 2008, name: '브리트라' },
  { race: 2, id: 2009, name: '네몬' },
  { race: 2, id: 2010, name: '하달' },
  { race: 2, id: 2011, name: '루드라' },
  { race: 2, id: 2012, name: '울고른' },
  { race: 2, id: 2013, name: '무닌' },
  { race: 2, id: 2014, name: '오다르' },
  { race: 2, id: 2015, name: '젠카카' },
  { race: 2, id: 2016, name: '크로메데' },
  { race: 2, id: 2017, name: '콰이링' },
  { race: 2, id: 2018, name: '바바룽' },
  { race: 2, id: 2019, name: '파프니르' },
  { race: 2, id: 2020, name: '인드나흐' },
  { race: 2, id: 2021, name: '이스할겐' }
];
window.AION2_SERVERS_LIST = AION2_SERVERS;

function updateServerOptions() {
  const selectedRace = Number(raceEl.value);

  serverEl.innerHTML = '<option value="">전체 서버</option>';

  AION2_SERVERS
    .filter(server => server.race === selectedRace)
    .forEach(server => {
      const option = document.createElement('option');
      option.value = String(server.id);
      option.textContent = server.name;
      serverEl.appendChild(option);
    });
}

raceEl.addEventListener('change', updateServerOptions);

/* 처음 페이지 열었을 때 현재 종족 기준 서버 목록 생성 */
updateServerOptions();
 window.addEventListener('load', function () {
  const params = new URLSearchParams(window.location.search);

  if (params.get('share') !== '1') return;

  const shareRace = params.get('race');
  const shareServerId = params.get('serverId');
  const shareKeyword = params.get('keyword');

  if (!shareRace || !shareServerId || !shareKeyword) return;

  raceEl.value = shareRace;

  updateServerOptions();

  serverEl.value = shareServerId;
  keywordEl.value = shareKeyword;

  setTimeout(() => {
    searchCharacter();
  }, 300);
});
  searchBtn.addEventListener('click', searchCharacter);

  keywordEl.addEventListener('keydown', function (event) {

    if (event.key === 'Enter') {
      event.preventDefault();
      searchCharacter();
    }

  });

})();

setGearCompareType('gear');

const INFO_PAGES={
  about:{
  title:'BUSON2 소개',
  html:`
    <h3>BUSON2는 어떤 사이트인가요?</h3>
    <p>BUSON2는 아이온2 플레이 중 자주 필요한 계산을 빠르게 확인할 수 있도록 만든 비공식 팬 도구입니다.</p>
    <p>캐릭터 검색, 스펙 투자 효율, 버스 기사·부캐 버스 수익, 던전 오드 효율, 아르카나 스킬 레벨, 펫작·강화·마석 기대 비용 등 아이온2 플레이에 필요한 여러 계산 기능을 한 곳에서 제공하고 있습니다.</p>

    <h3>제공하는 주요 기능</h3>
    <ul>
      <li>캐릭터 검색·비교 (장비·스킬 레벨·데바니온·칭호, 계산기로 불러오기)</li>
      <li>스펙 투자 효율 계산 (강타·완벽·피해증폭·공격력, 파티 버프 반영)</li>
      <li>장비 및 펫 이해도 옵션 비교</li>
      <li>버스 기사 수익 계산, 부캐 버스와 본부 파밍 효율 비교</li>
      <li>던전별 키나 및 오드 효율 비교, 버스 기사·부캐 버스 파밍 비교</li>
      <li>성역 파티 배치</li>
      <li>아르카나 스킬 레벨 계산</li>
      <li>펫작(종족 이해도)·강화·돌파·마석 시뮬레이터</li>
    </ul>

    <h3>계산 데이터와 운영 기준</h3>
    <p>BUSON2의 계산 결과는 사용자가 직접 입력한 게임 내 수치와 공개적으로 확인 가능한 정보를 바탕으로 계산됩니다.</p>
    <p>일부 항목은 실험값 또는 근사식을 사용할 수 있으며, 이러한 경우 계산기 화면에서 별도로 안내하고 있습니다.</p>
    <p>게임 업데이트로 스탯 구조, 보상, 던전 정보 또는 계산 기준이 변경될 수 있으므로 중요한 의사결정 전에는 게임 내 최신 정보도 함께 확인하시기 바랍니다.</p>

    <h3>사이트 운영 목적</h3>
    <p>BUSON2는 아이온2 이용자가 장비 선택, 스펙업, 던전 파밍 및 버스 운영과 관련된 수치를 보다 쉽게 비교할 수 있도록 돕는 것을 목적으로 운영됩니다.</p>
    <p>계산 결과는 참고용 정보이며 실제 플레이 결과는 캐릭터 세팅, 파티 구성, 전투 환경, 게임 업데이트 등에 따라 달라질 수 있습니다.</p>

    <h3>비공식 팬 사이트 안내</h3>
    <p>BUSON2는 NCSOFT 또는 아이온2의 공식 서비스가 아니며, 게임사와 제휴·후원 또는 공식적인 관계가 없는 비공식 팬 사이트입니다.</p>
    <p>아이온2 및 관련 명칭과 콘텐츠의 권리는 각 권리자에게 있습니다.</p>

    <h3>사이트 운영 및 문의</h3>
    <p>계산 오류, 데이터 수정, 기능 개선 제안 또는 기타 사이트 관련 문의는 BUSON2 문의 페이지를 통해 접수할 수 있습니다.</p>

    <div class="info-note">
      BUSON2는 계산 결과의 정확성을 높이기 위해 지속적으로 계산식과 데이터를 개선하고 있습니다.
    </div>
  `
},
 guide:{
  title:'BUSON2 이용방법',
  html:`
    <h3>BUSON2 계산기 이용 안내</h3>
    <p>BUSON2는 아이온2 플레이 중 필요한 각종 수치를 직접 입력하여 스펙 투자 효율, 던전 파밍 효율, 버스 수익 등을 비교할 수 있는 계산 도구입니다.</p>
    <p>별도의 회원가입이나 프로그램 설치 없이 웹 브라우저에서 바로 사용할 수 있습니다.</p>

    <h3>1. 스펙 계산기</h3>
    <p>현재 캐릭터의 공격력, 증폭 스탯, 강타, 완벽, 전·후방 유지율 및 대상 저항 수치 등을 입력하면 예상 효율을 비교할 수 있습니다.</p>
    <p>홈 화면의 캐릭터 검색에서 불러오면 위력·파괴·주무기 공격력·그 외 공격력 증가(데바니온·장비 각인)가 자동으로 채워지고, 힐러(호법성·치유성)와 수호성 격앙 파티 버프를 켠 상태로도 계산할 수 있습니다.</p>
    <p>장비를 변경하거나 스펙업하기 전에 여러 옵션을 입력하여 어떤 선택이 현재 캐릭터에 더 효율적인지 비교하는 용도로 활용할 수 있습니다.</p>

    <h3>2. 장비 및 펫 옵션 비교</h3>
    <p>현재 착용 중인 장비 또는 펫의 옵션을 기준으로 다른 옵션과의 효율 차이를 비교할 수 있습니다.</p>
    <p>계산 결과는 입력한 수치를 기준으로 산출되므로 실제 캐릭터의 수치를 정확하게 입력하는 것이 좋습니다.</p>

    <h3>3. 던전 효율 계산</h3>
    <p>던전을 선택한 뒤 오드 소모량, 획득 키나, 소요시간 등의 값을 이용하여 오드당 또는 시간당 효율을 비교할 수 있습니다.</p>
    <p>여러 던전의 효율을 비교하면 제한된 오드를 어디에 사용하는 것이 효율적인지 판단하는 데 참고할 수 있습니다.</p>

    <h3>4. 버스 기사 수익 계산</h3>
    <p>손님 수, 1인당 버스비, 기사 수, 소요시간 등의 값을 입력하여 예상 버스 수익을 계산할 수 있습니다.</p>
    <p>필요한 경우 거래소 또는 거래 과정에서 발생하는 수수료를 반영하여 실제 예상 순수익을 비교할 수 있습니다.</p>

    <h3>5. 부캐 버스 및 본부 비교</h3>
    <p>부캐 버스 탭에서 버스비를 뺀 순수익을 계산하면, 같은 던전을 본부로 돌았을 때보다 이득인지 손해인지 결과에 자동으로 표시됩니다.</p>
    <p>키나뿐 아니라 오드 사용량과 플레이 시간까지 함께 비교하여 자신의 플레이 방식에 적합한 방법을 찾는 데 활용할 수 있습니다.</p>

    <h3>6. 캐릭터 검색·비교</h3>
    <p>홈 화면에서 종족과 닉네임을 입력하면 전체 서버에서 캐릭터를 찾아 장비, 스킬 레벨, 데바니온, 칭호, 펫·날개를 보여줍니다. 캐릭터 비교 탭에서는 두 캐릭터를 나란히 비교할 수 있습니다.</p>

    <h3>7. 아르카나·펫작·강화 시뮬레이터</h3>
    <p>아르카나 탭은 카드·장비·스킬 포인트·데바니온을 합친 스킬 레벨과 목표 대비 부족한 스킬을, 펫작 시뮬과 강화·마석 탭은 NC 공식 확률정보를 기준으로 목표까지 필요한 비용의 기대값을 계산합니다.</p>

    <h3>8. 계산 결과 확인 방법</h3>
    <p>각 계산기에 필요한 값을 입력하면 입력값을 기준으로 결과가 자동 계산됩니다. 일부 계산기는 여러 선택지를 동시에 비교하여 상대적으로 효율이 높은 항목을 표시합니다.</p>
    <p>게임 업데이트로 공식 수치나 시스템이 변경되면 실제 게임 결과와 차이가 발생할 수 있으므로 중요한 결정 전에는 최신 게임 정보도 함께 확인하시기 바랍니다.</p>

    <h3>계산 결과 이용 시 참고사항</h3>
    <p>BUSON2에서 제공하는 계산 결과는 게임 플레이를 돕기 위한 참고 자료입니다. 실제 결과는 캐릭터 세팅, 파티 구성, 전투 상황 및 게임 업데이트 등에 따라 달라질 수 있습니다.</p>
    <p>계산 결과가 실제 게임 내 결과와 크게 다르거나 수정이 필요한 데이터가 있다면 문의 페이지를 통해 알려주세요.</p>

    <div class="info-note">
      입력값이 정확할수록 계산 결과의 신뢰도가 높아집니다. 계산 전 게임 내 현재 캐릭터 수치를 확인해 주세요.
    </div>
  `
},
contact:{
  title:'문의',
  html:`
    <h3>BUSON2 문의 안내</h3>
    <p>BUSON2 이용 중 오류를 발견했거나 계산 결과와 실제 게임 내 결과에 차이가 있는 경우 아래 이메일을 통해 문의할 수 있습니다.</p>
    <p>계산식 수정 제안, 데이터 오류 제보, 기능 개선 제안 및 사이트 운영과 관련된 문의도 받고 있습니다.</p>

    <h3>오류 제보 시 보내주시면 좋은 정보</h3>
    <ul>
      <li>사용한 계산기 또는 메뉴 이름</li>
      <li>계산기에 입력한 수치</li>
      <li>BUSON2에서 표시된 계산 결과</li>
      <li>예상했던 결과 또는 실제 게임 내 결과</li>
      <li>가능한 경우 게임 화면 캡처</li>
    </ul>

    <h3>기능 및 데이터 제안</h3>
    <p>새로운 계산 기능, 던전 데이터, 게임 업데이트로 변경된 수치 또는 계산 방식에 대한 제안도 받고 있습니다.</p>
    <p>확인이 가능한 자료나 게임 내 수치를 함께 보내주시면 사이트 데이터 개선에 도움이 됩니다.</p>

    <h3>사이트 운영 문의</h3>
    <p>광고, 개인정보처리, 사이트 기능 및 기타 BUSON2 운영과 관련된 문의는 아래 이메일로 보내주세요.</p>

    <p>
<a class="contact-email"
   href="mailto:qorudfls111@gmail.com?subject=BUSON2%20문의"
   onclick="event.stopPropagation();">
   qorudfls111@gmail.com
</a>
    </p>

    <p>이메일 주소를 누르면 사용 중인 메일 프로그램에서 BUSON2 문의 제목으로 새 메일을 작성할 수 있습니다.</p>

    <h3>답변 안내</h3>
    <p>모든 문의는 내용을 확인한 뒤 가능한 범위에서 답변하고 있습니다. 게임 자체의 계정, 결제, 제재, 복구 등 공식 서비스 관련 문의는 NCSOFT 또는 아이온2 공식 고객센터를 이용해주세요.</p>

    <div class="info-note">
      BUSON2는 아이온2 비공식 팬 사이트이며 NCSOFT의 공식 고객센터가 아닙니다.
    </div>
  `
},
 privacy:{
  title:'개인정보처리방침',
  html:`
    <h3>1. 기본 원칙</h3>
    <p>BUSON2는 아이온2 관련 계산기 및 정보 제공을 목적으로 운영되는 웹사이트입니다.</p>
    <p>BUSON2는 계산기 이용을 위해 이름, 주민등록번호, 전화번호 등 직접적인 개인정보 입력을 요구하지 않습니다. 다만 사이트 이용 과정에서 브라우저 정보, 접속 기록, 쿠키 등의 정보가 자동으로 생성되거나 수집될 수 있습니다.</p>

    <h3>2. 브라우저에 저장되는 정보</h3>
    <p>일부 계산기에서는 사용자가 입력한 수치나 설정을 다시 불러올 수 있도록 브라우저의 로컬 저장소(localStorage)를 사용할 수 있습니다.</p>
    <p>해당 정보는 기본적으로 사용자의 브라우저에 저장되며 BUSON2 서버에 개인정보 형태로 직접 저장되지 않습니다.</p>
    <p>사용자는 브라우저의 사이트 데이터 또는 저장 데이터 삭제 기능을 이용하여 해당 정보를 삭제할 수 있습니다.</p>

    <h3>3. 접속 기록 및 통계</h3>
    <p>BUSON2는 사이트 이용 현황 및 서비스 개선을 위해 Google Analytics 등의 웹 분석 서비스를 사용할 수 있습니다.</p>
    <p>이 과정에서 쿠키 또는 유사 기술을 통해 방문 페이지, 접속 환경, 이용 시간 등의 정보가 처리될 수 있습니다.</p>
    <p>수집된 정보는 사이트 이용 통계 분석 및 서비스 개선 등의 목적으로 활용될 수 있습니다.</p>

    <h3>4. Google AdSense 및 광고 서비스</h3>
    <p>BUSON2는 사이트 운영 및 서비스 제공을 위해 Google AdSense를 이용하여 광고를 게재할 수 있습니다.</p>
    <p>Google을 포함한 제3자 광고 제공업체는 쿠키를 사용하여 사용자의 이전 웹사이트 방문 기록 또는 관심 정보를 기반으로 맞춤형 광고 또는 비맞춤형 광고를 제공할 수 있습니다.</p>
    <p>Google은 광고 쿠키를 이용하여 사용자가 BUSON2 또는 다른 웹사이트를 방문한 기록을 기반으로 광고를 제공할 수 있습니다.</p>
    <p>사용자는 Google 광고 설정을 통해 맞춤 광고 사용 여부를 관리하거나 맞춤 광고를 사용 중지할 수 있습니다.</p>
    <p>광고 서비스와 관련하여 수집 및 처리되는 정보에는 쿠키, 기기 정보, 브라우저 정보, 광고와의 상호작용 정보 등이 포함될 수 있으며, 이러한 정보는 각 광고 서비스 제공업체의 개인정보처리방침에 따라 처리될 수 있습니다.</p>

    <h3>5. 외부 서비스 및 링크</h3>
    <p>BUSON2는 아이온2 관련 정보, 캐릭터 정보 및 게임 데이터를 제공하기 위해 외부 서비스의 공개 페이지, 데이터 또는 API 등을 참고할 수 있습니다.</p>
    <p>캐릭터 검색·캐릭터 비교 기능은 이용자가 입력한 캐릭터명, 종족, 서버를 중계 서버(Supabase)를 거쳐 아이온2 공식 캐릭터 정보에서 조회하는 데에만 사용합니다. BUSON2는 검색어를 이용자를 식별할 수 있는 정보와 연결해 따로 저장하지 않으며, 중계 서버 제공자의 정책에 따라 요청 기록이 일정 기간 보관될 수 있습니다.</p>
    <p>또한 사이트 내에 외부 웹사이트로 연결되는 링크가 포함될 수 있습니다.</p>
    <p>외부 사이트 또는 서비스에서 이루어지는 개인정보 처리에 대해서는 해당 서비스의 개인정보처리방침 및 이용약관이 적용됩니다.</p>

    <h3>6. 개인정보 및 쿠키 관리</h3>
    <p>사용자는 사용하는 웹 브라우저의 설정을 통해 쿠키 저장을 제한하거나 삭제할 수 있습니다.</p>
    <p>다만 쿠키를 제한하거나 차단할 경우 일부 사이트 기능이나 광고 서비스가 정상적으로 작동하지 않을 수 있습니다.</p>

    <h3>7. 개인정보처리방침 변경</h3>
    <p>본 개인정보처리방침은 관련 법령, 사이트 기능 또는 이용 중인 외부 서비스의 변경에 따라 수정될 수 있습니다.</p>
    <p>개인정보처리방침이 변경되는 경우 BUSON2 사이트를 통해 변경된 내용을 확인할 수 있도록 제공합니다.</p>

    <h3>8. 문의</h3>
    <p>개인정보 보호 및 BUSON2 사이트 운영과 관련된 문의는 아래 이메일을 통해 접수할 수 있습니다.</p>
    <p><a class="contact-email" href="mailto:qorudfls111@gmail.com?subject=BUSON2%20개인정보%20문의">qorudfls111@gmail.com</a></p>

    <div class="info-note">시행일: 2026년 8월 14일 · 개정일: 2026년 9월 27일 (캐릭터 검색 안내 추가)</div>
  `
}
};

window.openInfoPage=function(key){
  const page=INFO_PAGES[key];
  const modal=document.getElementById('infoModal');
  const title=document.getElementById('infoModalTitle');
  const body=document.getElementById('infoModalBody');
  if(!page||!modal||!title||!body)return;

  title.textContent=page.title;
  body.innerHTML=page.html;
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden','false');
  document.body.style.overflow='hidden';
};

window.closeInfoPage=function(){
  const modal=document.getElementById('infoModal');
  if(!modal)return;
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden','true');
  document.body.style.overflow='';
};

document.addEventListener('click',function(e){
  const pageLink=e.target.closest('[data-info-page]');
  if(pageLink){
    e.preventDefault();
    window.openInfoPage(pageLink.dataset.infoPage);
    return;
  }

  const closeTarget=e.target.closest('[data-info-close]');
  if(closeTarget){
    e.preventDefault();
    window.closeInfoPage();
  }
});

document.addEventListener('keydown',function(e){
  const modal=document.getElementById('infoModal');
  if(e.key==='Escape' && modal && !modal.classList.contains('hidden')){
    window.closeInfoPage();
  }
});

function openInfoFromHash(){
  const key=(location.hash||'').replace('#','');
  if(INFO_PAGES[key]) window.openInfoPage(key);
}
window.addEventListener('hashchange',openInfoFromHash);
setTimeout(openInfoFromHash,0);

