/* ===== 명중·치명타 컷 계산기 (스펙 계산기 탭 안) =====
   컷: 공식 수치가 아니라 인벤 이용자가 모은 값 (inven aion2/6444/2508, 2026-12-20 · 풀도핑·풀버프·마지막 보스 기준)
   확률: 이용자 실험 두 건. 명중은 컷보다 100 모자랄 때마다 막기 +10%p, 최대 50%, 막히면 피해 절반 (dcinside aion2/959029)
         치명타는 100 모자랄 때마다 80%에서 10%p씩 내려감 (dcinside aion2/1335144, 실측 기울기 100당 10.4%p. 실험자가 말한 컷 2,150으로 계산하면 실측과 최대 7%p 차이)
         컷이 정확하지 않으면 확률도 그만큼 달라진다
   버프로 오르는 수치만 (정확+자유)/1000, (정확+죽음)/1000 만큼 더 오른다. 스탯창 수치에는 이미 들어 있다 */
// [종류, 이름, 입장 전투력, 명중컷, 치명타컷, 치명타컷에 대한 다른 글의 값]
const HC_CUTS = [
  ['초월', '서리바람 협곡 3단', '1.3M', 3300, 4350],
  ['초월', '에라쿠스 유적 3단', '1.2M', 3250, 3900],
  ['초월', '에라쿠스 유적 2단', '1.0M', 3100, 3900],
  ['초월', '에라쿠스 유적 1단', '800K', 2950, 3700, '3,550~3,800'],
  ['초월', '노이란의 숨겨진 유산 3단', '600K', 2900, 3200],
  ['원정', '공허의 아르카니스 어려움', '1.15M', 3300, 4100],
  ['원정', '광신의 우루구구 협곡 어려움', '1.0M', 3200, 4100, '3,900~4,100'],
  ['원정', '광신의 우루구구 협곡 보통', '800K', 2950, 3900, '3,600~3,900'],
  ['원정', '데우스 연구기지 어려움', '500K', 2500, 0],
  ['원정', '데우스 연구기지 보통', '400K', 2000, 2500],
  ['성역', '루드라 챌린지', '1.2M', 3200, 4200, '4,200~4,300'],
  ['성역', '비탄의 설원 어려움', '800K', 2950, 3700],
  ['성역', '비탄의 설원 보통', '750K', 2800, 3700],
  ['성역', '비탄의 설원 쉬움', '700K', 2700, 3000],
  ['성역', '무스펠의 성배 어려움', '450K', 2800, 3200],
  ['성역', '무스펠의 성배 보통', '400K', 2600, 3000],
  ['성역', '무스펠의 성배 쉬움', '380K', 2500, 2900],
  ['성역', '침식의 정화소', '200K', 2400, 2850]
];
// 직업 자기 버프: [이름, 명중, 치명타]
const HC_SELF = {
  '수호성': [['징벌', 200, 0]],
  '검성': [['지켈의 축복', 100, 0]],
  '살성': [],
  '궁성': [['표적 화살', 0, 300], ['축복의 화살', 100, 200]],
  '마도성': [['집중의 기원', 100, 0], ['원소 강화', 200, 0]],
  '정령성': [['불길의 축복', 100, 100], ['카이시넬의 권능', 150, 0]],
  '치유성': [],
  '호법성': [['폭풍의 주문', 100, 0]],
  '권성': []
};
const HC_KEY = 'buson2-hitcut';
const HC_IDS = ['dg', 'cutA', 'cutC', 'acc', 'pve', 'pen', 'crit', 'dir', 'jeong', 'jayu', 'jug', 'cls', 'food', 'foodv', 'scroll', 'party', 'gale', 'back'];
const HC = { list: [], self: {}, pick: 0 };
const hcEl = k => document.getElementById('hc_' + k);
const hcNum = k => parseNum(hcEl(k)?.value) || 0;
const hcFmt = n => Math.round(n).toLocaleString('ko-KR');
const hcPct = n => (Math.round(n * 1000) / 10).toLocaleString('ko-KR') + '%';

function hcRead() {
  return {
    cutA: hcNum('cutA'), cutC: hcNum('cutC'),
    acc: hcNum('acc') + hcNum('pve') + hcNum('pen'), crit: hcNum('crit') + hcNum('dir'),
    ma: 1 + (hcNum('jeong') + hcNum('jayu')) / 1000, mc: 1 + (hcNum('jeong') + hcNum('jug')) / 1000,
    food: hcEl('food').value, foodv: hcNum('foodv'), scroll: Number(hcEl('scroll').value) || 0,
    party: hcEl('party').value, gale: hcEl('gale').checked,
    self: (HC_SELF[hcEl('cls').value] || []).filter(s => HC.self[s[0]]),
    back: Math.max(0, Math.min(100, hcNum('back'))) / 100,
    cd: Math.max(0, parseNum(document.getElementById('sp_critdmg')?.value) || 0) / 100
  };
}
// 버프까지 더한 최종 명중·치명타
function hcFinal(s, food) {
  const f = food === undefined ? s.food : food;
  let a = f === 'acc' ? s.foodv : 0, c = (f === 'crit' ? s.foodv : 0) + s.scroll;
  if (s.party === 'boho') a += 100;
  if (s.party === 'bulpae') c += 100;
  if (s.gale) { a += 200; c += 200; }
  s.self.forEach(b => { a += b[1]; c += b[2]; });
  return { acc: s.acc + a * s.ma, crit: s.crit + c * s.mc, addA: a * s.ma, addC: c * s.mc };
}
const hcBlock = (acc, cut) => cut ? Math.max(0, Math.min(.5, (cut - acc) / 1000)) : 0;
const hcCrit = (crit, cut) => cut ? Math.max(0, Math.min(.8, .8 - (cut - crit) / 1000)) : .8;
// 막기와 치명타만 따진 상대 딜. 막기는 정면·측면 공격에만 걸린다
function hcDmg(s, f, dA, dC) {
  return (1 - .5 * hcBlock(f.acc + (dA || 0), s.cutA) * (1 - s.back)) * (1 + hcCrit(f.crit + (dC || 0), s.cutC) * (.5 + s.cd));
}

function hcCalc() {
  const out = hcEl('out'); if (!out) return;
  hcSave();
  const s = hcRead(), f = hcFinal(s);
  hcTable(f, s);
  if (!hcNum('acc') && !hcNum('crit')) {
    out.innerHTML = '<div class="hc-wait">게임 스탯창의 명중과 치명타를 넣으면 결과가 나옵니다.</div>'; return;
  }
  const d = HC_CUTS[Number(hcEl('dg').value)], same = d && d[3] === s.cutA && d[4] === s.cutC;
  const block = hcBlock(f.acc, s.cutA), rate = hcCrit(f.crit, s.cutC);
  const card = (name, val, cut, add, given, okText, badText) => {
    if (!given) return `<div class="hc-card"><span>${name}</span><b>입력 전</b><small>스탯창의 ${name} 수치를 넣어주세요.</small></div>`;
    if (!cut) return `<div class="hc-card"><span>${name}</span><b>${hcFmt(val)}</b><small>이 던전의 ${name}컷은 모인 자료가 없습니다.</small></div>`;
    const gap = Math.round(val) - cut, ok = gap >= 0;
    return `<div class="hc-card ${ok ? 'ok' : 'bad'}"><span>${name}</span><b>${ok ? '충분' : hcFmt(-gap) + ' 부족'}</b>
      <em>${hcFmt(val)} / 컷 ${hcFmt(cut)}${add ? ` · 버프로 +${hcFmt(add)}` : ''}</em><small>${ok ? okText(gap) : badText}</small></div>`;
  };
  const over = t => g => g ? `${hcFmt(g)} 남습니다. 남는 만큼은 ${t}` : '컷에 딱 맞습니다.';
  let html = '<div class="hc-cards">' +
    card('명중', f.acc, s.cutA, f.addA, hcNum('acc'), over('막기를 더 줄여주지 않습니다.'),
      `정면·측면 공격의 약 ${hcPct(block)}가 막혀 피해가 절반이 됩니다. 후방 공격은 막히지 않습니다.`) +
    card('치명타', f.crit, s.cutC, f.addC, hcNum('crit'), over('확률을 더 올려주지 않습니다(최대 80%).'),
      `치명타 확률이 약 ${hcPct(rate)}입니다(최대 80%).`) + '</div>';

  const lines = [];
  if (same && d[5]) lines.push(`이 던전의 치명타컷은 글마다 ${d[5]}으로 다릅니다. 여기서는 ${hcFmt(s.cutC)}으로 계산했습니다.`);
  if (hcNum('acc') && hcNum('crit') && s.cutA && s.cutC) {
    const now = hcDmg(s, f), loss = 1 - now / hcDmg(s, { acc: 1e6, crit: 1e6 });
    if (loss > .0005) {
      const gA = hcDmg(s, f, 50, 0) / now - 1, gC = hcDmg(s, f, 0, 50) / now - 1;
      lines.push(`컷을 모두 맞췄을 때보다 딜이 <b>약 ${hcPct(loss)}</b> 낮습니다. (후방 공격 ${Math.round(s.back * 100)}% 기준)`);
      if (gA > 0 || gC > 0) lines.push(`지금은 <b>${gA > gC ? '명중' : '치명타'}</b>를 먼저 올리는 게 낫습니다. 50 올릴 때 명중은 딜 +${hcPct(gA)}, 치명타는 +${hcPct(gC)}입니다.`);
      else lines.push('컷과 차이가 커서 50을 올려도 딜이 늘지 않는 구간입니다. 한 단계 낮은 던전부터 맞추는 게 낫습니다.');
    } else lines.push('명중과 치명타를 더 올려도 이 던전에서는 딜이 늘지 않습니다. 공격력이나 피해 증폭 쪽이 낫습니다.');
    if (s.foodv) {
      const base = hcDmg(s, hcFinal(s, 'none')), fa = hcDmg(s, hcFinal(s, 'acc')) / base - 1, fc = hcDmg(s, hcFinal(s, 'crit')) / base - 1;
      if (Math.max(fa, fc) > .0005) lines.push(Math.abs(fa - fc) < .0005 ? `음식은 명중과 치명타가 비슷합니다(딜 +${hcPct(fa)}).`
        : `음식은 <b>${fa > fc ? '명중' : '치명타'}</b> 쪽이 낫습니다. 명중 음식은 딜 +${hcPct(fa)}, 치명타 음식은 +${hcPct(fc)}입니다.`);
    }
  }
  if (lines.length) html += '<ul class="hc-lines">' + lines.map(l => `<li>${l}</li>`).join('') + '</ul>';
  if (hcNum('crit') && s.cutC) html += `<button type="button" class="btn secondary" onclick="hcApply(${Math.round(rate * 1000) / 10},this)">치명타율 ${hcPct(rate)}를 위 스펙 계산에 넣기</button>`;
  out.innerHTML = html;
}

function hcTable(f, s) {
  const has = hcNum('acc'), hasC = hcNum('crit');
  const cell = (cut, val, given, alt) => !cut ? '<td class="hc-none">자료 없음</td>'
    : `<td>${hcFmt(cut)}${given ? `<small class="${val >= cut ? 'ok' : 'bad'}">${Math.round(val) >= cut ? '충분' : '−' + hcFmt(cut - Math.round(val))}</small>` : ''}${alt ? `<small>글마다 ${alt}</small>` : ''}</td>`;
  let last = '';
  hcEl('table').innerHTML = `<table class="hc-table"><thead><tr><th class="l">던전</th><th>입장</th><th>명중컷</th><th>치명타컷</th></tr></thead><tbody>${HC_CUTS.map((d, i) => {
    const sec = d[0] !== last ? `<tr class="sec"><td colspan="4">${last = d[0]}</td></tr>` : '';
    return sec + `<tr${String(i) === hcEl('dg').value ? ' class="on"' : ''}><td class="l">${d[1]}</td><td>${d[2]}</td>${cell(d[3], f.acc, has)}${cell(d[4], f.crit, hasC, d[5])}</tr>`;
  }).join('')}</tbody></table>`;
}

function hcApply(rate, btn) {
  const el = document.getElementById('sp_crit_rate'); if (!el) return;
  el.value = String(rate); el.dispatchEvent(new Event('input', { bubbles: true }));
  if (typeof calcSpec === 'function') calcSpec();
  btn.textContent = '넣었습니다 ✓'; btn.disabled = true;
}
function hcPickDungeon() {
  const d = HC_CUTS[Number(hcEl('dg').value)];
  if (d) { hcEl('cutA').value = d[3] ? hcFmt(d[3]) : ''; hcEl('cutC').value = d[4] ? hcFmt(d[4]) : ''; }
  hcCalc();
}
function hcSelfDraw() {
  const list = HC_SELF[hcEl('cls').value];
  hcEl('self').innerHTML = !list ? '' : !list.length ? '<span class="muted">이 직업은 명중·치명타 자기 버프가 없거나 모인 자료가 없습니다.</span>'
    : list.map(b => `<label class="hc-chk"><input type="checkbox" ${HC.self[b[0]] ? 'checked' : ''} onchange="HC.self['${b[0]}']=this.checked;hcCalc()"> ${b[0]} <small>${[b[1] && '명중 +' + b[1], b[2] && '치명타 +' + b[2]].filter(Boolean).join(' · ')}</small></label>`).join('');
}
function hcSave() {
  const o = { self: HC.self };
  HC_IDS.forEach(k => { const e = hcEl(k); o[k] = e.type === 'checkbox' ? e.checked : e.value; });
  try { localStorage.setItem(HC_KEY, JSON.stringify(o)); } catch (e) {}
}

// 캐릭터 정보에서 정확·자유·죽음과 직업을 채운다. 명중·치명타 최종 수치는 공식 캐릭터 정보에 없다
function hcFromStats(stats, cls) {
  if (!hcEl('jeong')) return;
  const v = t => Number((stats || []).find(s => s.type === t)?.value) || 0;
  hcEl('jeong').value = v('AGI'); hcEl('jayu').value = v('Freedom'); hcEl('jug').value = v('Death');
  if (HC_SELF[cls]) hcEl('cls').value = cls;
  hcSelfDraw(); hcCalc();
}
async function hcSearch() {
  const kw = (hcEl('kw').value || '').trim(), box = hcEl('results');
  if (!kw) { box.innerHTML = '<div class="cc-empty">닉네임을 입력해주세요.</div>'; return; }
  box.innerHTML = '<div class="cc-empty">전체 서버에서 찾는 중...</div>';
  try {
    HC.list = (await charSearchAllServers(kw, Number(hcEl('race').value) || 1, window.AION2_SERVERS_LIST || [])).slice(0, 12);
    box.innerHTML = HC.list.length ? HC.list.map((c, i) => `<button type="button" class="cc-result" onclick="hcPick(${i})"><b>${charDvEsc(cleanCharName(c.name))}</b><span>${charDvEsc(c.serverName)} · Lv.${c.level ?? '-'}</span></button>`).join('')
      : '<div class="cc-empty">검색 결과가 없습니다. 종족을 바꿔 다시 찾아보세요.</div>';
  } catch (e) {
    console.error(e); box.innerHTML = `<div class="cc-empty">${charErrText(e, '캐릭터를 검색하지 못했습니다. 잠시 후 다시 시도해주세요.')}</div>`;
  }
}
async function hcPick(i) {
  const c = HC.list[i], box = hcEl('results'), mine = ++HC.pick; if (!c) return;
  box.innerHTML = '<div class="cc-empty">정확·자유·죽음을 불러오는 중...</div>';
  try {
    const b = await charLoadBasics(c); if (mine !== HC.pick) return;
    const p = b.info.profile || {};
    hcFromStats(b.info.stat?.statList, p.className);
    box.innerHTML = `<div class="cc-empty"><b>${charDvEsc(p.characterName || cleanCharName(c.name))}</b> · ${charDvEsc(p.className || '')}의 정확·자유·죽음을 넣었습니다. 명중과 치명타는 공식 캐릭터 정보에 없어 게임 스탯창을 보고 넣어주세요.</div>`;
  } catch (e) {
    console.error(e); if (mine === HC.pick) box.innerHTML = `<div class="cc-empty">${charErrText(e, '캐릭터 정보를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.')}</div>`;
  }
}

function hcInit() {
  const root = document.getElementById('hc_body'); if (!root || root.dataset.ready) return;
  root.dataset.ready = '1';
  const num = (k, label, val, hint) => `<div><label for="hc_${k}">${label}${hint ? ` <span class="muted">${hint}</span>` : ''}</label><input id="hc_${k}" inputmode="numeric" value="${val}"></div>`;
  const opts = ['초월', '원정', '성역'].map(g => `<optgroup label="${g}">${HC_CUTS.map((d, i) => d[0] === g ? `<option value="${i}">${d[1]} (${d[2]})</option>` : '').join('')}</optgroup>`).join('');
  root.innerHTML = `
    <div class="subhead">1. 던전</div>
    <div class="fields">
      <div style="grid-column:1/-1"><label for="hc_dg">던전 <span class="muted">괄호는 입장 전투력</span></label><select id="hc_dg">${opts}<option value="-1">직접 입력</option></select></div>
      ${num('cutA', '명중컷', '', '고칠 수 있음')}${num('cutC', '치명타컷', '', '고칠 수 있음')}
    </div>
    <div class="subhead">2. 내 명중과 치명타 <span class="muted">게임 스탯창 수치</span></div>
    <div class="fields">
      ${num('acc', '명중', '')}${num('crit', '치명타', '')}
      ${num('pve', 'PVE 명중', 0)}${num('dir', '전방 또는 후방 치명타', 0, '주로 치는 쪽')}
      ${num('pen', '막기 관통', 0)}${num('back', '후방 공격 비율 %', 80, '후방은 막히지 않음')}
    </div>
    <div class="subhead">3. 버프 <span class="muted">스탯창을 볼 때 이미 켜져 있던 것은 빼고 고르세요</span></div>
    <div class="cc-search" style="margin-bottom:6px"><select id="hc_race" aria-label="종족"><option value="1">천족</option><option value="2">마족</option></select><input id="hc_kw" placeholder="닉네임으로 정확·자유·죽음 불러오기" aria-label="캐릭터 닉네임" onkeydown="if(event.key==='Enter')hcSearch()"><button type="button" onclick="hcSearch()">검색</button></div>
    <div id="hc_results" class="cc-results"></div>
    <div class="fields hc-three">
      ${num('jeong', '정확', 0)}${num('jayu', '자유', 0, '바이젤')}${num('jug', '죽음', 0, '트리니엘')}
    </div>
    <div class="fields" style="margin-top:12px">
      <div><label for="hc_food">음식</label><select id="hc_food"><option value="none">없음</option><option value="acc">명중 음식</option><option value="crit">치명타 음식</option></select></div>
      ${num('foodv', '음식 수치', 100, '먹는 음식에 맞게')}
      <div><label for="hc_scroll">치명타 향상 주문서</label><select id="hc_scroll"><option value="0">없음</option><option value="100">파란색 (+100)</option><option value="150">최상급 (+150)</option></select></div>
      <div><label for="hc_party">파티 버프 <span class="muted">둘은 겹치지 않음</span></label><select id="hc_party"><option value="none">없음</option><option value="boho">치유성 보호의 빛 (명중 +100)</option><option value="bulpae">호법성 불패의 진언 (치명타 +100)</option></select></div>
      <div><label for="hc_cls">내 직업 버프</label><select id="hc_cls"><option value="">선택 안 함</option>${Object.keys(HC_SELF).map(c => `<option>${c}</option>`).join('')}</select></div>
      <div class="hc-side"><label class="hc-chk"><input type="checkbox" id="hc_gale"> 호법성 질풍의 권능이 켜진 동안 <small>명중·치명타 +200, 22.5초</small></label></div>
    </div>
    <div id="hc_self" class="hc-self"></div>
    <div id="hc_out" class="hc-out" aria-live="polite"></div>
    <div class="subhead">던전별 컷 <span class="muted">내 수치를 넣으면 던전마다 비교합니다</span></div>
    <div id="hc_table" class="m-fit"></div>
    <div class="note">
      <b>컷은 공식 수치가 아닙니다.</b> <a href="https://www.inven.co.kr/board/aion2/6444/2508" target="_blank" rel="noopener" style="color:#91a7ff">인벤 이용자들이 모은 값</a>(12/20)이고, 음식과 버프를 모두 받은 상태로 마지막 보스를 칠 때 기준입니다.
      광신 어려움의 치명타컷은 이 표에는 3,900이지만 다른 댓글 네 곳이 4,100이라고 해서 4,100으로 넣었습니다.
      서리바람 협곡 1·2단, 공허의 아르카니스 보통, 타락한 데바의 성, 노이란 1·2단은 모인 자료가 없습니다.
      <br><b>확률 계산</b>: 이용자 실험(<a href="https://gall.dcinside.com/mgallery/board/view/?id=aion2&no=959029" target="_blank" rel="noopener" style="color:#91a7ff">명중</a> · <a href="https://gall.dcinside.com/mgallery/board/view/?id=aion2&no=1335144" target="_blank" rel="noopener" style="color:#91a7ff">치명타</a>)에서 둘 다 100 모자랄 때마다 약 10%p씩 나빠졌습니다. 막기는 최대 50%, 치명타는 최대 80%입니다. 올해 1월과 그 전에 한 실험이고 컷도 어림값이라, 확률은 실제와 몇 %p 다를 수 있습니다.
      <br><b>버프 계산</b>: 음식·주문서·스킬로 오르는 명중은 정확과 자유만큼, 치명타는 정확과 죽음만큼 더 오릅니다. 100이 10%입니다. 스킬 수치는 레벨에 따라 다를 수 있습니다.
      <br><b>빠진 것</b>: 치유성 파멸의 목소리(보스 치명타 저항 −200)는 컷에 이미 들어 있는지 알 수 없어 넣지 않았습니다. 확정 치명 스킬도 따지지 않습니다.
    </div>`;
  let o = null; try { o = JSON.parse(localStorage.getItem(HC_KEY) || 'null'); } catch (e) {}
  if (o) {
    HC.self = o.self || {};
    HC_IDS.forEach(k => { const e = hcEl(k); if (o[k] === undefined) return; if (e.type === 'checkbox') e.checked = !!o[k]; else e.value = o[k]; });
    if (!hcEl('dg').value) hcEl('dg').value = '3';
  } else hcEl('dg').value = '3';
  hcEl('dg').addEventListener('change', hcPickDungeon);
  hcEl('cls').addEventListener('change', () => { hcSelfDraw(); hcCalc(); });
  HC_IDS.forEach(k => { if (k !== 'dg' && k !== 'cls') hcEl(k).addEventListener(hcEl(k).tagName === 'SELECT' || hcEl(k).type === 'checkbox' ? 'change' : 'input', hcCalc); });
  document.getElementById('sp_critdmg')?.addEventListener('input', hcCalc);
  hcSelfDraw();
  if (o && hcEl('cutA').value + hcEl('cutC').value) hcCalc(); else hcPickDungeon();
}
hcInit();
if (location.hash === '#cut') setTimeout(() => document.getElementById('hitcut')?.scrollIntoView(), 300);
