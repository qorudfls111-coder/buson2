/* scripts/build.pl이 _src/sections로 만든 파일. 직접 고치지 않는다 */
const BO_HTML={
home:`<section id="page-home">

<div class="card" style="
  margin:0 0 22px;
  overflow:visible;
">
  <div class="head" style="
    padding:24px 26px 14px;
    border-bottom:0;
  ">
    <h2 style="font-size:25px;margin-bottom:7px;">🔎 아이온2 캐릭터 검색</h2>
    <p style="font-size:14px;">
      종족과 서버를 선택하고 캐릭터 닉네임을 검색해보세요.
    </p>
  </div>

  <div class="body" style="padding:10px 26px 26px;">

    <div style="
      display:grid;
      grid-template-columns:140px 180px minmax(220px,1fr) 110px;
      gap:10px;
      align-items:center;
    ">
      <select id="char-race">
        <option value="1">천족</option>
        <option value="2" selected>마족</option>
      </select>

      <select id="char-server">
        <option value="">전체 서버</option>
      </select>

      <input
        id="char-keyword"
        type="text"
        placeholder="캐릭터 닉네임 입력"
        autocomplete="off"
      >

      <button
        class="btn primary"
        id="char-search-btn"
        type="button"
      >
        검색
      </button>
    </div>

    <div
      id="char-search-status"
      style="
        margin-top:12px;
        color:var(--muted);
        font-size:13px;
      "
    >
      캐릭터명을 입력한 뒤 검색해주세요.
    </div>

    <div
      id="char-search-results"
      style="
        margin-top:16px;
        display:grid;
        gap:10px;
      "
    ></div>

  </div>
</div>

</section>
`,
dungeon:`<section id="page-dungeon">
  <div class="card">
    <div class="head">
      <h2>🗺️ 던전 · 파밍 DB</h2>
      <p>원정·초월·성역을 선택한 뒤 던전별 오드, 기본 키나, 시간당 수익과 오드 효율을 비교하세요.</p>
      <p class="bo-patch-alert" style="margin:8px 0 0;padding:9px 12px;border:1px solid #5c4a17;border-left:3px solid #ffd166;border-radius:8px;background:#1d1a10;color:#f1e3b8;font-size:12.5px;line-height:1.7">📌 12/23 패치 반영: 원정 <b>공허의 아르카니스</b>(보통 240만 · 어려움 270만)와 초월 <b>서리바람 협곡</b>(1~3단 530만~630만, 오드 80)을 넣었습니다. 서리바람 협곡은 에라쿠스 유적과 최종 보스 처치 횟수를 함께 써서 둘을 합쳐 주 5회입니다. 공허의 아르카니스 오드 소모 60은 게임 화면으로 확인했습니다. 보상은 NC 공식 확률 정보(12/30 갱신) 기준입니다. <a href="/patch/2026-12-23/" style="color:#ffd166;font-weight:800">패치 요약 →</a></p>
    </div>
    <div class="body">
      <div class="dungeon-toolbar">
        <select id="dg_type">
          <option value="expedition" selected>원정</option>
          <option value="transcendence">초월</option>
          <option value="sanctuary">성역</option>
        </select>
        <select id="dg_filter">
          <option value="all">원정 전체</option>
        </select>
        <select id="dg_cube" aria-label="큐브 개봉 횟수">
          <option value="1">큐브 1회</option>
          <option value="2">큐브 2회 (멤버십)</option>
        </select>
        <select id="dg_sort">

          <option value="kina">한 판 키나순</option>
          <option value="ode">오드 효율순</option>
          <option value="hour">시간당 수익순</option>
        </select>
        <div class="iwrap"><input id="dg_minutes" value="7" aria-label="판당 시간"><span class="unit">분/판</span></div>
        <select id="dg_loot" aria-label="키나 말고 함께 셀 보상">
          <option value="sell" selected>실렌티움·결정 판매분 포함</option>
          <option value="tune">판매분 + 조율석 값</option>
          <option value="base">확정 키나만</option>
        </select>
        <div class="iwrap" id="dg_p_j_wrap" style="display:none"><input id="dg_p_j" class="num-comma" inputmode="numeric" placeholder="조율석(유일) 1개 값 · 예: 300,000" aria-label="조율석(유일) 1개 값"><span class="unit">키나</span></div>
      </div>
      <div class="note"><b>한 판 합계</b>는 보스별 확정 키나에 상점에 팔 수 있는 실렌티움과 결정을 더한 값입니다(실렌티움·고결한 결정 5,000 키나, 빛나는 고결한·순수한·정화의 결정 10,000 키나). 팔면 각인 키나를 받고, 결정은 아르카나를 만들 때도 쓰니 만들 계획이 있으면 '확정 키나만'으로 보세요. '판매분 + 조율석 값'은 각인이라 팔 수 없는 조율석을 직접 만드는 비용(유일 = 파편 12개 + 10만 키나, 영웅 = 유일 3개 + 70만 키나)으로 바꿔 더합니다. 돌파석 조각과 확률로 나오는 장비·오드·제련석은 합계에 없습니다.<br>키나와 보상 개수는 NC 공식 확률 정보(12/30 갱신) 기준이고, 판매가는 인벤 이용자 글 <a href="https://www.inven.co.kr/board/aion2/6444/2481" target="_blank" rel="noopener" style="color:#91a7ff">두</a> <a href="https://www.inven.co.kr/board/aion2/6444/2482" target="_blank" rel="noopener" style="color:#91a7ff">곳</a>에서 확인했습니다. 오드는 공식 업데이트 노트 기준입니다(공허의 아르카니스 60은 공식 노트에 없어 게임 화면으로 확인). 초월 에라쿠스 유적과 서리바람 협곡은 최종 보스 처치 횟수를 함께 써서 둘을 합쳐 주 5회까지만 잡을 수 있습니다. 평균 클리어 시간과 추가 보상 메모는 직접 입력해 저장할 수 있습니다.</div>
      <div class="dungeon-grid" id="dungeonGrid"></div>
    </div>
  </div>
</section>
`,
spec:`<section id="page-spec">
  <div class="spec-grid">
    <div class="card">
      <div class="head">
        <h2>⚔️ 내 스탯 입력 <span style="font-size:10px;color:#8df0bd;border:1px solid #275540;border-radius:999px;padding:3px 7px;vertical-align:middle">정밀 계산 v2</span></h2>
        <p>현재 스탯을 기준으로 각 옵션을 올렸을 때의 예상 실딜 상승률을 비교합니다.</p>
      </div>
      <div class="body">
        <div id="sp_import_report"></div>
        <div class="subhead">공격력</div>
        <div class="fields">
          <div style="grid-column:1/-1"><label>공격력 (스탯창) <span class="muted">장비를 모두 착용한 상태의 스탯창 공격력</span></label><input id="sp_attack_on" class="num-comma" inputmode="numeric" value="0"></div>
          <div><label>파괴 <span class="muted">1당 0.1%</span></label><input id="sp_destroy" class="num-comma" inputmode="numeric" value="0"></div>
          <div><label>위력 <span class="muted">1당 0.1%</span></label><input id="sp_power" class="num-comma" inputmode="numeric" value="0"></div>
          <div><label>주무기 최소 공격력 <span class="muted">예: 641 ~ 709(+350) → 641</span></label><input id="sp_weapon_min" class="num-comma" inputmode="numeric" value="0"></div>
          <div><label>주무기 최대 공격력 <span class="muted">예: 641 ~ 709(+350) → 709</span></label><input id="sp_weapon_max" class="num-comma" inputmode="numeric" value="0"></div>
          <div class="weapon-input-help" style="grid-column:1/-1;padding:12px 14px;border:1px solid #29405d;border-radius:10px;background:#0b1625;color:#b8c8db;font-size:13px;line-height:1.7"><b style="color:#79c7ff">무기 입력 방법</b>　게임에 <b>641 ~ 709(+350)</b> 이라고 보이면 <b>641 / 709</b>만 입력하세요.<br><b style="color:#ffd166">(+350)은 입력하지 않습니다.</b> 현재 스탯창 공격력에 이미 반영된 강화 수치라 다시 더하면 중복 계산됩니다.<br><span style="color:#8fa6bd">가더의 169(+350), 공격력 150·38 등도 별도 입력하지 않습니다. 현재 총 공격력에 이미 포함된 값으로 처리합니다.</span><br><span style="color:#8fa6bd">※ 현재 BUSON2에서는 ‘완벽’을 <b>무기 최대 공격력</b> 기반으로 계산하며, 가더 공격력은 최대값 기준에 별도로 합산하지 않고 주무기 범위만 사용합니다.</span></div>
          <div style="grid-column:1/-1"><label>그 외 공격력 증가 % <span class="muted">데바니온 + 장비 각인 · 파괴와 위력 몫은 빼고 · 기본 12 = 데바니온 유스티엘 6% + 루미엘 6%</span></label><input id="sp_atk_inc" value="12">
            <div class="sp-break-note"><b>돌파는 따로 입력하지 않습니다.</b> 11/11 패치로 돌파 효과가 공격력 증가에서 피해 증폭(무기·가더·장신구 단계당 +1%)으로 바뀌었고, 이 값은 게임 스탯창의 피해 증폭에 이미 들어 있습니다.</div>
          </div>
        </div>

        <div class="subhead">증폭 스탯</div>
        <div class="fields">
          <div><label>피해 증폭 % <span class="max-roll">펫 맥옵 3.0% · 상한 200%</span></label><input id="sp_dmg" value="0"></div>
          <div><label>무기 피해 증폭 % <span class="max-roll">펫 맥옵 2.4%</span></label><input id="sp_weapon" value="0"></div>
          <div><label>치명타 피해 증폭 % <span class="max-roll">펫 맥옵 3.0%</span> <span class="muted">스탯창 값 그대로 · 기본 50%는 자동 반영</span></label><input id="sp_critdmg" value="0"></div>
          <div><label>전후방 피해 증폭 % <span class="max-roll">펫 맥옵 3.0%</span> <span class="muted">펫·마석·영석 · 방향 상관없이 적용</span></label><input id="sp_fb" value="0"></div>
          <div><label>전방 피해 증폭 % <span class="muted">아르카나·날개 등에 남은 전방 옵션</span></label><input id="sp_front" value="0"></div>
          <div><label>후방 피해 증폭 % <span class="muted">아르카나·날개 등에 남은 후방 옵션</span></label><input id="sp_back" value="0"></div>
          <div class="sp-break-note" style="grid-column:1/-1"><b>12/23 패치:</b> 펫(종족 이해도)·마석·영석의 전방·후방 피해 증폭이 <b>전후방 피해 증폭</b> 하나로 합쳐졌습니다(공격 방향과 상관없이 적용). 스탯창의 전후방·전방·후방 값을 각각 그대로 넣어주세요. 12/23 전에 저장한 값은 전방·후방 칸에 예전 값이 들어 있으니 한 번 다시 확인해주세요.</div>
          <div><label>강타 % <span class="max-roll smash">펫 맥옵 2.4%</span></label><input id="sp_smash" value="0"></div>
<div>
  <label style="min-height:42px;display:flex;flex-direction:column;justify-content:flex-end;">
    완벽 %
    <span class="muted">최대공격력 기반 스킬데미지 + 추가피해 5%</span>
  </label>
  <input id="sp_perfect" value="0">
</div>

<div>
  <label style="min-height:42px;display:flex;flex-direction:column;justify-content:flex-end;">
    다단히트 %
    <span class="muted">현재 수치 · +1% 효율 비교</span>
  </label>
  <input id="sp_multihit" value="0">
</div>
          <div><label>PVE 피해 증폭 % <span class="max-roll">펫 맥옵 3.0% · 상한 200%</span></label><input id="sp_pve" value="0"></div>
          <div><label>보스 피해 증폭 % <span class="max-roll">펫 맥옵 3.0% · 상한 200%</span></label><input id="sp_boss" value="0"></div>
        </div>

        <div class="subhead">전투 환경 가정</div>
        <div class="fields">
          <div style="grid-column:1/-1">
            <div class="sp-mode" role="group" aria-label="콘텐츠 종류">
              <button type="button" class="sp-mode-btn active" data-sp-mode="party" aria-pressed="true">👥 파티</button>
              <button type="button" class="sp-mode-btn" data-sp-mode="solo" aria-pressed="false">🙋 1인 모드 · 악몽</button>
            </div>
            <input type="hidden" id="sp_mode" value="party">
            <div class="sp-mode-note" id="sp_mode_note"></div>
          </div>
          <div><label>일반 스킬 예상 치명타율 % <span class="muted">최대 80%</span></label><input id="sp_crit_rate" value="80"></div>
          <div><label>주 공격 방향</label>
            <select id="sp_direction">
              <option value="back" selected>후방</option>
              <option value="front">전방</option>
            </select>
          </div>
          <div><label>주 방향 유지율 %</label><input id="sp_fb_rate" value="80"></div>
          <div><label>보스 강타 저항 % <span class="muted">지금 던전 약 40% · 챕터1 30% · <a href="/spec/#smash" target="_blank" rel="noopener" style="color:#91a7ff">근거</a></span></label><input id="sp_smash_resist" value="40"></div>
          <div><label>힐러 버프 <span class="muted">스킬 Lv25 기준 · <a href="/guide/party-buff/" target="_blank" rel="noopener" style="color:#91a7ff">수치 근거</a></span></label>
            <select id="sp_party_healer">
              <option value="none">없음</option>
              <option value="hobeop">호법성 (불패의 진언 + 질풍의 권능)</option>
              <option value="chiyu">치유성 (보호의 빛 + 대지의 축복)</option>
            </select>
            <div class="muted" id="sp_party_note" style="margin-top:4px"></div>
          </div>
          <div><label>수호성 버프</label>
            <select id="sp_party_dmg">
              <option value="0">없음</option>
              <option value="26.25">격앙 Lv35(고결의 갑주) 피해 증폭 +26.25%</option>
            </select>
          </div>
        </div>


        <div class="subhead">상대 / 스킬 조건</div>
        <div class="fields">
          <div><label>대상 치명타 저항 %</label><input id="sp_target_crit_resist" value="0"></div>
          <div><label>대상 피해 내성 %</label><input id="sp_target_dmg_resist" value="0"></div>
          <div><label>대상 치명타 피해 내성 %</label><input id="sp_target_critdmg_resist" value="0"></div>
          <div><label>대상 완벽 저항 % <span class="muted">실효 완벽 차감용</span></label><input id="sp_target_perfect_resist" value="0"></div>
          <div><label>확정 치명 스킬 비중 %</label><input id="sp_guaranteed_crit_share" value="0"></div>
        </div>

        <div class="calc-trust-note">
          <b>계산 기준</b>
          <span>피해증폭·PVE·보스피증은 합산 후 대상 피해내성을 반영합니다. 전/후방은 실제 유지율로 가중 평균하며, 완벽은 입력한 주무기 최소~최대 공격력 범위를 기준으로 완벽 발동 시 최대공격력 기반 스킬데미지를 적용하고 추가 피해 5%를 반영한 기대값으로 계산합니다.</span>
          <span class="trust-warn">무기 피해 증폭·공격력 효율은 장비 공격력/보스 방어력 정보가 없으면 근사 비교값입니다.</span>
        </div>

        <div class="actions spec-action-buttons" style="margin-top:14px">
        </div>


      </div>
    </div>

    <div class="card">
      <div class="head">
        <h2>📊 실전 효율 분석</h2>
        <p>현재 스펙을 일반 스킬 / 확정 치명 스킬 / 실제 딜사이클 혼합 기준으로 나눠 비교합니다.</p>
      </div>
      <div class="body">
        <div class="spec-summary">
          <div class="box"><div class="k">스탯창 공격력</div><div class="v gold" id="sp_base_attack">0</div><div class="s" id="sp_base_mult">공격력 증가 × 1.00</div></div>
          <div class="box"><div class="k">무기 피해 증폭 적용</div><div class="v gold" id="sp_gear_attack">0</div><div class="s" id="sp_gear_mult">무피증 × 1.00</div></div>
          <div class="box"><div class="k">실효 공격력</div><div class="v green" id="sp_effective_attack">0</div><div class="s">공격력 계열 비교값</div></div>
        </div>

        <div class="mode-grid">
          <div class="mode-box">
            <div class="mode-title">① 일반 스킬</div>
            <div class="mode-big" id="sp_normal_score">0</div>
            <div class="mode-desc">치명 저항 반영 · 치명 확률 최대 80%</div>
          </div>
          <div class="mode-box">
            <div class="mode-title">② 확정 치명 스킬</div>
            <div class="mode-big" id="sp_guaranteed_score">0</div>
            <div class="mode-desc">치명 발생률 100% 고정</div>
          </div>
          <div class="mode-box accent">
            <div class="mode-title">③ 내 딜사이클 혼합</div>
            <div class="mode-big" id="sp_mixed_score">0</div>
            <div class="mode-desc" id="sp_mixed_desc">확정 치명 비중 0%</div>
          </div>
        </div>

        <div class="pill-row" id="sp_expectations"></div>

        <div class="invest-panel">
          <div class="invest-panel-head">
            <div>
              <b>💎 스펙 투자 효율</b>
              <span>같은 투자량을 올렸을 때 예상 딜 상승률을 비교합니다.</span>
            </div>
            <div class="invest-fixed-basis">
              비교 기준: <b>% 스탯 +1%</b> · <b>공격력 +10</b>
            </div>
          </div>

          <div id="sp_invest_summary" class="invest-summary"></div>

          <div class="maxroll-panel">
            <div class="maxroll-head">
              <div>
                <b>🎯 펫 이해도 맥옵 기준 효율</b>
                <span>각 옵션이 맥스 수치로 1줄 붙었을 때 현재 세팅의 예상 딜 상승률입니다.</span>
              </div>
            </div>
            <div id="sp_maxroll_eff" class="maxroll-grid"></div>
            <div class="maxroll-note">
              기준: 피해증폭·PVE·보스·치피증·전/후방 3.0%, 무피증·강타 2.4%, 추가 공격력 +16, 최대 공격력 +20.
              피해증폭/PVE/보스는 각 200% 상한을 적용합니다.
            </div>
          </div>

          <div class="rank-tabs">
            <button class="rank-tab active" data-rank-mode="mixed">내 딜사이클</button>
            <button class="rank-tab" data-rank-mode="normal">일반 스킬</button>
            <button class="rank-tab" data-rank-mode="guaranteed">확정 치명</button>
          </div>

          <div id="sp_rankings" class="eff-list"></div>
          <div id="sp_invest_warning" class="invest-warning"></div>
        </div>

        <div class="note" style="margin-top:14px">
          표시값은 절대 데미지가 아니라 현재 세팅 기준의 상대적 기대 딜 변화량입니다.
          비교 기준은 % 스탯 +1%, 공격력 +10으로 고정되며 현재 세팅에 따른 실제 효율 순위를 확인할 수 있습니다.
        </div>
      </div>
    </div>

        <div class="spec-save-panel spec-save-wide">
          <div class="spec-save-head">
            <div>
              <b>💾 내 스펙 저장</b>
              <span>최대 5개까지 이 브라우저에 저장할 수 있습니다.</span>
            </div>
          </div>

          <div class="spec-save-grid" id="specSaveGrid">
            <div class="spec-save-slot" data-slot="1">
              <div class="slot-top"><b>저장 1</b><span id="sp_slot_status_1">비어 있음</span></div>
              <input id="sp_slot_name_1" class="slot-name" placeholder="예: 본캐 PVE" maxlength="20">
              <div class="slot-actions">
                <button type="button" class="slot-save" data-slot-save="1">저장</button>
                <button type="button" class="slot-load" data-slot-load="1">불러오기</button>
                <button type="button" class="slot-delete" data-slot-delete="1">삭제</button>
              </div>
            </div>
            <div class="spec-save-slot" data-slot="2">
              <div class="slot-top"><b>저장 2</b><span id="sp_slot_status_2">비어 있음</span></div>
              <input id="sp_slot_name_2" class="slot-name" placeholder="예: 보스 세팅" maxlength="20">
              <div class="slot-actions">
                <button type="button" class="slot-save" data-slot-save="2">저장</button>
                <button type="button" class="slot-load" data-slot-load="2">불러오기</button>
                <button type="button" class="slot-delete" data-slot-delete="2">삭제</button>
              </div>
            </div>
            <div class="spec-save-slot" data-slot="3">
              <div class="slot-top"><b>저장 3</b><span id="sp_slot_status_3">비어 있음</span></div>
              <input id="sp_slot_name_3" class="slot-name" placeholder="예: 강타 세팅" maxlength="20">
              <div class="slot-actions">
                <button type="button" class="slot-save" data-slot-save="3">저장</button>
                <button type="button" class="slot-load" data-slot-load="3">불러오기</button>
                <button type="button" class="slot-delete" data-slot-delete="3">삭제</button>
              </div>
            </div>
            <div class="spec-save-slot" data-slot="4">
              <div class="slot-top"><b>저장 4</b><span id="sp_slot_status_4">비어 있음</span></div>
              <input id="sp_slot_name_4" class="slot-name" placeholder="예: 펫작 비교" maxlength="20">
              <div class="slot-actions">
                <button type="button" class="slot-save" data-slot-save="4">저장</button>
                <button type="button" class="slot-load" data-slot-load="4">불러오기</button>
                <button type="button" class="slot-delete" data-slot-delete="4">삭제</button>
              </div>
            </div>
            <div class="spec-save-slot" data-slot="5">
              <div class="slot-top"><b>저장 5</b><span id="sp_slot_status_5">비어 있음</span></div>
              <input id="sp_slot_name_5" class="slot-name" placeholder="예: 테스트 세팅" maxlength="20">
              <div class="slot-actions">
                <button type="button" class="slot-save" data-slot-save="5">저장</button>
                <button type="button" class="slot-load" data-slot-load="5">불러오기</button>
                <button type="button" class="slot-delete" data-slot-delete="5">삭제</button>
              </div>
            </div>
          </div>
        </div>

        <div class="saved" id="sp_saved"></div>
  </div>

  <div class="card compare-card" style="margin-top:18px">
    <div class="head">
      <h2>🔁 스탯 A/B 비교</h2>
      <p>현재 입력값 또는 내 스펙 저장 1~5번을 선택해 서로 비교할 수 있습니다.</p>
    </div>
    <div class="body">
      <div class="ab-grid">
        <div class="ab-box">
          <b>A 세팅</b>
          <label style="margin-top:12px">내 스펙 저장에서 선택</label>
          <select id="sp_ab_slot_a">
            <option value="">직접 저장한 A 사용</option>
            <option value="1">저장 1</option>
            <option value="2">저장 2</option>
            <option value="3">저장 3</option>
            <option value="4">저장 4</option>
            <option value="5">저장 5</option>
          </select>
          <div id="sp_ab_a" class="ab-status">저장값 없음</div>
          <button class="ab-save-btn" id="sp_save_a" type="button">현재 입력값을 A로 저장</button>
        </div>
        <div class="ab-box">
          <b>B 세팅</b>
          <label style="margin-top:12px">내 스펙 저장에서 선택</label>
          <select id="sp_ab_slot_b">
            <option value="">직접 저장한 B 사용</option>
            <option value="1">저장 1</option>
            <option value="2">저장 2</option>
            <option value="3">저장 3</option>
            <option value="4">저장 4</option>
            <option value="5">저장 5</option>
          </select>
          <div id="sp_ab_b" class="ab-status">저장값 없음</div>
          <button class="ab-save-btn" id="sp_save_b" type="button">현재 입력값을 B로 저장</button>
        </div>
        <div class="ab-result">
          <div class="k">B가 A보다</div>
          <div class="big" id="sp_ab_gain">—</div>
          <div class="s">내 딜사이클 혼합 기준</div>
          <div id="sp_ab_compare_names" style="margin-top:10px;color:#8294ab;font-size:11px;line-height:1.6"></div>
        </div>
      </div>

      <div id="sp_ab_diff_wrap" class="ab-diff-wrap">
        <div id="sp_ab_differences" class="ab-diff-list">
          <span class="ab-diff-empty">A와 B 세팅을 선택하면 차이가 표시됩니다.</span>
        </div>
      </div>
    </div>
  </div>

  <div class="card gear-compare-card" style="margin-top:18px">
    <div class="head">
      <h2 id="gc_title">🛡️ 장비 교체 비교</h2>
      <p id="gc_subtitle">현재 장비 한 부위와 교체할 장비의 옵션을 입력하면 현재 캐릭터 스펙을 기준으로 예상 실딜 변화를 비교합니다.</p>
    </div>
    <div class="body">
      <div class="gear-compare-type">
        <button type="button" class="gc-type active" data-gc-type="gear">🛡️ 장비</button>
        <button type="button" class="gc-type" data-gc-type="pet">🐾 펫 이해도</button>
        
      </div>
      <div class="gear-compare-guide" id="gc_guide">
        <b>입력 방법</b>
        현재 스탯창에는 기존 장비 옵션이 이미 반영되어 있습니다.
        아래에는 <b>비교할 장비 한 부위의 옵션만</b> 입력하세요.
        계산기는 <b>새 장비 − 현재 장비</b> 차이만 현재 스펙에 반영합니다.
      </div>

      <div class="gear-compare-grid">
        <div class="gear-side current">
          <div class="gear-side-title"><span>A</span><div><b id="gc_a_title">현재 장비</b><small id="gc_a_sub">지금 착용 중인 한 부위</small></div></div>
          <div class="gear-fields">
            <div><label>공격력</label><input id="gc_a_attack" class="num-comma" inputmode="numeric" value="0"></div>
            <div><label>추가 공격력</label><input id="gc_a_addatk" class="num-comma" inputmode="numeric" value="0"></div>
            <div><label>최대 공격력</label><input id="gc_a_maxatk" class="num-comma" inputmode="numeric" value="0"></div>
            <div><label>피해 증폭 %</label><input id="gc_a_dmg" value="0"></div>
            <div><label>무기 피해 증폭 %</label><input id="gc_a_weapon" value="0"></div>
            <div><label>치명타 피해 증폭 %</label><input id="gc_a_critdmg" value="0"></div>
            <div><label>전후방 피해 증폭 %</label><input id="gc_a_fb" value="0"></div>
            <div><label>전방 피해 증폭 %</label><input id="gc_a_front" value="0"></div>
            <div><label>후방 피해 증폭 %</label><input id="gc_a_back" value="0"></div>
            <div><label>강타 %</label><input id="gc_a_smash" value="0"></div>
            
            <div><label>완벽 %</label><input id="gc_a_perfect" value="0"></div>
            <div><label>PVE 피해 증폭 %</label><input id="gc_a_pve" value="0"></div>
            <div><label>보스 피해 증폭 %</label><input id="gc_a_boss" value="0"></div>
            <div><label>공격력 증가 %</label><input id="gc_a_atkinc" value="0"></div>
          </div>
        </div>

        <div class="gear-swap-arrow">→</div>

        <div class="gear-side new">
          <div class="gear-side-title"><span>B</span><div><b id="gc_b_title">교체 장비</b><small id="gc_b_sub">바꿀 장비 한 부위</small></div></div>
          <div class="gear-fields">
            <div><label>공격력</label><input id="gc_b_attack" class="num-comma" inputmode="numeric" value="0"></div>
            <div><label>추가 공격력</label><input id="gc_b_addatk" class="num-comma" inputmode="numeric" value="0"></div>
            <div><label>최대 공격력</label><input id="gc_b_maxatk" class="num-comma" inputmode="numeric" value="0"></div>
            <div><label>피해 증폭 %</label><input id="gc_b_dmg" value="0"></div>
            <div><label>무기 피해 증폭 %</label><input id="gc_b_weapon" value="0"></div>
            <div><label>치명타 피해 증폭 %</label><input id="gc_b_critdmg" value="0"></div>
            <div><label>전후방 피해 증폭 %</label><input id="gc_b_fb" value="0"></div>
            <div><label>전방 피해 증폭 %</label><input id="gc_b_front" value="0"></div>
            <div><label>후방 피해 증폭 %</label><input id="gc_b_back" value="0"></div>
            <div><label>강타 %</label><input id="gc_b_smash" value="0"></div>
            <div><label>완벽 %</label><input id="gc_b_perfect" value="0"></div>
            <div><label>PVE 피해 증폭 %</label><input id="gc_b_pve" value="0"></div>
            <div><label>보스 피해 증폭 %</label><input id="gc_b_boss" value="0"></div>
            <div><label>공격력 증가 %</label><input id="gc_b_atkinc" value="0"></div>
          </div>
        </div>
      </div>

      <div class="gear-compare-actions">
        <button class="btn primary" id="gc_calc" type="button">장비 비교하기</button>
        <button class="btn secondary" id="gc_swap" type="button">A ↔ B 바꾸기</button>
        <button class="btn secondary" id="gc_reset" type="button">입력 초기화</button>
      </div>

      <div id="gc_result" class="gear-compare-result">
        <div class="gear-result-main">
          <div class="gear-result-label">교체 예상 실딜 변화</div>
          <div class="gear-result-big neutral" id="gc_gain">+0.00%</div>
          <div class="gear-result-verdict" id="gc_verdict">옵션을 입력하고 비교해주세요.</div>
        </div>
        <div class="gear-result-modes">
          <div><span>일반 스킬</span><b id="gc_normal">+0.00%</b></div>
          <div><span>확정 치명</span><b id="gc_guaranteed">+0.00%</b></div>
          <div class="accent"><span>내 딜사이클</span><b id="gc_mixed">+0.00%</b></div>
        </div>
        <div id="gc_deltas" class="gear-delta-list"></div>
        <div id="gc_note" class="gear-result-note"></div>
      </div>
    </div>
  </div>

  <div class="card" style="margin-top:18px" id="hitcut">
    <div class="head">
      <h2>🎯 명중·치명타 컷 계산</h2>
      <p>던전을 고르면 음식·주문서·버프까지 더한 내 명중과 치명타가 충분한지, 얼마나 모자란지 알려줍니다.</p>
    </div>
    <div class="body" id="hc_body"></div>
  </div>

  <div class="card" style="margin-top:18px">
    <div class="head">
      <h2>🧪 옵션 시뮬레이터</h2>
      <p>새 장비/마석 옵션을 넣었을 때 현재 스펙 대비 예상 실딜 상승률을 계산합니다.</p>
    </div>
    <div class="body">
      <div class="fields">
        <div><label>공격력 (마석·장비)</label><input id="sim_attack" class="num-comma" inputmode="numeric" value="0"></div>
        <div><label>무기 피해 증폭 %</label><input id="sim_weapon" value="0"></div>
        <div><label>피해 증폭 %</label><input id="sim_dmg" value="0"></div>
        <div><label>치명타 피해 증폭 %</label><input id="sim_critdmg" value="0"></div>
        <div><label>전후방 피해 증폭 %</label><input id="sim_fb" value="0"></div>
        <div><label>강타 %</label><input id="sim_smash" value="0"></div>
      </div>
      <div class="sim-result">
        <div class="k">이 옵션 조합의 예상 실딜 상승</div>
        <div class="big" id="sim_gain">+0.00%</div>
        <div class="s" id="sim_effective">실효 공격력 0 → 0</div>
      </div>
    </div>
  </div>
</section>
`,
upgrade:`<section id="page-upgrade">
  <div class="card">
    <div class="head">
      <h2>📈 다음 스펙업 추천</h2>
      <p>캐릭터를 불러오면 장비 강화·돌파, 날개, 주신의 기원의 평균 비용과 예상 딜 상승을 계산해서, 같은 비용으로 딜이 많이 오르는 순서로 보여줍니다. 데바니온 다음 포인트는 순위 아래에 있습니다.</p>
    </div>
    <div class="body">
      <div class="up-top">
        <div class="cc-slot">
          <div class="cc-slot-title">1. 캐릭터 불러오기</div>
          <div class="cc-search"><select id="up_race" aria-label="종족"><option value="1">천족</option><option value="2">마족</option></select><input id="up_kw" placeholder="닉네임 (전체 서버 검색)" aria-label="캐릭터 닉네임" onkeydown="if(event.key==='Enter')upSearch()"><button type="button" onclick="upSearch()">검색</button></div>
          <div class="cc-results" id="up_results"></div>
          <div class="cc-picked" id="up_picked"><div class="cc-empty">캐릭터를 검색해서 고르세요.</div></div>
        </div>
        <div class="cc-slot">
          <div class="cc-slot-title">2. 계산 기준</div>
          <div class="up-fields">
            <div class="wide"><label>내 스탯</label><select id="up_basis" onchange="upRender()"></select></div>
            <div><label>돌파석(유일) 시세</label><input id="up_p_u" class="num-comma" inputmode="numeric" placeholder="개당 키나" oninput="upPrices()"></div>
            <div><label>돌파석(영웅) 시세</label><input id="up_p_e" class="num-comma" inputmode="numeric" placeholder="개당 키나" oninput="upPrices()"></div>
            <div><label>상급 돌파석 시세</label><input id="up_p_h" class="num-comma" inputmode="numeric" placeholder="개당 키나" oninput="upPrices()"></div>
            <div><label>조율석(유일) 값 (날개)</label><input id="up_p_j" class="num-comma" inputmode="numeric" placeholder="개당 키나" oninput="wgSetPrice('j',this.value,'up_p_j')"></div>
            <div class="wide"><label>정렬</label><select id="up_sort" onchange="upRender()"><option value="per">비용 대비 딜 상승 순 (추천)</option><option value="gain">딜이 많이 오르는 순</option><option value="cost">평균 비용이 싼 순</option></select></div>
          </div>
        </div>
      </div>
      <div class="cc-slot" style="margin-top:14px">
        <div class="cc-slot-title">3. 날개와 주신의 기원 (선택)</div>
        <div id="up_extra"></div>
      </div>
      <div id="up_out"></div>
      <div class="cc-slot" id="dv_slot" style="margin-top:14px">
        <div class="cc-slot-title">🌟 데바니온 다음 포인트</div>
        <div class="so-sub" style="margin:0 0 10px">데바니온은 키나가 아니라 포인트를 쓰므로 위 순위와 따로 계산합니다. 가진 포인트로 딜이 가장 많이 오르는 길을 찾아 찍는 순서대로 보여줍니다.</div>
        <div id="dv_box"></div>
      </div>
      <div class="note" style="margin-top:14px;">
        <b>계산 방법</b>: 다음 단계의 능력치는 공식 캐릭터 정보에서 한 단계 올린 장비를 조회해 가져오고, 비용은 NC 공식 확률표(2026-12-30 갱신본)의 확률·실패 보정으로 구한 평균입니다. 예상 딜은 스펙 계산기와 같은 식이며, 주 공격 방향·치명타율·보스 저항·파티 버프·1인 모드는 스펙 계산기에서 고른 설정을 씁니다.
        <br><b>날개</b>는 +5까지와 +10까지를 한 번에 올리는 비용으로, <b>주신의 기원</b>은 기물 하나(기원 20번)를 만드는 비용으로 비교합니다. 새 기물이 지금 것보다 못하면 바꾸지 않는 것으로 보고 평균을 냈습니다. 누르는 방법은 네 가지 중 비용 대비 딜이 가장 좋은 것을 고릅니다. 중간에 초기화까지 쓰는 방법은 <a href="/giwon/" style="color:#91a7ff">주신의 기원 시뮬레이터</a>에 있습니다.
        <br><b>데바니온</b>은 공식 캐릭터 정보의 노드 위치와 찍은 상태를 읽어, 이미 찍은 노드와 이어지는 길을 모두 비교합니다. 노드 하나는 일반 1·희귀 2·전승 3·유일 4포인트입니다. PVP 보드인 아스펠과 보드 초기화 후 다시 찍는 경우는 계산하지 않습니다.
        <br><b>들어가지 않는 것</b>: 관통·치명타·명중·봉혼석 추가 피해, 방어 능력치의 가치, 장비 교체·계승, 영혼 각인, 마석. 강화석과 각인 재료, 성흔, 기원의 향은 개수만 보여주고 비용에는 넣지 않습니다.
        <br><b>딱 한 단계만 비교합니다.</b> 지금 단계는 효율이 낮아도 그다음 돌파가 좋을 수 있으니, 강화가 덜 된 장비는 최대 강화 후의 돌파까지 같이 생각하세요.
      </div>
    </div>
  </div>
</section>
`,
driver:`<section id="page-driver">
<div class="grid2">
<div class="card"><div class="head"><h2>🚌 버스 기사 설정</h2><p>던전과 한 판 소비 오드를 고르면 한 판 기본 획득 키나가 자동으로 정해집니다.</p><p class="bo-patch-alert" style="margin:8px 0 0;padding:9px 12px;border:1px solid #5c4a17;border-left:3px solid #ffd166;border-radius:8px;background:#1d1a10;color:#f1e3b8;font-size:12.5px;line-height:1.7">📌 12/23 패치 반영: 원정 <b>공허의 아르카니스</b>(보통 240만 · 어려움 270만)와 초월 <b>서리바람 협곡</b>(1~3단 530만~630만, 오드 80)을 넣었습니다. 서리바람 협곡은 에라쿠스 유적과 최종 보스 처치 횟수를 함께 써서 둘을 합쳐 주 5회입니다. 공허의 아르카니스 오드 소모 60은 게임 화면으로 확인했습니다. 보상은 NC 공식 확률 정보(12/30 갱신) 기준입니다. <a href="/patch/2026-12-23/" style="color:#ffd166;font-weight:800">패치 요약 →</a></p></div><div class="body">
<div class="fields">
<div><label>콘텐츠 유형</label><select id="d_content_type">
<option value="expedition" selected>원정</option>
<option value="transcendence">초월</option>
<option value="sanctuary">성역</option>
</select></div>
<div><label>던전</label><select id="d_dungeon"></select><div id="d_income_view" class="income-view"></div><select id="d_income" style="display:none" aria-hidden="true">
<option value="2400000" data-ode="60">공허의 아르카니스 보통 - 240만</option>
<option value="4800000" data-ode="120">공허의 아르카니스 보통 - 480만</option>
<option value="2700000" data-ode="60">공허의 아르카니스 어려움 - 270만</option>
<option value="5400000" data-ode="120">공허의 아르카니스 어려움 - 540만</option>
<option value="2100000" data-ode="60" selected>광신 우루구구 보통 - 210만</option>
<option value="4200000" data-ode="120">광신 우루구구 보통 - 420만</option>
<option value="2400000" data-ode="60">광신 우루구구 어려움 - 240만</option>
<option value="4800000" data-ode="120">광신 우루구구 어려움 - 480만</option>
<option value="1500000" data-ode="60">데우스 보통 - 150만</option>
<option value="3000000" data-ode="120">데우스 보통 - 300만</option>
<option value="1800000" data-ode="60">데우스 어려움 - 180만</option>
<option value="3600000" data-ode="120">데우스 어려움 - 360만</option>
<option value="1500000" data-ode="60">타데바 보통 - 150만</option>
<option value="3000000" data-ode="120">타데바 보통 - 300만</option>
<option value="1800000" data-ode="60">타데바 어려움 - 180만</option>
<option value="3600000" data-ode="120">타데바 어려움 - 360만</option>
<option value="1200000" data-ode="60">푸른 숨의 섬 - 120만</option>
<option value="2400000" data-ode="120">푸른 숨의 섬 - 240만</option>
<option value="900000" data-ode="60">무의 요람 - 90만</option>
<option value="1800000" data-ode="120">무의 요람 - 180만</option>
<option value="765000" data-ode="60">불의 신전 - 76.5만</option>
<option value="1530000" data-ode="120">불의 신전 - 153만</option>
<option value="600000" data-ode="60">우루구구 협곡 - 60만</option>
<option value="1200000" data-ode="120">우루구구 협곡 - 120만</option>
<option value="450000" data-ode="60">드라웁니르 - 45만</option>
<option value="900000" data-ode="120">드라웁니르 - 90만</option>
<option value="5300000" data-ode="80">서리바람 협곡 1단 - 530만</option>
<option value="10600000" data-ode="160">서리바람 협곡 1단 - 1060만</option>
<option value="5800000" data-ode="80">서리바람 협곡 2단 - 580만</option>
<option value="11600000" data-ode="160">서리바람 협곡 2단 - 1160만</option>
<option value="6300000" data-ode="80">서리바람 협곡 3단 - 630만</option>
<option value="12600000" data-ode="160">서리바람 협곡 3단 - 1260만</option>
<option value="4800000" data-ode="80">에라쿠스 유적 1단 - 480만</option>
<option value="9600000" data-ode="160">에라쿠스 유적 1단 - 960만</option>
<option value="5300000" data-ode="80">에라쿠스 유적 2단 - 530만</option>
<option value="10600000" data-ode="160">에라쿠스 유적 2단 - 1060만</option>
<option value="5800000" data-ode="80">에라쿠스 유적 3단 - 580만</option>
<option value="11600000" data-ode="160">에라쿠스 유적 3단 - 1160만</option>
<option value="2000000" data-ode="80">노이란 1단 - 200만</option>
<option value="4000000" data-ode="160">노이란 1단 - 400만</option>
<option value="2400000" data-ode="80">노이란 2단 - 240만</option>
<option value="4800000" data-ode="160">노이란 2단 - 480만</option>
<option value="2800000" data-ode="80">노이란 3단 - 280만</option>
<option value="5600000" data-ode="160">노이란 3단 - 560만</option>
<option value="400000" data-ode="60">가라앉은 신전 1단 - 40만</option>
<option value="800000" data-ode="120">가라앉은 신전 1단 - 80만</option>
<option value="600000" data-ode="60">가라앉은 신전 2단 - 60만</option>
<option value="1200000" data-ode="120">가라앉은 신전 2단 - 120만</option>
<option value="900000" data-ode="60">가라앉은 신전 3단 - 90만</option>
<option value="1800000" data-ode="120">가라앉은 신전 3단 - 180만</option>
<option value="1200000" data-ode="60">가라앉은 신전 4단 - 120만</option>
<option value="2400000" data-ode="120">가라앉은 신전 4단 - 240만</option>
<option value="5000000" data-ode="0">비탄의 설원 쉬움 - 500만</option>
<option value="10000000" data-ode="0">비탄의 설원 쉬움 (큐브 2회) - 1000만</option>
<option value="7000000" data-ode="0">비탄의 설원 보통 - 700만</option>
<option value="14000000" data-ode="0">비탄의 설원 보통 (큐브 2회) - 1400만</option>
<option value="8000000" data-ode="0">비탄의 설원 어려움 - 800만</option>
<option value="16000000" data-ode="0">비탄의 설원 어려움 (큐브 2회) - 1600만</option>
<option value="3500000" data-ode="0">무스펠 쉬움 - 350만</option>
<option value="7000000" data-ode="0">무스펠 쉬움 (큐브 2회) - 700만</option>
<option value="5000000" data-ode="0">무스펠 보통 - 500만</option>
<option value="10000000" data-ode="0">무스펠 보통 (큐브 2회) - 1000만</option>
<option value="6000000" data-ode="0">무스펠 어려움 - 600만</option>
<option value="12000000" data-ode="0">무스펠 어려움 (큐브 2회) - 1200만</option>
<option value="4000000" data-ode="0">침식의 정화소 - 400만</option>
<option value="8000000" data-ode="0">침식의 정화소 (큐브 2회) - 800만</option>
<option value="2000000" data-ode="0">심연의 재련: 루드라 - 200만</option>
<option value="4000000" data-ode="0">심연의 재련: 루드라 (큐브 2회) - 400만</option>

</select></div>
<div><label>팔 수 있는 보상</label><select id="d_loot">
<option value="1" selected>실렌티움·결정 판매분 포함</option>
<option value="0">확정 키나만</option>
</select></div>
<div><label>한 판 소비 오드</label><select id="d_ode">
<option value="0" selected>0 오드</option>
<option value="40">40 오드</option>
<option value="60">60 오드</option>
<option value="80">80 오드</option>
<option value="120">120 오드</option>
<option value="160">160 오드</option>
</select></div>
 <div>
  <label>손님 1명당 총 버스비</label>
  <div class="iwrap">
    <input id="d_fare" class="money" value="0">
    <span class="unit">키나</span>
  </div>
  <div id="d_fare_per_run" style="margin-top:8px;font-size:13px;font-weight:800;color:#8df0bd;">
    1판당 1명 버스비: 0 키나
  </div>
</div>

<div>
  <label>계산할 판수</label>
  <select id="d_fare_runs">
    <option value="1" selected>1판</option>
    <option value="2">2판</option>
    <option value="3">3판</option>
    <option value="4">4판</option>
    <option value="5">5판</option>
    <option value="6">6판</option>
    <option value="7">7판</option>
    <option value="8">8판</option>
    <option value="9">9판</option>
    <option value="10">10판</option>
  </select>
</div>

<div>
  <label id="d_passengers_label">손님 수</label>
  <select id="d_passengers">
    <option value="1">1명</option>
    <option value="2">2명</option>
    <option value="3">3명</option>
    <option value="4" selected>4명</option>
  </select>
</div>

<div>
  <label>기사 수</label>
  <select id="d_driverCount">
    <option value="1" selected>1명</option>
    <option value="2">2명</option>
    <option value="3">3명</option>
  </select>
</div>

<div>
  <label>내 기사</label>
  <select id="d_myDriver"></select>
</div>
</div>

<div class="driver-config" style="margin-top:14px">
<h3>💰 월드 거래소 버스비 정산</h3>
<div class="note" id="marketNote">
손님 1명당 버스비를 월드 거래소 판매가로 보고 자동 계산합니다.
판매 수수료 20%와 등록 수수료 2%를 차감한 금액이 실제 수금액으로 반영됩니다.
</div>
</div>

<div class="driver-config">
<h3>🔁 기사별 수금 판수 설정</h3>
<div id="driverBlocks" class="driver-blocks"></div>
<div class="note" id="rotationNote"></div>
</div>
<!-- ===== 손님 수금 문구 생성기 ===== -->
<div class="driver-config fare-copy-panel">
  <h3>📋 손님 수금 문구</h3>

  <div class="fare-copy-top">

    <button
      type="button"
      class="btn secondary"
      id="fare_fill_default"
    >
      현재 버스비 전체 적용
    </button>
  </div>

  <div class="note">
    현재 손님 수에 맞춰 입력칸이 자동 생성됩니다.
    아이디와 수금액을 입력한 뒤 각 줄의 복사 버튼을 누르세요.
  </div>

  <div id="fare_copy_rows" class="fare-copy-rows"></div>

  <div class="fare-copy-actions">
    <button
      type="button"
      class="btn primary"
      id="fare_copy_all"
    >
      전체 문구 복사
    </button>

    <span id="fare_copy_status"></span>
  </div>

</div>
<!-- ===== 손님 수금 문구 생성기 끝 ===== -->
<div class="saved" id="msg_driver"></div>
</div></div>

<div class="card"><div class="head"><h2>버스 기사 결과</h2><p>선택한 기사 기준으로 계산합니다.</p></div><div class="body">
<div class="metrics">
<div class="metric"><div class="k">평균 한 판 순수익</div><div class="v green" id="d_avg">-</div><div class="s" id="d_avg_short"></div></div>
<div class="metric"><div class="k">설정 판수 총 순수익</div><div class="v" id="d_total">-</div><div class="s" id="d_total_short"></div></div>
<div class="metric"><div class="k">오드 1당 순수익</div><div class="v" id="d_perOde">-</div><div class="s">평균 기준</div></div>
<div class="metric"><div class="k">시간당 순수익</div><div class="v gold" id="d_hour">-</div><div class="s" id="d_hour_short"></div></div>
<div class="metric"><div class="k">나에게 결제하는 손님 수</div><div class="v" id="d_paidRuns">-</div><div class="s">선택 기사 기준</div></div>
<div class="metric"><div class="k">총 수금 버스비</div><div class="v" id="d_fareTotal">-</div><div class="s">선택 기사 기준</div></div>
<div class="metric"><div class="k">월드 거래소 총 판매가</div><div class="v" id="d_marketGross">-</div><div class="s" id="d_marketGrossSub">수금판 × 손님 수 × 버스비</div></div>
<div class="metric"><div class="k">월드 거래소 총 수수료</div><div class="v" id="d_marketFees">-</div><div class="s" id="d_marketFeesSub">20% 판매 수수료 + 등록비 2%</div></div>
<div class="metric"><div class="k">실제 수금 버스비</div><div class="v green" id="d_marketNet">-</div><div class="s">월드 거래소 차감 후</div></div>
<div class="metric"><div class="k">총 순수익</div><div class="v gold" id="d_grandTotal">-</div><div class="s">월드 거래소 실수령 반영</div></div>
</div>
<table><thead><tr><th>판</th><th>수금 기사</th><th>내 버스비 수금</th><th>내 순수익</th></tr></thead><tbody id="d_table"></tbody></table>
<button type="button" class="btn primary" style="width:100%;margin-top:14px;" onclick="shareTabResult('driver', this)">🔗 이 계산 결과 공유 링크 복사하기</button>
</div></div>
<div class="spec-save-panel tab-save-panel" data-tab-save-slots="driver"></div>

<div id="driverRecruitTemplates" class="card" style="margin-top:14px">
  <div class="head">
    <h2>📋 인기 버스 모집글</h2>
    <p>자주 쓰는 모집글을 수정한 뒤 저장하거나 바로 복사하세요.</p>
  </div>

  <div class="body">
    <div class="recruit-template">
      <textarea id="recruit_text_1" rows="2">2인버스/2판350만/입구대기/기여도O</textarea>
      <div class="actions">
        <button type="button" class="btn secondary" onclick="saveRecruitTemplate(1)">💾 저장</button>
        <button type="button" class="btn success" onclick="copyRecruitTemplate(1)">📋 복사</button>
        <button type="button" class="btn secondary" onclick="resetRecruitTemplate(1)">↺ 기본값</button>
      </div>
    </div>

    <div class="recruit-template">
      <textarea id="recruit_text_2" rows="2">마족 올참딜버스/3판250만/기여도O</textarea>
      <div class="actions">
        <button type="button" class="btn secondary" onclick="saveRecruitTemplate(2)">💾 저장</button>
        <button type="button" class="btn success" onclick="copyRecruitTemplate(2)">📋 복사</button>
        <button type="button" class="btn secondary" onclick="resetRecruitTemplate(2)">↺ 기본값</button>
      </div>
    </div>

    <div class="recruit-template">
      <textarea id="recruit_text_3" rows="2">천족/2인버스/2판350만/미터기O/입구대기</textarea>
      <div class="actions">
        <button type="button" class="btn secondary" onclick="saveRecruitTemplate(3)">💾 저장</button>
        <button type="button" class="btn success" onclick="copyRecruitTemplate(3)">📋 복사</button>
        <button type="button" class="btn secondary" onclick="resetRecruitTemplate(3)">↺ 기본값</button>
      </div>
    </div>
  </div>
</div>
</div>
</section>
`,
sub:`<section id="page-sub">
<div class="grid2">
<div class="card"><div class="head"><h2>🎒 부캐 버스 설정</h2><p class="bo-patch-alert" style="margin:8px 0 0;padding:9px 12px;border:1px solid #5c4a17;border-left:3px solid #ffd166;border-radius:8px;background:#1d1a10;color:#f1e3b8;font-size:12.5px;line-height:1.7">📌 12/23 패치 반영: 원정 <b>공허의 아르카니스</b>(보통 240만 · 어려움 270만)와 초월 <b>서리바람 협곡</b>(1~3단 530만~630만, 오드 80)을 넣었습니다. 서리바람 협곡은 에라쿠스 유적과 최종 보스 처치 횟수를 함께 써서 둘을 합쳐 주 5회입니다. 공허의 아르카니스 오드 소모 60은 게임 화면으로 확인했습니다. 보상은 NC 공식 확률 정보(12/30 갱신) 기준입니다. <a href="/patch/2026-12-23/" style="color:#ffd166;font-weight:800">패치 요약 →</a></p></div><div class="body"><div class="fields">
<div><label>콘텐츠 유형</label><select id="s_content_type">
<option value="expedition" selected>원정</option>
<option value="transcendence">초월</option>
<option value="sanctuary">성역</option>
</select></div>
<div><label>던전</label><select id="s_dungeon"></select><div id="s_income_view" class="income-view"></div><select id="s_income" style="display:none" aria-hidden="true">
<option value="2400000" data-ode="60">공허의 아르카니스 보통 - 240만</option>
<option value="4800000" data-ode="120">공허의 아르카니스 보통 - 480만</option>
<option value="2700000" data-ode="60">공허의 아르카니스 어려움 - 270만</option>
<option value="5400000" data-ode="120">공허의 아르카니스 어려움 - 540만</option>
<option value="2100000" data-ode="60" selected>광신 우루구구 보통 - 210만</option>
<option value="4200000" data-ode="120">광신 우루구구 보통 - 420만</option>
<option value="2400000" data-ode="60">광신 우루구구 어려움 - 240만</option>
<option value="4800000" data-ode="120">광신 우루구구 어려움 - 480만</option>
<option value="1500000" data-ode="60">데우스 보통 - 150만</option>
<option value="3000000" data-ode="120">데우스 보통 - 300만</option>
<option value="1800000" data-ode="60">데우스 어려움 - 180만</option>
<option value="3600000" data-ode="120">데우스 어려움 - 360만</option>
<option value="1500000" data-ode="60">타데바 보통 - 150만</option>
<option value="3000000" data-ode="120">타데바 보통 - 300만</option>
<option value="1800000" data-ode="60">타데바 어려움 - 180만</option>
<option value="3600000" data-ode="120">타데바 어려움 - 360만</option>
<option value="1200000" data-ode="60">푸른 숨의 섬 - 120만</option>
<option value="2400000" data-ode="120">푸른 숨의 섬 - 240만</option>
<option value="900000" data-ode="60">무의 요람 - 90만</option>
<option value="1800000" data-ode="120">무의 요람 - 180만</option>
<option value="765000" data-ode="60">불의 신전 - 76.5만</option>
<option value="1530000" data-ode="120">불의 신전 - 153만</option>
<option value="600000" data-ode="60">우루구구 협곡 - 60만</option>
<option value="1200000" data-ode="120">우루구구 협곡 - 120만</option>
<option value="450000" data-ode="60">드라웁니르 - 45만</option>
<option value="900000" data-ode="120">드라웁니르 - 90만</option>
<option value="5300000" data-ode="80">서리바람 협곡 1단 - 530만</option>
<option value="10600000" data-ode="160">서리바람 협곡 1단 - 1060만</option>
<option value="5800000" data-ode="80">서리바람 협곡 2단 - 580만</option>
<option value="11600000" data-ode="160">서리바람 협곡 2단 - 1160만</option>
<option value="6300000" data-ode="80">서리바람 협곡 3단 - 630만</option>
<option value="12600000" data-ode="160">서리바람 협곡 3단 - 1260만</option>
<option value="4800000" data-ode="80">에라쿠스 유적 1단 - 480만</option>
<option value="9600000" data-ode="160">에라쿠스 유적 1단 - 960만</option>
<option value="5300000" data-ode="80">에라쿠스 유적 2단 - 530만</option>
<option value="10600000" data-ode="160">에라쿠스 유적 2단 - 1060만</option>
<option value="5800000" data-ode="80">에라쿠스 유적 3단 - 580만</option>
<option value="11600000" data-ode="160">에라쿠스 유적 3단 - 1160만</option>
<option value="2000000" data-ode="80">노이란 1단 - 200만</option>
<option value="4000000" data-ode="160">노이란 1단 - 400만</option>
<option value="2400000" data-ode="80">노이란 2단 - 240만</option>
<option value="4800000" data-ode="160">노이란 2단 - 480만</option>
<option value="2800000" data-ode="80">노이란 3단 - 280만</option>
<option value="5600000" data-ode="160">노이란 3단 - 560만</option>
<option value="400000" data-ode="60">가라앉은 신전 1단 - 40만</option>
<option value="800000" data-ode="120">가라앉은 신전 1단 - 80만</option>
<option value="600000" data-ode="60">가라앉은 신전 2단 - 60만</option>
<option value="1200000" data-ode="120">가라앉은 신전 2단 - 120만</option>
<option value="900000" data-ode="60">가라앉은 신전 3단 - 90만</option>
<option value="1800000" data-ode="120">가라앉은 신전 3단 - 180만</option>
<option value="1200000" data-ode="60">가라앉은 신전 4단 - 120만</option>
<option value="2400000" data-ode="120">가라앉은 신전 4단 - 240만</option>
<option value="5000000" data-ode="0">비탄의 설원 쉬움 - 500만</option>
<option value="10000000" data-ode="0">비탄의 설원 쉬움 (큐브 2회) - 1000만</option>
<option value="7000000" data-ode="0">비탄의 설원 보통 - 700만</option>
<option value="14000000" data-ode="0">비탄의 설원 보통 (큐브 2회) - 1400만</option>
<option value="8000000" data-ode="0">비탄의 설원 어려움 - 800만</option>
<option value="16000000" data-ode="0">비탄의 설원 어려움 (큐브 2회) - 1600만</option>
<option value="3500000" data-ode="0">무스펠 쉬움 - 350만</option>
<option value="7000000" data-ode="0">무스펠 쉬움 (큐브 2회) - 700만</option>
<option value="5000000" data-ode="0">무스펠 보통 - 500만</option>
<option value="10000000" data-ode="0">무스펠 보통 (큐브 2회) - 1000만</option>
<option value="6000000" data-ode="0">무스펠 어려움 - 600만</option>
<option value="12000000" data-ode="0">무스펠 어려움 (큐브 2회) - 1200만</option>
<option value="4000000" data-ode="0">침식의 정화소 - 400만</option>
<option value="8000000" data-ode="0">침식의 정화소 (큐브 2회) - 800만</option>
<option value="2000000" data-ode="0">심연의 재련: 루드라 - 200만</option>
<option value="4000000" data-ode="0">심연의 재련: 루드라 (큐브 2회) - 400만</option>

</select></div>
<div><label>팔 수 있는 보상</label><select id="s_loot">
<option value="1" selected>실렌티움·결정 판매분 포함</option>
<option value="0">확정 키나만</option>
</select></div>
<div>
  <label>총 버스비</label>
  <div class="iwrap">
    <input id="s_cost" class="money" value="0">
    <span class="unit">키나</span>
  </div>
<div id="s_cost_per_run" style="margin-top:8px;font-size:13px;font-weight:800;color:#8df0bd;">
  1판당 버스비: 0 키나
  </div>
</div>

<div>
  <label>한 판 소비 오드</label>
  <select id="s_ode">
    <option value="0">0 오드</option>
    <option value="40">40 오드</option>
    <option value="60">60 오드</option>
    <option value="80">80 오드</option>
    <option value="120">120 오드</option>
    <option value="160">160 오드</option>
  </select>
</div>
<div><label>계산할 판수</label><div class="iwrap"><input id="s_runs" class="num-comma" inputmode="numeric" value="0"><span class="unit">판</span></div></div>
<div><label>보유 오드</label><div class="iwrap"><input id="s_ownedOde" class="num-comma" inputmode="numeric" value="0"><span class="unit">오드</span></div></div>
  </div></div></div>
<div class="card"><div class="head"><h2>부캐 버스 결과</h2><p>부캐 버스에서 선택한 같은 던전을 본부로 돌았을 때와 자동 비교합니다.</p></div><div class="body"><div class="metrics" id="s_metrics"></div>
<button type="button" class="btn primary" style="width:100%;margin-top:14px;" onclick="shareTabResult('sub', this)">🔗 이 계산 결과 공유 링크 복사하기</button>
</div></div>
<div class="spec-save-panel tab-save-panel" data-tab-save-slots="sub"></div>
</div></section>
`,
compare:`<section id="page-compare">
  <div class="card compare-master-card">
    <div class="head">
      <h2>🏆 버스 기사 · 부캐 버스 종합 비교</h2>
      <p>각 탭에 현재 입력된 값을 같은 오드 기준으로 환산해 가장 효율적인 방식을 비교합니다.</p>
    </div>
    <div class="body">

      <div class="compare-settings">
        <div>
          <label>비교 기준 오드</label>
          <div class="iwrap">
            <input id="cmp_ode_budget" class="num-comma" inputmode="numeric" value="2000">
            <span class="unit">오드</span>
          </div>
        </div>

        <div class="compare-run-action">
          <button class="btn primary" id="cmp_run" type="button" onclick="buildCompare()">현재 입력값으로 비교</button>
        </div>
      </div>

      <div class="compare-help">
버스 기사·부캐 버스 탭에 입력한 현재 값을 사용합니다.
판당 소비 오드가 0인 방식은 오드 기준 비교에서 제외됩니다.
      </div>

      <div id="compareBest" class="compare-best-grid"></div>
      <div id="compareBox"></div>

    </div>
  </div>
</section>
`,
party:`<section id="page-party">
  <div class="card">
    <div class="head">
      <h2>🛡️ 성역 파티 배치</h2>
      <p>포스 인원의 본캐·부캐 직업과 전투력을 입력하면, 라운드마다 탱커·치유 등 필수 역할을 먼저 채우고 남은 인원을 자동으로 나눠줍니다. 결과는 라운드 전체 복사로 게임 채팅창에 바로 붙여넣을 수 있습니다. <a href="/party/" style="color:#91a7ff">배치 규칙 자세히 보기 →</a></p>
    </div>
    <div class="body">

      <div class="subtabs" id="pt_sanctuary_tabs"></div>

      <div class="fields" style="grid-template-columns:repeat(2,1fr);">
        <div><label>포스 인원 수</label><div class="iwrap"><input id="pt_playerCount" value="10"><span class="unit">명</span></div></div>
        <div><label>1인당 부캐 수 (본캐 제외)</label><div class="iwrap"><input id="pt_altCount" value="2"><span class="unit">개</span></div></div>
      </div>

      <div class="note">
        본캐 1개 + 부캐 N개 기준으로 라운드 수는 자동으로 N+1이 됩니다 (예: 부캐 2개 → 3라운드).
        같은 플레이어의 캐릭터는 라운드마다 하나씩만 배치되며, 같은 라운드에 본캐·부캐가 동시에 들어가지 않습니다.
      </div>

      <button type="button" class="btn secondary" onclick="renderPartyRoster()" style="margin-top:10px;">인원 수 적용해서 입력칸 새로고침</button>

      <div id="pt_roster" style="margin-top:16px;"></div>

      <div id="pt_role_check" style="margin-top:14px;"></div>

      <button type="button" class="btn primary" style="width:100%;margin-top:16px;" onclick="computePartyPlan()">⚙️ 최적 파티 배치 계산하기</button>

    </div>
  </div>

  <div id="pt_result"></div>

  <section class="spec-guide" style="margin-top:20px;">
    <div class="spec-guide-head">
      <span class="spec-guide-badge">BUSON2 GUIDE</span>
      <h2>파티 배치 기준</h2>
      <p>
        정확히 모든 조건을 동시에 만족시키는 배치가 불가능한 경우도 있어, 아래 우선순위대로 최대한 맞추는 방식으로 계산합니다.
        결과가 마음에 안 들면 직업·전투력을 다시 확인하거나, 입력을 조금 바꿔서 다시 계산해보세요.
      </p>
    </div>
    <div class="spec-guide-grid">
      <div class="spec-guide-card purple">
        <div class="spec-guide-icon">①</div>
        <h3>1파티 필수 역할</h3>
        <p>수호성·검성(탱커) 1명, 치유성(치유) 1명이 1파티에 반드시 포함되도록 우선 배치합니다.</p>
      </div>
      <div class="spec-guide-card green">
        <div class="spec-guide-icon">②</div>
        <h3>2파티 선호 역할</h3>
        <p>2파티 1번 자리는 살성 → 검성 → 권성 순으로 우선 배치하고, 치유성 1명도 함께 넣습니다. 해당 직업이 없으면 생략될 수 있습니다.</p>
      </div>
      <div class="spec-guide-card orange">
        <div class="spec-guide-icon">③</div>
        <h3>호법성 분산</h3>
        <p>같은 라운드에 호법성이 2명 이상이면 한 파티에 몰리지 않도록 양쪽 파티에 나눠 배치합니다.</p>
      </div>
      <div class="spec-guide-card blue">
        <div class="spec-guide-icon">④</div>
        <h3>본캐 우선 · 전투력 밸런스</h3>
        <p>필수·선호 역할을 배치한 뒤 남은 본캐는 1파티부터 채우고, 남은 부캐는 두 파티의 전투력 합계가 비슷해지도록 나눕니다.</p>
      </div>
    </div>
  </section>

</section>
`,
arcana:`<section id="page-arcana">
  <div class="card">
    <div class="head">
      <h2>🃏 아르카나 카드 관리</h2>
      <p>직업을 고르고 보유 중인 아르카나 카드를 등록하세요. 스킬 합산 레벨은 아래 종합 계산기에서 확인할 수 있습니다. 성배·양피지·나침반에 가호를 붙이는 비용은 <a href="/giwon/" style="color:#91a7ff">주신의 기원 시뮬레이터</a>에서 계산합니다.</p>
    </div>
    <div class="body">

      <div class="subtabs" id="an_job_tabs"></div>
      <div class="subtabs" id="an_type_tabs"></div>

      <button type="button" class="btn primary" id="an_add_btn" onclick="anToggleForm()" style="margin-bottom:14px;">+ 카드 추가</button>

      <div id="an_form_wrap"></div>

      <div id="an_card_list"></div>

    </div>
  </div>

  <div class="card" style="margin-top:20px;">
    <div class="head">
      <h2>🎯 종합 스킬 레벨 계산기</h2>
      <p>장비(방어구/장신구/반지)와 아르카나를 기본 스킬 레벨 14(투자 10 + 데바니온 4)에 더해서 실제 게임 내 스킬 레벨을 계산합니다.</p>
    </div>
    <div class="body">
      <div id="an_save_panel"></div>
      <div id="an_equip_panel"></div>
      <div id="an_calc_table" style="margin-top:18px;"></div>
    </div>
  </div>

  <section class="spec-guide" style="margin-top:20px;">
    <div class="spec-guide-head">
      <span class="spec-guide-badge">BUSON2 GUIDE</span>
      <h2>아르카나 카드 관리 기준</h2>
      <p>
        직업별 스킬 목록은 아이온2 공식 가이드북 기준으로 정리했습니다. 카드마다 종류·스킬 4개를 등록하면
        해당 직업에서 보유한 카드들의 스킬별 합산 레벨을 자동으로 계산해서 보여줍니다.
      </p>
    </div>
    <div class="spec-guide-grid">
      <div class="spec-guide-card purple">
        <div class="spec-guide-icon">①</div>
        <h3>직업별 관리</h3>
        <p>직업마다 보유 카드 목록이 따로 저장됩니다. 부캐 직업이 다르면 상단에서 직업을 바꿔서 등록하세요.</p>
      </div>
      <div class="spec-guide-card green">
        <div class="spec-guide-icon">②</div>
        <h3>카드 종류 필터</h3>
        <p>성배·양피지·나침반·종·거울·천칭 중 원하는 종류만 골라서 목록을 볼 수 있습니다.</p>
      </div>
      <div class="spec-guide-card orange">
        <div class="spec-guide-icon">③</div>
        <h3>스킬 합산</h3>
        <p>같은 스킬이 여러 카드에 걸쳐 있으면 레벨을 모두 더해서 액티브·패시브로 나눠 보여줍니다.</p>
      </div>
    </div>
  </section>

</section>
`,
race:`<section id="page-race">
  <div class="card">
    <div class="head">
      <h2>🐾 펫작 시뮬레이터</h2>
      <p>LV10 펫작(종족 이해도 분석·옵션 리롤)을 그대로 굴려보고, 원하는 옵션을 목표로 정하면 달성까지 필요한 영혼 결정·골드 기대값을 계산합니다.</p>
    </div>
    <div class="body">
      <div class="subtabs" id="rc_race_tabs"></div>
      <div id="rc_stats"></div>
      <div class="rc-list" id="rc_table"></div>
      <div class="rc-actions">
        <button type="button" class="btn primary" onclick="rcRollClick()">🎲 분석 1회</button>
        <button type="button" class="btn secondary" onclick="rcRollMany(10)">10회</button>
        <button type="button" class="btn secondary" onclick="rcAutoRun(false)">🎯 다음 목표까지 분석</button>
        <button type="button" class="btn secondary" onclick="rcAutoRun(true)">⏩ 전부 끝까지</button>
        <button type="button" class="btn secondary" onclick="rcReset()">초기화</button>
      </div>
      <div id="rc_expect"></div>
      <div class="rc-editor" id="rc_editor"></div>
      <div class="note" style="margin-top:14px;">
        출처: <a href="https://probability.plaync.com/aion2/view?probCategoryId=68f1f99f57c8986afe4405d7" target="_blank" rel="noopener" style="color:#91a7ff">NC 아이온2 확률정보 &gt; 펫 종족 이해도</a>(2026-12-30 갱신본). LV10 등급 확률(영웅 5% · 유일 15% · 전승 30% · 희귀 30% · 일반 20%), 슬롯별 옵션 목록, 수치 범위, 옵션 확률을 공식 표와 모두 대조해 일치함을 확인했습니다. 공식 규칙대로 등급이 먼저 정해진 뒤 그 등급의 옵션이 같은 확률로 나오고, 수치는 범위 안에서 균등하게 정해집니다(수치 단위는 % 옵션 0.1, 그 외 1로 계산). 목표는 옵션별 "최소 등급 이상 + 최소 수치 이상"으로 판정합니다.
        분석 비용은 공식 확률정보에 없는 항목이라 특수 종족 LV10 인게임 화면에서 확인한 값(잠금 0~8개: 결정 45·50·55·75·120·215·310·405·500, 골드는 결정×200)을 쓰며, 다른 종족도 같다고 가정했습니다.
        지성·야성·자연·변형은 옵션 구성이 같고 "○○족" 이름만 다릅니다. 기대값은 "목표를 달성한 슬롯은 바로 잠근다"는 전략 기준입니다.
      </div>
    </div>
  </div>
</section>
`,
enh:`<section id="page-enh">
  <div class="card">
    <div class="head">
      <h2>🔨 강화·돌파·마석·영혼 조율 시뮬레이터</h2>
      <p>NC 공식 확률정보(장비 강화·돌파 강화·마석/영석·영혼 각인·주신의 기원·날개 강화 확률)를 기준으로 목표 강화 단계나 원하는 옵션까지 필요한 시도 횟수와 비용의 기대값을 계산하고 직접 굴려볼 수 있습니다.</p>
    </div>
    <div class="body">
      <div class="subtabs" style="margin-bottom:14px"><button type="button" class="subtab active" id="en_mode_enh" onclick="enSetMode('enh')">장비 강화</button><button type="button" class="subtab" id="en_mode_brk" onclick="enSetMode('brk')">돌파 강화</button><button type="button" class="subtab" id="en_mode_ms" onclick="enSetMode('ms')">마석·영석</button><button type="button" class="subtab" id="en_mode_soul" onclick="enSetMode('soul')">영혼 조율</button><button type="button" class="subtab" id="en_mode_giwon" onclick="enSetMode('giwon')">주신의 기원</button><button type="button" class="subtab" id="en_mode_wing" onclick="enSetMode('wing')">날개 강화</button></div>
      <div id="en_main">
      <div class="en-fields">
        <div><label>장비 대분류</label><select id="en_group" onchange="enSetGroup(this.value)"></select></div>
        <div><label>장비 종류</label><select id="en_cat" onchange="enSetCat(this.value)"></select></div>
        <div><label>등급</label><select id="en_grade" onchange="enSetGrade(this.value)"></select></div>
        <div><label>장비 레벨</label><select id="en_lv" onchange="enSetLv(this.value)"></select></div>
        <div><label>현재 강화</label><select id="en_from" onchange="enSetRange()"></select></div>
        <div><label>목표 강화</label><select id="en_to" onchange="enSetRange()"></select></div>
        <div style="display:none"><label id="en_price_label">돌파석 시세 (개당 키나, 선택)</label><input id="en_price" type="text" class="num-comma" inputmode="numeric" placeholder="입력하면 총 비용에 환산" oninput="enCalc()"></div>
        <div style="display:none"><label>상급 돌파석 시세 (개당 키나, 선택)</label><input id="en_price2" type="text" class="num-comma" inputmode="numeric" placeholder="입력하면 총 비용에 환산" oninput="enCalc()"></div>
      </div>
      <div id="en_result"></div>
      <div class="en-sim">
        <h3>🎲 직접 강화해보기</h3>
        <div id="en_sim_stats"></div>
        <div class="rc-actions">
          <button type="button" class="btn primary" onclick="enTry(1)">강화 1회</button>
          <button type="button" class="btn secondary" onclick="enTry(10)">10회</button>
          <button type="button" class="btn secondary" onclick="enTryToTarget()">목표까지 자동</button>
          <button type="button" class="btn secondary" onclick="enSimReset()">초기화</button>
        </div>
        <div id="en_log" class="en-log"></div>
      </div>
      <div class="note" style="margin-top:14px;">
        기준: NC 아이온2 확률정보 &gt; 장비 강화 확률·특수 강화·돌파 강화 확률(2026-12-30 갱신본, 전체 대조). 각 단계의 강화 확률에 "강화 실패 시 보정 확률"이 실패 횟수만큼 더해지며, 실패 시 패널티는 모두 "유지"입니다.
        시도마다 키나와 재료(강화석, 용족의 정수, 돌파석 등 공식 표의 재료)가 소모된다고 계산합니다. 강화석은 거래할 수 없어 시세 환산 없이 개수로만 보여줍니다. 돌파 강화는 장비 레벨과 관계없이 등급(유일·영웅)과 부위별로 정해진 표를 씁니다. 영웅 무기·가더·방어구·목걸이·귀걸이·반지는 +7까지 돌파할 수 있고, +6·+7에는 원정·초월 재료와 기존 돌파석으로 만드는 상급 돌파석이 듭니다. 아뮬렛 강화 주문서는 계시·격전 아뮬렛이 서로 다른 아이템이지만 수량이 같아 한 이름으로 표시했습니다. 확률이 바뀌면 결과도 달라질 수 있습니다.
        <br><b>돌파 1단계 효과(11/11 패치 이후)</b>: 무기·가더 공격력 30 + 피해 증폭 1% · 목걸이·귀걸이·반지·팔찌·브로치 공격력 20 + 방어력 40 + 피해 증폭 1% · 인장 무기 피해 증폭 1% · 아뮬렛 PVE 피해 증폭 1% · 방어구·망토 방어력 80 + 생명력 80 + 생명력 증가 1% + 피해 내성 1% · 허리띠 피해 내성 1%.
      </div>
      </div>
      <div id="ms_main" style="display:none">
        <div class="en-fields">
          <div><label>마석 종류</label><select id="ms_stone" onchange="msSetStone(this.value)"></select></div>
          <div><label>필요 개수</label><input id="ms_need" type="number" min="1" max="100" value="1" oninput="msCalc()"></div>
          <div><label>마석 개당 가격 (키나, 선택)</label><input id="ms_price" type="text" class="num-comma" inputmode="numeric" placeholder="입력하면 총 비용에 환산" oninput="msCalc()"></div>
          <div><label>&nbsp;</label><button type="button" class="btn secondary" style="width:100%;padding:10px" onclick="msClear()">목표 전체 해제</button></div>
        </div>
        <div class="ms-help">원하는 옵션마다 최소 등급을 누르세요. 고른 옵션 중 하나가 그 등급 이상으로 나오면 목표 달성입니다. 칸 안의 숫자는 옵션 수치, 아래는 해당 등급으로 나올 확률입니다.</div>
        <div id="ms_table" class="ms-table"></div>
        <div id="ms_result"></div>
        <div class="en-sim">
          <h3>🎲 직접 뽑아보기</h3>
          <div id="ms_sim_stats"></div>
          <div class="rc-actions">
            <button type="button" class="btn primary" onclick="msTry(1)">1개 사용</button>
            <button type="button" class="btn secondary" onclick="msTry(10)">10개</button>
            <button type="button" class="btn secondary" onclick="msTryToTarget()">필요 개수까지 자동</button>
            <button type="button" class="btn secondary" onclick="msSimReset()">초기화</button>
          </div>
          <div id="ms_log" class="en-log"></div>
        </div>
        <div class="note" style="margin-top:14px;">
          기준: NC 아이온2 확률정보 &gt; 마석/영석 확률(2026-12-30 갱신본)의 옵션별 "획득 확률". 마석과 영석, 각인 여부에 따라 확률표가 같아서 한 목록으로 묶었습니다.
          수치는 공식 표에 적힌 값 그대로이며, 결과는 확률 기반 예상치라 실제와 다를 수 있습니다.
        </div>
      </div>
      <div id="gw_main" style="display:none"></div>
      <div id="wg_main" style="display:none"></div>
      <div id="so_main" style="display:none">
        <div class="so-box">
          <h3>1. 내 장비 불러오기 <small>(선택)</small></h3>
          <div class="so-search">
            <select id="so_race"><option value="1">천족</option><option value="2">마족</option></select>
            <input id="so_kw" placeholder="닉네임 (전체 서버 검색)" onkeydown="if(event.key==='Enter')soSearch()">
            <button type="button" class="btn primary" onclick="soSearch()">검색</button>
          </div>
          <div id="so_results" class="so-results"></div>
          <div id="so_gear"></div>
        </div>
        <div class="so-box">
          <h3>2. 장비와 지금 옵션</h3>
          <div class="en-fields so-fields">
            <div><label>부위</label><select id="so_kind" onchange="soField('kind',this.value)"></select></div>
            <div><label>직업 (스킬 옵션)</label><select id="so_cls" onchange="soField('cls',this.value)"></select></div>
            <div><label>장비 등급</label><select id="so_grade" onchange="soField('grade',this.value)"></select></div>
            <div><label>옵션 줄 수</label><select id="so_n" onchange="soField('n',this.value)"></select></div>
          </div>
          <label class="so-check"><input type="checkbox" id="so_bind" onchange="soBind(this.checked)"> 영혼 결속(현자의 돌)으로 한 줄 추가</label>
          <div id="so_item" class="so-sub"></div>
          <div id="so_lines" class="so-lines"></div>
        </div>
        <div class="so-box">
          <h3>3. 원하는 옵션</h3>
          <div class="so-tools">
            <button type="button" id="so_preset" onclick="soUsePreset()">⭐ PVE 추천 순서대로 고르기</button>
            <button type="button" id="so_keep" onclick="soKeepNow()">지금 붙은 딜 옵션·스킬만 유지</button>
            <button type="button" onclick="soClear()">선택 해제</button>
            <span id="so_need_wrap"><span id="so_need_label"></span> <select id="so_need" onchange="SO.need=Number(this.value);soRender()"></select> 이상 맞추기</span>
          </div>
          <div id="so_chips"></div>
          <div class="so-sub">초록색은 고른 옵션, 점선 테두리는 지금 붙어 있는 옵션입니다. 숫자는 공식 표의 부여 확률입니다.</div>
        </div>
        <div class="so-box">
          <h3>4. 필요한 조율석</h3>
          <div class="en-fields so-fields3">
            <div><label>조율석(유일) 1개 시세 (키나, 선택)</label><input id="so_p_u" type="text" class="num-comma" inputmode="numeric" placeholder="거래소 유일 장비 가격" oninput="soShow()"></div>
            <div><label>조율 1회 수수료 (키나, 선택)</label><input id="so_p_f" type="text" class="num-comma" inputmode="numeric" placeholder="게임 화면에 나오면 입력" oninput="soShow()"></div>
            <div><label>내가 가진 조율석 (장비 등급)</label><input id="so_have" type="text" class="num-comma" inputmode="numeric" placeholder="예: 30" oninput="soShow()"></div>
          </div>
          <div id="so_result"></div>
        </div>
        <div class="en-sim">
          <h3>🎲 직접 조율해보기</h3>
          <div id="so_roll"></div>
          <div class="rc-actions" style="margin-top:10px">
            <button type="button" class="btn primary" onclick="soRoll(false)">조율 1회</button>
            <button type="button" class="btn secondary" onclick="soRoll(true)">목표까지 자동</button>
            <button type="button" class="btn secondary" onclick="SO.roll=null;soRollRender()">처음으로</button>
          </div>
        </div>
        <div class="note" style="margin-top:14px;">
          기준: NC 아이온2 확률정보 &gt; 영혼 각인 옵션 부여 확률(2026-12-30 갱신본). 조율은 바꾸는 줄을 포함해 지금 붙은 옵션을 뺀 나머지에서 다시 뽑습니다(공식 설명).
          빠진 확률을 나누는 "인게임 공식"은 공개되지 않아, 공식 표에서 확인되는 방식(일반 스탯 80% · 스킬 20%를 유지하고 같은 묶음 안에서 나눔)으로 계산했습니다. 실제 공식이 이와 다르면 결과가 10% 정도 달라질 수 있습니다.
          <br><b>재료</b>: 한 줄을 바꿀 때마다 같은 등급의 조율석(또는 장비) 1개. 조율석(유일)은 파편 12개 + 10만 키나, 조율석(영웅)은 조율석(유일) 3개 + 70만 키나로 변환하는 기준입니다(<a href="https://www.inven.co.kr/webzine/news/?news=324181" target="_blank" rel="noopener" style="color:#91a7ff">인벤 2026-12-03 가이드</a>). PVE 추천 순서도 같은 가이드를 따랐습니다.
          <br><b>들어가지 않는 것</b>: 옵션 수치를 올리는 영혼 각인 비용(영혼의 서), 영혼 결속에 드는 현자의 돌.
        </div>
      </div>
    </div>
  </div>
</section>
`,
charcmp:`<section id="page-charcmp">
  <div class="card">
    <div class="head">
      <h2>⚖️ 캐릭터 비교</h2>
      <p>두 캐릭터를 검색해서 전투력·스탯·장비·스킬 레벨·데바니온을 나란히 비교합니다. 캐릭터 검색 상세 화면의 "⚖️ 비교에 추가" 버튼으로도 넣을 수 있습니다.</p>
    </div>
    <div class="body">
      <div class="cc-pick-grid">
        <div class="cc-slot" id="cc_slot_a">
          <div class="cc-slot-title"><span class="cc-badge a">A</span> 캐릭터</div>
          <div class="cc-search"><select id="cc_race_a"><option value="1">천족</option><option value="2">마족</option></select><input id="cc_kw_a" placeholder="닉네임 (전체 서버 검색)" onkeydown="if(event.key==='Enter')ccSearch('a')"><button type="button" onclick="ccSearch('a')">검색</button></div>
          <div class="cc-results" id="cc_results_a"></div>
          <div class="cc-picked" id="cc_picked_a"><div class="cc-empty">비교할 캐릭터를 검색해서 고르세요.</div></div>
        </div>
        <div class="cc-slot" id="cc_slot_b">
          <div class="cc-slot-title"><span class="cc-badge b">B</span> 캐릭터</div>
          <div class="cc-search"><select id="cc_race_b"><option value="1">천족</option><option value="2">마족</option></select><input id="cc_kw_b" placeholder="닉네임 (전체 서버 검색)" onkeydown="if(event.key==='Enter')ccSearch('b')"><button type="button" onclick="ccSearch('b')">검색</button></div>
          <div class="cc-results" id="cc_results_b"></div>
          <div class="cc-picked" id="cc_picked_b"><div class="cc-empty">비교할 캐릭터를 검색해서 고르세요.</div></div>
        </div>
      </div>
      <div id="cc_result"></div>
    </div>
  </div>
</section>
`
};
Object.keys(BO_HTML).forEach(k=>{
  if(document.getElementById('page-'+k)) return;
  document.getElementById('bo-article').insertAdjacentHTML('beforebegin',BO_HTML[k]);
  document.getElementById('page-'+k).classList.add('hidden');
});
