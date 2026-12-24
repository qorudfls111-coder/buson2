/* ===== 스펙업 추천: 날개와 주신의 기원 =====
   장비 강화·돌파와 같은 '딜 1%당 비용'으로 비교할 줄을 만든다. wing.js · giwon.js의 자료와 계산을 그대로 쓴다.
   주신의 기원은 '지금 기물이 있는 상태에서 하나 더 만들면 평균 얼마나 좋아지나'로 본다.
   새 기물이 지금 것보다 못하면 바꾸지 않으므로 그때의 이득은 0이다 */
const UPX_KEY = 'buson2-giwon-now';
// 가호 → 딜 계산에 쓰는 능력치. 파괴 1 = 공격력 증가 0.1%, 정의 1 = 완벽 0.1% (공식 캐릭터 정보의 스탯 설명)
const UPX_MAP = {
  '성배': { '정의[네자칸]': ['완벽%', .1], '완벽': ['완벽%', 1] },
  '양피지': { '추가 공격력': ['추가 공격력', 1], '파괴[지켈]': ['공격력 증가%', .1], '피해 증폭': ['피해 증폭%', 1], '무기 피해 증폭': ['무기 피해 증폭%', 1], '후방 공격력': ['후방 공격력', 1], '전방 공격력': ['전방 공격력', 1] },
  '나침반': { '보스 피해 증폭': ['보스 피해 증폭%', 1], '치명타 피해 증폭': ['치명타 피해 증폭%', 1], '최대 공격력': ['최대 공격력', 1], '치명타 공격력': ['치명타 공격력', 1] }
};
const UPX_PCT = new Set(['완벽', '피해 증폭', '무기 피해 증폭', '보스 피해 증폭', '치명타 피해 증폭']);
const UPX_WAY = ['겸손 3 + 간절 1', '겸손 3 + 간절 2', '겸손 3 + 간절 3', '겸손 3 + 침묵할 때까지'], UPX_RUNS = 6000;
const UPX = { now: {}, inc: true, sims: {} };
const upxNames = Object.keys(UPX_MAP);

function upxSave() { try { localStorage.setItem(UPX_KEY, JSON.stringify({ now: UPX.now, inc: UPX.inc })); } catch (e) { } }
function upxLoad() {
  try {
    const d = JSON.parse(localStorage.getItem(UPX_KEY) || '{}'); if (typeof d.inc === 'boolean') UPX.inc = d.inc;
    upxNames.forEach(n => { const x = d.now?.[n]; if (!x || !['none', 'have'].includes(x.st)) return; const v = {}; Object.keys(UPX_MAP[n]).forEach(k => { if (x.v?.[k] > 0) v[k] = Number(x.v[k]); }); UPX.now[n] = { st: x.st, v }; });
  } catch (e) { }
}

/* 기물을 공식 확률로 굴려 능력치 합계를 모아 둔다. 스탯이 바뀌어도 다시 굴리지 않고 재사용한다 */
function upxSims(name, d) {
  const key = name + d + UPX.inc; if (UPX.sims[key]) return UPX.sims[key];
  const P = GW_PIECES[name], map = UPX_MAP[name], keys = Object.keys(map), n = keys.length, out = new Float32Array(UPX_RUNS * n), rnd = gwRng(20261224 + d), o = {}, pick = gwPattern(d >= 3 ? 9 : d + 1), sum = { k: 0, m: 0, i: 0 };
  const col = list => list.map(x => keys.indexOf(x[0])), lowCol = col(P.low), optCol = col(P.opt), baseCol = keys.indexOf(P.base[0][0]);
  for (let r = 0; r < UPX_RUNS; r++) {
    gwRunPiece(name, [], UPX.inc, pick, rnd, o); sum.k += o.k; sum.m += o.m; sum.i += o.i;
    if (baseCol >= 0) out[r * n + baseCol] += o.base;
    for (const [s, id] of o.list) { if (id >= 10) continue; const c = s < 3 ? lowCol[id] : optCol[id]; if (c >= 0) out[r * n + c] += (s < 3 ? P.low : P.opt)[id][1] * (s >= 6 ? 2 : 1); }
  }
  return UPX.sims[key] = { out, n, k: sum.k / UPX_RUNS, m: sum.m / UPX_RUNS, i: sum.i / UPX_RUNS };
}
// 능력치 1당 예상 딜 %. 치명타 공격력은 치명타로 들어가는 피해 비율만큼 추가 공격력으로 본다
function upxUnit(s, name) {
  const p = Math.min(80, Math.max(0, s.critRate - s.targetCritResist)) / 100, bonus = Math.max(0, .5 + (s.critDmg + (s.partyCritDmg || 0) - s.targetCritDmgResist) / 100), g = Math.min(100, s.guaranteedCritShare || 0) / 100;
  const crit = ((1 - g) * p * (1 + bonus) + g * (1 + bonus)) / ((1 - g) * (1 + p * bonus) + g * (1 + bonus));
  return Object.values(UPX_MAP[name]).map(([k, x]) => { const step = k.endsWith('%') ? 1 : 20; return (k === '치명타 공격력' ? crit * wgGain(s, { '추가 공격력': step }) : wgGain(s, { [k]: step })) / step * x; });
}
function upxGiwon(s) {
  return upxNames.filter(n => UPX.now[n]).map(name => {
    const x = UPX.now[name], unit = upxUnit(s, name), keys = Object.keys(UPX_MAP[name]), now = x.st === 'have' ? keys.reduce((t, k, i) => t + (x.v[k] || 0) * unit[i], 0) : 0; let best = null;
    for (let d = 0; d < 4; d++) {
      const S = upxSims(name, d); let up = 0, win = 0;
      for (let r = 0; r < UPX_RUNS; r++) { let v = 0; for (let i = 0; i < S.n; i++) v += S.out[r * S.n + i] * unit[i]; if (v > now) { up += v - now; win++; } }
      const y = { d, gain: up / UPX_RUNS, win: win / UPX_RUNS, k: S.k, m: S.m, i: S.i }; y.per = y.gain > 1e-9 ? y.k / y.gain : Infinity;
      if (!best || y.per < best.per) best = y;
    }
    return { name, have: x.st === 'have' && now > 0, now, ...best };
  });
}

/* 순위에 넣을 줄. cost.missing은 시세를 안 넣은 재료 이름 */
function upExtraRows(s) {
  const out = [], price = wgPrice();
  if (wgTouched()) wgSegments(s, price, WGS.rate).forEach(x => out.push({ extra: 'wing', x, gain: x.gain, cost: { total: x.cost.total, missing: price.j ? [] : ['조율석(유일)'], parts: [] } }));
  upxGiwon(s).forEach(x => out.push({ extra: 'giwon', x, gain: x.gain, cost: { total: x.k, missing: [], parts: [] } }));
  return out.filter(r => r.gain > .0005);
}
function upExtraHtml(r, k, hide) {
  const x = r.x, c = r.cost, w = r.extra === 'wing', price = wgPrice(), pct = v => (v * 100).toFixed(v < .1 ? 1 : 0);
  const t = w ? {
    slot: `날개 · ${WG_GRADES[x.w[1]]}`, name: `<span style="color:${WG_COLOR[x.w[1]]}">${x.w[0]}</span>`, step: `<span class="tag">날개 +${x.from} → +${x.to}</span>${wgVal(x.w[2], x.w[3] * (x.to - x.from) / WG_MAX)}`,
    mats: `키나 ${upKina(x.cost.k)} + 조율석(유일) ${gwNum(x.cost.j)}개${price.j ? ` (${upKina(x.cost.j * price.j)})` : ''} · 강화석 ${gwNum(x.cost.s)}개`, go: "upxGo('wing')", btn: '날개 강화'
  } : {
    slot: '주신의 기원', name: `${x.name} ${x.have ? '하나 더 만들기' : '만들기'}`, step: `<span class="tag god">${UPX_WAY[x.d]} 반복</span>${x.have ? `지금보다 좋아질 확률 ${pct(x.win)}%${x.win > 0 ? ` · 좋아지면 평균 +${(x.gain / x.win).toFixed(2)}%` : ''}` : '20번을 채운 기물 하나의 평균'}`,
    mats: `성흔 ${gwNum(x.m)}개${UPX.inc ? ` · 기원의 향 ${gwNum(x.i)}개` : ''}`, go: `upxGo('giwon','${x.name}')`, btn: '기원 시뮬'
  };
  return `<div class="up-row ${k === 0 ? 'best' : ''}${hide ? ' hide' : ''}">
      <div class="up-rank">${k + 1}</div>
      <div><div class="up-slot">${t.slot}</div><div class="up-name">${t.name}</div><div class="up-step">${t.step}</div></div>
      <div class="up-gain"><small>예상 딜${w ? '' : ' (평균)'}</small><b>+${r.gain.toFixed(2)}%</b></div>
      <div class="up-cost"><small>평균 비용${c.missing.length ? ' (시세 제외)' : ''}</small><b>${upKina(c.total)} 키나</b><span>${t.mats}</span></div>
      <div class="up-per"><small>딜 1%당</small><b>${upKina(r.per)} 키나</b></div>
      <button type="button" class="up-sim" onclick="${t.go}">${t.btn}</button>
    </div>`;
}
function upxGo(mode, piece) { document.querySelector('.tab[data-page="enh"]')?.click(); enSetMode(mode); if (piece) gwPiece(piece); window.scrollTo({ top: 0, behavior: 'smooth' }); }
// 아직 고르지 않은 것이 있으면 순위 위에 알린다
function upExtraNotice() {
  const no = [...(wgTouched() ? [] : ['날개']), ...(upxNames.some(n => UPX.now[n]) ? [] : ['주신의 기원'])];
  return no.length ? `<div class="up-warn"><b>${no.join('와 ')}</b>${no[no.length - 1] === '날개' ? '는' : '은'} 아직 순위에 없습니다. 위 3번에서 지금 상태를 고르면 장비와 함께 비교합니다. 공식 캐릭터 정보에는 지금 낀 날개 하나만 나와서 직접 골라야 합니다.</div>` : '';
}

/* 3번 칸: 지금 상태 고르기 */
function upxInit() {
  const box = document.getElementById('up_extra'); if (!box) return;
  box.innerHTML = `<details class="up-more"><summary id="up_x_ws"></summary>
      <div class="so-tools" style="margin-top:10px"><span>한꺼번에 고르기</span><button type="button" onclick="wgFill(0)">딜 날개 모두 +0</button><button type="button" onclick="wgFill(5)">모두 +5</button><button type="button" onclick="wgFill(-1)">전부 지우기</button><button type="button" id="up_x_now" onclick="upxWingNow()" style="display:none"></button></div>
      <div id="up_wings"></div><div class="so-sub">날개 강화 탭에서 고른 것과 같은 목록입니다.</div></details>
    <details class="up-more"><summary id="up_x_gs"></summary>
      <div class="upx-pieces">${upxNames.map((n, i) => `<div><label>${n}<select id="upx_st_${i}" onchange="upxState(${i},this.value)"><option value="">고르지 않음 (순위에서 뺌)</option><option value="none">아직 없음</option><option value="have">끼고 있음</option></select></label>
        <div class="upx-vals" id="upx_v_${i}">${Object.keys(UPX_MAP[n]).map((k, j) => `<label>${k}${UPX_PCT.has(k) ? ' %' : ''}<input inputmode="decimal" id="upx_${i}_${j}" placeholder="0" oninput="upxValue(${i},${j},this.value)"></label>`).join('')}</div></div>`).join('')}</div>
      <label class="so-check" style="margin-top:10px"><input type="checkbox" id="upx_inc" onchange="UPX.inc=this.checked;upxSave();upRender()"> 간절한 기원마다 기원의 향 쓰기 (+10%p)</label>
      <div class="so-sub">끼고 있으면 게임 화면의 기물에 적힌 수치를 넣으세요. 같은 가호가 여러 개면 더해서 넣습니다. 딜 계산에 쓰는 것만 있습니다. 권능과 주신의 가호 스킬, 봉혼석 추가 피해, 죽음, 관통은 딜로 바꾸는 값이 공개되지 않아 뺐습니다. 그래서 성배는 실제보다 낮게 나옵니다.</div></details>`;
  upxNames.forEach((n, i) => {
    const x = UPX.now[n]; document.getElementById('upx_st_' + i).value = x ? x.st : '';
    Object.keys(UPX_MAP[n]).forEach((k, j) => { if (x?.v[k]) document.getElementById(`upx_${i}_${j}`).value = x.v[k]; });
  });
  document.getElementById('upx_inc').checked = UPX.inc;
  if (WGS.j) document.getElementById('up_p_j').value = nf(WGS.j);
  upxChanged();
}
function upxState(i, st) { const n = upxNames[i]; if (!st) delete UPX.now[n]; else UPX.now[n] = { st, v: UPX.now[n]?.v || upxRead(i) }; upxSave(); upxHead(); upRender(); }
function upxRead(i) { const v = {}; Object.keys(UPX_MAP[upxNames[i]]).forEach((k, j) => { const x = Math.max(0, parseNum(document.getElementById(`upx_${i}_${j}`).value)); if (x) v[k] = x; }); return v; }
function upxValue(i) { const x = UPX.now[upxNames[i]]; if (!x) return; x.v = upxRead(i); upxSave(); upRender(); }
function upxHead() {
  const own = WG_LIST.filter(w => !wgKind(w) && wgTouched() && wgLv(w[0]) >= 0), ten = own.filter(w => wgLv(w[0]) >= WG_MAX).length, wing = UP.c && UP.wing;
  const w = upxWing(), btn = document.getElementById('up_x_now'), add = w && (!wgTouched() || wgLv(w[0]) !== w[1]);
  btn.style.display = add ? '' : 'none'; if (add) btn.textContent = `지금 낀 ${w[0]} +${w[1]} 넣기`;
  document.getElementById('up_x_ws').innerHTML = `🪽 날개 <span>${own.length ? `딜 날개 ${own.length}종 고름${ten ? ` (+10 ${ten}종)` : ''}` : '아직 고르지 않음'}${wing ? ` · 지금 낀 날개 ${charDvEsc(wing.name)} +${Number(wing.enchantLevel) || 0}` : ''}</span>`;
  const st = { none: '없음', have: '있음' }, g = upxNames.filter(n => UPX.now[n]).map(n => `${n} ${st[UPX.now[n].st]}`);
  document.getElementById('up_x_gs').innerHTML = `🏆 주신의 기원 <span>${g.length ? g.join(' · ') : '아직 고르지 않음'}</span>`;
  upxNames.forEach((n, i) => { document.getElementById('upx_v_' + i).style.display = UPX.now[n]?.st === 'have' ? '' : 'none'; });
}
// 공식 정보에는 지금 낀 날개 하나의 단계만 나온다. 다른 캐릭터를 볼 수도 있으니 저절로 바꾸지 않고 버튼으로 넣는다
function upxWing() {
  const n = String((UP.c && UP.wing?.name) || '').trim(), lv = Number(UP.wing?.enchantLevel) || 0, w = WG_LIST.find(x => x[0] === n);
  return w && !wgKind(w) && lv <= WG_MAX ? [n, lv] : null;
}
function upxWingNow() { const w = upxWing(); if (w) { WGS.lv[w[0]] = w[1]; wgChanged(); } }
function upxChanged() { if (!document.getElementById('up_wings')) return; wgList('up_wings', 1); upxHead(); upRender(); }

upxLoad(); upxInit();
