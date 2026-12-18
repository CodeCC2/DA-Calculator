(() => {
    'use strict';

    const NANOKA = 'https://static.nanoka.cc';
    // Nightly copy of Nanoka data kept in this repo by .github/workflows/sync-nanoka.yml.
    const REPO_NANOKA = 'data/nanoka';
    const NYX_REPO = 'Asyce/Nyx';
    const NYX_RAW_PATH = 'Database/GameData/zzz/live/raw';
    const NYX_BETA_RAW_PATH = 'Database/GameData/zzz/beta/raw';
    const NYX_LEGACY_RAW_PATH = 'Database/Nanoka/zzz/live/raw';
    const NYX_RAW_ROOT = `https://raw.githubusercontent.com/${NYX_REPO}`;
    const NYX_GITHUB_API = `https://api.github.com/repos/${NYX_REPO}`;
    const RAW_MONSTER_DB = `${NYX_RAW_ROOT}/main/${NYX_RAW_PATH}`;
    let monsterCatalogPromise = null;
    let betaMonsterCatalogPromise = null;
    const historicalSnapshotPromises = new Map();
    const snapshotCatalogPromises = new Map();
    const DEFAULT_TIME = 180;
    const ELEMENTS = [['physical','Physical'],['fire','Fire'],['ice','Ice'],['electric','Electric'],['ether','Ether'],['wind','Wind']];
    const STRINGS = {
      th:{
        appTitle:'Deadly Assault Damage',
        subtitle:'เลือกบอส → ใส่ <b>HP Score / 60,000</b> → เว็บย้อนกลับเป็น Damage จริงจาก HP curve ของ DA แล้วคำนวณ DPS ให้ทันที โดยข้อมูลรอบ DA จะดึงอัตโนมัติ และเลือก Season เก่าย้อนหลังเพื่อเทียบ HP inflation ได้',
        loading:'กำลังโหลดข้อมูล…',refresh:'รีเฟรชข้อมูล',bossPanel:'1. เลือกบอส DA',seasonLabel:'รอบ DA',normalDa:'DA ปกติ',hardDa:'DA Hard',
        loadingTitle:'กำลังโหลดข้อมูล',loadingCurve:'อ่าน Season และ HP curve…',
        scoreNote:'ช่องคะแนนด้านขวาต้องเป็น <b>HP/Damage Score</b> ไม่รวม Operation Score โดยเว็บจะอ่าน <b>Score cap + HP curve แยกตาม Normal / Hard</b> จากข้อมูลรอบนั้นอัตโนมัติ ถ้าคะแนนหยุดกลาง HP segment เว็บจะประมาณแบบ linear ภายใน segment นั้น',
        manualSummary:'โหมดสำรอง / กรอก HP บอสเอง',bossNamePlaceholder:'ชื่อบอส',hpPlaceholder:'Max HP เช่น 200000000',manualBtn:'ใช้ HP นี้ + Standard 60k Curve',manualFoot:'ใช้เมื่อโหลดข้อมูลอัตโนมัติไม่สำเร็จ โหมดนี้ใช้ standard 29-segment curve ที่รวม 60,000 HP Score และให้ Max HP ตามที่กรอก',
        teamPanel:'2. คะแนนทีม',addTeam:'+ เพิ่มทีม',team:'ทีม',timeSeconds:'เวลา (วินาที)',baseline:'ฐานเทียบ',lowestDps:'DPS ต่ำสุด = 100%',calculate:'คำนวณ Damage / DPS',
        resultsPanel:'3. ผลลัพธ์',noBossSelected:'ยังไม่ได้เลือกบอส',readyCalc:'พร้อมคำนวณ',readyCalcDesc:'เลือกบอสและใส่คะแนนแต่ละทีม',
        historyTitle:'4. ประวัติ HP Inflation',historyDesc:'ย้อนดู DA เก่า แล้วเทียบ Max HP เฉพาะบอสตัวเดิมที่กลับมาอีกครั้ง เพื่อดูว่า HP เพิ่มขึ้นกี่ % ในแต่ละการกลับมา',bossCompare:'บอสที่ต้องการเทียบ',daMode:'โหมด DA',scanAll:'สแกนย้อนหลังทั้งหมด',historyReady:'เลือกบอสแล้วกด “สแกนย้อนหลังทั้งหมด”',historyEmptyTitle:'พร้อมดู HP inflation',historyEmptyDesc:'ระบบจะค้นทุก DA Season ที่ฐานข้อมูลยังเก็บไว้ จับบอสด้วย Monster ID ก่อน และเมื่อเปิด Season เก่าจะพยายามดึง RES % จาก raw snapshot ตามช่วงเวลานั้นด้วย',
        current:'ปัจจุบัน',unknownDate:'ไม่ทราบวันที่',currentData:'ข้อมูลปัจจุบัน',historicalData:'ข้อมูลย้อนหลัง',loadFailed:'โหลดข้อมูลไม่สำเร็จ',
        bossStats:'ค่าสถานะบอส',daze:'เกจชะงัก',affinity:'ธาตุ / RES',selectableBuffs:'บัพที่เลือกได้',buff:'บัพ',buffs:'บัพ',buffTranslating:'กำลังโหลด/แปลบัพเป็นไทย…',buffTranslatedSource:'คำแปลภาษาไทย',buffNativeThai:'ภาษาไทยจากข้อมูลต้นทาง',buffGoogle:'แปลอัตโนมัติ · Google GTX',buffMyMemory:'แปลอัตโนมัติ · MyMemory',buffFallback:'แปลอัตโนมัติไม่สำเร็จ จึงแสดงข้อความอังกฤษ',noBuffDesc:'ไม่มีคำอธิบายในข้อมูลนี้',noSelectableBuffs:'รอบนี้ไม่มี Selectable Buffs ในข้อมูล',
        physical:'กายภาพ',fire:'ไฟ',ice:'น้ำแข็ง',electric:'ไฟฟ้า',ether:'อีเธอร์',wind:'ลม',Weak:'แพ้',Resist:'ต้าน',Neutral:'ปกติ',Unknown:'ไม่ทราบ',
        bossStatsNote:'เปอร์เซ็นต์ RES จะแสดงเฉพาะเมื่อพบค่า <code>*_damage_res</code> จริงจากข้อมูลมอนสเตอร์ และข้อมูลเฉพาะห้อง DA จะมีสิทธิ์ override สถานะ Weak/Resist ถ้าห้องบอกว่าแพ้/ต้านแต่ไม่มีตัวเลข เว็บจะแสดงแค่สถานะและไม่เดา %',
        noLiveBoss:'ไม่มีข้อมูลบอส',manualHint:'เปิด “โหมดสำรอง” แล้วกรอก Max HP เองได้',hardMode:'Hard Mode',stage:'ด่าน',
        appearances:'จำนวนครั้ง',firstHp:'HP ครั้งแรก',latestHp:'HP ล่าสุด',totalInflation:'Inflation รวม',avgReturn:'เฉลี่ย / การกลับมา',firstSeason:'Season แรก',latestSeason:'Season ล่าสุด',
        maxHpHistory:'ประวัติ Max HP',chartDesc:'Trend ดูแนวโน้ม · Bars เทียบ HP แต่ละรอบจากฐาน 0 และแสดง % เทียบรอบก่อน',season:'Season',date:'วันที่',mode:'โหมด',maxHp:'Max HP',previous:'Δ รอบก่อน',first:'Δ ครั้งแรก',hpIndex:'HP Index',firstAppearance:'ครั้งแรก',vsPrevious:'เทียบรอบก่อน',
        damage:'Damage',bossHpDealt:'HP บอสที่ทำได้',topDps:'DPS สูงสุด',curve:'Curve',bossHp:'HP บอส',ofBaseline:'ของฐานเทียบ',partialSegment:'segment บางส่วน',
        noBossHp:'ยังไม่มี HP บอส',waitOrManual:'รอโหลดข้อมูล หรือใช้โหมดกรอก Max HP เอง',enterScore:'ใส่คะแนนก่อน',enterScoreExample:'ตัวอย่าง 25,000 / 60,000 และเวลา 180 วินาที',partialNote:'≈ = คะแนนอยู่กลาง segment จึงประมาณ Damage แบบ linear ภายใน HP bar นั้น ส่วนคะแนนที่จบตรงขอบ segment ใช้ค่า curve ตรง ๆ',
        resCurrent:'RES % ใช้ raw snapshot ปัจจุบัน',resUnavailable:'รอบนี้หา historical raw snapshot ที่เชื่อถือได้ไม่เจอ จึงไม่ใส่ %',historySnapshot:'Historical raw snapshot',
        shiyuAppTitle:'Shiyu Defense — Boss HP',shiyuSubtitle:'เลือก Season → เว็บดึงเฉพาะ <b>Stage สุดท้าย</b> ของ Shiyu Defense → แสดงห้องย่อยของด่านนั้นและ <b>Max HP</b> ของศัตรูหลักแต่ละห้อง พร้อมสแกน HP Inflation ย้อนหลัง',shiyuBossPanel:'1. เลือกบอส Shiyu Defense',shiyuSeasonLabel:'รอบ Shiyu Defense',shiyuLoadingCurve:'อ่าน Season / Stage / HP…',shiyuNote:'Shiyu Defense ไม่มี HP Score curve แบบ Deadly Assault เว็บจึงอ่าน <b>Stage สุดท้ายเท่านั้น</b> แล้วแยกห้องย่อยของด่านนั้น (รอบปัจจุบันมี 3 ห้อง) โดยใช้ศัตรูที่มี HP สูงสุดในแต่ละห้องเป็น Main Enemy',shiyuHistoryDesc:'ย้อนดูเฉพาะ Stage สุดท้ายของ Shiyu Defense แต่ละรอบ แล้วเทียบ Max HP ของศัตรูตัวเดิมเมื่อกลับมาอีกครั้ง',shiyuHistoryEmptyDesc:'ระบบจะค้นเฉพาะ Stage สุดท้ายของ Shiyu Defense Critical Node ทุก Season ที่ฐานข้อมูลยังเก็บไว้ และจับศัตรูด้วย Monster ID ก่อน แล้วใช้ชื่อเป็น fallback',shiyuHpInfo:'ข้อมูล HP',room:'ห้อง',mainEnemies:'บอส / ห้อง',criticalNode:'Critical Node',shiyuNoBoss:'ไม่พบข้อมูล 3 ห้องย่อยของ Stage สุดท้ายใน Season นี้',shiyuHistoryMode:'Shiyu Defense · Critical Node',
        compareTitle:'5. เทียบคะแนนข้ามรอบ',compareDesc:'ใส่ HP Score ของบอสและรอบที่เลือกไว้ด้านบน เว็บจะแปลงเป็นดาเมจจริงด้วย HP curve ของรอบนั้น แล้วดูว่าดาเมจเท่าเดิมจะได้กี่คะแนนในรอบอื่นของบอสตัวเดียวกัน โดยใช้ curve ของแต่ละรอบ ไม่ได้คิดเป็น % HP ตรงๆ',compareFrom:'จากรอบ',compareBtn:'เทียบทุกรอบ',
      },
      en:{
        appTitle:'Deadly Assault Damage',
        subtitle:'Select a boss → enter <b>HP Score / 60,000</b> → the calculator converts the DA HP curve back into real Damage and calculates DPS. DA seasons are loaded automatically, including historical seasons for HP inflation comparisons.',
        loading:'Loading data…',refresh:'Refresh data',bossPanel:'1. Select DA Boss',seasonLabel:'DA Season',normalDa:'Normal DA',hardDa:'DA Hard',
        loadingTitle:'Loading data',loadingCurve:'Reading Season and HP curve…',scoreNote:'The score inputs on the right must be <b>HP/Damage Score</b>, excluding Operation Score. The calculator reads the <b>Score cap and HP curve separately for Normal / Hard</b>. Mid-segment scores are estimated linearly inside that HP segment.',
        manualSummary:'Fallback / Enter boss HP manually',bossNamePlaceholder:'Boss name',hpPlaceholder:'Max HP e.g. 200000000',manualBtn:'Use this HP + Standard 60k Curve',manualFoot:'Use this if automatic data loading fails. This mode uses the standard 29-segment curve totaling 60,000 HP Score and the Max HP you enter.',
        teamPanel:'2. Team Scores',addTeam:'+ Add team',team:'Team',timeSeconds:'Time (s)',baseline:'Baseline',lowestDps:'Lowest DPS = 100%',calculate:'Calculate Damage / DPS',resultsPanel:'3. Results',noBossSelected:'No boss selected',readyCalc:'Ready to calculate',readyCalcDesc:'Select a boss and enter each team score.',
        historyTitle:'4. HP Inflation History',historyDesc:'Browse older DA seasons and compare Max HP only when the same boss returns, showing how much HP changed on each appearance.',bossCompare:'Boss to compare',daMode:'DA mode',scanAll:'Scan all history',historyReady:'Select a boss and click “Scan all history”',historyEmptyTitle:'Ready for HP inflation',historyEmptyDesc:'The tool scans every DA Season still available, matches bosses by Monster ID first, and also attempts historical RES % snapshots for older seasons.',
        current:'Current',unknownDate:'Unknown date',currentData:'Current data',historicalData:'Historical data',loadFailed:'Data load failed',bossStats:'Boss Stats',daze:'Daze',affinity:'Attribute Affinity / RES',selectableBuffs:'Selectable Buffs',buff:'buff',buffs:'buffs',buffTranslating:'Loading / translating Thai buffs…',buffTranslatedSource:'Thai translation',buffNativeThai:'Thai text from source data',buffGoogle:'Machine translated · Google GTX',buffMyMemory:'Machine translated · MyMemory',buffFallback:'Automatic translation unavailable; showing English source',noBuffDesc:'No description in this payload',noSelectableBuffs:'No Selectable Buffs in this room payload',
        physical:'Physical',fire:'Fire',ice:'Ice',electric:'Electric',ether:'Ether',wind:'Wind',Weak:'Weak',Resist:'Resist',Neutral:'Neutral',Unknown:'Unknown',bossStatsNote:'RES % is shown only when a real <code>*_damage_res</code> value exists in monster data. DA room data may override Weak/Resist classification. If the stage only says Weak/Resist without a numeric value, the site shows the status and does not guess a percentage.',
        noLiveBoss:'No boss data',manualHint:'Open fallback mode and enter Max HP manually.',hardMode:'Hard Mode',stage:'Stage',appearances:'Appearances',firstHp:'First HP',latestHp:'Latest HP',totalInflation:'Total inflation',avgReturn:'Avg / return',firstSeason:'First season',latestSeason:'Latest season',maxHpHistory:'Max HP history',chartDesc:'Trend shows the direction · Bars compare each HP from a zero baseline and show % vs previous.',season:'Season',date:'Date',mode:'Mode',maxHp:'Max HP',previous:'Δ Previous',first:'Δ First',hpIndex:'HP Index',firstAppearance:'First',vsPrevious:'vs previous',damage:'Damage',bossHpDealt:'Boss HP Dealt',topDps:'Top DPS',curve:'Curve',bossHp:'Boss HP',ofBaseline:'of baseline',partialSegment:'partial segment',noBossHp:'No boss HP yet',waitOrManual:'Wait for data or use manual Max HP mode.',enterScore:'Enter a score first',enterScoreExample:'Example: 25,000 / 60,000 and 180 seconds.',partialNote:'≈ means the score ends inside a segment, so Damage is estimated linearly within that HP bar. Scores exactly on segment boundaries use the curve directly.',resCurrent:'RES % uses the current raw snapshot',resUnavailable:'No trustworthy historical raw snapshot was found for this season, so no % is shown',historySnapshot:'Historical raw snapshot',
        shiyuAppTitle:'Shiyu Defense — Boss HP',shiyuSubtitle:'Select a Season → the site reads only the <b>final Shiyu Defense stage</b> → view each sub-room and its main enemy’s <b>Max HP</b>, with historical HP Inflation tracking.',shiyuBossPanel:'1. Select Shiyu Defense Boss',shiyuSeasonLabel:'Shiyu Defense Season',shiyuLoadingCurve:'Reading Season / Stage / HP…',shiyuNote:'Shiyu Defense does not use the Deadly Assault HP Score curve. The site reads <b>only the final stage</b> and expands its sub-rooms (3 rooms in the current format), using the highest-HP enemy in each room as the Main Enemy.',shiyuHistoryDesc:'Scan only the final Shiyu Defense stage from each historical season and compare Max HP when the same enemy returns.',shiyuHistoryEmptyDesc:'The tool scans only the final stage of every stored Shiyu Defense Critical Node season, matching the same enemy by Monster ID first and exact name as fallback.',shiyuHpInfo:'HP Information',room:'Room',mainEnemies:'Bosses / rooms',criticalNode:'Critical Node',shiyuNoBoss:'No final-stage Shiyu room data found in this Season',shiyuHistoryMode:'Shiyu Defense · Critical Node',
        compareTitle:'5. Cross-rotation score',compareDesc:'Enter your HP Score on the boss and season picked above. The site turns it into real damage with that season’s HP curve, then works out what the same damage would score on every other rotation of this boss — using each rotation’s curve, not a straight % of HP.',compareFrom:'From',compareBtn:'Compare all rotations',
      }
    };
    const localizedSeasonDetailCache = new Map();
    const buffTranslationPromises = new Map();
    let persistentBuffTranslations = {};
    try { persistentBuffTranslations = JSON.parse(localStorage.getItem('zzzDaBuffTranslationsV2') || localStorage.getItem('zzzDaBuffTranslationsV1') || '{}') || {}; } catch (_) {}
    function t(key, vars={}) {
      const dict = STRINGS[state?.lang || 'th'] || STRINGS.th;
      let text = dict[key] ?? STRINGS.en[key] ?? key;
      for (const [k,v] of Object.entries(vars)) text = String(text).replaceAll(`{${k}}`, String(v));
      return text;
    }
    function tr(th,en){ return state.lang==='th' ? th : en; }
    const FALLBACK_RATES = [
      ...Array.from({length:4},()=>({hp:1200,points:1000})),
      ...Array.from({length:4},()=>({hp:1700,points:1200})),
      ...Array.from({length:4},()=>({hp:2200,points:1800})),
      ...Array.from({length:4},()=>({hp:2500,points:2400})),
      ...Array.from({length:4},()=>({hp:3000,points:2600})),
      ...Array.from({length:3},()=>({hp:5000,points:2600})),
      ...Array.from({length:6},()=>({hp:5000,points:2700})),
    ];

    const state = {
      version: null,
      liveVersion: null,
      betaVersion: null,
      activeSeasonVersion: null,
      activeSeasonChannel: 'live',
      seasonId: null,
      rates: FALLBACK_RATES,
      bosses: [],
      modes: {normal:null, hard:null},
      activeMode: 'normal',
      selectedBossIndex: -1,
      source: 'fallback',
      teamCounter: 0,
      seasonIndex: null,
      seasons: [],
      seasonMeta: null,
      currentSeasonId: null,
      seasonDetailCache: new Map(),
      historyCache: new Map(),
      historyScanToken: 0,
      compareScanToken: 0,
      lastCompare: null,
      resistanceLookupToken: 0,
      dataLoadToken: 0,
      lang: (localStorage.getItem('zzzDaLang') === 'en' ? 'en' : 'th'),
      lastHistoryRender: null,
      endgameType: (localStorage.getItem('zzzEndgameMode') === 'shiyu' ? 'shiyu' : 'da'),
    };

    const $ = (id) => document.getElementById(id);
    const els = {
      apiStatus: $('apiStatus'), apiStatusText: $('apiStatusText'), sourceBadge: $('sourceBadge'),
      bossList: $('bossList'), bossDetails: $('bossDetails'), seasonBox: $('seasonBox'), seasonId: $('seasonId'), scoreCap: $('scoreCap'),
      modeSwitch: $('modeSwitch'), normalModeBtn: $('normalModeBtn'), hardModeBtn: $('hardModeBtn'),
      errorBox: $('errorBox'), teams: $('teams'), baseline: $('baselineSelect'), results: $('results'),
      selectedBossLabel: $('selectedBossLabel'), refreshBtn: $('refreshBtn'), addTeamBtn: $('addTeamBtn'),
      calculateBtn: $('calculateBtn'), manualBtn: $('manualBtn'), manualBossName: $('manualBossName'), manualBossHp: $('manualBossHp'),
      seasonPicker: $('seasonPicker'), seasonSelect: $('seasonSelect'), seasonPeriod: $('seasonPeriod'),
      seasonDropdown: $('seasonDropdown'), seasonTrigger: $('seasonTrigger'), seasonTriggerDate: $('seasonTriggerDate'),
      seasonTriggerId: $('seasonTriggerId'), seasonTriggerBadge: $('seasonTriggerBadge'), seasonMenu: $('seasonMenu'),
      historyBossSelect: $('historyBossSelect'), historyModeSelect: $('historyModeSelect'), scanHistoryBtn: $('scanHistoryBtn'),
      historyStatus: $('historyStatus'), historyStatusText: $('historyStatusText'), historyContent: $('historyContent'),
      langSwitch: $('langSwitch'), endgameSwitch: $('endgameSwitch'), appRoot: $('appRoot'), calculatorPanel: $('calculatorPanel'),
      manualFallback: $('manualFallback'), historyModeField: $('historyModeField'), bossPanelTitle: $('bossPanelTitle'), seasonLabelText: $('seasonLabelText'),
      scoreNote: $('scoreNote'), historyTitleText: $('historyTitleText'), historyDescText: $('historyDescText'), seasonInfoLabel: $('seasonInfoLabel'), seasonMetricLabel: $('seasonMetricLabel'),
      comparePanel: $('comparePanel'), compareSource: $('compareSource'), compareScore: $('compareScore'), compareBtn: $('compareBtn'),
      compareStatus: $('compareStatus'), compareStatusText: $('compareStatusText'), compareContent: $('compareContent')
    };

    function applyStaticTranslations() {
      document.documentElement.lang = state.lang === 'th' ? 'th' : 'en';
      document.querySelectorAll('[data-i18n]').forEach(el => { const k=el.dataset.i18n; if (k) el.textContent=t(k); });
      document.querySelectorAll('[data-i18n-html]').forEach(el => { const k=el.dataset.i18nHtml; if (k) el.innerHTML=t(k); });
      document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { const k=el.dataset.i18nPlaceholder; if (k) el.placeholder=t(k); });
      if (els.langSwitch) {
        els.langSwitch.dataset.lang = state.lang;
        els.langSwitch.querySelectorAll('[data-lang]').forEach(btn => btn.classList.toggle('active', btn.dataset.lang === state.lang));
      }
      if (els.historyModeSelect) {
        const n=els.historyModeSelect.querySelector('option[value="normal"]');
        const h=els.historyModeSelect.querySelector('option[value="hard"]');
        if(n) n.textContent=t('normalDa'); if(h) h.textContent=t('hardDa');
      }
      applyEndgameUi();
    }

    // UI-level shortcut guard. This discourages casual inspection/saving only;
    // client-side HTML/CSS/JS can still be accessed by a determined user.
    function isShiyuMode(){ return state.endgameType === 'shiyu'; }
    function endgameIndexKind(){ return isShiyuMode() ? 'shiyu' : 'boss'; }
    function endgameLabel(){ return isShiyuMode() ? 'Shiyu Defense' : 'Deadly Assault'; }
    function seasonMatchesEndgame(id, meta, type=state.endgameType) {
      const sid=String(id || '');
      if (type === 'shiyu') return (sid.startsWith('61') || sid.startsWith('62')) && Number(meta?.sort) === 1;
      return sid.startsWith('69') && Number(meta?.sort) === 9;
    }

    function applyEndgameUi() {
      const shiyu=isShiyuMode();
      if (els.appRoot) els.appRoot.dataset.endgame = shiyu ? 'shiyu' : 'da';
      if (els.endgameSwitch) {
        els.endgameSwitch.dataset.mode = shiyu ? 'shiyu' : 'da';
        els.endgameSwitch.querySelectorAll('[data-endgame-mode]').forEach(btn=>btn.classList.toggle('active',btn.dataset.endgameMode===state.endgameType));
      }
      if (els.calculatorPanel) els.calculatorPanel.hidden = shiyu;
      if (els.manualFallback) els.manualFallback.hidden = shiyu;
      if (els.historyModeField) els.historyModeField.hidden = shiyu;
      if (els.comparePanel) els.comparePanel.hidden = shiyu;
      if (els.bossPanelTitle) els.bossPanelTitle.textContent = shiyu ? t('shiyuBossPanel') : t('bossPanel');
      if (els.seasonLabelText) els.seasonLabelText.textContent = shiyu ? t('shiyuSeasonLabel') : t('seasonLabel');
      if (els.scoreNote) els.scoreNote.innerHTML = shiyu ? t('shiyuNote') : t('scoreNote');
      if (els.historyTitleText) els.historyTitleText.textContent = shiyu
        ? (state.lang==='th' ? '2. ประวัติ HP Inflation' : '2. HP Inflation History')
        : t('historyTitle');
      if (els.historyDescText) els.historyDescText.textContent = shiyu ? t('shiyuHistoryDesc') : t('historyDesc');
      if (els.seasonInfoLabel) els.seasonInfoLabel.textContent='Season';
      if (els.seasonMetricLabel) els.seasonMetricLabel.textContent = shiyu ? t('mainEnemies') : 'HP Score Cap';
      const title=document.querySelector('[data-i18n="appTitle"]');
      const subtitle=document.querySelector('[data-i18n-html="subtitle"]');
      if (title) title.textContent = shiyu ? t('shiyuAppTitle') : t('appTitle');
      if (subtitle) subtitle.innerHTML = shiyu ? t('shiyuSubtitle') : t('subtitle');
      document.title = shiyu ? 'ZZZ Shiyu Defense Boss HP & HP Inflation' : 'ZZZ Deadly Assault Damage, DPS & HP Inflation';
    }

    async function switchEndgameMode(type) {
      if (!['da','shiyu'].includes(type)) return;

      // Clicking the already-selected mode with no data behaves like Refresh Data.
      if (type===state.endgameType) {
        if (!state.bosses.length) await loadNanoka();
        return;
      }

      // Invalidate any DA/Shiyu request that was still running before the switch.
      // The new load below receives a newer token, so stale responses can no
      // longer overwrite the newly selected mode.
      state.dataLoadToken += 1;

      state.endgameType=type;
      localStorage.setItem('zzzEndgameMode',type);
      state.version=null; state.liveVersion=null; state.betaVersion=null; state.activeSeasonVersion=null;
      state.seasonId=null; state.seasonMeta=null; state.currentSeasonId=null; state.seasons=[]; state.seasonIndex=null;
      state.bosses=[]; state.modes={normal:null,hard:null}; state.activeMode='normal'; state.rates=type==='da' ? FALLBACK_RATES : [];
      state.selectedBossIndex=-1; state.historyCache.clear(); state.lastHistoryRender=null; state.historyScanToken+=1; state.resistanceLookupToken+=1; state.compareScanToken+=1; state.lastCompare=null;
      applyStaticTranslations(); renderModeSwitch(); renderBosses(); updateSeasonInfo();
      if (els.historyModeSelect) els.historyModeSelect.value='normal';
      if (els.historyContent) els.historyContent.innerHTML=`<div class="history-empty"><strong>${escapeHtml(t('historyEmptyTitle'))}</strong>${escapeHtml(isShiyuMode() ? t('shiyuHistoryEmptyDesc') : t('historyEmptyDesc'))}</div>`;
      setHistoryStatus(isShiyuMode() ? tr('เลือกบอสแล้วกด “สแกนย้อนหลังทั้งหมด”','Select a boss and click “Scan all history”') : t('historyReady'));

      // Switching mode now always performs the same fresh data load as Refresh Data.
      await loadNanoka();
    }

    function installUiShortcutGuard() {
      const blockEvent = (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (typeof event.stopImmediatePropagation === 'function') event.stopImmediatePropagation();
        return false;
      };

      // Mouse / keyboard context menu. Text selection, copy and text dragging remain enabled.
      document.addEventListener('contextmenu', blockEvent, true);

      document.addEventListener('keydown', (event) => {
        const key = String(event.key || '').toLowerCase();
        const code = String(event.code || '').toLowerCase();
        const ctrlOrMeta = event.ctrlKey || event.metaKey;

        const isF12 = key === 'f12' || code === 'f12' || event.keyCode === 123;
        const isKeyboardContextMenu = key === 'contextmenu' || (event.shiftKey && key === 'f10');

        // Save page / View source.
        const isSave = ctrlOrMeta && !event.altKey && key === 's';
        const isViewSourceWin = event.ctrlKey && !event.altKey && !event.shiftKey && key === 'u';
        const isViewSourceMac = event.metaKey && event.altKey && key === 'u';

        // Chromium / Edge / Firefox developer-tool shortcuts on Windows/Linux.
        const isDevToolsWin = event.ctrlKey && event.shiftKey && ['i','j','c','k'].includes(key);

        // Chromium / Safari / Firefox developer-tool shortcuts on macOS.
        const isDevToolsMac = event.metaKey && event.altKey && ['i','j','c','k'].includes(key);

        if (isF12 || isKeyboardContextMenu || isSave || isViewSourceWin || isViewSourceMac || isDevToolsWin || isDevToolsMac) {
          blockEvent(event);
        }
      }, true);

      // Also consume F12 on keyup for browsers that react late.
      document.addEventListener('keyup', (event) => {
        const key = String(event.key || '').toLowerCase();
        const code = String(event.code || '').toLowerCase();
        const isF12 = key === 'f12' || code === 'f12' || event.keyCode === 123;
        if (isF12) blockEvent(event);
      }, true);
    }

    installUiShortcutGuard();

    function setLanguage(lang) {
      if (!['th','en'].includes(lang)) return;
      state.lang = lang;
      localStorage.setItem('zzzDaLang', lang);
      applyStaticTranslations();
      renderSeasonPicker();
      renderModeSwitch();
      renderBosses();
      updateSeasonInfo();
      refreshHistoryBossOptions();
      calculate();
      if (state.lastHistoryRender) {
        const h=state.lastHistoryRender;
        renderHistory(h.rows,h.target,h.modeKey,h.skipped);
      } else if (els.historyContent) {
        els.historyContent.innerHTML = `<div class="history-empty"><strong>${escapeHtml(t('historyEmptyTitle'))}</strong>${escapeHtml(isShiyuMode() ? t('shiyuHistoryEmptyDesc') : t('historyEmptyDesc'))}</div>`;
      }
      if (state.seasonId && state.version) {
        const isCurrent=String(state.seasonId)===String(state.currentSeasonId);
        const isBeta=state.activeSeasonChannel==='beta';
        const kind=isBeta ? 'Beta' : (isCurrent?t('currentData'):t('historicalData'));
        setStatus('ok', `${kind} · ${state.activeSeasonVersion || state.version} · ${state.seasonId}${!isShiyuMode() && state.modes.hard?' · Hard ✓':''}`);
      }
    }

    function fmt(n, digits=0) {
      if (!Number.isFinite(n)) return '—';
      return n.toLocaleString('en-US', {maximumFractionDigits:digits, minimumFractionDigits:digits});
    }
    function compact(n) {
      if (!Number.isFinite(n)) return '—';
      const abs = Math.abs(n);
      if (abs >= 1e9) return `${(n/1e9).toFixed(2)}B`;
      if (abs >= 1e6) return `${(n/1e6).toFixed(2)}M`;
      if (abs >= 1e3) return `${(n/1e3).toFixed(2)}K`;
      return fmt(n);
    }
    function totalScoreCap(rates=state.rates){ return rates.reduce((s,r)=>s + Number(r.points || 0), 0); }
    function totalHpRate(rates=state.rates){ return rates.reduce((s,r)=>s + Number(r.hp || 0), 0); }

    function setStatus(kind, text) {
      els.apiStatus.className = `status ${kind || ''}`.trim();
      els.apiStatusText.textContent = text;
    }
    function showError(text) {
      els.errorBox.textContent = text;
      els.errorBox.classList.toggle('show', Boolean(text));
    }
    function setSource(text){ els.sourceBadge.textContent = text; }

    async function fetchJson(url) {
      const res = await fetch(url, {cache:'no-store'});
      if (!res.ok) throw new Error(`${res.status} ${res.statusText} — ${url}`);
      return res.json();
    }

    // Read the repo copy first; use live Nanoka only when the file isn't there.
    async function nanokaJson(path) {
      try {
        return await fetchJson(`${REPO_NANOKA}/${path}`);
      } catch (repoErr) {
        return fetchJson(`${NANOKA}/${path}`);
      }
    }

    function parseNanokaTime(value) {
      if (!value) return null;
      if (/Z$|[+-]\d\d:\d\d$/.test(value)) return Date.parse(value);
      const normalized = String(value).trim().replace(' ', 'T');
      // Nanoka season index timestamps are observed in Europe server time (UTC+1).
      const t = Date.parse(`${normalized}+01:00`);
      return Number.isFinite(t) ? t : Date.parse(normalized);
    }

    function periodFor(meta) {
      const hasLive = Boolean(meta.live_begin);
      const startRaw = meta.live_begin || meta.begin;
      const endRaw = meta.live_end || meta.end;
      return {hasLive, start:parseNanokaTime(startRaw), end:parseNanokaTime(endRaw)};
    }

    function chooseCurrentSeason(index) {
      const now = Date.now();
      const entries = Object.entries(index || {})
        .filter(([id,m]) => seasonMatchesEndgame(id,m))
        .map(([id,meta]) => ({id:String(id),meta,...periodFor(meta)}))
        .filter(x => Number.isFinite(x.start));

      // Do not assume that a live DA ID must have a fixed digit length.
      // Prefer explicit live metadata, then the newest start and newest ID.
      const rank = (a,b) =>
        Number(Boolean(b.hasLive)) - Number(Boolean(a.hasLive)) ||
        b.start - a.start ||
        Number(b.id) - Number(a.id);
      const active = entries.filter(x => x.start <= now && (!Number.isFinite(x.end) || now < x.end)).sort(rank);
      if (active.length) return active[0];
      const started = entries.filter(x => x.start <= now).sort(rank);
      if (started.length) return started[0];
      return entries.sort((a,b)=>a.start-b.start || Number(a.id)-Number(b.id))[0] || null;
    }

    function formatSeasonDate(ms) {
      if (!Number.isFinite(ms)) return t('unknownDate');
      return new Date(ms).toLocaleDateString(state.lang === 'th' ? 'th-TH' : 'en-GB', {day:'numeric', month:'short', year:'numeric'});
    }

    // Fallback ZZZ patch boundaries. These keep the site working offline or when
    // HoYoLAB blocks browser-side requests. Newer patch boundaries are merged in
    // automatically from official ZZZ Update Announcement posts when available.
    const ZZZ_PATCH_FALLBACK_TIMELINE = [
      // 3.2-3.4 dates from the official launch announcements (Sep 9, Oct 21, Dec 2 2026).
      ['3.4', Date.parse('2026-12-02T06:00:00+08:00')],
      ['3.3', Date.parse('2026-10-21T06:00:00+08:00')],
      ['3.2', Date.parse('2026-09-09T06:00:00+08:00')],
      ['3.1', Date.parse('2026-07-29T06:00:00+08:00')],
      ['3.0', Date.parse('2026-06-17T06:00:00+08:00')],
      ['2.8', Date.parse('2026-05-06T06:00:00+08:00')],
      ['2.7', Date.parse('2026-03-24T06:00:00+08:00')],
      ['2.6', Date.parse('2026-02-06T06:00:00+08:00')],
      ['2.5', Date.parse('2025-12-30T06:00:00+08:00')],
      ['2.4', Date.parse('2025-11-26T06:00:00+08:00')],
      ['2.3', Date.parse('2025-10-15T06:00:00+08:00')],
      ['2.2', Date.parse('2025-09-04T06:00:00+08:00')],
      ['2.1', Date.parse('2025-07-16T06:00:00+08:00')],
      ['2.0', Date.parse('2025-06-06T06:00:00+08:00')],
      ['1.7', Date.parse('2025-04-23T06:00:00+08:00')],
      ['1.6', Date.parse('2025-03-12T06:00:00+08:00')],
      ['1.5', Date.parse('2025-01-22T06:00:00+08:00')],
      ['1.4', Date.parse('2024-12-18T06:00:00+08:00')],
    ];

    let ZZZ_PATCH_TIMELINE = [...ZZZ_PATCH_FALLBACK_TIMELINE];
    let officialPatchRanges = [];
    let officialPatchRefreshPromise = null;
    const PATCH_CALENDAR_CACHE_KEY = 'zzz-official-patch-calendar-v1';
    const PATCH_CALENDAR_CACHE_TTL = 6 * 60 * 60 * 1000;

    function normalizePatchVersion(value) {
      const match = String(value || '').match(/(?:^|\b)(\d+)\.(\d+)(?:\.\d+)?(?:\b|$)/);
      return match ? `${Number(match[1])}.${Number(match[2])}` : '';
    }

    function htmlToPlainText(value) {
      const raw = String(value || '');
      if (!raw) return '';
      try {
        const doc = new DOMParser().parseFromString(raw, 'text/html');
        return String(doc.body?.textContent || raw).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
      } catch (_) {
        return raw
          .replace(/<br\s*\/?>/gi, '\n')
          .replace(/<[^>]+>/g, ' ')
          .replace(/&nbsp;/gi, ' ')
          .replace(/\s+/g, ' ')
          .trim();
      }
    }

    function parseUtc8DateMatch(match) {
      if (!match) return NaN;
      const [,y,m,d,hh='06',mm='00'] = match;
      const iso = `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}T${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}:00+08:00`;
      return Date.parse(iso);
    }

    function extractOfficialPatchRange(subject, content) {
      const title = htmlToPlainText(subject);
      const body = htmlToPlainText(content);
      const version = normalizePatchVersion(title);
      if (!version || !/\bVersion\b/i.test(title)) return null;

      const startMatch =
        body.match(/(?:Update Start Time|Version Update Time)[\s\S]{0,220}?(\d{4})[\/.-](\d{1,2})[\/.-](\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?\s*(?:\(UTC\+8\))?/i) ||
        body.match(/(\d{4})[\/.-](\d{1,2})[\/.-](\d{1,2})\s+(\d{1,2}):(\d{2})\s*\(UTC\+8\)/i);

      const start = parseUtc8DateMatch(startMatch);
      if (!Number.isFinite(start)) return null;

      let end = NaN;
      const endMatch =
        body.match(/(?:ending on|ends? on|until)[\s\S]{0,80}?(\d{4})[\/.-](\d{1,2})[\/.-](\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?\s*(?:\(UTC\+8\))?/i);
      if (endMatch) end = parseUtc8DateMatch(endMatch);

      if (!Number.isFinite(end)) {
        const durationMatch = body.match(/(?:run|last)\s+for\s+(\d{1,3})\s+days/i);
        const days = Number(durationMatch?.[1]);
        if (Number.isFinite(days) && days > 0 && days < 100) end = start + days * 86400000;
      }

      return {version, start, end:Number.isFinite(end) ? end : null};
    }

    function mergeOfficialPatchRanges(ranges) {
      if (!Array.isArray(ranges) || !ranges.length) return false;

      const clean = ranges
        .map(row => ({
          version: normalizePatchVersion(row?.version),
          start: Number(row?.start),
          end: row?.end == null ? null : Number(row.end),
          postId: row?.postId ? String(row.postId) : '',
        }))
        .filter(row => row.version && Number.isFinite(row.start))
        .sort((a,b) => b.start - a.start);

      if (!clean.length) return false;

      const byVersion = new Map(ZZZ_PATCH_FALLBACK_TIMELINE.map(([version,start]) => [version, start]));
      for (const row of clean) byVersion.set(row.version, row.start);

      ZZZ_PATCH_TIMELINE = [...byVersion.entries()]
        .filter(([,start]) => Number.isFinite(start))
        .sort((a,b) => b[1] - a[1]);

      officialPatchRanges = clean;
      return true;
    }

    function hydrateOfficialPatchCalendarCache() {
      try {
        const cached = JSON.parse(localStorage.getItem(PATCH_CALENDAR_CACHE_KEY) || 'null');
        if (!cached || !Array.isArray(cached.ranges)) return false;
        return mergeOfficialPatchRanges(cached.ranges);
      } catch (_) {
        return false;
      }
    }

    function writeOfficialPatchCalendarCache(ranges) {
      try {
        localStorage.setItem(PATCH_CALENDAR_CACHE_KEY, JSON.stringify({
          fetchedAt: Date.now(),
          ranges,
        }));
      } catch (_) {}
    }

    function officialPatchCacheIsFresh() {
      try {
        const cached = JSON.parse(localStorage.getItem(PATCH_CALENDAR_CACHE_KEY) || 'null');
        return Number.isFinite(Number(cached?.fetchedAt)) &&
          Date.now() - Number(cached.fetchedAt) < PATCH_CALENDAR_CACHE_TTL &&
          Array.isArray(cached?.ranges) &&
          cached.ranges.length > 0;
      } catch (_) {
        return false;
      }
    }

    async function fetchJsonWithTimeout(url, timeoutMs=5000) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(url, {
          method:'GET',
          mode:'cors',
          credentials:'omit',
          cache:'no-store',
          signal:controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      } finally {
        clearTimeout(timer);
      }
    }

    async function fetchOfficialPatchRangesFromHoyolab() {
      const bases = [
        'https://bbs-api-os.hoyolab.com',
        'https://bbs-api-os-static.hoyolab.com',
      ];

      let listJson = null;
      let workingBase = '';

      for (const base of bases) {
        try {
          const url = `${base}/community/post/wapi/getNewsList?gids=8&type=1&page_size=50`;
          const json = await fetchJsonWithTimeout(url, 5000);
          if (Number(json?.retcode) === 0 && Array.isArray(json?.data?.list)) {
            listJson = json;
            workingBase = base;
            break;
          }
        } catch (err) {
          console.warn('Official ZZZ notice list unavailable from', base, err);
        }
      }

      if (!listJson) throw new Error('HoYoLAB official notice API unavailable');

      const candidates = listJson.data.list
        .map(item => {
          const post = item?.post?.post || item?.post || item;
          return {
            postId:String(post?.post_id || ''),
            subject:String(post?.subject || ''),
            preview:String(post?.content || post?.structured_content || ''),
          };
        })
        .filter(item => item.postId && /\bVersion\s+\d+\.\d+\b/i.test(item.subject))
        .slice(0, 12);

      const ranges = [];

      for (const item of candidates) {
        let content = item.preview;
        try {
          const fullUrl = `${workingBase}/community/post/wapi/getPostFull?post_id=${encodeURIComponent(item.postId)}`;
          const full = await fetchJsonWithTimeout(fullUrl, 5000);
          const post = full?.data?.post?.post;
          if (post) content = String(post.content || post.structured_content || content || '');
        } catch (err) {
          console.warn('Official ZZZ notice detail unavailable:', item.postId, err);
        }

        const parsed = extractOfficialPatchRange(item.subject, content);
        if (!parsed) continue;
        ranges.push({...parsed, postId:item.postId});
      }

      const deduped = new Map();
      for (const row of ranges) {
        const prev = deduped.get(row.version);
        if (!prev || row.start > prev.start || (!prev.end && row.end)) deduped.set(row.version, row);
      }

      return [...deduped.values()].sort((a,b) => b.start - a.start);
    }

    async function refreshOfficialPatchCalendar() {
      hydrateOfficialPatchCalendarCache();
      if (officialPatchCacheIsFresh()) return false;
      if (officialPatchRefreshPromise) return officialPatchRefreshPromise;

      officialPatchRefreshPromise = (async () => {
        try {
          const ranges = await fetchOfficialPatchRangesFromHoyolab();
          if (!ranges.length) return false;
          const changed = mergeOfficialPatchRanges(ranges);
          if (changed) {
            writeOfficialPatchCalendarCache(ranges);
            console.info('ZZZ patch calendar updated from official HoYoLAB notices:', ranges);
          }
          return changed;
        } catch (err) {
          // This path is expected on browsers/networks where HoYoLAB does not
          // allow cross-origin requests. The fallback timeline remains active.
          console.warn('Official ZZZ patch calendar unavailable; using cached/fallback dates.', err);
          return false;
        } finally {
          officialPatchRefreshPromise = null;
        }
      })();

      return officialPatchRefreshPromise;
    }

    function patchVersionForSeason(season) {
      if (!season || !Number.isFinite(season.start)) return '';

      // Exact official ranges win when the browser could fetch them.
      for (const range of officialPatchRanges) {
        if (season.start >= range.start && (!Number.isFinite(range.end) || season.start < range.end)) {
          return range.version;
        }
      }

      // If the current official announcement tells us when the live patch ends,
      // a beta Season after that boundary belongs to Nanoka's latest/beta patch.
      // This avoids the old bug where every beta row was labeled zzz.latest:
      // e.g. 28 Aug 2026 stays 3.1 because it is before the 3.1 end boundary.
      if (season.isBeta && officialPatchRanges.length) {
        const newestOfficial = [...officialPatchRanges].sort((a,b) => b.start-a.start)[0];
        const betaPatch = normalizePatchVersion(state.betaVersion);
        const livePatch = normalizePatchVersion(state.liveVersion);
        if (
          Number.isFinite(Number(newestOfficial?.end)) &&
          season.start >= Number(newestOfficial.end) &&
          betaPatch &&
          betaPatch !== livePatch
        ) {
          return betaPatch;
        }
      }

      // Once a new patch has already gone live, the actual current Season can
      // safely use Nanoka's live version even before our fallback table knows it.
      if (String(season.id || '') === String(state.currentSeasonId || '')) {
        const livePatch = normalizePatchVersion(state.liveVersion);
        if (livePatch) return livePatch;
      }

      const estimated = estimatedPatchForSeason(season);
      if (estimated !== null) return estimated;

      // Historical/offline fallback.
      for (const [version, releaseAt] of ZZZ_PATCH_TIMELINE) {
        if (season.start >= releaseAt) return version;
      }
      return '';
    }

    // ZZZ patches run about 6 weeks. For a season past the newest known patch,
    // guess from Nanoka's live/beta version numbers and mark it with "~";
    // if there is nothing to guess from, show no patch rather than a wrong one.
    const PATCH_CYCLE_MS = 42 * 86400000;
    const PATCH_CYCLE_SLACK_MS = 2 * 86400000;
    function comparePatchVersion(a, b) {
      const [a1=0,a2=0] = String(a).split('.').map(Number);
      const [b1=0,b2=0] = String(b).split('.').map(Number);
      return (a1 - b1) || (a2 - b2);
    }
    function estimatedPatchForSeason(season) {
      const newest = ZZZ_PATCH_TIMELINE[0];
      if (!newest) return null;
      const [newestVersion, newestStart] = newest;
      if (season.start < newestStart + PATCH_CYCLE_MS - PATCH_CYCLE_SLACK_MS) return null;
      const later = [...new Set([normalizePatchVersion(state.liveVersion), normalizePatchVersion(state.betaVersion)])]
        .filter(v => v && comparePatchVersion(v, newestVersion) > 0)
        .sort(comparePatchVersion);
      for (let i = later.length - 1; i >= 0; i--) {
        if (season.start >= newestStart + PATCH_CYCLE_MS * (i + 1) - PATCH_CYCLE_SLACK_MS) return `~${later[i]}`;
      }
      return '';
    }

    function formatSeasonDateWithPatch(season) {
      const date = formatSeasonDate(season?.start);
      const patch = patchVersionForSeason(season);
      return patch ? `${date} (${patch})` : date;
    }

    function buildSeasonEntries(index, opts={}) {
      const now = Date.now();
      const version = opts.version || state.version;
      const channel = opts.channel || 'live';
      const includeAll = Boolean(opts.includeAll);
      const rows = Object.entries(index || {})
        .filter(([id,m]) => seasonMatchesEndgame(id,m))
        .map(([id,meta]) => ({id:String(id), meta, version, channel, isBeta:channel==='beta', ...periodFor(meta)}))
        .filter(x => Number.isFinite(x.start) && (includeAll || x.start <= now + 86400000))
        .sort((a,b) => b.start - a.start || Number(b.id) - Number(a.id));

      const byPeriod = new Map();
      for (const row of rows) {
        const key = `${row.start}|${Number.isFinite(row.end) ? row.end : ''}`;
        const prev = byPeriod.get(key);
        if (!prev || (row.hasLive && !prev.hasLive) || row.id.length > prev.id.length) byPeriod.set(key, row);
      }
      return [...byPeriod.values()].sort((a,b) => b.start - a.start || Number(b.id) - Number(a.id));
    }

    function mergeLiveAndBetaSeasons(liveIndex, liveVersion, betaIndex, betaVersion) {
      const now = Date.now();
      const liveRows = buildSeasonEntries(liveIndex, {version:liveVersion, channel:'live'});
      const liveIds = new Set(liveRows.map(x=>x.id));
      const liveWindows = new Set(liveRows.map(x=>`${x.start}|${Number.isFinite(x.end)?x.end:''}`));
      const betaRows = betaIndex && betaVersion && betaVersion !== liveVersion
        ? buildSeasonEntries(betaIndex, {version:betaVersion, channel:'beta', includeAll:true})
            .filter(x => x.start > now && !liveIds.has(x.id) && !liveWindows.has(`${x.start}|${Number.isFinite(x.end)?x.end:''}`))
        : [];
      // Future beta nearest first, then current/history newest first.
      betaRows.sort((a,b)=>a.start-b.start || Number(a.id)-Number(b.id));
      liveRows.sort((a,b)=>b.start-a.start || Number(b.id)-Number(a.id));
      return [...betaRows, ...liveRows];
    }

    function seasonTagsHtml(s) {
      const tags=[];
      if (s?.id === state.currentSeasonId) tags.push(`<span class="season-tag current">${escapeHtml(t('current'))}</span>`);
      if (s?.isBeta) tags.push(`<span class="season-tag beta">Beta</span>`);
      return tags.join('');
    }

    function closeSeasonMenu() {
      if (!els.seasonMenu || !els.seasonDropdown || !els.seasonTrigger) return;
      els.seasonMenu.hidden = true;
      els.seasonDropdown.classList.remove('open');
      els.seasonTrigger.setAttribute('aria-expanded','false');
    }

    function openSeasonMenu() {
      if (!els.seasonMenu || !els.seasonDropdown || !els.seasonTrigger || els.seasonTrigger.disabled) return;
      els.seasonMenu.hidden = false;
      els.seasonDropdown.classList.add('open');
      els.seasonTrigger.setAttribute('aria-expanded','true');
      requestAnimationFrame(()=>{
        const selected=els.seasonMenu.querySelector('.season-option.selected');
        if (selected) selected.scrollIntoView({block:'nearest'});
      });
    }

    function renderSeasonPicker() {
      const seasons = state.seasons || [];
      els.seasonPicker.hidden = !seasons.length;
      if (!seasons.length) {
        closeSeasonMenu();
        return;
      }
      const nativeOptionHtml = (s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(`${formatSeasonDateWithPatch(s)} · ${s.id}`)}</option>`;
      const beta = seasons.filter(s=>s.isBeta);
      const live = seasons.filter(s=>!s.isBeta);
      const betaLabel = state.lang==='th' ? 'อนาคต / Beta' : 'Future / Beta';
      const liveLabel = state.lang==='th' ? 'ปัจจุบัน / ย้อนหลัง' : 'Live / History';
      els.seasonSelect.innerHTML = `${beta.length ? `<optgroup label="${escapeHtml(betaLabel)}">${beta.map(nativeOptionHtml).join('')}</optgroup>` : ''}<optgroup label="${escapeHtml(liveLabel)}">${live.map(nativeOptionHtml).join('')}</optgroup>`;
      if (seasons.some(x => x.id === String(state.seasonId))) els.seasonSelect.value = String(state.seasonId);

      const renderGroup = (label, rows) => rows.length ? `
        <div class="season-group-label">${escapeHtml(label)}</div>
        ${rows.map(s=>`<button type="button" class="season-option ${s.id===String(state.seasonId)?'selected':''}" role="option" aria-selected="${s.id===String(state.seasonId)?'true':'false'}" data-season-id="${escapeHtml(s.id)}">
          <span class="season-option-date">${escapeHtml(formatSeasonDateWithPatch(s))}</span>
          <span class="season-option-id">${escapeHtml(s.id)}</span>
          <span class="season-option-tags">${seasonTagsHtml(s)}</span>
        </button>`).join('')}` : '';
      if (els.seasonMenu) els.seasonMenu.innerHTML = `${renderGroup(betaLabel,beta)}${renderGroup(liveLabel,live)}`;

      const meta = seasons.find(x => x.id === String(state.seasonId));
      if (meta) {
        const endText = Number.isFinite(meta.end) ? formatSeasonDate(meta.end) : '—';
        els.seasonPeriod.textContent = `${formatSeasonDateWithPatch(meta)} → ${endText}${meta.isBeta ? ' · Beta' : ''}`;
        if (els.seasonTriggerDate) els.seasonTriggerDate.textContent = formatSeasonDateWithPatch(meta);
        if (els.seasonTriggerId) els.seasonTriggerId.textContent = meta.id;
        if (els.seasonTriggerBadge) els.seasonTriggerBadge.innerHTML = seasonTagsHtml(meta);
      } else {
        els.seasonPeriod.textContent = '—';
        if (els.seasonTriggerDate) els.seasonTriggerDate.textContent = '—';
        if (els.seasonTriggerId) els.seasonTriggerId.textContent = '—';
        if (els.seasonTriggerBadge) els.seasonTriggerBadge.innerHTML = '';
      }
    }

    async function fetchSeasonDetailCached(version, seasonId, type=state.endgameType) {
      const key = `${type}|${version}|${seasonId}`;
      if (state.seasonDetailCache.has(key)) return state.seasonDetailCache.get(key);
      const promise = fetchSeasonDetail(version, seasonId, type).catch(err => {
        state.seasonDetailCache.delete(key);
        throw err;
      });
      state.seasonDetailCache.set(key, promise);
      return promise;
    }

    async function fetchSeasonDetail(version, seasonId, type=state.endgameType) {
      let lastErr;
      const kind = type === 'shiyu' ? 'shiyu' : 'boss';
      for (const lang of ['en','zh','ja']) {
        try { return await nanokaJson(`zzz/${encodeURIComponent(version)}/${lang}/${kind}/${seasonId}.json`); }
        catch (e) { lastErr = e; }
      }
      throw lastErr || new Error(state.lang === 'th' ? 'ไม่พบรายละเอียด Season' : 'Season detail not found');
    }

    async function fetchSeasonDetailLanguage(version, seasonId, lang) {
      const key = `${version}|${seasonId}|${lang}`;
      if (localizedSeasonDetailCache.has(key)) return localizedSeasonDetailCache.get(key);
      const promise = fetchJson(`${NANOKA}/zzz/${encodeURIComponent(version)}/${lang}/boss/${seasonId}.json`).catch(err=>{ localizedSeasonDetailCache.delete(key); throw err; });
      localizedSeasonDetailCache.set(key,promise);
      return promise;
    }

    function hasThaiText(value) { return /[\u0E00-\u0E7F]/.test(String(value || '')); }

    function saveBuffTranslation(cacheKey, translated) {
      persistentBuffTranslations[cacheKey] = translated;
      try { localStorage.setItem('zzzDaBuffTranslationsV2', JSON.stringify(persistentBuffTranslations)); } catch (_) {}
      return translated;
    }

    async function translateGoogleGtx(clean) {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=th&dt=t&q=${encodeURIComponent(clean)}`;
      const res = await fetch(url, {method:'GET'});
      if (!res.ok) throw new Error(`Google GTX ${res.status}`);
      const json = await res.json();
      const translated = Array.isArray(json?.[0])
        ? json[0].map(seg => Array.isArray(seg) ? String(seg[0] || '') : '').join('').trim()
        : '';
      if (!translated || translated === clean) throw new Error('Google GTX empty/untranslated');
      return translated;
    }

    function splitUtf8Chunks(text, maxBytes=450) {
      const input = String(text || '').trim();
      if (!input) return [];
      const encoder = new TextEncoder();
      if (encoder.encode(input).length <= maxBytes) return [input];
      const chunks=[];
      let rest=input;
      while (rest) {
        let lo=1, hi=rest.length, best=1;
        while (lo<=hi) {
          const mid=(lo+hi)>>1;
          if (encoder.encode(rest.slice(0,mid)).length<=maxBytes) { best=mid; lo=mid+1; } else hi=mid-1;
        }
        let cut=best;
        const candidate=rest.slice(0,best);
        const boundary=Math.max(candidate.lastIndexOf('\n'),candidate.lastIndexOf('. '),candidate.lastIndexOf('; '),candidate.lastIndexOf(', '),candidate.lastIndexOf(' '));
        if (boundary > Math.floor(best*0.55)) cut=boundary+1;
        chunks.push(rest.slice(0,cut).trim());
        rest=rest.slice(cut).trim();
      }
      return chunks.filter(Boolean);
    }

    async function translateMyMemory(clean) {
      const parts=splitUtf8Chunks(clean,450);
      const translated=[];
      for (const part of parts) {
        const url=`https://api.mymemory.translated.net/get?q=${encodeURIComponent(part)}&langpair=en%7Cth&mt=1`;
        const res=await fetch(url,{method:'GET'});
        if (!res.ok) throw new Error(`MyMemory ${res.status}`);
        const json=await res.json();
        const value=String(json?.responseData?.translatedText || json?.matches?.[0]?.translation || '').trim();
        if (!value || value===part) throw new Error('MyMemory empty/untranslated');
        translated.push(value);
      }
      return translated.join(' ').trim();
    }

    async function translateTextToThai(text) {
      const clean = cleanBuffText(text);
      if (!clean || hasThaiText(clean)) return {text:clean,kind:'native-th'};
      const cacheKey = `en>th|${clean}`;
      const cached = persistentBuffTranslations[cacheKey];
      if (cached) {
        if (typeof cached === 'string') return {text:cached,kind:'cache'};
        if (cached?.text) return cached;
      }

      try {
        const translated=await translateGoogleGtx(clean);
        const item={text:translated,kind:'google-gtx'};
        saveBuffTranslation(cacheKey,item);
        return item;
      } catch (googleErr) {
        console.warn('Google GTX translation failed',googleErr);
      }

      const translated=await translateMyMemory(clean);
      const item={text:translated,kind:'mymemory'};
      saveBuffTranslation(cacheKey,item);
      return item;
    }

    async function fetchNativeThaiSeason(version, seasonId) {
      let lastErr;
      for (const code of ['th','th-th']) {
        try {
          const detail=await fetchSeasonDetailLanguage(version,seasonId,code);
          return detail;
        } catch (err) { lastErr=err; }
      }
      throw lastErr || new Error('Thai season payload unavailable');
    }

    async function ensureThaiSelectableBuffs(boss) {
      if (!boss || !Array.isArray(boss.selectableBuffs) || !boss.selectableBuffs.length) return [];
      boss.localizedSelectableBuffs ||= {};
      if (Array.isArray(boss.localizedSelectableBuffs.th)) return boss.localizedSelectableBuffs.th;
      const promiseKey = `${state.activeSeasonVersion || state.version}|${state.seasonId}|${state.activeMode}|${boss.zoneId}|${boss.monsterId}`;
      if (buffTranslationPromises.has(promiseKey)) return buffTranslationPromises.get(promiseKey);
      const promise = (async()=>{
        // 1) Prefer a native Thai DA payload if Nanoka exposes one.
        try {
          const thDetail = await fetchNativeThaiSeason(state.activeSeasonVersion || state.version,state.seasonId);
          const picked = chooseDaModes(thDetail);
          const mode = state.activeMode === 'hard' ? picked.hard : picked.normal;
          const zone = mode?.zone?.[String(boss.zoneId)] || Object.values(mode?.zone || {}).find(z=>Number(z?.stage_num)===Number(boss.stage));
          const nativeThai = normalizeBuffCollection(zone?.selectable_buff);
          if (nativeThai.length && nativeThai.some(x=>hasThaiText(x.title)||hasThaiText(x.desc))) {
            boss.localizedSelectableBuffs.th=nativeThai; boss.buffTranslationKind='native-th'; return nativeThai;
          }
        } catch (_) {}

        // 2) Browser-direct free translation: Google GTX first, MyMemory if Google fails.
        try {
          const translated=[];
          let overallKind='google-gtx';
          for (const buff of boss.selectableBuffs) {
            const [titleResult,descResult] = await Promise.all([translateTextToThai(buff.title),translateTextToThai(buff.desc)]);
            if (titleResult.kind==='mymemory' || descResult.kind==='mymemory') overallKind='mymemory';
            translated.push({...buff,title:titleResult.text,desc:descResult.text});
          }
          boss.localizedSelectableBuffs.th=translated; boss.buffTranslationKind=overallKind; return translated;
        } catch (err) {
          console.warn('Thai buff translation unavailable',err);
          boss.localizedSelectableBuffs.th=boss.selectableBuffs; boss.buffTranslationKind='fallback-en'; return boss.selectableBuffs;
        } finally { buffTranslationPromises.delete(promiseKey); }
      })();
      buffTranslationPromises.set(promiseKey,promise);
      const result = await promise;
      if (state.lang==='th' && state.bosses[state.selectedBossIndex]===boss) renderBossDetails();
      return result;
    }

    function zoneMapSize(mode){ return Object.keys(mode?.zone || {}).length; }
    function chooseDaModes(detail) {
      if (Array.isArray(detail.modes) && detail.modes.length) {
        const modes = detail.modes.filter(m => zoneMapSize(m) > 0);
        let normal = modes.find(m => Number(m.zone_type) === 1001 && zoneMapSize(m) >= 3);
        if (!normal) normal = modes.filter(m => Number(m.zone_type) !== 1002).sort((a,b)=>zoneMapSize(b)-zoneMapSize(a))[0] || null;
        if (!normal) normal = [...modes].sort((a,b)=>zoneMapSize(b)-zoneMapSize(a))[0] || null;

        // Nanoka exposes the extra/complex Deadly Assault challenge as zone_type 1002.
        // Its HP/score adjustment table is normally stored at boss_adjust 1301...
        let hard = modes.find(m => Number(m.zone_type) === 1002) || null;
        if (!hard && modes.length > 1) {
          hard = modes
            .filter(m => m !== normal)
            .sort((a,b)=>zoneMapSize(a)-zoneMapSize(b))[0] || null;
        }
        return {normal, hard};
      }
      return {
        normal:{id:detail.id, zone_type:detail.zone_type || 1001, zone:detail.zone || {}},
        hard:null
      };
    }

    function extractRates(detail, mode) {
      const adjust = detail.boss_adjust || {};
      let base = Number(mode?.zone_type || detail.zone_type || 1001);
      if (base === 1002 && adjust['1301']) base = 1301;
      const rates = [];
      for (let i=0; i<100; i++) {
        const row = adjust[String(base+i)];
        if (!row) break;
        const hp = Number(row.hp), points = Number(row.points);
        if (!Number.isFinite(hp) || !Number.isFinite(points)) break;
        rates.push({hp, points, atk:Number(row.atk || 0)});
      }
      if (!rates.length && base !== 1001) {
        for (let i=0;i<100;i++) {
          const row = adjust[String(1001+i)];
          if (!row) break;
          rates.push({hp:Number(row.hp||0),points:Number(row.points||0),atk:Number(row.atk||0)});
        }
      }
      return rates.filter(r => r.hp > 0 && r.points >= 0);
    }

    function firstBossMonster(zone) {
      const rooms = Object.entries(zone.layer_room || {}).sort(([a],[b])=>Number(a)-Number(b));
      const monsters = [];
      for (const [,room] of rooms) {
        for (const [slot,m] of Object.entries(room.monster_list || {})) {
          monsters.push({slot, room, monster:m});
        }
      }
      monsters.sort((a,b)=>Number(b.monster?.stats?.hp || 0)-Number(a.monster?.stats?.hp || 0));
      return monsters[0] || null;
    }

    function firstRoomBoss(room) {
      const monsters=Object.entries(room?.monster_list || {}).map(([slot,monster])=>({slot,monster}));
      monsters.sort((a,b)=>Number(b.monster?.stats?.hp || 0)-Number(a.monster?.stats?.hp || 0));
      return monsters[0] || null;
    }

    function shiyuZoneEntries(detail) {
      const raw = detail?.zone ?? detail?.zones ?? null;
      const entries = [];
      const seen = new Set();
      const add = (id, zone) => {
        if (!zone || typeof zone !== 'object') return;
        const looksLikeZone = ('layer_room' in zone) || ('stage_num' in zone) || ('child' in zone) || ('monster_level' in zone);
        if (!looksLikeZone) return;
        const key = String(id ?? zone.id ?? zone.zone_id ?? entries.length);
        const sig = `${key}|${String(zone.name || '')}|${String(zone.stage_num ?? '')}`;
        if (seen.has(sig)) return;
        seen.add(sig);
        entries.push([key, zone]);
      };

      if (Array.isArray(raw)) raw.forEach((zone,i)=>add(zone?.id ?? zone?.zone_id ?? i, zone));
      else if (raw && typeof raw === 'object') Object.entries(raw).forEach(([id,zone])=>add(id,zone));

      // Compatibility fallback for payload variants that wrap zones in modes/phases.
      if (!entries.length && Array.isArray(detail?.modes)) {
        detail.modes.forEach(mode => {
          const z = mode?.zone ?? mode?.zones;
          if (Array.isArray(z)) z.forEach((zone,i)=>add(zone?.id ?? zone?.zone_id ?? i,zone));
          else if (z && typeof z === 'object') Object.entries(z).forEach(([id,zone])=>add(id,zone));
        });
      }
      return entries;
    }

    function extractShiyuBosses(detail) {
      const zoneEntries = shiyuZoneEntries(detail);
      if (!zoneEntries.length) return [];

      const byId = new Map();
      zoneEntries.forEach(([id,zone]) => {
        byId.set(String(id), zone);
        if (zone?.id != null) byId.set(String(zone.id), zone);
        if (zone?.zone_id != null) byId.set(String(zone.zone_id), zone);
      });

      // The user-facing Shiyu view only cares about the FINAL stage.
      // Pick the highest explicit stage_num; child zones commonly use stage_num=0,
      // so they are resolved through the final parent's `child` list below.
      const staged = zoneEntries.filter(([,z]) => Number(z?.stage_num || 0) > 0);
      const maxStage = staged.length ? Math.max(...staged.map(([,z])=>Number(z.stage_num || 0))) : 0;
      const finalParents = staged.length
        ? staged.filter(([,z]) => Number(z?.stage_num || 0) === maxStage)
        : [zoneEntries[zoneEntries.length - 1]];

      const roomRows = [];
      const roomSeen = new Set();
      const pushRooms = (zoneId, zone, stageHint=maxStage, depth=0) => {
        if (!zone || depth > 8) return;
        const roomsRaw = zone.layer_room ?? zone.layerRoom ?? zone.rooms ?? null;
        const rooms = Array.isArray(roomsRaw)
          ? roomsRaw.map((room,i)=>[String(room?.id ?? room?.room_id ?? i+1),room])
          : (roomsRaw && typeof roomsRaw === 'object' ? Object.entries(roomsRaw) : []);
        rooms.sort(([a],[b]) => Number(a)-Number(b));
        for (const [roomId,room] of rooms) {
          const key = `${String(zoneId)}|${String(roomId)}`;
          if (roomSeen.has(key)) continue;
          roomSeen.add(key);
          roomRows.push({zoneId:String(zoneId), zone, roomId:String(roomId), room, stage:Number(zone?.stage_num || stageHint || 0)});
        }

        const children = Array.isArray(zone.child) ? zone.child : (Array.isArray(zone.children) ? zone.children : []);
        for (const childId of children) {
          const child = byId.get(String(childId));
          if (child) pushRooms(String(childId), child, Number(zone?.stage_num || stageHint || 0), depth+1);
        }
      };

      // Prefer the final stage and all of its three child rooms/sub-zones.
      finalParents
        .sort(([,a],[,b]) => (Number(b?.child?.length || 0)-Number(a?.child?.length || 0)) || (Object.keys(b?.layer_room || {}).length-Object.keys(a?.layer_room || {}).length))
        .forEach(([id,zone]) => pushRooms(id,zone,maxStage));

      // Some payloads store final-stage sub-zones as separate zone rows without a
      // usable child link. If the parent yielded nothing, take rooms from zones
      // carrying the same highest stage number.
      if (!roomRows.length && maxStage > 0) {
        zoneEntries.filter(([,z])=>Number(z?.stage_num || 0)===maxStage).forEach(([id,z])=>pushRooms(id,z,maxStage));
      }

      // Last-resort compatibility: if the current payload omits stage_num on all
      // child zones, use the last three room-bearing zones in source order.
      if (!roomRows.length) {
        const roomBearing = zoneEntries.filter(([,z])=>{
          const r=z?.layer_room ?? z?.layerRoom ?? z?.rooms;
          return Array.isArray(r) ? r.length : Boolean(r && typeof r==='object' && Object.keys(r).length);
        });
        roomBearing.slice(-3).forEach(([id,z])=>pushRooms(id,z,maxStage));
      }

      const rows=[];
      roomRows.forEach((item,idx)=>{
        const hit=firstRoomBoss(item.room);
        if (!hit?.monster) return;
        const m=hit.monster;
        const hp=Number(m.stats?.hp ?? m.stats?.HP ?? m.hp ?? 0);
        if (!Number.isFinite(hp) || hp<=0) return;
        rows.push({
          zoneId:item.zoneId, roomId:item.roomId, roomIndex:idx+1,
          stage:Number(item.stage || maxStage || 0), name:m.name || item.zone?.name || `Stage ${item.stage || maxStage || ''}`,
          zoneName:item.zone?.name || '', baseHp:hp, maxHp:Math.floor(hp), image:resolveImage(m.image || item.room?.monster_icon || ''),
          level:Number(item.zone?.monster_level || 0), monsterId:Number(m.id || 0), element:m.element || null,
          defense:Number(m.stats?.defence ?? m.stats?.defense), attack:Number(m.stats?.attack), daze:Number(m.stats?.stun ?? m.stats?.daze)
        });
      });

      // A final Shiyu stage currently has three sub-rooms. Keep source order and
      // cap the focused view to those three, while older formats with fewer rooms
      // continue to work naturally.
      return rows.slice(0,3).map((row,i)=>({...row,roomIndex:i+1}));
    }

    function resolveImage(path) {
      if (!path) return '';
      if (/^https?:\/\//.test(path)) return path;
      const last = String(path).split('/').pop() || '';
      const stem = last.replace(/\.[^.]+$/, '');
      return stem ? `${NANOKA}/assets/zzz/${stem}.webp` : '';
    }

    function normalizeBuffCollection(raw) {
      const out = [];
      const seen = new Set();
      const walk = (value, key='') => {
        if (value == null) return;
        if (Array.isArray(value)) {
          value.forEach((v,i)=>walk(v, key ? `${key}.${i}` : String(i)));
          return;
        }
        if (typeof value !== 'object') return;

        const title = value.title ?? value.name ?? value.buff_name ?? value.buffName ?? '';
        const desc = value.desc ?? value.description ?? value.text ?? value.detail ?? '';
        if (String(title || '').trim() || String(desc || '').trim()) {
          const sig = `${String(title).trim()}\u0000${String(desc).trim()}`;
          if (!seen.has(sig)) {
            seen.add(sig);
            out.push({key:String(key || value.id || ''), title:String(title || ''), desc:String(desc || '')});
          }
          return;
        }
        Object.entries(value).forEach(([k,v])=>walk(v, key ? `${key}.${k}` : k));
      };
      walk(raw);
      return out;
    }

    function extractBosses(detail, mode, rates) {
      const hpRate = totalHpRate(rates);
      return Object.entries(mode.zone || {})
        .map(([zoneId,zone]) => {
          const hit = firstBossMonster(zone);
          if (!hit) return null;
          const m = hit.monster;
          const baseHp = Number(m.stats?.hp || 0);
          const maxHp = Math.floor(baseHp * hpRate / 10000);
          const lastRate = rates[rates.length - 1] || {atk:0};
          const baseAttack = Number(m.stats?.attack || 0);
          const attack = Math.floor(baseAttack * (1 + Number(lastRate.atk || 0) / 10000));
          const img = resolveImage(m.image || hit.room?.monster_icon || '');
          return {
            zoneId,
            stage:Number(zone.stage_num || 0),
            name:m.name || zone.name || `Stage ${zone.stage_num || ''}`,
            zoneName:zone.name || '',
            baseHp,
            maxHp,
            image:img,
            level:Number(zone.monster_level || 0),
            defense:Number(m.stats?.defence),
            attack,
            daze:Number(m.stats?.stun),
            monsterId:Number(m.id || 0),
            element:m.element || null,
            damageRes:null,
            rawMonsterId:null,
            stageWeakness: hit.room?.monster_weakness || {},
            stageResistance: hit.room?.monster_resistance || hit.room?.monster_resist || hit.room?.monster_resistances || {},
            zoneBuffs: normalizeBuffCollection(zone.layer_buff),
            selectableBuffs: normalizeBuffCollection(zone.selectable_buff),
          };
        })
        .filter(Boolean)
        .sort((a,b)=>(a.stage-b.stage) || Number(a.zoneId)-Number(b.zoneId));
    }

    function buildModeData(detail, mode, key) {
      if (!mode) return null;
      const rates = extractRates(detail, mode);
      if (!rates.length) return null;
      const bosses = extractBosses(detail, mode, rates);
      if (!bosses.length) return null;
      return {key, mode, rates, bosses};
    }

    function renderModeSwitch() {
      if (isShiyuMode()) { els.modeSwitch.hidden=true; return; }
      const hasHard = Boolean(state.modes.hard);
      els.modeSwitch.hidden = !hasHard;
      els.normalModeBtn.classList.toggle('active', state.activeMode === 'normal');
      els.hardModeBtn.classList.toggle('active', state.activeMode === 'hard');
      els.hardModeBtn.hidden = !hasHard;
    }

    function activateMode(key) {
      if (isShiyuMode()) return;
      const target = state.modes[key];
      if (!target) return;
      state.activeMode = key;
      state.rates = target.rates;
      state.bosses = target.bosses;
      state.selectedBossIndex = 0;
      renderModeSwitch();
      setSource(`${state.activeSeasonVersion || state.version}${state.activeSeasonChannel === 'beta' ? ' · Beta' : ''}${key === 'hard' ? ' · Hard' : ''}`);
      renderBosses();
      updateSeasonInfo();
      if (els.historyModeSelect) {
        els.historyModeSelect.value = key;
        refreshHistoryBossOptions();
      }
      calculate();
    }

    async function applyShiyuSeasonDetail(seasonId, detail) {
      const bosses=extractShiyuBosses(detail);
      if (!bosses.length) throw new Error(state.lang==='th' ? 'Season นี้ไม่มีข้อมูล HP ของศัตรู Shiyu ที่อ่านได้' : 'This season has no readable Shiyu enemy HP data');
      state.seasonId=String(seasonId);
      state.seasonMeta=state.seasons.find(x=>x.id===String(seasonId)) || null;
      state.activeSeasonVersion=state.seasonMeta?.version || state.version;
      state.activeSeasonChannel=state.seasonMeta?.channel || 'live';
      state.modes={normal:{key:'shiyu',mode:{zone:detail.zone || {}},rates:[],bosses},hard:null};
      state.source='nanoka'; state.activeMode='normal'; state.rates=[]; state.bosses=bosses; state.selectedBossIndex=0;
      renderModeSwitch(); setSource(`${state.activeSeasonVersion || state.version}${state.activeSeasonChannel==='beta'?' · Beta':''} · Shiyu`);
      renderSeasonPicker(); renderBosses(); updateSeasonInfo();
      if (els.historyModeSelect) els.historyModeSelect.value='normal';
      refreshHistoryBossOptions();
      els.historyContent.innerHTML=`<div class="history-empty"><strong>${escapeHtml(tr('พร้อมเทียบ Season นี้','Ready to compare this Season'))}</strong>${escapeHtml(tr('เลือกศัตรูแล้วกด “สแกนย้อนหลังทั้งหมด” เพื่อดู HP inflation','Select an enemy and click “Scan all history” to view HP inflation'))}</div>`;
      setHistoryStatus(tr('พร้อมสแกนย้อนหลัง','Ready to scan'));
    }

    async function applySeasonDetail(seasonId, detail, preferredMode='normal') {
      if (isShiyuMode()) return applyShiyuSeasonDetail(seasonId, detail);
      const picked = chooseDaModes(detail);
      const normalData = buildModeData(detail, picked.normal, 'normal');
      const hardData = buildModeData(detail, picked.hard, 'hard');
      if (!normalData) throw new Error(state.lang==='th' ? 'Season นี้ไม่มี Normal DA + boss_adjust curve ที่อ่านได้' : 'This season has no readable Normal DA + boss_adjust curve');

      state.seasonId = String(seasonId);
      state.seasonMeta = state.seasons.find(x => x.id === String(seasonId)) || null;
      state.activeSeasonVersion = state.seasonMeta?.version || state.version;
      state.activeSeasonChannel = state.seasonMeta?.channel || 'live';
      state.modes = {normal:normalData, hard:hardData};
      state.source = 'nanoka';
      state.activeMode = preferredMode === 'hard' && hardData ? 'hard' : 'normal';
      const active = state.modes[state.activeMode];
      state.rates = active.rates;
      state.bosses = active.bosses;
      state.selectedBossIndex = 0;

      renderModeSwitch();
      setSource(`${state.activeSeasonVersion || state.version}${state.activeSeasonChannel === 'beta' ? ' · Beta' : ''}${state.activeMode === 'hard' ? ' · Hard' : ''}`);
      renderSeasonPicker();
      renderBosses();
      updateSeasonInfo();
      els.historyModeSelect.value = isShiyuMode() ? 'normal' : state.activeMode;
      refreshHistoryBossOptions();
      els.historyContent.innerHTML = `<div class="history-empty"><strong>${escapeHtml(tr('พร้อมเทียบ Season นี้','Ready to compare this Season'))}</strong>${escapeHtml(tr('เลือกบอสแล้วกด “สแกนย้อนหลังทั้งหมด” เพื่อดู HP inflation','Select a boss and click “Scan all history” to view HP inflation'))}</div>`;
      setHistoryStatus(tr('พร้อมสแกนย้อนหลัง','Ready to scan'));
      calculate();
      void enrichBossResistanceData();
    }

    async function loadSeasonById(seasonId, preferredMode='normal', loadContext=null) {
      if (!state.version || !seasonId) return false;
      const id = String(seasonId);
      const requestType = loadContext?.type || state.endgameType;
      const isStale = () => Boolean(loadContext) && (
        loadContext.token !== state.dataLoadToken ||
        state.endgameType !== requestType
      );

      setStatus('', state.lang==='th' ? `กำลังโหลด ${requestType==='shiyu'?'Shiyu':'DA'} ${id}…` : `Loading ${requestType==='shiyu'?'Shiyu':'DA'} ${id}…`);
      els.seasonSelect.disabled = true;
      if (els.seasonTrigger) els.seasonTrigger.disabled = true;
      closeSeasonMenu();

      try {
        const seasonRow = state.seasons.find(x => x.id === id) || null;
        const version = seasonRow?.version || state.version;
        const detail = await fetchSeasonDetailCached(version, id, requestType);

        // A user may have switched DA ↔ Shiyu while the detail request was in flight.
        if (isStale()) return false;

        await applySeasonDetail(id, detail, preferredMode);
        if (isStale()) return false;

        const isCurrent = id === state.currentSeasonId;
        const isBeta = seasonRow?.isBeta === true;
        const hardData = requestType!=='shiyu' && Boolean(state.modes.hard);
        const kind = isBeta ? 'Beta' : (isCurrent ? t('currentData') : t('historicalData'));
        setStatus('ok', `${kind} · ${version} · ${id}${hardData ? ' · Hard ✓' : ''}`);
        showError('');
        return true;
      } catch (err) {
        if (isStale()) return false;
        console.error(err);
        setStatus('err', state.lang==='th' ? `โหลด ${requestType==='shiyu'?'Shiyu':'DA'} ${id} ไม่สำเร็จ` : `Failed to load ${requestType==='shiyu'?'Shiyu':'DA'} ${id}`);
        showError(state.lang==='th' ? `โหลด Season ${id} ไม่สำเร็จ: ${err.message || err}` : `Failed to load Season ${id}: ${err.message || err}`);
        throw err;
      } finally {
        // Only the currently active foreground load may re-enable these controls.
        if (!isStale()) {
          els.seasonSelect.disabled = false;
          if (els.seasonTrigger) els.seasonTrigger.disabled = false;
        }
      }
    }

    async function loadNanoka() {
      const requestType = state.endgameType;
      const requestToken = ++state.dataLoadToken;
      const isStale = () => (
        requestToken !== state.dataLoadToken ||
        state.endgameType !== requestType
      );

      setStatus('', t('loading'));
      showError('');
      els.refreshBtn.disabled = true;

      try {
        const manifest = await nanokaJson('manifest.json');
        if (isStale()) return;

        const zzz = manifest.zzz || {};
        const liveVersion = zzz.live || zzz.latest;
        const betaVersion = zzz.latest || liveVersion;
        if (!liveVersion) throw new Error(tr('manifest ไม่มี zzz.live / zzz.latest','manifest has no zzz.live / zzz.latest'));

        const indexKind = requestType === 'shiyu' ? 'shiyu' : 'boss';
        const liveIndex = await nanokaJson(`zzz/${encodeURIComponent(liveVersion)}/${indexKind}.json`);
        if (isStale()) return;

        let betaIndex = null;
        if (betaVersion && betaVersion !== liveVersion) {
          try {
            betaIndex = await nanokaJson(`zzz/${encodeURIComponent(betaVersion)}/${indexKind}.json`);
          } catch (err) {
            if (!isStale()) console.warn(`Beta ${requestType==='shiyu'?'Shiyu Defense':'Deadly Assault'} index unavailable`, err);
          }
        }
        if (isStale()) return;

        const current = chooseCurrentSeason(liveIndex);
        if (!current) {
          throw new Error(requestType==='shiyu'
            ? tr('หา Shiyu Defense Critical Node ปัจจุบันไม่เจอ','Current Shiyu Defense Critical Node season not found')
            : tr('หา Deadly Assault season ปัจจุบันไม่เจอ','Current Deadly Assault season not found'));
        }

        // From this point on, only the latest mode/load is allowed to update state.
        if (isStale()) return;

        state.version = liveVersion;
        state.liveVersion = liveVersion;
        state.betaVersion = betaVersion;
        state.activeSeasonVersion = liveVersion;
        state.activeSeasonChannel = 'live';
        state.seasonIndex = liveIndex;
        state.seasons = mergeLiveAndBetaSeasons(liveIndex, liveVersion, betaIndex, betaVersion);
        state.currentSeasonId = String(current.id);

        // Ensure the season chosen as current is always present in the selector,
        // even if another internal ID shares exactly the same publish window.
        if (!state.seasons.some(x => x.id === state.currentSeasonId)) {
          const currentRow = {id:state.currentSeasonId, meta:current.meta, version:liveVersion, channel:'live', isBeta:false, ...periodFor(current.meta)};
          const sameWindow = state.seasons.findIndex(x => x.start === currentRow.start && x.end === currentRow.end);
          if (sameWindow >= 0) state.seasons[sameWindow] = currentRow;
          else state.seasons.push(currentRow);
          state.seasons.sort((a,b)=>b.start-a.start || Number(b.id)-Number(a.id));
        }

        state.historyCache.clear();
        renderSeasonPicker();

        // Browser-only automatic patch calendar update. Do not block DA/Shiyu
        // data loading if HoYoLAB is slow or rejects CORS.
        refreshOfficialPatchCalendar().then(changed => {
          if (!changed || isStale()) return;
          renderSeasonPicker();
          updateSeasonInfo();
        }).catch(() => {});

        await loadSeasonById(current.id, 'normal', {token:requestToken, type:requestType});
        if (isStale()) return;
      } catch (err) {
        // Ignore errors from a request belonging to a mode that is no longer active.
        if (isStale()) return;

        console.error(err);
        state.source = 'fallback';
        state.rates = requestType === 'shiyu' ? [] : FALLBACK_RATES;
        state.bosses = [];
        state.modes = {normal:null, hard:null};
        state.activeMode = 'normal';
        state.selectedBossIndex = -1;
        state.seasons = [];
        state.currentSeasonId = null;
        els.seasonPicker.hidden = true;
        renderModeSwitch();
        setStatus('err', t('loadFailed'));
        setSource('Manual fallback');
        showError(requestType === 'shiyu'
          ? tr(`โหลดข้อมูล Shiyu ไม่สำเร็จ: ${err.message || err}`,`Failed to load Shiyu data: ${err.message || err}`)
          : tr(`โหลดข้อมูลอัตโนมัติไม่สำเร็จ: ${err.message || err} — ยังใช้โหมดกรอก Max HP เองด้านล่างได้`,`Automatic data load failed: ${err.message || err} — you can still use manual Max HP mode below.`));
        renderBosses();
        updateSeasonInfo();
        refreshHistoryBossOptions();
        calculate();
      } finally {
        // An older request must never unlock/overwrite UI owned by a newer request.
        if (!isStale()) els.refreshBtn.disabled = false;
      }
    }

    function updateSeasonInfo() {
      if (isShiyuMode()) {
        els.seasonBox.hidden = !state.seasonId;
        els.seasonId.textContent = state.seasonId || '—';
        els.scoreCap.textContent = `${state.bosses.length} ${t('mainEnemies')} · ${t('criticalNode')}`;
        if (els.seasonMetricLabel) els.seasonMetricLabel.textContent=t('mainEnemies');
        renderSeasonPicker(); return;
      }
      const cap = totalScoreCap();
      els.seasonBox.hidden = !(state.seasonId || cap);
      els.seasonId.textContent = state.seasonId ? `${state.seasonId}` : 'Manual';
      const modeText = state.activeMode === 'hard' ? 'Hard' : 'Normal';
      els.scoreCap.textContent = `${fmt(cap)} pts · ${state.rates.length} segments · ${modeText}`;
      if (els.seasonMetricLabel) els.seasonMetricLabel.textContent='HP Score Cap';
      renderSeasonPicker();
    }

    function normalizeBossName(value) {
      return String(value ?? '')
        .normalize('NFKC')
        .toLowerCase()
        .replace(/[–—−]/g, '-')
        .replace(/\s+/g, ' ')
        .trim();
    }

    function rawMonsterDbAtRef(ref='main', rawPath=NYX_RAW_PATH) {
      return `${NYX_RAW_ROOT}/${encodeURIComponent(ref)}/${rawPath}`;
    }

    async function getMonsterCatalog() {
      if (!monsterCatalogPromise) {
        monsterCatalogPromise = fetchJson(`${RAW_MONSTER_DB}/monsters.json`).catch(err => {
          monsterCatalogPromise = null;
          throw err;
        });
      }
      return monsterCatalogPromise;
    }

    async function getBetaRawSnapshot() {
      const base = rawMonsterDbAtRef('main', NYX_BETA_RAW_PATH);
      if (!betaMonsterCatalogPromise) {
        betaMonsterCatalogPromise = fetchJson(`${base}/monsters.json`).catch(err => {
          betaMonsterCatalogPromise = null;
          throw err;
        });
      }
      return {base, catalog:await betaMonsterCatalogPromise, rawPath:NYX_BETA_RAW_PATH};
    }

    async function getRawSnapshotAtRef(ref='main') {
      if (!ref || ref === 'main') {
        return {base:RAW_MONSTER_DB, catalog:await getMonsterCatalog(), rawPath:NYX_RAW_PATH};
      }
      if (!snapshotCatalogPromises.has(ref)) {
        const promise = (async () => {
          let lastError = null;
          // The repository renamed Database/Nanoka -> Database/GameData on 11 Jul 2026.
          // Historical commits therefore need both paths to remain readable.
          for (const rawPath of [NYX_RAW_PATH, NYX_LEGACY_RAW_PATH]) {
            const base = rawMonsterDbAtRef(ref, rawPath);
            try {
              const catalog = await fetchJson(`${base}/monsters.json`);
              return {base, catalog, rawPath};
            } catch (err) {
              lastError = err;
            }
          }
          throw lastError || new Error('Historical raw monster catalog not found');
        })().catch(err => {
          snapshotCatalogPromises.delete(ref);
          throw err;
        });
        snapshotCatalogPromises.set(ref, promise);
      }
      return snapshotCatalogPromises.get(ref);
    }

    function snapshotCutoffForSeason(meta) {
      const start = Number(meta?.start);
      const end = Number(meta?.end);
      if (!Number.isFinite(start)) return null;
      // Use a snapshot from roughly the first day of the DA rotation. This avoids
      // accidentally attaching today's monster stats to an old season while still
      // giving the data mirror time to publish that game version.
      let cutoff = start + 24 * 60 * 60 * 1000;
      if (Number.isFinite(end)) cutoff = Math.min(cutoff, end - 60 * 1000);
      return new Date(cutoff).toISOString();
    }

    function snapshotStorageKey(cutoff) {
      return `zzz-da-historical-res-v1:${String(cutoff || '').slice(0,10)}`;
    }

    function readStoredSnapshot(cutoff) {
      try {
        const raw = localStorage.getItem(snapshotStorageKey(cutoff));
        if (!raw) return null;
        const value = JSON.parse(raw);
        if (!/^[0-9a-f]{40}$/i.test(String(value?.ref || ''))) return null;
        return value;
      } catch (_) { return null; }
    }

    function writeStoredSnapshot(cutoff, value) {
      try { localStorage.setItem(snapshotStorageKey(cutoff), JSON.stringify(value)); } catch (_) {}
    }

    async function resolveHistoricalRawSnapshot(meta) {
      const cutoff = snapshotCutoffForSeason(meta);
      if (!cutoff) return null;
      const cacheKey = cutoff.slice(0,10);
      const stored = readStoredSnapshot(cutoff);
      if (stored) return stored;
      if (historicalSnapshotPromises.has(cacheKey)) return historicalSnapshotPromises.get(cacheKey);

      const promise = (async () => {
        const url = `${NYX_GITHUB_API}/commits?until=${encodeURIComponent(cutoff)}&per_page=1`;
        const res = await fetch(url, {cache:'no-store', headers:{Accept:'application/vnd.github+json'}});
        if (!res.ok) throw new Error(`GitHub snapshot ${res.status}`);
        const rows = await res.json();
        const commit = Array.isArray(rows) ? rows[0] : null;
        const ref = String(commit?.sha || '');
        if (!/^[0-9a-f]{40}$/i.test(ref)) return null;

        const commitDateRaw = commit?.commit?.committer?.date || commit?.commit?.author?.date || null;
        const commitDate = commitDateRaw ? Date.parse(commitDateRaw) : NaN;
        const seasonStart = Number(meta?.start);
        // Reject a very stale snapshot. The mirror updates frequently, so using a
        // commit >14 days older than the DA start would be misleading.
        if (Number.isFinite(commitDate) && Number.isFinite(seasonStart) && commitDate < seasonStart - 14*86400000) {
          return null;
        }
        const value = {ref, commitDate:Number.isFinite(commitDate) ? commitDate : null, cutoff};
        writeStoredSnapshot(cutoff, value);
        return value;
      })().catch(err => {
        console.warn('Historical RES snapshot lookup unavailable:', err);
        return null;
      });

      historicalSnapshotPromises.set(cacheKey, promise);
      return promise;
    }

    function findRawMonsterId(catalog, boss) {
      const target = normalizeBossName(boss?.name);
      if (!target || !catalog || typeof catalog !== 'object') return null;

      // Exact English-name match first. Nanoka detail is requested in EN first.
      for (const [id, meta] of Object.entries(catalog)) {
        if (normalizeBossName(meta?.en) === target) return id;
      }

      // Conservative fallback for punctuation/subtitle differences only.
      const candidates = Object.entries(catalog).filter(([,meta]) => {
        const name = normalizeBossName(meta?.en);
        return name && (name === target || name.replace(/\s*-\s*/g,' ') === target.replace(/\s*-\s*/g,' '));
      });
      return candidates.length === 1 ? candidates[0][0] : null;
    }

    function damageResFromRaw(raw, boss) {
      const info = raw?.monster_info;
      if (!info || typeof info !== 'object') return null;

      let monster = null;
      const wantedId = String(boss?.monsterId || '');
      if (wantedId && info[wantedId]) monster = info[wantedId];
      if (!monster && raw?.monster_id != null && info[String(raw.monster_id)]) monster = info[String(raw.monster_id)];
      if (!monster) monster = Object.values(info).find(x => x?.stats && typeof x.stats === 'object') || null;
      if (!monster?.stats) return null;

      const result = {};
      let found = 0;
      for (const [key] of ELEMENTS) {
        const field = `${key}_damage_res`;
        if (!Object.prototype.hasOwnProperty.call(monster.stats, field)) continue;
        const rawValue = Number(monster.stats[field]);
        if (!Number.isFinite(rawValue)) continue;
        // Game data stores resistance in basis points: 10000 = 100%.
        result[key] = rawValue / 100;
        found += 1;
      }
      return found ? result : null;
    }

    async function enrichBossResistanceData() {
      const seasonAtStart = String(state.seasonId || '');
      const token = ++state.resistanceLookupToken;
      const bossSets = [state.modes.normal?.bosses || [], state.modes.hard?.bosses || []];
      const bosses = [...new Set(bossSets.flat())];
      if (!bosses.length) return;

      const isBeta = state.activeSeasonChannel === 'beta';
      const isCurrent = !state.currentSeasonId || seasonAtStart === String(state.currentSeasonId);
      let snapshot = {ref:'main', commitDate:null, kind:isBeta ? 'beta' : 'current'};
      if (!isBeta && !isCurrent) {
        snapshot = await resolveHistoricalRawSnapshot(state.seasonMeta);
        if (!snapshot) {
          for (const boss of bosses) boss.resSnapshotKind = 'unavailable';
          if (token === state.resistanceLookupToken && seasonAtStart === String(state.seasonId || '')) renderBossDetails();
          return;
        }
        snapshot = {...snapshot, kind:'historical'};
      }

      let rawSnapshot;
      try {
        rawSnapshot = isBeta ? await getBetaRawSnapshot() : await getRawSnapshotAtRef(snapshot.ref);
      } catch (err) {
        console.warn('Supplemental monster RES database unavailable:', err);
        for (const boss of bosses) boss.resSnapshotKind = 'unavailable';
        if (token === state.resistanceLookupToken && seasonAtStart === String(state.seasonId || '')) renderBossDetails();
        return;
      }

      const catalog = rawSnapshot.catalog;
      const rawBase = rawSnapshot.base;
      await Promise.allSettled(bosses.map(async boss => {
        const rawId = findRawMonsterId(catalog, boss);
        if (!rawId) {
          boss.resSnapshotKind = snapshot.kind;
          boss.resSnapshotDate = snapshot.commitDate;
          boss.resSnapshotRef = snapshot.ref;
          return;
        }
        const raw = await fetchJson(`${rawBase}/monsters/${encodeURIComponent(rawId)}.json`);
        const damageRes = damageResFromRaw(raw, boss);
        boss.rawMonsterId = rawId;
        boss.resSnapshotKind = snapshot.kind;
        boss.resSnapshotDate = snapshot.commitDate;
        boss.resSnapshotRef = snapshot.ref;
        boss.resSnapshotRawPath = rawSnapshot.rawPath;
        if (damageRes) boss.damageRes = damageRes;
      }));

      // Ignore stale async completions if the user changed season meanwhile.
      if (token === state.resistanceLookupToken && seasonAtStart === String(state.seasonId || '')) renderBossDetails();
    }

    function normalizeElementKey(value) {
      const raw = String(value ?? '').trim().toLowerCase();
      const table = {
        '200':'physical', 'physical':'physical', 'phys':'physical', '物理':'physical',
        '201':'fire', 'fire':'fire', 'ไฟ':'fire', '火':'fire', '火属性':'fire',
        '202':'ice', 'ice':'ice', 'น้ำแข็ง':'ice', '冰':'ice', '冰属性':'ice',
        '203':'electric', 'electric':'electric', 'elec':'electric', 'ไฟฟ้า':'electric', '电':'electric', '电属性':'electric',
        '204':'wind', 'wind':'wind', 'ลม':'wind', '风':'wind', '风属性':'wind',
        '205':'ether', 'ether':'ether', 'อีเธอร์':'ether', '以太':'ether'
      };
      return table[raw] || null;
    }

    function bossAffinity(b) {
      const out = Object.fromEntries(ELEMENTS.map(([key]) => [key, {res:null, state:'Unknown', source:'none'}]));

      // 1) Exact numeric damage RES from raw monster data, when available.
      //    This is the only source allowed to put a percentage on screen.
      for (const [key] of ELEMENTS) {
        const res = Number(b?.damageRes?.[key]);
        if (Number.isFinite(res)) {
          out[key] = {
            res,
            state: res < 0 ? 'Weak' : res > 0 ? 'Resist' : 'Neutral',
            source:'raw.damage_res'
          };
        }
      }

      // 2) monster.element gives affinity state only. Never invent a percentage from it.
      for (const [key] of ELEMENTS) {
        const flag = Number(b?.element?.[key]);
        if (!Number.isFinite(flag) || flag === 0) continue;
        const wantedState = flag < 0 ? 'Resist' : 'Weak';
        const existing = out[key];
        const numericAgrees = Number.isFinite(existing.res) &&
          ((wantedState === 'Weak' && existing.res < 0) || (wantedState === 'Resist' && existing.res > 0));
        out[key] = {res:numericAgrees ? existing.res : null, state:wantedState, source:'monster.element'};
      }

      const applyStageMap = (map, wantedState, source) => {
        if (!map) return;
        const pairs = Array.isArray(map) ? map.map(v => [v,v]) : Object.entries(map);
        for (const [rawKey, rawValue] of pairs) {
          const key = normalizeElementKey(rawKey) || normalizeElementKey(rawValue);
          if (!key) continue;
          const existing = out[key];
          const numericAgrees = Number.isFinite(existing.res) &&
            ((wantedState === 'Weak' && existing.res < 0) || (wantedState === 'Resist' && existing.res > 0));
          out[key] = {res:numericAgrees ? existing.res : null, state:wantedState, source};
        }
      };

      // 3) DA room affinity overrides base-monster affinity for this specific stage.
      applyStageMap(b?.stageWeakness, 'Weak', 'room.monster_weakness');
      applyStageMap(b?.stageResistance, 'Resist', 'room.monster_resistance');

      // Current DA Hard 690431 is confirmed in-game as Ice Weak + Physical Resist,
      // but the stage payload we can read does not expose the numeric RES values.
      // Keep the status, deliberately omit the percentages unless a matching raw
      // numeric value is available (the current base raw values do not match).
      if (String(state.seasonId) === '690431' && state.activeMode === 'hard' && /Sanguine Sweeper/i.test(String(b?.name || ''))) {
        const iceRes = Number.isFinite(out.ice.res) && out.ice.res < 0 ? out.ice.res : null;
        const physicalRes = Number.isFinite(out.physical.res) && out.physical.res > 0 ? out.physical.res : null;
        out.ice = {res:iceRes, state:'Weak', source:'stage-690431-hard'};
        out.physical = {res:physicalRes, state:'Resist', source:'stage-690431-hard'};
      }
      return out;
    }

    function cleanBuffText(value) {
      return String(value ?? '')
        .replace(/<br\s*\/?\s*>/gi, '\n')
        .replace(/<\/?color(?:=[^>]*)?>/gi, '')
        .replace(/<[^>]+>/g, '')
        .replace(/\r/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    }

    function renderBuffGroup(title, buffs, showTitle=true, translateState='') {
      const list = Array.isArray(buffs) ? buffs : [];
      const items = list.map((buff, index) => {
        const rawTitle = cleanBuffText(buff.title);
        const unresolvedTitle = /^\d+_(?:Title|Desc)$/i.test(rawTitle) || /^[A-Za-z0-9_]+_(?:Title|Desc)$/i.test(rawTitle);
        const displayTitle = rawTitle && !unresolvedTitle ? rawTitle : `${title} ${index + 1}`;
        const desc = cleanBuffText(buff.desc);
        const keyText = unresolvedTitle ? rawTitle : cleanBuffText(buff.key);
        return `<div class="da-buff-item">
          <div class="da-buff-title">${escapeHtml(displayTitle)}</div>
          ${desc ? `<div class="da-buff-desc">${escapeHtml(desc).replace(/\n/g,'<br>')}</div>` : `<div class="da-buff-desc">${escapeHtml(t('noBuffDesc'))}</div>`}
          ${keyText ? `<div class="da-buff-key">${escapeHtml(keyText)}</div>` : ''}
        </div>`;
      }).join('');
      return `<div class="da-buff-group">
        ${showTitle ? `<div class="da-buff-group-title"><span>${escapeHtml(title)}</span><span class="da-buff-count">${list.length} ${escapeHtml(list.length===1?t('buff'):t('buffs'))}</span></div>` : ''}
        ${items ? `<div class="da-buff-list">${items}</div>` : `<div class="da-buff-empty">${escapeHtml(t('noSelectableBuffs'))}</div>`}
        ${translateState ? `<div class="buff-translate-state">${escapeHtml(translateState)}</div>` : ''}
      </div>`;
    }

    function renderBossDetails() {
      const b = state.bosses[state.selectedBossIndex];
      if (!b) { els.bossDetails.hidden = true; els.bossDetails.innerHTML = ''; return; }
      if (isShiyuMode()) {
        els.bossDetails.hidden=false;
        els.bossDetails.innerHTML=`<div class="boss-details-head"><div><div class="boss-details-title">${escapeHtml(t('shiyuHpInfo'))}</div><div class="boss-details-sub">${escapeHtml(b.name)}</div></div><div class="boss-details-sub">${escapeHtml(t('criticalNode'))}</div></div><div class="shiyu-hp-focus"><div><span>MAX HP</span><strong>${fmt(b.maxHp)}</strong></div><div class="shiyu-hp-context">${escapeHtml(t('stage'))} ${escapeHtml(b.stage || '—')} · ${escapeHtml(t('room'))} ${escapeHtml(b.roomIndex || '—')}${b.level?`<br>Lv.${escapeHtml(b.level)}`:''}</div></div>`;
        return;
      }
      const stat = (label, value, digits=0) => `<div class="boss-stat"><span>${label}</span><strong>${Number.isFinite(value) ? fmt(value,digits) : '—'}</strong></div>`;
      const affinity = bossAffinity(b);
      let resSnapshotText = '';
      if (b.resSnapshotKind === 'historical' && Number.isFinite(b.resSnapshotDate)) {
        const shortRef = String(b.resSnapshotRef || '').slice(0,7);
        resSnapshotText = ` ${t('historySnapshot')}: ${escapeHtml(formatSeasonDate(b.resSnapshotDate))}${shortRef ? ` · ${escapeHtml(shortRef)}` : ''}.`;
      } else if (b.resSnapshotKind === 'current') resSnapshotText = ` ${t('resCurrent')}.`;
      else if (b.resSnapshotKind === 'unavailable' && state.currentSeasonId && String(state.seasonId) !== String(state.currentSeasonId)) resSnapshotText = ` ${t('resUnavailable')}.`;
      const resHtml = ELEMENTS.map(([key]) => {
        const info = affinity[key] || {res:null,state:'Unknown'};
        const cls = info.state === 'Weak' ? 'weak' : info.state === 'Resist' ? 'resist' : info.state === 'Neutral' ? 'neutral' : 'unknown';
        const value = info.res == null ? '—' : `${info.res > 0 ? '+' : ''}${info.res}%`;
        return `<div class="res-chip ${cls}"><b>${escapeHtml(t(key))}</b><span class="res-value">${value}</span><small>${escapeHtml(t(info.state))}</small></div>`;
      }).join('');

      let buffList = b.selectableBuffs || [], buffState='';
      if (state.lang === 'th' && buffList.length) {
        if (Array.isArray(b.localizedSelectableBuffs?.th)) {
          buffList=b.localizedSelectableBuffs.th;
          if (b.buffTranslationKind==='fallback-en') buffState=t('buffFallback');
          else if (b.buffTranslationKind==='native-th') buffState=t('buffNativeThai');
          else if (b.buffTranslationKind==='google-gtx') buffState=t('buffGoogle');
          else if (b.buffTranslationKind==='mymemory') buffState=t('buffMyMemory');
        } else {
          buffList=[]; buffState=t('buffTranslating');
          void ensureThaiSelectableBuffs(b);
        }
      }
      els.bossDetails.hidden = false;
      els.bossDetails.innerHTML = `
        <div class="boss-details-head">
          <div><div class="boss-details-title">${escapeHtml(t('bossStats'))}</div><div class="boss-details-sub">${escapeHtml(b.name)} · Lv.${b.level || '—'}</div></div>
          <div class="boss-details-sub">${state.activeMode === 'hard' ? t('hardDa') : t('normalDa')}</div>
        </div>
        <div class="boss-stat-grid">
          ${stat('DEF', b.defense, Number.isInteger(b.defense) ? 0 : 1)}
          ${stat('ATK', b.attack, 0)}
          ${stat(t('daze'), b.daze, Number.isInteger(b.daze) ? 0 : 1)}
        </div>
        <div class="res-label">${escapeHtml(t('affinity'))}</div>
        <div class="res-grid">${resHtml}</div>
        <div class="boss-stat-note">${t('bossStatsNote')}${resSnapshotText}</div>
        <details class="selectable-buffs-panel">
          <summary>
            <span class="selectable-buffs-title">${escapeHtml(t('selectableBuffs'))}</span>
            <span class="selectable-buffs-meta">${(Array.isArray(b.selectableBuffs) ? b.selectableBuffs.length : 0)} ${escapeHtml((Array.isArray(b.selectableBuffs) ? b.selectableBuffs.length : 0)===1?t('buff'):t('buffs'))} · Season ${escapeHtml(state.seasonId || '—')}</span>
          </summary>
          ${renderBuffGroup(t('selectableBuffs'), buffList, false, buffState)}
        </details>`;
    }

    function renderBosses() {
      if (!state.bosses.length) {
        els.bossList.innerHTML = `<div class="results-empty" style="padding:28px 10px"><strong>${escapeHtml(isShiyuMode()?t('shiyuNoBoss'):t('noLiveBoss'))}</strong>${isShiyuMode()?'':escapeHtml(t('manualHint'))}</div>`;
        els.selectedBossLabel.textContent = t('noBossSelected');
        renderBossDetails();
        refreshCompareSource();
        return;
      }
      els.bossList.innerHTML = state.bosses.map((b,i)=>`
        <button type="button" class="boss-card ${i===state.selectedBossIndex?'active':''}" data-boss="${i}">
          ${b.image ? `<img class="boss-img" src="${escapeHtml(b.image)}" alt="" onerror="this.outerHTML='<span class=&quot;boss-img placeholder&quot;>BOSS</span>'">` : '<span class="boss-img placeholder">BOSS</span>'}
          <span><span class="boss-name">${escapeHtml(b.name)}</span><span class="boss-meta">${state.activeSeasonChannel==='beta' ? 'Beta · ' : ''}${isShiyuMode() ? `${t('stage')} ${b.stage || '—'} · ${t('room')} ${b.roomIndex || '—'}` : (state.activeMode === 'hard' ? t('hardMode') : `${t('stage')} ${b.stage || i+1}`)}${b.level?` · Lv.${b.level}`:''}</span></span>
          <span class="hp-value">${compact(b.maxHp)} HP</span>
        </button>`).join('');
      els.bossList.querySelectorAll('[data-boss]').forEach(btn => btn.addEventListener('click',()=>{
        state.selectedBossIndex = Number(btn.dataset.boss);
        renderBosses();
        syncHistoryTargetToSelectedBoss();
        calculate();
      }));
      const b = state.bosses[state.selectedBossIndex];
      refreshCompareSource();
      els.selectedBossLabel.textContent = b ? `${isShiyuMode() ? 'Shiyu · ' : (state.activeMode === 'hard' ? 'DA Hard · ' : '')}${b.name} · ${compact(b.maxHp)} HP` : t('noBossSelected');
      renderBossDetails();
    }

    function escapeHtml(s) {
      return String(s ?? '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
    }

    function setHistoryStatus(text, loading=false) {
      els.historyStatus.classList.toggle('loading', Boolean(loading));
      els.historyStatusText.textContent = text;
    }

    function historyModeData() {
      return isShiyuMode() ? state.modes?.normal || null : state.modes?.[els.historyModeSelect.value] || null;
    }

    function refreshHistoryBossOptions(preferredBoss=null) {
      if (!els.historyBossSelect) return;
      const modeKey = isShiyuMode() ? 'normal' : els.historyModeSelect.value;
      const data = state.modes?.[modeKey];
      const bosses = data?.bosses || [];
      const preferredId = preferredBoss?.monsterId || null;
      const preferredName = normalizeBossName(preferredBoss?.name || '');
      const oldValue = els.historyBossSelect.value;
      els.historyBossSelect.innerHTML = bosses.length
        ? bosses.map((b,i)=>`<option value="${i}">${escapeHtml(b.name)} · ${compact(b.maxHp)} HP</option>`).join('')
        : `<option value="">${escapeHtml(state.lang==='th'?'ไม่มีบอสในโหมดนี้':'No bosses in this mode')}</option>`;
      els.scanHistoryBtn.disabled = !bosses.length || !state.seasons.length;
      if (!bosses.length) return;

      let idx = -1;
      if (preferredId) idx = bosses.findIndex(b => Number(b.monsterId) === Number(preferredId));
      if (idx < 0 && preferredName) idx = bosses.findIndex(b => normalizeBossName(b.name) === preferredName);
      if (idx < 0 && oldValue !== '' && Number(oldValue) < bosses.length) idx = Number(oldValue);
      if (idx < 0) idx = 0;
      els.historyBossSelect.value = String(idx);
    }

    function syncHistoryTargetToSelectedBoss() {
      if (!els.historyModeSelect) return;
      els.historyModeSelect.value = state.activeMode;
      refreshHistoryBossOptions(state.bosses[state.selectedBossIndex] || null);
      els.historyContent.innerHTML = `<div class="history-empty"><strong>${escapeHtml(tr('บอสเปลี่ยนแล้ว','Boss changed'))}</strong>${escapeHtml(tr('กด “สแกนย้อนหลังทั้งหมด” เพื่อสร้างกราฟของบอสที่เลือก','Click “Scan all history” to build the selected boss graph'))}</div>`;
      setHistoryStatus(tr('พร้อมสแกนย้อนหลัง','Ready to scan'));
    }

    function selectedHistoryBoss() {
      const data = historyModeData();
      const idx = Number(els.historyBossSelect.value);
      return data?.bosses?.[idx] || null;
    }

    function sameBoss(candidate, target) {
      if (!candidate || !target) return false;
      const cid = Number(candidate.monsterId || 0), tid = Number(target.monsterId || 0);
      if (cid > 0 && tid > 0 && cid === tid) return true;
      return normalizeBossName(candidate.name) === normalizeBossName(target.name);
    }

    function percentDelta(now, prev) {
      if (!Number.isFinite(now) || !Number.isFinite(prev) || prev === 0) return null;
      return (now / prev - 1) * 100;
    }

    function deltaHtml(value) {
      if (!Number.isFinite(value)) return '<span class="delta-flat">—</span>';
      const cls = value > 0.005 ? 'delta-up' : value < -0.005 ? 'delta-down' : 'delta-flat';
      const sign = value > 0 ? '+' : '';
      return `<span class="${cls}">${sign}${value.toFixed(2)}%</span>`;
    }

    function historyDateLabel(r) {
      return Number.isFinite(r.start)
        ? new Date(r.start).toLocaleDateString(state.lang==='th'?'th-TH':'en-US',{month:'short',year:'2-digit'})
        : r.seasonId;
    }

    function renderHistoryTrendSvg(rows) {
      const W = 960, H = 300, L = 76, R = 20, T = 22, B = 48;
      const innerW = W-L-R, innerH = H-T-B;
      const vals = rows.map(r=>r.maxHp);
      let min = Math.min(...vals), max = Math.max(...vals);
      if (min === max) { min *= .92; max *= 1.08; }
      else {
        const pad = (max-min)*.12;
        min = Math.max(0, min-pad); max += pad;
      }
      const x = i => rows.length === 1 ? L + innerW/2 : L + (i/(rows.length-1))*innerW;
      const y = v => T + (max-v)/(max-min)*innerH;
      const ticks = 4;
      let grid='', yLabels='';
      for (let i=0;i<=ticks;i++) {
        const value = max - (max-min)*(i/ticks);
        const yy = T + innerH*(i/ticks);
        grid += `<line class="grid-line" x1="${L}" y1="${yy.toFixed(1)}" x2="${W-R}" y2="${yy.toFixed(1)}"/>`;
        yLabels += `<text x="${L-10}" y="${(yy+3).toFixed(1)}" text-anchor="end">${escapeHtml(compact(value))}</text>`;
      }
      const points = rows.map((r,i)=>`${x(i).toFixed(1)},${y(r.maxHp).toFixed(1)}`).join(' ');
      const labelStep = Math.max(1, Math.ceil(rows.length/7));
      const xLabels = rows.map((r,i)=>{
        if (i!==0 && i!==rows.length-1 && i%labelStep!==0) return '';
        return `<text x="${x(i).toFixed(1)}" y="${H-18}" text-anchor="middle">${escapeHtml(historyDateLabel(r))}</text>`;
      }).join('');
      const circles = rows.map((r,i)=>{
        const delta = i ? percentDelta(r.maxHp, rows[i-1].maxHp) : null;
        const title = `${r.seasonId} · ${fmt(r.maxHp)} HP${Number.isFinite(delta) ? ` · ${delta>=0?'+':''}${delta.toFixed(2)}% ${t('vsPrevious')}` : ''}`;
        return `<circle class="point ${i===rows.length-1?'latest':''}" cx="${x(i).toFixed(1)}" cy="${y(r.maxHp).toFixed(1)}" r="5"><title>${escapeHtml(title)}</title></circle>`;
      }).join('');
      return `<svg class="history-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="HP inflation trend chart">
        ${grid}${yLabels}
        <line class="axis-line" x1="${L}" y1="${T+innerH}" x2="${W-R}" y2="${T+innerH}"/>
        <polyline class="trend-line" points="${points}"/>
        ${circles}${xLabels}
      </svg>`;
    }

    function renderHistoryBarSvg(rows) {
      const H = 330, L = 76, R = 20, T = 50, B = 58;
      const W = Math.max(960, L + R + rows.length * 92);
      const innerW = W-L-R, innerH = H-T-B;
      const maxHp = Math.max(...rows.map(r=>r.maxHp), 1);
      const yMax = maxHp * 1.16;
      const y = v => T + (yMax-v)/yMax*innerH;
      const baseY = T + innerH;
      const slot = innerW / Math.max(rows.length,1);
      const barW = Math.max(20, Math.min(54, slot*.58));
      const ticks = 4;
      let grid='', yLabels='';
      for (let i=0;i<=ticks;i++) {
        const value = yMax * (1-i/ticks);
        const yy = T + innerH*(i/ticks);
        grid += `<line class="grid-line" x1="${L}" y1="${yy.toFixed(1)}" x2="${W-R}" y2="${yy.toFixed(1)}"/>`;
        yLabels += `<text x="${L-10}" y="${(yy+3).toFixed(1)}" text-anchor="end">${escapeHtml(compact(value))}</text>`;
      }
      const bars = rows.map((r,i)=>{
        const cx = L + slot*(i+.5);
        const top = y(r.maxHp);
        const h = Math.max(1, baseY-top);
        const x = cx-barW/2;
        const delta = i ? percentDelta(r.maxHp, rows[i-1].maxHp) : null;
        const deltaCls = !Number.isFinite(delta) ? 'flat' : delta > .005 ? 'up' : delta < -.005 ? 'down' : 'flat';
        const deltaText = Number.isFinite(delta) ? `${delta>=0?'+':''}${delta.toFixed(2)}%` : t('firstAppearance');
        const title = `${r.seasonId} · ${fmt(r.maxHp)} HP${Number.isFinite(delta) ? ` · ${deltaText} ${t('vsPrevious')}` : ` · ${t('firstAppearance')}`}`;
        return `<g>
          <rect class="hp-bar ${i===rows.length-1?'latest':''}" x="${x.toFixed(1)}" y="${top.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="5"><title>${escapeHtml(title)}</title></rect>
          <text class="bar-value" x="${cx.toFixed(1)}" y="${Math.max(T-18,top-19).toFixed(1)}" text-anchor="middle">${escapeHtml(compact(r.maxHp))}</text>
          <text class="bar-delta ${deltaCls}" x="${cx.toFixed(1)}" y="${Math.max(T-6,top-7).toFixed(1)}" text-anchor="middle">${escapeHtml(deltaText)}</text>
          <text x="${cx.toFixed(1)}" y="${H-28}" text-anchor="middle">${escapeHtml(historyDateLabel(r))}</text>
          <text x="${cx.toFixed(1)}" y="${H-14}" text-anchor="middle" style="font-size:8px;fill:#68737e">${escapeHtml(String(r.seasonId))}</text>
        </g>`;
      }).join('');
      return `<div class="chart-stage"><svg class="history-chart bar-chart" style="min-width:${W}px" viewBox="0 0 ${W} ${H}" role="img" aria-label="HP inflation bar chart">
        ${grid}${yLabels}
        <line class="axis-line" x1="${L}" y1="${baseY}" x2="${W-R}" y2="${baseY}"/>
        ${bars}
      </svg></div>`;
    }

    function renderHistoryChart(rows) {
      if (!rows.length) return '';
      return `<div class="chart-shell" data-history-chart-shell>
        <div class="chart-head">
          <div class="chart-head-copy"><strong>${escapeHtml(t('maxHpHistory'))}</strong><span>${escapeHtml(t('chartDesc'))}</span></div>
          <div class="chart-toggle" role="group" aria-label="Chart type">
            <button type="button" class="active" data-history-chart-view="trend" aria-pressed="true">Trend</button>
            <button type="button" data-history-chart-view="bars" aria-pressed="false">Bars</button>
          </div>
        </div>
        <div class="chart-view" data-chart-panel="trend">${renderHistoryTrendSvg(rows)}</div>
        <div class="chart-view" data-chart-panel="bars" hidden>${renderHistoryBarSvg(rows)}</div>
      </div>`;
    }

    function renderHistory(rows, target, modeKey, skipped=0) {
      state.lastHistoryRender = {rows,target,modeKey,skipped};
      if (!rows.length) {
        const modeName = isShiyuMode() ? t('shiyuHistoryMode') : (modeKey === 'hard' ? t('hardDa') : t('normalDa'));
        els.historyContent.innerHTML = `<div class="history-empty"><strong>${escapeHtml(tr('ยังไม่เจอการกลับมาของบอสนี้','No repeat appearance found'))}</strong>${escapeHtml(tr('ค้น Season ที่อ่านได้แล้ว แต่ไม่พบบอสชื่อ/Monster ID เดียวกันใน','Readable seasons were scanned, but the same boss name/Monster ID was not found in'))} ${escapeHtml(modeName)}</div>`;
        return;
      }
      const first = rows[0], latest = rows[rows.length-1];
      const total = percentDelta(latest.maxHp, first.maxHp);
      const avg = rows.length > 1 && first.maxHp > 0
        ? (Math.pow(latest.maxHp/first.maxHp, 1/(rows.length-1))-1)*100 : null;
      const totalCls = Number.isFinite(total) ? (total>0?'up':total<0?'down':'') : '';
      const avgCls = Number.isFinite(avg) ? (avg>0?'up':avg<0?'down':'') : '';
      const table = rows.map((r,i)=>{
        const prev = i ? rows[i-1] : null;
        const dPrev = prev ? percentDelta(r.maxHp, prev.maxHp) : null;
        const dFirst = percentDelta(r.maxHp, first.maxHp);
        const index = first.maxHp > 0 ? r.maxHp/first.maxHp*100 : null;
        return `<tr>
          <td>${escapeHtml(r.seasonId)}</td>
          <td>${Number.isFinite(r.start) ? escapeHtml(formatSeasonDate(r.start)) : '—'}</td>
          <td>${escapeHtml(r.modeLabel)}</td>
          <td>${escapeHtml(t('stage'))} ${escapeHtml(r.stage || '—')}</td>
          <td class="hp">${fmt(r.maxHp)}</td>
          <td>${deltaHtml(dPrev)}</td>
          <td>${deltaHtml(dFirst)}</td>
          <td>${Number.isFinite(index) ? index.toFixed(1) : '—'}</td>
        </tr>`;
      }).join('');
      els.historyContent.innerHTML = `
        <div class="history-summary">
          <div class="history-card"><span>${escapeHtml(t('appearances'))}</span><strong>${rows.length}</strong></div>
          <div class="history-card"><span>${escapeHtml(t('firstHp'))}</span><strong>${compact(first.maxHp)}</strong></div>
          <div class="history-card"><span>${escapeHtml(t('latestHp'))}</span><strong>${compact(latest.maxHp)}</strong></div>
          <div class="history-card"><span>${escapeHtml(t('totalInflation'))}</span><strong class="${totalCls}">${Number.isFinite(total) ? `${total>=0?'+':''}${total.toFixed(2)}%` : '—'}</strong></div>
        </div>
        <div class="history-summary three">
          <div class="history-card"><span>${escapeHtml(t('avgReturn'))}</span><strong class="${avgCls}">${Number.isFinite(avg) ? `${avg>=0?'+':''}${avg.toFixed(2)}%` : '—'}</strong></div>
          <div class="history-card"><span>${escapeHtml(t('firstSeason'))}</span><strong>${escapeHtml(first.seasonId)}</strong></div>
          <div class="history-card"><span>${escapeHtml(t('latestSeason'))}</span><strong>${escapeHtml(latest.seasonId)}</strong></div>
        </div>
        ${renderHistoryChart(rows)}
        <div class="history-table-wrap"><table class="history-table">
          <thead><tr><th>${escapeHtml(t('season'))}</th><th>${escapeHtml(t('date'))}</th><th>${escapeHtml(t('mode'))}</th><th>${escapeHtml(t('stage'))}</th><th>${escapeHtml(t('maxHp'))}</th><th>${escapeHtml(t('previous'))}</th><th>${escapeHtml(t('first'))}</th><th>${escapeHtml(t('hpIndex'))}</th></tr></thead>
          <tbody>${table}</tbody>
        </table></div>
        <div class="history-note">${escapeHtml(tr('HP Index ใช้ครั้งแรก = 100. การจับ “บอสตัวเดิม” ใช้ Monster ID ก่อน และใช้ชื่อ exact match เป็น fallback.','HP Index uses the first appearance = 100. Same-boss matching uses Monster ID first, then exact name as fallback.'))} ${skipped ? escapeHtml(tr(`มี ${skipped} Season ที่โหลดไม่ได้และถูกข้าม.`,`${skipped} Seasons failed to load and were skipped.`)) : ''}</div>`;
    }

    function historyScanKey(target, modeKey) {
      return `${state.endgameType}|${state.liveVersion || state.version}|${state.betaVersion || ''}|${modeKey}|${Number(target.monsterId||0)}|${normalizeBossName(target.name)}`;
    }

    // Reads every known season and returns each appearance of the target boss.
    // DA rows keep their HP curve (rates) so scores can be converted later.
    async function collectBossAppearances(target, modeKey, isCancelled, onProgress) {
      const seasons = [...state.seasons].reverse(); // oldest -> newest
      let done = 0, skipped = 0, cursor = 0;
      const found = [];
      const one = async () => {
        while (cursor < seasons.length && !isCancelled()) {
          const season = seasons[cursor++];
          try {
            const detail = await fetchSeasonDetailCached(season.version || state.version, season.id, state.endgameType);
            if (isShiyuMode()) {
              const bosses=extractShiyuBosses(detail);
              const hits=bosses.filter(b=>sameBoss(b,target)).sort((a,b)=>b.maxHp-a.maxHp);
              const hit=hits[0];
              if (hit) found.push({seasonId:season.id,start:season.start,end:season.end,isBeta:Boolean(season.isBeta),maxHp:hit.maxHp,baseHp:hit.baseHp,stage:hit.stage,room:hit.roomIndex,monsterId:hit.monsterId,bossName:hit.name,mode:'shiyu',modeLabel:`${t('criticalNode')}${season.isBeta?' · Beta':''}`});
            } else {
              const picked = chooseDaModes(detail);
              const mode = modeKey === 'hard' ? picked.hard : picked.normal;
              if (mode) {
                const rates = extractRates(detail, mode);
                if (rates.length) {
                  const bosses = extractBosses(detail, mode, rates);
                  const hit = bosses.find(b => sameBoss(b, target));
                  if (hit) found.push({
                    seasonId:season.id, start:season.start, end:season.end, isBeta:Boolean(season.isBeta),
                    maxHp:hit.maxHp, baseHp:hit.baseHp, stage:hit.stage, rates,
                    monsterId:hit.monsterId, bossName:hit.name,
                    mode:modeKey, modeLabel:`${modeKey === 'hard' ? 'DA Hard' : 'Normal DA'}${season.isBeta ? ' · Beta' : ''}`
                  });
                }
              }
            }
          } catch (err) {
            skipped += 1;
            console.warn('History season skipped', season.id, err);
          } finally {
            done += 1;
            if (!isCancelled() && onProgress) onProgress(done, seasons.length, found.length, skipped);
          }
        }
      };
      await Promise.all(Array.from({length:Math.min(4,seasons.length)},()=>one()));
      found.sort((a,b)=>(a.start||0)-(b.start||0) || Number(a.seasonId)-Number(b.seasonId));
      return {rows:found, skipped, total:seasons.length};
    }

    async function scanBossHistory() {
      const target = selectedHistoryBoss();
      const modeKey = isShiyuMode() ? 'shiyu' : els.historyModeSelect.value;
      if (!target || !state.version || !state.seasons.length) {
        setHistoryStatus(tr('ยังไม่มี Season/Boss ให้สแกน','No Season/Boss available to scan'));
        return;
      }
      const cacheKey = historyScanKey(target, modeKey);
      if (state.historyCache.has(cacheKey)) {
        const cached = state.historyCache.get(cacheKey);
        setHistoryStatus(tr(`ใช้ cache · พบ ${cached.rows.length} ครั้งจาก ${state.seasons.length} Season`,`Using cache · ${cached.rows.length} appearances across ${state.seasons.length} Seasons`));
        renderHistory(cached.rows, target, modeKey, cached.skipped);
        return;
      }

      const token = ++state.historyScanToken;
      els.scanHistoryBtn.disabled = true;
      setHistoryStatus(tr(`กำลังสแกน 0 / ${state.seasons.length} Season…`,`Scanning 0 / ${state.seasons.length} Seasons…`), true);
      const result = await collectBossAppearances(target, modeKey, () => token !== state.historyScanToken, (done, total, hits, skipped) => {
        setHistoryStatus(tr(`กำลังสแกน ${done} / ${total} Season · พบ ${hits} ครั้ง${skipped ? ` · ข้าม ${skipped}` : ''}`,`Scanning ${done} / ${total} Seasons · ${hits} appearances${skipped ? ` · skipped ${skipped}` : ''}`), true);
      });
      if (token !== state.historyScanToken) return;
      state.historyCache.set(cacheKey, {rows:result.rows, skipped:result.skipped});
      setHistoryStatus(tr(`สแกนเสร็จ · พบ ${result.rows.length} ครั้งจาก ${result.total} Season${result.skipped ? ` · ข้าม ${result.skipped}` : ''}`,`Scan complete · ${result.rows.length} appearances across ${result.total} Seasons${result.skipped ? ` · skipped ${result.skipped}` : ''}`));
      renderHistory(result.rows, target, modeKey, result.skipped);
      els.scanHistoryBtn.disabled = false;
    }

    // ---- 5. Cross-rotation score comparison ----
    function setCompareStatus(text, loading=false) {
      if (!els.compareStatus) return;
      els.compareStatus.classList.toggle('loading', Boolean(loading));
      els.compareStatusText.textContent = text;
    }

    function compareSourceKey() {
      const boss = state.bosses[state.selectedBossIndex];
      return boss && state.seasonId ? `${state.seasonId}|${state.activeMode}|${boss.zoneId}|${boss.monsterId}` : '';
    }

    function refreshCompareSource() {
      if (!els.comparePanel || isShiyuMode()) return;
      const boss = state.bosses[state.selectedBossIndex];
      const meta = state.seasons.find(x => x.id === String(state.seasonId));
      const ready = Boolean(boss && state.seasonId && state.source === 'nanoka' && state.rates.length);
      els.compareSource.textContent = ready
        ? `${boss.name} · ${state.activeMode === 'hard' ? t('hardDa') : t('normalDa')} · ${meta ? formatSeasonDateWithPatch(meta) : state.seasonId}`
        : tr('เลือกบอสและรอบ DA ด้านบนก่อน','Pick a boss and DA season above first');
      els.compareBtn.disabled = !ready || !state.seasons.length;
      const key = compareSourceKey();
      if (state.lastCompare && state.lastCompare.key === key) { renderCompare(state.lastCompare); return; }
      state.lastCompare = null;
      els.compareContent.innerHTML = `<div class="history-empty"><strong>${escapeHtml(tr('พร้อมเทียบคะแนน','Ready to compare'))}</strong>${escapeHtml(tr('ใส่ HP Score แล้วกด “เทียบทุกรอบ”','Enter an HP Score and click “Compare all rotations”'))}</div>`;
      setCompareStatus(ready ? tr('พร้อมเทียบ','Ready') : tr('ยังไม่มีข้อมูลบอส','No boss data yet'));
    }

    async function runCompare() {
      if (isShiyuMode()) return;
      const boss = state.bosses[state.selectedBossIndex];
      if (!boss || !state.seasonId || !state.rates.length) return;
      const inputScore = Number(els.compareScore.value);
      if (!Number.isFinite(inputScore) || inputScore <= 0) {
        setCompareStatus(tr('ใส่ HP Score ที่มากกว่า 0','Enter an HP Score above 0'));
        return;
      }
      const key = compareSourceKey();
      const modeKey = state.activeMode;
      const sourceRates = state.rates;
      const sourceMaxHp = boss.maxHp;
      const sourceSeasonId = String(state.seasonId);
      const source = DAScoreMath.damageFromScore(inputScore, sourceRates, sourceMaxHp);

      const token = ++state.compareScanToken;
      const cacheKey = historyScanKey(boss, modeKey);
      let result = state.historyCache.get(cacheKey);
      if (!result || !result.rows.every(r => Array.isArray(r.rates))) {
        els.compareBtn.disabled = true;
        setCompareStatus(tr(`กำลังอ่าน 0 / ${state.seasons.length} รอบ…`,`Reading 0 / ${state.seasons.length} seasons…`), true);
        result = await collectBossAppearances(boss, modeKey, () => token !== state.compareScanToken, (done, total, hits) => {
          setCompareStatus(tr(`กำลังอ่าน ${done} / ${total} รอบ · เจอบอสนี้ ${hits} รอบ`,`Reading ${done} / ${total} seasons · ${hits} rotations found`), true);
        });
        els.compareBtn.disabled = false;
        if (token !== state.compareScanToken) return;
        state.historyCache.set(cacheKey, {rows:result.rows, skipped:result.skipped});
      }
      if (key !== compareSourceKey()) return; // boss/season changed while reading

      const rows = result.rows.map(r => {
        const isSource = r.seasonId === sourceSeasonId;
        const conv = isSource
          ? {score:source.score, cap:source.cap, capped:false, overflow:0, partial:source.partial}
          : DAScoreMath.scoreFromDamage(source.damage, r.rates, r.maxHp);
        return {...r, isSource, eqScore:conv.score, cap:conv.cap, capped:conv.capped, overflow:conv.overflow, partial:conv.partial};
      });
      if (!rows.some(r => r.isSource)) {
        const meta = state.seasons.find(x => x.id === sourceSeasonId) || {};
        rows.push({seasonId:sourceSeasonId, start:meta.start, isBeta:Boolean(meta.isBeta), maxHp:sourceMaxHp, isSource:true, eqScore:source.score, cap:source.cap, capped:false, overflow:0, partial:source.partial});
        rows.sort((a,b)=>(a.start||0)-(b.start||0));
      }
      state.lastCompare = {key, boss, modeKey, inputScore, source, sourceMaxHp, rows, skipped:result.skipped};
      setCompareStatus(tr(`เทียบเสร็จ · ${rows.length} รอบ${result.skipped ? ` · ข้าม ${result.skipped} รอบที่โหลดไม่ได้` : ''}`,`Done · ${rows.length} rotations${result.skipped ? ` · ${result.skipped} seasons failed to load` : ''}`));
      renderCompare(state.lastCompare);
    }

    function renderCompare(c) {
      const table = c.rows.map(r => {
        const meta = state.seasons.find(x => x.id === r.seasonId) || {start:r.start, id:r.seasonId, isBeta:r.isBeta};
        const hpDiff = percentDelta(r.maxHp, c.sourceMaxHp);
        const scoreDiff = r.eqScore - c.source.score;
        const width = r.cap > 0 ? Math.max(0, Math.min(100, r.eqScore / r.cap * 100)) : 0;
        let note = '';
        if (r.isSource) note = tr('รอบที่ใส่คะแนน','Your score');
        else if (r.capped && r.overflow > 0) note = tr(`ถึง cap ${fmt(r.cap)} · ดาเมจเกิน HP บอส ${fmt(r.overflow / r.maxHp * 100, 1)}%`,`Hits the ${fmt(r.cap)} cap · damage exceeds boss HP by ${fmt(r.overflow / r.maxHp * 100, 1)}%`);
        else if (r.capped) note = tr(`ถึง cap ${fmt(r.cap)} พอดี`,`Exactly at the ${fmt(r.cap)} cap`);
        if (r.isBeta) note = `${note ? note + ' · ' : ''}Beta`;
        // A 60,000 source only proves the boss died, so the real damage may be higher.
        const approx = r.isSource ? '' : (c.source.score >= c.source.cap && !r.capped ? '≥ ' : (r.partial ? '≈ ' : ''));
        return `<tr class="${r.isSource ? 'compare-source' : ''}">
          <td>${escapeHtml(Number.isFinite(r.start) ? formatSeasonDateWithPatch(meta) : '—')}</td>
          <td>${escapeHtml(r.seasonId)}</td>
          <td class="hp">${fmt(r.maxHp)}</td>
          <td>${r.isSource ? '<span class="delta-flat">—</span>' : deltaHtml(hpDiff)}</td>
          <td class="hp">${approx}${fmt(r.eqScore)}<div class="bar-track compare-bar"><div class="bar-fill" style="width:${width.toFixed(2)}%"></div></div></td>
          <td>${r.isSource ? '<span class="delta-flat">—</span>' : `<span class="${scoreDiff > 0.5 ? 'delta-down' : scoreDiff < -0.5 ? 'delta-up' : 'delta-flat'}">${scoreDiff > 0 ? '+' : ''}${fmt(scoreDiff)}</span>`}</td>
          <td>${escapeHtml(note)}</td>
        </tr>`;
      }).join('');
      const overCap = c.source.overCap
        ? `<div class="note">${escapeHtml(tr(`คะแนนที่ใส่เกิน cap ${fmt(c.source.cap)} เลยใช้ ${fmt(c.source.cap)} แทน (ช่องนี้ต้องเป็น HP Score ไม่รวม Operation Score)`,`The score is above the ${fmt(c.source.cap)} cap, so ${fmt(c.source.cap)} was used (this field is HP Score only, without Operation Score)`))}</div>`
        : '';
      const atCap = c.source.score >= c.source.cap
        ? `<div class="note">${escapeHtml(tr('คะแนนเต็ม cap แปลว่าบอสตาย ดาเมจจริงอาจมากกว่า HP บอส เลยเทียบได้แค่ขั้นต่ำ (≥)','A full-cap score only shows the boss died; real damage may be higher than its HP, so other rotations show a minimum (≥)'))}</div>`
        : '';
      els.compareContent.innerHTML = `
        ${overCap}${atCap}
        <div class="history-summary three">
          <div class="history-card"><span>${escapeHtml(tr('คะแนนที่ใส่','Your score'))}</span><strong>${fmt(c.source.score)}</strong></div>
          <div class="history-card"><span>${escapeHtml(tr('ดาเมจจริง','Real damage'))}</span><strong>${compact(c.source.damage)}</strong></div>
          <div class="history-card"><span>${escapeHtml(tr('HP บอสที่ทำได้','Boss HP dealt'))}</span><strong>${(c.source.fraction * 100).toFixed(2)}%</strong></div>
        </div>
        <div class="history-table-wrap"><table class="history-table">
          <thead><tr><th>${escapeHtml(t('date'))}</th><th>${escapeHtml(t('season'))}</th><th>${escapeHtml(t('maxHp'))}</th><th>${escapeHtml(tr('HP เทียบรอบนี้','HP vs yours'))}</th><th>${escapeHtml(tr('คะแนนที่เทียบได้','Equivalent score'))}</th><th>${escapeHtml(tr('ต่างจากคะแนนจริง','Difference'))}</th><th>${escapeHtml(tr('หมายเหตุ','Note'))}</th></tr></thead>
          <tbody>${table}</tbody>
        </table></div>
        <div class="history-note">${escapeHtml(tr('คิดจากดาเมจเท่าเดิมกับบอสตัวเดียวกัน (โหมดเดียวกัน) แล้วแปลงเป็นคะแนนด้วย HP curve ของแต่ละรอบ ช่วงคะแนนสูงที่ขึ้นยากจึงถูกนับตามสูตรของเกม ไม่ได้คิดเป็น % HP ตรงๆ ไม่รวมบัฟหรือกลไกที่ต่างกันในแต่ละรอบ','Same damage on the same boss (same mode), converted to score with each rotation’s HP curve, so the harder high-score segments follow the game’s formula instead of a straight % of HP. Buffs and mechanics that differ between rotations are not included.'))}</div>`;
    }

    function addTeam(name, score='', time=DEFAULT_TIME) {
      state.teamCounter += 1;
      const id = `team-${state.teamCounter}`;
      const row = document.createElement('div');
      row.className = 'team-row';
      row.dataset.teamId = id;
      row.innerHTML = `
        <input class="input team-name" value="${escapeHtml(name || `Team ${state.teamCounter}`)}" aria-label="Team name">
        <input class="input team-score" type="number" inputmode="numeric" min="0" step="1" placeholder="25000" value="${escapeHtml(score)}" aria-label="HP Score">
        <input class="input team-time" type="number" inputmode="decimal" min="0.1" step="0.1" value="${escapeHtml(time)}" aria-label="Time seconds">
        <button class="remove" type="button" title="Remove team">×</button>`;
      row.querySelector('.remove').addEventListener('click',()=>{ row.remove(); refreshBaselineOptions(); calculate(); saveTeams(); });
      row.querySelectorAll('input').forEach(inp=>inp.addEventListener('input',()=>{refreshBaselineOptions(); calculate(); saveTeams();}));
      els.teams.appendChild(row);
      refreshBaselineOptions();
    }

    // Keep team rows, the baseline pick and the compare score across refreshes.
    const TEAMS_STORAGE_KEY = 'zzzDaTeamsV1';
    function saveTeams() {
      const rows = [...els.teams.querySelectorAll('.team-row')];
      const teams = rows.map(row => ({
        name: row.querySelector('.team-name').value,
        score: row.querySelector('.team-score').value,
        time: row.querySelector('.team-time').value,
      }));
      const baselineIndex = rows.findIndex(row => row.dataset.teamId === els.baseline.value);
      try {
        localStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify({teams, baselineIndex, compareScore: els.compareScore?.value ?? ''}));
      } catch (_) {}
    }
    function restoreTeams() {
      let saved = null;
      try { saved = JSON.parse(localStorage.getItem(TEAMS_STORAGE_KEY) || 'null'); } catch (_) {}
      const teams = Array.isArray(saved?.teams) ? saved.teams : null;
      if (!teams) {
        addTeam('Team A', 25000, DEFAULT_TIME);
        addTeam('Team B', 30000, DEFAULT_TIME);
        return;
      }
      teams.forEach(team => addTeam(String(team?.name ?? ''), String(team?.score ?? ''), String(team?.time ?? DEFAULT_TIME)));
      const rows = [...els.teams.querySelectorAll('.team-row')];
      const baselineRow = rows[Number(saved.baselineIndex)];
      if (baselineRow) els.baseline.value = baselineRow.dataset.teamId;
      if (els.compareScore && saved.compareScore !== undefined && saved.compareScore !== '') els.compareScore.value = String(saved.compareScore);
    }

    function teamInputs() {
      return [...els.teams.querySelectorAll('.team-row')].map((row,idx)=>(
        {
          id:row.dataset.teamId,
          name:row.querySelector('.team-name').value.trim() || `Team ${idx+1}`,
          score:Number(row.querySelector('.team-score').value),
          time:Number(row.querySelector('.team-time').value),
        }
      ));
    }

    function refreshBaselineOptions() {
      const prev = els.baseline.value;
      const teams = teamInputs();
      els.baseline.innerHTML = '<option value="lowest">Lowest DPS = 100%</option>' + teams.map(t=>`<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)} = 100%</option>`).join('');
      if ([...els.baseline.options].some(o=>o.value===prev)) els.baseline.value = prev;
    }

    function damageRatioFromScore(score, rates=state.rates) {
      const cap = totalScoreCap(rates);
      let remaining = Math.max(0, Math.min(Number(score)||0, cap));
      let consumedHpRate = 0;
      let partial = false;
      let segmentIndex = -1;
      for (let i=0;i<rates.length;i++) {
        const r = rates[i];
        const pts = Number(r.points || 0);
        const hp = Number(r.hp || 0);
        if (pts <= 0) { consumedHpRate += hp; continue; }
        if (remaining >= pts) {
          consumedHpRate += hp;
          remaining -= pts;
        } else if (remaining > 0) {
          const frac = remaining / pts;
          consumedHpRate += hp * frac;
          partial = frac > 0 && frac < 1;
          segmentIndex = i;
          remaining = 0;
          break;
        } else break;
      }
      const hpRateTotal = totalHpRate(rates);
      return {
        score:Math.max(0,Math.min(Number(score)||0,cap)),
        cap,
        consumedHpRate,
        hpRateTotal,
        damageFraction: hpRateTotal ? consumedHpRate / hpRateTotal : 0,
        partial,
        segmentIndex,
      };
    }

    function calculate() {
      if (isShiyuMode()) return;
      const boss = state.bosses[state.selectedBossIndex];
      if (!boss || !Number.isFinite(boss.maxHp) || boss.maxHp <= 0) {
        els.results.innerHTML = `<div class="results-empty"><strong>${escapeHtml(t('noBossHp'))}</strong>${escapeHtml(t('waitOrManual'))}</div>`;
        return;
      }
      const teams = teamInputs().filter(t => Number.isFinite(t.score) && t.score >= 0 && Number.isFinite(t.time) && t.time > 0);
      if (!teams.length) {
        els.results.innerHTML = `<div class="results-empty"><strong>${escapeHtml(t('enterScore'))}</strong>${escapeHtml(t('enterScoreExample'))}</div>`;
        return;
      }

      const rows = teams.map(t => {
        const curve = damageRatioFromScore(t.score);
        const damage = boss.maxHp * curve.damageFraction;
        const dps = damage / t.time;
        return {...t, ...curve, damage, dps};
      });
      const positive = rows.filter(r=>r.dps>0);
      let baselineDps = positive.length ? Math.min(...positive.map(r=>r.dps)) : 0;
      if (els.baseline.value !== 'lowest') {
        const target = rows.find(r=>r.id===els.baseline.value);
        if (target?.dps>0) baselineDps = target.dps;
      }
      const maxDps = Math.max(...rows.map(r=>r.dps),1);
      const anyPartial = rows.some(r=>r.partial);
      const best = [...rows].sort((a,b)=>b.dps-a.dps)[0];

      els.results.innerHTML = `
        <div class="summary">
          <div class="summary-card"><span>${escapeHtml(t('bossHp'))}</span><strong>${fmt(boss.maxHp)}</strong></div>
          <div class="summary-card"><span>${escapeHtml(t('curve'))}</span><strong>${fmt(totalScoreCap())} pts / ${state.rates.length} segments</strong></div>
          <div class="summary-card"><span>${escapeHtml(t('topDps'))}</span><strong>${best ? `${compact(best.dps)} · ${escapeHtml(best.name)}` : '—'}</strong></div>
        </div>
        <div class="result-list">
          ${rows.map(r=>{
            const ratio = baselineDps>0 ? r.dps/baselineDps*100 : 0;
            const width = Math.max(0,Math.min(100,r.dps/maxDps*100));
            const approx = r.partial ? '≈ ' : '';
            return `<article class="result-card">
              <div class="result-top">
                <div><div class="result-name">${escapeHtml(r.name)}</div><div class="score-line">${fmt(r.score)} / ${fmt(r.cap)} HP Score · ${fmt(r.time,1)}s${r.partial ? ` · ${t('partialSegment')} #${r.segmentIndex+1}`:''}</div></div>
                <div class="ratio">${baselineDps>0 ? `${ratio.toFixed(1)}%` : '—'}</div>
              </div>
              <div class="metrics">
                <div class="metric"><div class="label">${escapeHtml(t('damage'))}</div><div class="num">${approx}${fmt(r.damage)}</div></div>
                <div class="metric"><div class="label">${escapeHtml(t('bossHpDealt'))}</div><div class="num">${approx}${(r.damageFraction*100).toFixed(2)}%</div></div>
                <div class="metric"><div class="label">DPS</div><div class="num">${approx}${fmt(r.dps)}</div></div>
              </div>
              <div class="bar-track"><div class="bar-fill" style="width:${width.toFixed(2)}%"></div></div>
              <div class="bar-caption"><span>${compact(r.dps)} DPS</span><span>${baselineDps>0 ? `${ratio.toFixed(1)}% ${t('ofBaseline')}` : ''}</span></div>
            </article>`;
          }).join('')}
        </div>
        ${anyPartial ? `<div class="note">${escapeHtml(t('partialNote'))}</div>` : ''}`;
    }

    function useManual() {
      const hp = Number(String(els.manualBossHp.value).replace(/,/g,''));
      if (!Number.isFinite(hp) || hp <= 0) {
        showError(tr('กรอก Max HP บอสให้ถูกก่อน เช่น 200000000','Enter a valid boss Max HP, e.g. 200000000'));
        return;
      }
      showError('');
      state.rates = FALLBACK_RATES;
      state.activeMode = 'normal';
      state.bosses = [{
        zoneId:'manual', stage:1, level:70,
        name:els.manualBossName.value.trim() || 'Custom Boss',
        maxHp:Math.floor(hp),
        baseHp:hp / (totalHpRate(FALLBACK_RATES)/10000),
        image:'', defense:NaN, attack:NaN, daze:NaN, element:null
      }];
      state.selectedBossIndex = 0;
      state.modes = {normal:{key:'normal', rates:FALLBACK_RATES, bosses:state.bosses}, hard:null};
      renderModeSwitch();
      state.seasonId = null;
      state.source = 'manual';
      setStatus('', 'Manual HP + 60k curve');
      setSource('Manual');
      renderBosses();
      updateSeasonInfo();
      refreshHistoryBossOptions();
      calculate();
    }

    els.endgameSwitch?.addEventListener('click',(event)=>{
      const btn=event.target.closest('[data-endgame-mode]');
      if (btn) void switchEndgameMode(btn.dataset.endgameMode);
    });

    els.langSwitch?.addEventListener('click',(event)=>{
      const btn=event.target.closest('[data-lang]');
      if (btn) setLanguage(btn.dataset.lang);
    });

    els.modeSwitch.addEventListener('click',(event)=>{
      const btn = event.target.closest('[data-mode]');
      if (btn) activateMode(btn.dataset.mode);
    });
    els.addTeamBtn.addEventListener('click',()=>{ addTeam('', '', DEFAULT_TIME); saveTeams(); });
    els.calculateBtn.addEventListener('click',calculate);
    els.baseline.addEventListener('change',()=>{ calculate(); saveTeams(); });
    els.refreshBtn.addEventListener('click',loadNanoka);
    els.manualBtn.addEventListener('click',useManual);
    els.seasonSelect.addEventListener('change', async()=>{
      const previousMode = state.activeMode;
      try { await loadSeasonById(els.seasonSelect.value, previousMode); }
      catch (_) { renderSeasonPicker(); }
    });
    els.seasonTrigger?.addEventListener('click',()=>{
      if (els.seasonMenu?.hidden) openSeasonMenu(); else closeSeasonMenu();
    });
    els.seasonMenu?.addEventListener('click',(event)=>{
      const option=event.target.closest('[data-season-id]');
      if (!option) return;
      const id=String(option.dataset.seasonId || '');
      if (!id) return;
      els.seasonSelect.value=id;
      closeSeasonMenu();
      els.seasonSelect.dispatchEvent(new Event('change',{bubbles:true}));
    });
    document.addEventListener('click',(event)=>{
      if (els.seasonDropdown && !els.seasonDropdown.contains(event.target)) closeSeasonMenu();
    });
    document.addEventListener('keydown',(event)=>{
      if (event.key==='Escape') closeSeasonMenu();
    });
    els.historyModeSelect.addEventListener('change',()=>{
      if (isShiyuMode()) return;
      refreshHistoryBossOptions();
      els.historyContent.innerHTML = `<div class="history-empty"><strong>${escapeHtml(tr('เลือกบอสแล้วสแกนใหม่','Select a boss and scan again'))}</strong>${escapeHtml(tr('โหมดเปลี่ยนแล้ว จึงต้องค้นประวัติของโหมดนี้','The mode changed, so its history must be scanned again'))}</div>`;
      setHistoryStatus(tr('พร้อมสแกนย้อนหลัง','Ready to scan'));
    });
    els.historyBossSelect.addEventListener('change',()=>{
      els.historyContent.innerHTML = `<div class="history-empty"><strong>${escapeHtml(tr('พร้อมวิเคราะห์บอสนี้','Ready to analyze this boss'))}</strong>${escapeHtml(tr('กด “สแกนย้อนหลังทั้งหมด” เพื่อดูทุกครั้งที่บอสตัวนี้กลับมา','Click “Scan all history” to view every appearance of this boss'))}</div>`;
      setHistoryStatus(tr('พร้อมสแกนย้อนหลัง','Ready to scan'));
    });
    els.scanHistoryBtn.addEventListener('click',scanBossHistory);
    els.compareBtn?.addEventListener('click',()=>{ void runCompare(); });
    els.compareScore?.addEventListener('keydown',(event)=>{ if (event.key==='Enter') void runCompare(); });
    els.compareScore?.addEventListener('input',()=>{
      saveTeams();
      // Rows are already loaded for this boss, so re-converting is instant.
      if (state.lastCompare && state.lastCompare.key === compareSourceKey()) void runCompare();
    });
    els.historyContent.addEventListener('click',(event)=>{
      const btn = event.target.closest('[data-history-chart-view]');
      if (!btn) return;
      const shell = btn.closest('[data-history-chart-shell]');
      if (!shell) return;
      const view = btn.dataset.historyChartView;
      shell.querySelectorAll('[data-history-chart-view]').forEach(b=>{
        const active = b.dataset.historyChartView === view;
        b.classList.toggle('active',active);
        b.setAttribute('aria-pressed',active?'true':'false');
      });
      shell.querySelectorAll('[data-chart-panel]').forEach(panel=>{
        panel.hidden = panel.dataset.chartPanel !== view;
      });
    });

    hydrateOfficialPatchCalendarCache();
    applyStaticTranslations();
    restoreTeams();
    loadNanoka();
  })();
