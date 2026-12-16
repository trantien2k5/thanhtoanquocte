/* AI Adaptive Learning Engine v2: Continuous 100x Stream + Ebbinghaus + Confusion Pairs + Load Balancer */
(function (TTQT) {
  'use strict';

  var QSTATS_KEY = 'ttqt_qstats_v1';
  var LAST_SESSION_KEY = 'ttqt_last_smart_uids_v1';
  var RETIRED_KEY = 'ttqt_retired_v1';

  var ALL_CONCEPTS = [
    'Tổng quan, Rủi ro & Pháp lý TTQT',
    'Tỷ giá & Tính toán tỷ giá',
    'Cung-Cầu & Điều hành tỷ giá',
    'Thị trường Forex & Phái sinh',
    'Hối phiếu, Lệnh phiếu & Séc',
    'Chuyển tiền, CAD & SWIFT',
    'Phương thức Nhờ thu (URC 522)',
    'Tín dụng chứng từ (L/C & UCP 600)',
    'Chứng từ & Kiểm tra BCT',
    'Incoterms® 2020',
  ];

  // Các cặp bẫy đối xứng kinh điển trong TTQT để AI tự ghép đối chiếu khi người học sai 1 vế
  var CONFUSION_GROUPS = [
    { name: 'D/P vs D/A', re: /(d\/p|d\/a|trả tiền trao chứng từ|chấp nhận trao chứng từ)/i },
    { name: 'Nostro vs Vostro', re: /(nostro|vostro|tài khoản đại lý)/i },
    { name: 'UCP 600 Đ.14 vs Đ.16', re: /(điều 14|điều 16|5 ngày làm việc|thông báo từ chối|21 ngày)/i },
    { name: 'B/L vs AWB vs Sea Waybill', re: /(vận đơn đường biển|ocean b\/l|awb|air waybill|sea waybill|chứng từ sở hữu)/i },
    { name: 'FOB vs FCA vs CIF', re: /(fob|fca|cif|cip|bảo hiểm.*110|incoterms)/i },
    { name: 'Hối phiếu vs Lệnh phiếu vs Séc', re: /(hối phiếu đòi nợ|lệnh phiếu|promissory|séc|cheque|kỳ phiếu)/i },
    { name: 'T/T trả trước vs trả sau', re: /(t\/t trả trước|t\/t trả sau|chuyển tiền trả trước|chuyển tiền trả sau)/i },
    { name: 'Dung sai Đ.30a vs Đ.30b', re: /(điều 30|dung sai|about|circa|5%|10%)/i },
    { name: 'L/C Chuyển nhượng vs Giáp lưng', re: /(chuyển nhượng|transferable|giáp lưng|back-to-back)/i },
    { name: 'Yết giá trực tiếp vs gián tiếp', re: /(trực tiếp|gián tiếp|tỷ giá mua|tỷ giá bán|bid|ask)/i },
  ];

  function detectConcept(q) {
    var txt = ((q.question || '') + ' ' + (q.explanation || '')).toLowerCase();
    if (/(incoterms|exw|ddp|dap|dpu|fca|fas|cfr|cpt|fob.*cif|cif.*fob)/.test(txt)) return 'Incoterms® 2020';
    if (/(vận đơn|b\/l|awb|sea waybill|hóa đơn thương mại|packing list|phiếu đóng gói|chứng nhận xuất xứ|c\/o|bảo hiểm.*110|chứng từ bảo hiểm|dung sai|isbp|điều 14|điều 16|điều 18|điều 20|điều 28|điều 30|bất hợp lệ|kiểm tra chứng từ)/.test(txt)) return 'Chứng từ & Kiểm tra BCT';
    if (/(nhờ thu|urc 522|d\/p|d\/a|nhờ thu trơn|chỉ thị nhờ thu)/.test(txt) && !/tín dụng chứng từ/.test((q.question || '').toLowerCase())) return 'Phương thức Nhờ thu (URC 522)';
    if (/(tỷ giá chéo|yết giá|điểm tỷ giá|mua vào|bán ra|tính tỷ giá|kỳ hạn|swap points|hoán đổi|forward)/.test(txt) && q.chapter <= 3) return 'Tỷ giá & Tính toán tỷ giá';
    if (/(cung|cầu ngoại tệ|chế độ tỷ giá|trung tâm|biên độ|thả nổi|cố định|phá giá|nâng giá)/.test(txt) && q.chapter <= 3) return 'Cung-Cầu & Điều hành tỷ giá';
    if (/(forex|ngoại hối|spot|future|option|quyền chọn|giao ngay|tương lai|bảo hiểm rủi ro tỷ giá)/.test(txt) && q.chapter <= 3) return 'Thị trường Forex & Phái sinh';
    if (/(hối phiếu|lệnh phiếu|séc|cheque|ký hậu|chiết khấu.*hối|chấp nhận.*hối|bảo lãnh.*hối|drawer|drawee|ulb|after sight|công cụ chuyển nhượng)/.test(txt) && q.chapter === 4) return 'Hối phiếu, Lệnh phiếu & Séc';
    if (/(chuyển tiền|t\/t|m\/t|cad|ghi sổ|open account|nostro|vostro|swift|mt103|iso 20022)/.test(txt)) return 'Chuyển tiền, CAD & SWIFT';
    if (/(l\/c|tín dụng chứng từ|ucp 600|mt700|tu chỉnh|ngân hàng phát hành|ngân hàng thông báo|xác nhận|standby|red clause|giáp lưng|chuyển nhượng)/.test(txt)) return 'Tín dụng chứng từ (L/C & UCP 600)';
    if (q.chapter === 4) return 'Hối phiếu, Lệnh phiếu & Séc';
    if (q.chapter === 6) return 'Chứng từ & Kiểm tra BCT';
    return 'Tổng quan, Rủi ro & Pháp lý TTQT';
  }

  function detectConfusionGroup(q) {
    var txt = (q.question || '') + ' ' + (q.explanation || '');
    for (var i = 0; i < CONFUSION_GROUPS.length; i++) {
      if (CONFUSION_GROUPS[i].re.test(txt)) return CONFUSION_GROUPS[i].name;
    }
    return null;
  }

  function isHeavyQuestion(q) {
    return q.tier === 'van_dung' || (q.question || '').length > 155 || /\d+[.,]\d{2,}/.test(q.question || '');
  }

  // Gắn metadata cho 266 câu
  (TTQT.BANK || []).forEach(function (q) {
    q.concept = detectConcept(q);
    q.confusionGroup = detectConfusionGroup(q);
    q.isHeavy = isHeavyQuestion(q);
  });
  (TTQT.EXAMS || []).forEach(function (ex) {
    (ex.questions || []).forEach(function (q) {
      var b = TTQT.BANK_MAP[q.uid];
      q.concept = (b && b.concept) || detectConcept(q);
      q.confusionGroup = (b && b.confusionGroup) || detectConfusionGroup(q);
      q.isHeavy = (b && b.isHeavy) || isHeavyQuestion(q);
    });
  });

  function getQStats() { return TTQT.readJSON(QSTATS_KEY, {}); }
  function saveQStats(map) { TTQT.writeJSON(QSTATS_KEY, map); }
  function getRetiredMap() { return TTQT.readJSON(RETIRED_KEY, {}); }
  function saveRetiredMap(map) { TTQT.writeJSON(RETIRED_KEY, map); }

  TTQT.ALL_CONCEPTS = ALL_CONCEPTS;
  TTQT.getQStats = getQStats;
  TTQT.getRetiredMap = getRetiredMap;

  TTQT.retireQuestion = function (uid) {
    if (!uid) return;
    var map = getRetiredMap();
    map[uid] = Date.now();
    saveRetiredMap(map);
    // Đồng thời đánh dấu vững trong qstats nếu chưa seen
    var qs = getQStats();
    var cur = qs[uid] || { seen: 1, wrong: 0, streak: 3, ease: 2.6, intervalHrs: 240, avgMs: 4000, hesitations: 0, lastAt: Date.now() };
    cur.streak = Math.max(3, cur.streak || 3);
    cur.intervalHrs = Math.max(240, cur.intervalHrs || 240);
    cur.lastAt = Date.now();
    qs[uid] = cur;
    saveQStats(qs);
  };

  TTQT.clearRetired = function () {
    saveRetiredMap({});
  };

  TTQT.clearQStats = function () {
    saveQStats({});
    saveRetiredMap({});
    TTQT.writeJSON(LAST_SESSION_KEY, []);
  };

  /* Ebbinghaus Retention R(t) = exp(-t / S) */
  function calcRetention(s, nowMs) {
    if (!s || !s.seen) return 0;
    if (s.streak === 0 && s.wrong > 0) return 0.15;
    var hrs = Math.max(0, ((nowMs || Date.now()) - (s.lastAt || nowMs || Date.now())) / 3600000);
    var stability = Math.max(1, s.intervalHrs || (4 * Math.pow(2.2, Math.min(4, s.streak || 1))));
    return Math.exp(-hrs / stability);
  }

  /* Cập nhật thống kê SM-2 + Thời gian phản xạ + Độ tự tin */
  TTQT.recordQuestionOutcome = function (uid, isCorrect, meta) {
    if (!uid) return;
    var opts = meta || {};
    var elapsedMs = typeof opts.elapsedMs === 'number' ? Math.max(500, Math.min(180000, opts.elapsedMs)) : 10000;
    var wasFlagged = Boolean(opts.wasFlagged);

    var map = getQStats();
    var cur = map[uid] || {
      seen: 0, wrong: 0, streak: 0, ease: 2.3, intervalHrs: 2, avgMs: 0, hesitations: 0, lastAt: 0,
    };

    cur.seen += 1;
    cur.lastAt = Date.now();
    cur.avgMs = cur.avgMs ? Math.round(cur.avgMs * 0.65 + elapsedMs * 0.35) : elapsedMs;

    var ease = cur.ease || 2.3;
    var interval = cur.intervalHrs || 2;

    if (isCorrect) {
      cur.streak = (cur.streak || 0) + 1;
      var isSlowOrUnsure = elapsedMs > 25000 || wasFlagged;
      var isFastConfident = elapsedMs <= 9000 && !wasFlagged;

      if (isSlowOrUnsure) {
        cur.hesitations = (cur.hesitations || 0) + 1;
        ease = Math.max(1.4, ease - 0.08);
        interval = Math.max(4, interval * 1.35);
      } else if (isFastConfident) {
        ease = Math.min(2.9, ease + 0.16);
        interval = cur.streak === 1 ? 12 : interval * ease;
      } else {
        interval = cur.streak === 1 ? 6 : interval * (ease * 0.9);
      }
    } else {
      cur.wrong += 1;
      cur.streak = 0;
      ease = Math.max(1.3, ease - 0.28);
      interval = 0.5;
      // Nếu từng retire mà làm sai lại -> bỏ retire
      var ret = getRetiredMap();
      if (ret[uid]) {
        delete ret[uid];
        saveRetiredMap(ret);
      }
    }

    cur.ease = Number(ease.toFixed(2));
    cur.intervalHrs = Number(Math.min(720, interval).toFixed(2));
    map[uid] = cur;
    saveQStats(map);
  };

  /* Đối chiếu câu hỏi với mục phù hợp nhất trong Cẩm nang 6 Chương */
  TTQT.findKnowledgeMatch = function (q) {
    var kb = TTQT.KB;
    if (!kb || !kb.chapters || !q) return null;
    var ch = kb.chapters.filter(function (c) { return c.id === q.chapter; })[0] || kb.chapters[0];
    if (!ch || !ch.sections || !ch.sections.length) return null;

    var rawWords = ((q.question || '') + ' ' + (q.explanation || '')).toLowerCase()
      .replace(/[^\p{L}\p{N}\/\s]/gu, ' ')
      .split(/\s+/)
      .filter(function (w) { return w.length >= 3; });

    var stopWords = { 'trong': 1, 'theo': 1, 'như': 1, 'nào': 1, 'của': 1, 'với': 1, 'khi': 1, 'không': 1, 'được': 1, 'cho': 1, 'những': 1, 'các': 1, 'sau': 1, 'đây': 1, 'tại': 1, 'làm': 1, 'bằng': 1, 'một': 1, 'người': 1, 'hàng': 1 };
    var tokens = [];
    var seenTok = {};
    rawWords.forEach(function (w) {
      if (!stopWords[w] && !seenTok[w]) {
        seenTok[w] = true;
        tokens.push(w);
      }
    });

    var bestSec = ch.sections[0];
    var bestScore = -1;

    ch.sections.forEach(function (sec) {
      var blob = (sec.title + ' ' + sec.blocks.map(function (b) {
        if (b.text) return b.text;
        if (b.lines) return b.lines.join(' ');
        return '';
      }).join(' ')).toLowerCase();

      var score = 0;
      tokens.forEach(function (tk) {
        if (sec.title.toLowerCase().indexOf(tk) !== -1) score += 3;
        else if (blob.indexOf(tk) !== -1) score += 1;
      });
      if (score > bestScore) {
        bestScore = score;
        bestSec = sec;
      }
    });

    return { chapterTitle: ch.title, section: bestSec };
  };

  TTQT.getAIDiagnostics = function () {
    var bank = TTQT.BANK || [];
    var stats = getQStats();
    var retired = getRetiredMap();
    var now = Date.now();

    var conceptStats = {};
    ALL_CONCEPTS.forEach(function (c) {
      conceptStats[c] = { name: c, total: 0, seen: 0, mastered: 0, wrongCount: 0, totalAttempts: 0, retentionSum: 0 };
    });

    var tierWeight = { nhan_biet: 0.35, thong_hieu: 0.65, van_dung: 1.0 };
    var skillNum = 0, skillDen = 0, dueCount = 0, weakCount = 0, masteredCount = 0, totalRetention = 0, retiredCount = 0;

    bank.forEach(function (q) {
      var cName = q.concept || detectConcept(q);
      var cs = conceptStats[cName];
      cs.total += 1;

      if (retired[q.uid]) retiredCount += 1;
      var s = stats[q.uid];
      var tw = tierWeight[q.tier] || 0.65;

      if (s && s.seen > 0) {
        cs.seen += 1;
        cs.totalAttempts += s.seen;
        cs.wrongCount += s.wrong;

        var r = retired[q.uid] ? 1 : calcRetention(s, now);
        cs.retentionSum += r;
        totalRetention += r;

        var qAcc = Math.max(0, (s.seen - s.wrong) / s.seen);
        skillNum += qAcc * tw;
        skillDen += tw;

        if (!retired[q.uid] && s.streak === 0 && s.wrong > 0) weakCount += 1;
        else if (!retired[q.uid] && r < 0.72) dueCount += 1;
        if (retired[q.uid] || (s.streak >= 2 && r >= 0.7)) {
          masteredCount += 1;
          cs.mastered += 1;
        }
      }
    });

    var theta = skillDen > 0 ? Math.max(0.1, Math.min(0.98, skillNum / skillDen)) : 0.5;
    var coverage = bank.length ? (bank.length - bank.filter(function (q) { return !retired[q.uid] && (!stats[q.uid] || !stats[q.uid].seen); }).length) / bank.length : 0;
    var avgRetention = bank.length ? totalRetention / bank.length : 0;
    var readinessPct = Math.round(Math.min(100, (coverage * 0.45 + avgRetention * 0.55) * 100));

    var conceptsArr = Object.keys(conceptStats).map(function (k) {
      var c = conceptStats[k];
      var acc = c.totalAttempts > 0 ? Math.round(((c.totalAttempts - c.wrongCount) / c.totalAttempts) * 100) : null;
      var masteryPct = c.total > 0 ? Math.round((c.mastered / c.total) * 100) : 0;
      var priorityScore = acc === null ? 55 : (100 - acc) * 1.2 + (100 - masteryPct) * 0.4;
      return { name: c.name, total: c.total, seen: c.seen, mastered: c.mastered, acc: acc, masteryPct: masteryPct, priorityScore: priorityScore };
    });

    var weakConcepts = conceptsArr.slice().sort(function (a, b) { return b.priorityScore - a.priorityScore; });
    var topWeak = weakConcepts.filter(function (c) { return c.acc !== null && c.acc < 80; })[0] || weakConcepts[0];

    var focusHint = 'Luyện liên tục không gián đoạn • Ưu tiên câu trọng tâm 9 đề VHU';
    if (weakCount > 0) focusHint = 'AI ưu tiên ' + weakCount + ' lỗ hổng' + (topWeak && topWeak.acc !== null ? ' • Hổng: ' + topWeak.name : '');
    else if (dueCount > 0) focusHint = dueCount + ' câu sắp quên • Luyện liên tục siêu tốc';
    else if (topWeak && topWeak.acc !== null) focusHint = 'Nâng điểm: ' + topWeak.name + ' (' + topWeak.acc + '%)';

    return {
      theta: theta,
      levelLabel: theta >= 0.75 ? 'Vững vàng' : theta >= 0.48 ? 'Trung bình khá' : 'Đang xây nền',
      readinessPct: readinessPct,
      dueCount: dueCount,
      weakCount: weakCount,
      retiredCount: retiredCount,
      masteredCount: masteredCount,
      concepts: conceptsArr,
      weakestConcept: topWeak,
      focusHint: focusHint,
    };
  };

  TTQT.getMasterySummary = function () {
    var map = getQStats();
    var retired = getRetiredMap();
    var bank = TTQT.BANK || [];
    var now = Date.now();
    var mastered = 0, learning = 0, weak = 0, unseen = 0, due = 0;

    bank.forEach(function (q) {
      if (retired[q.uid]) { mastered += 1; return; }
      var s = map[q.uid];
      if (!s || s.seen === 0) unseen += 1;
      else if (s.streak === 0 && s.wrong > 0) weak += 1;
      else {
        var r = calcRetention(s, now);
        if (s.streak >= 2 && r >= 0.72) mastered += 1;
        else { learning += 1; if (r < 0.72) due += 1; }
      }
    });

    return {
      total: bank.length,
      mastered: mastered,
      learning: learning,
      weak: weak,
      due: due,
      unseen: unseen,
      retired: Object.keys(retired).length,
      pct: bank.length ? Math.round((mastered / bank.length) * 100) : 0,
    };
  };

  TTQT.getQuestionTag = function (uid, aiReason) {
    if (aiReason) return aiReason;
    if (getRetiredMap()[uid]) return { label: 'Đã thuộc làu', cls: 'badge-green' };
    var s = getQStats()[uid];
    if (!s || s.seen === 0) return { label: 'Khám phá mới', cls: 'badge-blue' };
    if (s.streak === 0 && s.wrong > 0) return { label: 'Lỗ hổng (' + s.wrong + 'x sai)', cls: 'badge-red' };
    var r = calcRetention(s, Date.now());
    if (r < 0.72) return { label: 'Sắp quên (' + Math.round(r * 100) + '%)', cls: 'badge-amber' };
    if (s.hesitations > 0 && s.streak < 2) return { label: 'Còn do dự', cls: 'badge-amber' };
    if (s.streak >= 2) return { label: 'Đã vững (' + Math.round(r * 100) + '%)', cls: 'badge-green' };
    return { label: 'Đang củng cố', cls: 'badge-indigo' };
  };

  /* Chọn pool câu hỏi tối ưu (bỏ qua câu đã Retired nếu còn câu chưa thuộc) */
  function scorePool(pool, opts) {
    var stats = getQStats();
    var retired = getRetiredMap();
    var diag = TTQT.getAIDiagnostics();
    var excludeSet = opts.excludeSet || {};
    var now = Date.now();

    var conceptMult = {};
    diag.concepts.forEach(function (c) {
      conceptMult[c.name] = c.acc === null ? 1.15 : 1.0 + Math.min(1.25, ((100 - c.acc) / 100) * 1.45);
    });

    var theta = diag.theta;
    var tierBoost = {
      nhan_biet: theta < 0.45 ? 1.4 : theta < 0.75 ? 1.0 : 0.72,
      thong_hieu: 1.15,
      van_dung: theta < 0.45 ? 0.75 : theta < 0.75 ? 1.15 : 1.5,
    };

    var activePool = pool.filter(function (q) { return !retired[q.uid] && !excludeSet[q.uid]; });
    if (activePool.length === 0) {
      activePool = pool.filter(function (q) { return !excludeSet[q.uid]; });
    }
    if (activePool.length === 0) activePool = pool;

    return activePool.map(function (q) {
      var s = stats[q.uid];
      var cMult = conceptMult[q.concept] || 1.0;
      var tMult = tierBoost[q.tier] || 1.0;
      // Pareto High-Yield: câu xuất hiện ở nhiều đề VHU hơn được ưu tiên học trước
      var paretoMult = 1.0 + Math.min(0.45, (((q.examRefs && q.examRefs.length) || 1) - 1) * 0.18);

      var weight = 10;
      var reason = { label: 'Khám phá mới', cls: 'badge-blue' };

      if (!s || s.seen === 0) {
        weight = 48 * cMult * tMult * paretoMult;
        if (paretoMult >= 1.25) reason = { label: 'Trọng tâm cao', cls: 'badge-indigo' };
        else if (cMult >= 1.35) reason = { label: 'Bù lỗ hổng', cls: 'badge-indigo' };
      } else if (s.streak === 0 && s.wrong > 0) {
        weight = (85 + s.wrong * 28) * cMult;
        reason = { label: 'Lỗ hổng (' + s.wrong + 'x sai)', cls: 'badge-red' };
      } else {
        var r = calcRetention(s, now);
        if (r < 0.75 || (s.hesitations > 0 && s.streak < 2)) {
          weight = (32 + (1 - r) * 65 + (s.hesitations || 0) * 15) * cMult * tMult;
          reason = r < 0.75 ? { label: 'Sắp quên (' + Math.round(r * 100) + '%)', cls: 'badge-amber' } : { label: 'Từng do dự', cls: 'badge-amber' };
        } else {
          weight = Math.max(1, 12 / (1 + (s.streak || 0) * 1.5)) * cMult * tMult;
          reason = { label: 'Củng cố (' + Math.round(r * 100) + '%)', cls: 'badge-green' };
        }
      }

      // Cân bằng tải nhận thức nếu 2 câu trước đều nặng
      if (opts.avoidHeavy && q.isHeavy) weight *= 0.25;
      if (opts.preferLight && !q.isHeavy) weight *= 1.8;

      var u = Math.max(0.0001, Math.random());
      return { q: q, w: weight, reason: reason, key: Math.pow(u, 1 / Math.max(0.5, weight)) };
    }).sort(function (a, b) { return b.key - a.key; });
  }

  TTQT.pickSmartQuestions = function (options) {
    var opts = options || {};
    var bank = TTQT.BANK || [];
    var chapters = opts.chapters && opts.chapters.length ? opts.chapters : [1, 2, 3, 4, 5, 6];
    var tiers = opts.tiers && opts.tiers.length ? opts.tiers : ['nhan_biet', 'thong_hieu', 'van_dung'];
    var onlyWrong = Boolean(opts.onlyWrong);
    var conceptFilter = opts.concept || null;
    var count = opts.count || 20;

    var pool = bank.filter(function (q) {
      if (chapters.indexOf(q.chapter) === -1) return false;
      if (tiers.indexOf(q.tier) === -1) return false;
      if (conceptFilter && q.concept !== conceptFilter) return false;
      if (onlyWrong && TTQT.state.wrongIds.indexOf(q.uid) === -1) return false;
      return true;
    });

    if (pool.length === 0) return [];
    var scored = scorePool(pool, {});

    // Đảm bảo nhóm Lỗ hổng (sai) và Sắp quên luôn giữ được suất ưu tiên thực thụ (không bị pool lớn lấn át)
    var stats = getQStats();
    var now = Date.now();
    var weakScored = [];
    var dueScored = [];
    var otherScored = [];

    scored.forEach(function (it) {
      var s = stats[it.q.uid];
      if (s && s.seen > 0 && s.streak === 0 && s.wrong > 0) weakScored.push(it);
      else if (s && s.seen > 0 && calcRetention(s, now) < 0.75) dueScored.push(it);
      else otherScored.push(it);
    });

    var pickedMap = {};
    var pickedList = [];
    function pushScored(arr, maxTake) {
      var taken = 0;
      for (var i = 0; i < arr.length && pickedList.length < count && taken < maxTake; i++) {
        var q = arr[i].q;
        if (!pickedMap[q.uid]) {
          pickedMap[q.uid] = true;
          pickedList.push(Object.assign({}, q, { aiReason: arr[i].reason }));
          taken += 1;
        }
      }
    }

    pushScored(weakScored, Math.max(1, Math.ceil(count * 0.35)));
    pushScored(dueScored, Math.ceil(count * 0.25));
    pushScored(otherScored, count - pickedList.length);
    if (pickedList.length < count) pushScored(scored, count - pickedList.length);
    var picked = pickedList;

    // Sắp xếp xen kẽ tải nhận thức (không dồn 3 câu nặng liên tiếp)
    var light = picked.filter(function (q) { return !q.isHeavy; });
    var heavy = picked.filter(function (q) { return q.isHeavy; });
    var balanced = [];
    while (light.length || heavy.length) {
      if (light.length) balanced.push(light.shift());
      if (heavy.length) balanced.push(heavy.shift());
      if (light.length) balanced.push(light.shift());
    }
    return balanced;
  };

  /* Bốc tiếp 1 câu tối ưu cho luồng Luyện Liên Tục (∞) */
  TTQT.pickNextContinuousQuestion = function (sess) {
    if (!sess) return null;
    var cfg = sess.config || {};
    var chapters = cfg.chapters || [1, 2, 3, 4, 5, 6];
    var tiers = cfg.tiers || ['nhan_biet', 'thong_hieu', 'van_dung'];
    var conceptFilter = cfg.concept || null;
    var onlyWrong = Boolean(cfg.onlyWrong);

    // 1. Kiểm tra hàng đợi Micro-Retry / Confusion Twin đến lượt chưa
    if (!sess.retryQueue) sess.retryQueue = [];
    var currentPos = sess.questions.length;
    for (var i = 0; i < sess.retryQueue.length; i++) {
      if (sess.retryQueue[i].dueAt <= currentPos) {
        var item = sess.retryQueue.splice(i, 1)[0];
        var base = TTQT.BANK_MAP[item.uid];
        if (base) {
          return Object.assign({}, base, {
            options: Object.assign({}, base.options),
            aiReason: item.reason,
          });
        }
      }
    }

    // 2. Bốc từ pool tránh lặp 25 câu gần nhất trong phiên
    var recentSet = {};
    var recentSlice = sess.questions.slice(-25);
    recentSlice.forEach(function (q) { recentSet[q.uid] = true; });

    var lastTwo = sess.questions.slice(-2);
    var twoHeavy = lastTwo.length === 2 && lastTwo[0].isHeavy && lastTwo[1].isHeavy;

    var pool = (TTQT.BANK || []).filter(function (q) {
      if (chapters.indexOf(q.chapter) === -1) return false;
      if (tiers.indexOf(q.tier) === -1) return false;
      if (conceptFilter && q.concept !== conceptFilter) return false;
      if (onlyWrong && TTQT.state.wrongIds.indexOf(q.uid) === -1) return false;
      return true;
    });

    if (!pool.length) return null;
    var scored = scorePool(pool, { excludeSet: recentSet, avoidHeavy: twoHeavy, preferLight: twoHeavy });
    var top = scored[0];
    if (!top) return null;

    return Object.assign({}, top.q, {
      options: Object.assign({}, top.q.options),
      aiReason: top.reason,
    });
  };

  /* Xử lý phản hồi tức thì trong luồng Luyện Liên Tục: Micro-Retry + Confusion Twin */
  TTQT.scheduleContinuousFollowUp = function (sess, q, isCorrect) {
    if (!sess || !sess.config.isContinuous || !q) return;
    if (!sess.retryQueue) sess.retryQueue = [];

    if (!isCorrect) {
      var curLen = sess.questions.length;
      // Chèn lại chính câu sai sau 4 câu để Active Recall ngay
      var alreadyQueued = sess.retryQueue.some(function (it) { return it.uid === q.uid; });
      if (!alreadyQueued) {
        sess.retryQueue.push({
          uid: q.uid,
          dueAt: curLen + 3,
          reason: { label: 'Nhắc lại câu sai', cls: 'badge-red' },
        });
      }

      // Tìm câu cặp đôi bẫy dễ nhầm (Confusion Twin) chèn ngay sau 1-2 câu
      if (q.confusionGroup) {
        var twins = (TTQT.BANK || []).filter(function (cand) {
          return cand.uid !== q.uid && cand.confusionGroup === q.confusionGroup && !getRetiredMap()[cand.uid];
        });
        if (twins.length > 0) {
          var twin = twins[Math.floor(Math.random() * twins.length)];
          var twinQueued = sess.retryQueue.some(function (it) { return it.uid === twin.uid; });
          if (!twinQueued) {
            sess.retryQueue.push({
              uid: twin.uid,
              dueAt: curLen + 1,
              reason: { label: 'Đối chiếu: ' + q.confusionGroup, cls: 'badge-indigo' },
            });
          }
        }
      }
    }
  };
})(window.TTQT = window.TTQT || {});
