/* =====================================================================
   밤결사주 · 무료 사주 한 장 (client-side engine, no network calls)
   - Korean lunar calendar table (음력 1920–2040)
   - 12 절(節) entry times in KST (1920–2040) → 년주(입춘 기준)·월주
   - Julian day → 60갑자 일주, 시주(24시간 → 시지), 오행 개수, 2027 丁未 십성
   ===================================================================== */
(function (root) {
  'use strict';
  var T = root.BAMGYEOL_SAJU_TABLES;
  var START_Y = T.START_Y, END_Y = T.END_Y, LUNAR_HEX = T.LUNAR_HEX, TERMS_HEX = T.TERMS_HEX;
  var MIN_SOLAR = Date.UTC(1920, 0, 7) + 3 * 3600000;      // 1920-01-07 03:00 KST (after 소한 1920)
  var MAX_SOLAR = Date.UTC(2026, 11, 31, 23, 59) - 9 * 3600000;

  var STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var STEM_KO = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var STEM_ELEM = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
  var STEM_ELEM_IDX = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  var BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var BRANCH_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var BRANCH_ELEM = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];
  var BRANCH_ELEM_IDX = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  var BRANCH_MAIN = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8]; // 지지 본기(主氣) 천간 index
  var ELEMS = ['木', '火', '土', '金', '水'];
  var ELEM_KO = { '木': '나무', '火': '불', '土': '흙', '金': '쇠', '水': '물' };
  var ELEM_CLASS = { '木': 'wood', '火': 'fire', '土': 'earth', '金': 'metal', '水': 'water' };

  /* ---------- date helpers ---------- */
  function utcDate(y, m, d) { var t = new Date(Date.UTC(y, m - 1, d)); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), t: t.getTime() }; }
  function addDays(t, n) { var x = new Date(t + n * 86400000); return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate() }; }
  function daysInSolarMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }

  /* ---------- lunar table ---------- */
  function lunarEntry(ly) {
    var i = ly - START_Y;
    if (i < 0 || i > END_Y - START_Y) return null;
    var v = parseInt(LUNAR_HEX.substr(i * 7, 7), 16);
    return { mask: v & 0x1FFF, leap: (v >> 13) & 0xF, day: (v >> 17) & 0x1F, month: (v >> 22) & 0xF };
  }
  function lunarSeq(ly) {
    var e = lunarEntry(ly), seq = [], m;
    for (m = 1; m <= 12; m++) {
      seq.push({ m: m, leap: false, len: 0 });
      if (e.leap === m) seq.push({ m: m, leap: true, len: 0 });
    }
    for (var i = 0; i < seq.length; i++) seq[i].len = ((e.mask >> i) & 1) ? 30 : 29;
    return seq;
  }
  function lunarToSolar(ly, lm, ld, isLeap) {
    var e = lunarEntry(ly);
    if (!e) return { error: 'range' };
    if (lm < 1 || lm > 12 || ld < 1) return { error: 'invalid' };
    if (isLeap && e.leap !== lm) return { error: 'no-leap' };
    var pos = isLeap ? lm : (lm - 1) + (e.leap && lm > e.leap ? 1 : 0);
    var seq = lunarSeq(ly);
    if (pos < 0 || pos >= seq.length) return { error: 'invalid' };
    if (ld > seq[pos].len) return { error: 'day-len', len: seq[pos].len };
    var off = ld - 1, i;
    for (i = 0; i < pos; i++) off += seq[i].len;
    var t = Date.UTC(ly, e.month - 1, e.day) + off * 86400000;
    var dt = new Date(t);
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(), t: t };
  }
  function solarToLunar(y, m, d) {
    var e = lunarEntry(y);
    var ly = y;
    var ny = Date.UTC(ly, e.month - 1, e.day);
    if (Date.UTC(y, m - 1, d) < ny) { ly = y - 1; e = lunarEntry(ly); ny = Date.UTC(ly, e.month - 1, e.day); }
    var off = Math.round((Date.UTC(y, m - 1, d) - ny) / 86400000);
    var seq = lunarSeq(ly), i = 0;
    while (i < seq.length && off >= seq[i].len) { off -= seq[i].len; i++; }
    if (i >= seq.length) return null;
    return { y: ly, m: seq[i].m, d: off + 1, leap: seq[i].leap };
  }

  /* ---------- solar terms (KST moments) ---------- */
  function termEpoch(y, idx) { // idx 0=소한,1=입춘,...,11=대설
    var i = y - START_Y;
    if (i < 0 || i > END_Y - START_Y) return null;
    var code = TERMS_HEX.substr((i * 12 + idx) * 4, 4);
    var v = parseInt(code, 36);
    var doy = v >> 11, hh = (v >> 6) & 31, mm = v & 63;
    return Date.UTC(y, 0, 1 + doy, hh, mm) - 9 * 3600000; // KST wall-clock → epoch
  }

  /* ---------- pillars ---------- */
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function stemBranch(idx) { return { stem: idx % 10, branch: idx % 12 }; }
  function tenGod(d, o) {
    var e1 = STEM_ELEM_IDX[d], e2 = STEM_ELEM_IDX[o], same = (d % 2) === (o % 2);
    if (e1 === e2) return same ? '비견' : '겁재';
    if ((e1 + 1) % 5 === e2) return same ? '식신' : '상관';
    if ((e1 + 2) % 5 === e2) return same ? '편재' : '정재';
    if ((e2 + 2) % 5 === e1) return same ? '편관' : '정관';
    return same ? '편인' : '정인';
  }

  /* ---------- public calc ---------- */
  function calc(inp) {
    // inp: {year, month, day, cal:'solar'|'lunar', leap:bool, hour:null|0..23, gender:'남'|'여'|''}
    var y = inp.year, m = inp.month, d = inp.day;
    if (!(y >= 1900 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return { ok: false, error: '생년월일을 정확히 적어 주세요. (예: 1991.03.15)' };
    var solar, lunar, lunarErr = null;
    if (inp.cal === 'lunar') {
      var lr = lunarToSolar(y, m, d, !!inp.leap);
      if (lr.error === 'no-leap') return { ok: false, error: y + '년 음력 ' + m + '월에는 윤달이 없어요. 양력/음력과 날짜를 다시 확인해 주세요.' };
      if (lr.error === 'day-len') return { ok: false, error: '음력 ' + y + '년 ' + m + '월은 ' + lr.len + '일까지 있어요. 음력 생일을 다시 확인해 주세요.' };
      if (lr.error) return { ok: false, error: '음력 날짜를 확인해 주세요. (계산 가능 범위: 1920–2040년)' };
      solar = { y: lr.y, m: lr.m, d: lr.d };
      lunar = { y: y, m: m, d: d, leap: !!inp.leap };
    } else {
      if (d > daysInSolarMonth(y, m)) return { ok: false, error: '양력 ' + y + '년 ' + m + '월에는 ' + m + '월 ' + d + '일이 없어요. 날짜를 다시 확인해 주세요.' };
      solar = { y: y, m: m, d: d };
      lunar = solarToLunar(y, m, d);
    }
    var dayNoonUtc = Date.UTC(solar.y, solar.m - 1, solar.d, 12, 0) - 9 * 3600000; // 정오 KST
    if (dayNoonUtc < MIN_SOLAR || dayNoonUtc > MAX_SOLAR) return { ok: false, error: '출생 연도는 1920년~2026년 사이로 입력해 주세요.' };

    var hour = (inp.hour === null || inp.hour === undefined || inp.hour === '') ? null : Number(inp.hour);
    if (hour !== null && (isNaN(hour) || hour < 0 || hour > 23)) hour = null;
    // 절기 경계 판단: 시간을 모르면 정오 기준
    var refEpoch = hour === null ? dayNoonUtc : (Date.UTC(solar.y, solar.m - 1, solar.d, hour, 30) - 9 * 3600000);

    // ---- year pillar (입춘 기준) ----
    var ipchun = termEpoch(solar.y, 1);
    if (ipchun === null) return { ok: false, error: '이 연도의 절기 데이터가 없어 계산할 수 없어요.' };
    var sajuYear = refEpoch >= ipchun ? solar.y : solar.y - 1;
    var yIdx = ((sajuYear - 4) % 60 + 60) % 60;
    var yearSB = stemBranch(yIdx);

    // ---- month pillar (12절) ----
    var sohan = termEpoch(solar.y, 0);
    var termIdx;
    if (refEpoch < sohan) {
      termIdx = 11; // 전년도 大雪 → 子月
    } else {
      termIdx = 0;
      for (var t = 11; t >= 0; t--) {
        if (refEpoch >= termEpoch(solar.y, t)) { termIdx = t; break; }
      }
    }
    var monthIdx = (termIdx + 11) % 12; // 0=寅月 ... 11=丑月
    var monthStem = ((yearSB.stem % 5) * 2 + 2 + monthIdx) % 10;
    var monthBranch = (2 + monthIdx) % 12;

    // ---- day pillar ----
    var dayIdx = ((jdn(solar.y, solar.m, solar.d) + 49) % 60 + 60) % 60;
    var daySB = stemBranch(dayIdx);

    // ---- hour pillar (23시대 子時는 다음 날 천간으로 시천간을 잡는 만세력 기준) ----
    var hourSB = null, hourBranchIdx = null;
    if (hour !== null) {
      hourBranchIdx = Math.floor(((hour + 1) % 24) / 2);
      var hourBaseStem = hour === 23 ? (dayIdx + 1) % 10 : daySB.stem;
      var hourStem = ((hourBaseStem % 5) * 2 + hourBranchIdx) % 10;
      hourSB = { stem: hourStem, branch: hourBranchIdx };
    }

    // ---- pillars with ten gods ----
    function mk(stem, branch, self) {
      return {
        stem: stem, branch: branch,
        stemChar: STEMS[stem], stemKo: STEM_KO[stem], stemElem: STEM_ELEM[stem],
        branchChar: BRANCHES[branch], branchKo: BRANCH_KO[branch], branchElem: BRANCH_ELEM[branch],
        stemTen: self ? '일간' : tenGod(daySB.stem, stem),
        branchTen: tenGod(daySB.stem, BRANCH_MAIN[branch])
      };
    }
    var pillars = {
      year: mk(yearSB.stem, yearSB.branch, false),
      month: mk(monthStem, monthBranch, false),
      day: mk(daySB.stem, daySB.branch, true),
      hour: hourSB ? mk(hourSB.stem, hourSB.branch, false) : null
    };

    // ---- five elements ----
    var counts = { '木': 0, '火': 0, '土': 0, '金': 0, '水': 0 };
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      var p = pillars[k]; if (!p) return;
      counts[p.stemElem]++; counts[p.branchElem]++;
    });
    var totalChars = counts['木'] + counts['火'] + counts['土'] + counts['金'] + counts['水'];
    var maxElem = ELEMS[0], minElem = ELEMS[0];
    ELEMS.forEach(function (e) {
      if (counts[e] > counts[maxElem]) maxElem = e;
      if (counts[e] < counts[minElem]) minElem = e;
    });

    // ---- 2027 정미년 (丁未) ----
    var tfStem = 3, tfBranch = 7; // 丁, 未
    var ten2027 = tenGod(daySB.stem, tfStem);
    var ten2027Branch = tenGod(daySB.stem, BRANCH_MAIN[tfBranch]);

    return {
      ok: true,
      input: { cal: inp.cal, leap: !!inp.leap, hour: hour, gender: inp.gender || '' },
      solar: solar, lunar: lunar,
      pillars: pillars, counts: counts, totalChars: totalChars, maxElem: maxElem, minElem: minElem,
      dayStem: daySB.stem,
      ten2027: ten2027, ten2027Branch: ten2027Branch
    };
  }

  /* ---------- plain-language content ---------- */
  var DAY_MASTER = {
    0: { nick: '큰 나무', el: '木', text: '곧게 뻗는 큰 나무. 방향이 정해지면 묵묵히 밀고 나가는 힘이 있어요.' },
    1: { nick: '풀·덩굴', el: '木', text: '유연하게 감고 올라가는 풀과 덩굴. 상황에 맞춰 부드럽게 길을 찾아요.' },
    2: { nick: '태양', el: '火', text: '환하게 비추는 태양. 감정이 솔직하고 주변을 밝히는 힘이 있어요.' },
    3: { nick: '촛불·등불', el: '火', text: '어둠을 데우는 작은 불꽃. 섬세하고 한 사람에게 깊게 스며들어요.' },
    4: { nick: '큰 산', el: '土', text: '든든한 산과 들판. 중심을 잡아 주고 좀처럼 흔들리지 않아요.' },
    5: { nick: '기름진 흙', el: '土', text: '씨앗을 품는 논밭의 흙. 현실을 세심하게 챙기고 사람을 살려요.' },
    6: { nick: '단단한 쇠', el: '金', text: '결을 다듬는 단단한 쇠. 원칙이 분명하고 결단이 빨라요.' },
    7: { nick: '보석', el: '金', text: '빛을 내는 보석. 감각이 예민하고 세밀한 것을 잘 다듬어요.' },
    8: { nick: '큰 바다', el: '水', text: '넓게 흐르는 바다. 시야가 넓고 열린 생각을 좋아해요.' },
    9: { nick: '이슬비', el: '水', text: '조용히 스며드는 이슬비. 섬세하고 공감과 영감이 뛰어나요.' }
  };

  var TEN_2027 = {
    '정관': {
      key: '자리 · 신뢰',
      title: '자리와 규칙이 나를 세워 주는 해',
      line: '2027년은 자격·계약·승진·지원처럼 공식적인 기회가 눈에 들어오기 쉬운 해예요. 중심을 지키면 신뢰가 쌓입니다.',
      action: '하고 싶은 일이 있다면 올해 안에 지원·신청·자격처럼 공식 절차를 한 번 밟아 보세요.'
    },
    '편관': {
      key: '도전 · 단련',
      title: '목표를 한 단계 높여 보는 해',
      line: '평소보다 도전적인 자리가 와도 한 가지에 집중하면 근력이 돼요. 몸을 쓰는 루틴이 특히 잘 받습니다.',
      action: '큰 결정은 하루 쉬어 가며 보고, 운동·산책으로 에너지를 빼 주세요.'
    },
    '정재': {
      key: '축적 · 안정',
      title: '꾸준함이 눈에 보이는 해',
      line: '월급·저축·성실함이 차곡차곡 쌓이는 해예요. 화려한 한 방보다 반복이 이깁니다.',
      action: '한 달 수입·지출을 적어 보고, 자동이체로 새는 돈을 막아 보세요.'
    },
    '편재': {
      key: '활동 · 기회',
      title: '기회가 여기저기 열리는 해',
      line: '사람과 정보를 넓게 만날수록 길이 보여요. 손에 잡히는 기회를 가볍게 굴려 보세요.',
      action: '여러 길을 동시에 키우기보다, 수익이 나는 하나를 정해 집중해 보세요.'
    },
    '식신': {
      key: '여유 · 재능',
      title: '좋아하는 것이 평판이 되는 해',
      line: '먹고 베풀고 만드는 일에서 여유가 생겨요. 꾸준히 하면 이름이 자연스럽게 따라옵니다.',
      action: '매일 20분, 좋아하는 일로 무언가 만들거나 기록해 보세요.'
    },
    '상관': {
      key: '표현 · 발산',
      title: '재능이 밖으로 뻗는 해',
      line: '말과 글로 이름이 알려지기 좋아요. 표현이 살아나는 만큼 말투만 다듬으면 최고의 해예요.',
      action: '의견을 낼 때는 결론보다 근거를 먼저. 말은 한 번 자른 뒤 보내 보세요.'
    },
    '정인': {
      key: '배움 · 쉼',
      title: '배움과 보살핌이 들어오는 해',
      line: '새 공부와 자격증이 잘 붙고, 주변의 도움도 자연스럽게 들어와요. 충분히 쉬는 것이 곧 실력입니다.',
      action: '한 가지 배움을 시작하고, 잠과 휴식을 일정처럼 챙겨 보세요.'
    },
    '편인': {
      key: '영감 · 직관',
      title: '혼자만의 생각이 깊어지는 해',
      line: '직관과 영감이 예민해져 아이디어가 잘 떠올라요. 남들이 못 본 길이 보일 수 있습니다.',
      action: '떠오른 생각은 바로 메모하고, 생각이 길어지지 않게 밤 12시 전에는 잠자리에 들어 보세요.'
    },
    '비견': {
      key: '자립 · 동료',
      title: '내 편과 내 기준이 세워지는 해',
      line: '친구·동료가 힘이 되고, 혼자서도 서는 힘이 자라나요. 같이 하면 더 멀리 갑니다.',
      action: '혼자 끌고 가기보다 마음 맞는 한 사람에게 ‘같이 하자’고 말해 보세요.'
    },
    '겁재': {
      key: '승부 · 페이스',
      title: '경쟁 속에서 내 힘을 확인하는 해',
      line: '경쟁이나 비교의 자리에서 내 강점이 또렷해져요. 이기고 지는 것보다 내 페이스를 지키는 게 관건이에요.',
      action: '지출·투자 고민은 믿을 수 있는 사람에게 꼭 공유하고, 결정은 하루 뒤에 해 보세요.'
    }
  };

  var ELEM_TIP = {
    '木': '초록색 소품, 산책, 새로운 배움처럼 ‘자라남’을 채우는 것',
    '火': '햇볕, 따뜻한 사람, 표현하기처럼 ‘드러냄’을 채우는 것',
    '土': '규칙적인 식사, 흙길·산 걷기, 중심 잡기처럼 ‘버팀’을 채우는 것',
    '金': '정리정돈, 규칙, 결정하기처럼 ‘매듭’을 채우는 것',
    '水': '물 마시기, 충분한 잠, 생각 흘려보내기처럼 ‘쉼’을 채우는 것'
  };

  var PILLAR_META = {
    year: { label: '년주', role: '뿌리 · 환경', sub: '타고난 바탕과 어린 시절의 환경' },
    month: { label: '월주', role: '성장 · 일', sub: '자라난 환경과 일하는 방식' },
    day: { label: '일주', role: '나 · 가까운 사람', sub: '나 자신과 가까운 사람' },
    hour: { label: '시주', role: '꿈 · 후반', sub: '꿈과 후반기의 결' }
  };

  root.BAMGYEOL_SAJU = {
    calc: calc,
    lunarToSolar: lunarToSolar,
    solarToLunar: solarToLunar,
    tenGod: tenGod,
    STEMS: STEMS, STEM_KO: STEM_KO, STEM_ELEM: STEM_ELEM,
    BRANCHES: BRANCHES, BRANCH_KO: BRANCH_KO, BRANCH_ELEM: BRANCH_ELEM,
    ELEMS: ELEMS, ELEM_KO: ELEM_KO, ELEM_CLASS: ELEM_CLASS,
    DAY_MASTER: DAY_MASTER, TEN_2027: TEN_2027, ELEM_TIP: ELEM_TIP, PILLAR_META: PILLAR_META
  };
})(window);
