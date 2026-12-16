/* Trạng thái ứng dụng, localStorage, cài đặt hợp nhất & bộ đếm giờ */
(function (TTQT) {
  'use strict';

  var KEYS = {
    ATTEMPTS: 'ttqt_attempts_v1',
    IN_PROGRESS: 'ttqt_in_progress_v1',
    WRONG_IDS: 'ttqt_wrong_ids_v1',
    BOOKMARKS: 'ttqt_bookmarks_v1',
    CUSTOM_EXAMS: 'ttqt_custom_exams_v1',
    PREFS: 'ttqt_prefs_v2',
  };

  TTQT.KEYS = KEYS;
  TTQT.LETTERS = ['A', 'B', 'C', 'D'];
  TTQT.CHAPTERS = [
    { id: 1, short: 'Ch.1', label: 'Chương 1: Tổng quan TTQT' },
    { id: 2, short: 'Ch.2', label: 'Chương 2: Tỷ giá hối đoái' },
    { id: 3, short: 'Ch.3', label: 'Chương 3: Giao dịch ngoại hối' },
    { id: 4, short: 'Ch.4', label: 'Chương 4: Phương tiện TTQT' },
    { id: 5, short: 'Ch.5', label: 'Chương 5: Phương thức TTQT' },
    { id: 6, short: 'Ch.6', label: 'Chương 6: Chứng từ & UCP 600' },
  ];
  TTQT.TIERS = [
    { id: 'nhan_biet', label: 'Nhận biết' },
    { id: 'thong_hieu', label: 'Thông hiểu' },
    { id: 'van_dung', label: 'Vận dụng' },
  ];

  function readJSON(k, fb) {
    try {
      var raw = localStorage.getItem(k);
      return raw ? JSON.parse(raw) : fb;
    } catch (e) {
      return fb;
    }
  }
  function writeJSON(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  }

  TTQT.readJSON = readJSON;
  TTQT.writeJSON = writeJSON;

  var BANK = window.TTQT_BANK || [];
  var BANK_MAP = {};
  BANK.forEach(function (q) { BANK_MAP[q.uid] = q; });

  var EXAMS = (window.TTQT_EXAMS || []).map(function (e) {
    return {
      id: e.id,
      number: e.number,
      title: e.title,
      subtitle: e.subtitle,
      isOriginal: e.isOriginal,
      durationMinutes: e.durationMinutes,
      questions: (e.refs || []).map(function (ref) {
        var base = BANK_MAP[ref.uid] || {};
        return {
          uid: ref.uid,
          num: ref.num,
          tier: ref.tier,
          tierLabel: ref.tierLabel,
          chapter: base.chapter || 1,
          chapterName: base.chapterName || '',
          question: base.question || '',
          options: base.options || { A: '', B: '', C: '', D: '' },
          answer: base.answer || 'A',
          explanation: base.explanation || '',
          source: base.source || '',
        };
      }),
    };
  });

  TTQT.BANK = BANK;
  TTQT.BANK_MAP = BANK_MAP;
  TTQT.EXAMS = EXAMS;
  TTQT.KB = window.TTQT_KB || { title: 'Cẩm nang', subtitle: '', chapters: [] };

  var DEFAULT_PREFS = {
    theme: 'light',
    fontSize: 18,
    viewMode: 'single',
    // Cài đặt Luyện Tập Thông Minh
    practiceCount: 0, // 0 = Liên tục vô tận (100x speed)
    practiceChapters: [1, 2, 3, 4, 5, 6],
    practiceTiers: ['nhan_biet', 'thong_hieu', 'van_dung'],
    practiceInstantFeedback: true,
    practiceShuffleOptions: true,
    practiceAutoNext: true,
    // Cài đặt Thi Thử
    examDuration: 75,
    examShuffleQuestions: false,
    examShuffleOptions: false,
    examAntiCheat: false,
  };

  var savedPrefs = readJSON(KEYS.PREFS, {});
  var mergedPrefs = Object.assign({}, DEFAULT_PREFS, savedPrefs);
  var savedInProgress = readJSON(KEYS.IN_PROGRESS, null);
  var resumeOnReload = false;
  try {
    resumeOnReload = Boolean(savedInProgress && sessionStorage.getItem('ttqt_active_room') === '1');
  } catch (e) {}

  TTQT.state = {
    // Màn hình hiện tại: 'home' | 'knowledge' | 'flashcard' | 'stats'
    view: 'home',
    // Modal: null | 'examPicker' | 'settings'
    modal: null,
    settingsTab: 'practice', // 'practice' | 'exam' | 'import' | 'system'

    attempts: readJSON(KEYS.ATTEMPTS, []),
    inProgress: savedInProgress,
    wrongIds: readJSON(KEYS.WRONG_IDS, []),
    bookmarks: readJSON(KEYS.BOOKMARKS, []),
    customExams: readJSON(KEYS.CUSTOM_EXAMS, []),
    prefs: mergedPrefs,

    // Quiz Room
    session: resumeOnReload ? savedInProgress : null,
    paletteFilter: 'all',
    showMobilePalette: false,
    showCalc: false,
    calcExpr: '',
    calcResult: '0',
    showSubmitModal: false,
    showKbMatchModal: false,
    tabWarning: false,

    // Result
    result: null,
    resultFilter: 'all',

    // Flashcard
    flashSource: 'smart', // 'smart' | 'wrong' | 'bookmark' | 'all'
    flashIdx: 0,
    flashFlipped: false,
    flashDeckOrder: null,

    // Knowledge Base
    kbChapter: 1,
    kbSearch: '',

    // Import Exam trong Cài đặt
    impTitle: '',
    impDuration: 45,
    impRaw: '',
    impNotice: '',
  };

  TTQT.esc = function (str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  TTQT.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  };

  TTQT.fmtTime = function (sec) {
    var s = Math.max(0, Math.floor(sec));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var r = s % 60;
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return h > 0 ? p(h) + ':' + p(m) + ':' + p(r) : p(m) + ':' + p(r);
  };

  TTQT.applyThemeAndFont = function () {
    document.documentElement.setAttribute('data-theme', TTQT.state.prefs.theme || 'light');
    document.documentElement.style.setProperty('--q-font-size', (TTQT.state.prefs.fontSize || 16) + 'px');
  };

  TTQT.savePrefs = function () {
    writeJSON(KEYS.PREFS, TTQT.state.prefs);
    TTQT.applyThemeAndFont();
  };

  TTQT.saveSessionProgress = function () {
    var st = TTQT.state;
    if (!st.session) return;
    st.inProgress = st.session;
    writeJSON(KEYS.IN_PROGRESS, st.session);
    try { sessionStorage.setItem('ttqt_active_room', '1'); } catch (e) {}
  };

  TTQT.updateWrongIdImmediate = function (uid, isCorrect) {
    var st = TTQT.state;
    var pos = st.wrongIds.indexOf(uid);
    if (isCorrect && pos !== -1) {
      st.wrongIds.splice(pos, 1);
      writeJSON(KEYS.WRONG_IDS, st.wrongIds);
    } else if (!isCorrect && pos === -1) {
      st.wrongIds.push(uid);
      writeJSON(KEYS.WRONG_IDS, st.wrongIds);
    }
  };

  TTQT.allExams = function () {
    return TTQT.state.customExams.concat(EXAMS);
  };

  TTQT.findExamById = function (id) {
    var list = TTQT.allExams();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  };

  TTQT.parseTextToQuestions = function (raw) {
    var lines = raw.replace(/\r\n/g, '\n').split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    var qs = [];
    var curr = null;
    lines.forEach(function (line) {
      var qm = line.match(/^(?:Câu|Question|Q)\s*(\d+)[\.:)]\s*(.+)$/i);
      if (qm) {
        if (curr && Object.keys(curr.options).length >= 2) qs.push(curr);
        curr = {
          uid: 'custom-' + Date.now() + '-' + (qs.length + 1),
          num: qs.length + 1,
          chapter: 1,
          chapterName: 'Đề tự nhập',
          tier: 'thong_hieu',
          tierLabel: 'Tùy chỉnh',
          question: qm[2].trim(),
          options: {},
          answer: 'A',
          explanation: '',
        };
        return;
      }
      var om = line.match(/^(\*?)\s*([A-D])[\.:)]\s*(.+)$/i);
      if (om && curr) {
        var star = om[1] === '*';
        var lettr = om[2].toUpperCase();
        var body = om[3].trim();
        var tick = body.endsWith('✓') || /\[x\]$/i.test(body);
        if (tick) body = body.replace(/(?:✓|\[x\])$/i, '').trim();
        curr.options[lettr] = body;
        if (star || tick) curr.answer = lettr;
        return;
      }
      var am = line.match(/^(?:→\s*)?(?:Đáp án|Answer|ĐA)\s*[:\-]?\s*([A-D])(?:\s*[:\-]\s*(.+))?$/i);
      if (am && curr) {
        curr.answer = am[1].toUpperCase();
        if (am[2]) curr.explanation = am[2].trim();
        return;
      }
      var em = line.match(/^(?:Giải thích|Note)\s*[:\-]\s*(.+)$/i);
      if (em && curr) {
        curr.explanation = em[1].trim();
        return;
      }
      if (curr && Object.keys(curr.options).length === 0) {
        curr.question += ' ' + line;
      }
    });
    if (curr && Object.keys(curr.options).length >= 2) qs.push(curr);
    return qs.map(function (q, idx) {
      return {
        uid: q.uid,
        num: idx + 1,
        chapter: q.chapter,
        chapterName: q.chapterName,
        tier: q.tier,
        tierLabel: q.tierLabel,
        question: q.question,
        options: {
          A: q.options.A || '(Trống)',
          B: q.options.B || '(Trống)',
          C: q.options.C || '(Trống)',
          D: q.options.D || '(Trống)',
        },
        answer: q.answer,
        explanation: q.explanation,
      };
    });
  };

  var timerHandle = null;
  TTQT.stopTimer = function () {
    if (timerHandle) {
      clearInterval(timerHandle);
      timerHandle = null;
    }
  };

  TTQT.startTimer = function () {
    TTQT.stopTimer();
    var st = TTQT.state;
    if (!st.session) return;
    timerHandle = setInterval(function () {
      if (!st.session) return;
      st.session.secondsElapsed += 1;
      var dur = (st.session.config.durationMinutes || 0) * 60;
      var timerEl = document.getElementById('quiz-timer-pill');
      var timerXsEl = document.getElementById('quiz-timer-pill-xs');
      var rem = dur > 0 ? Math.max(0, dur - st.session.secondsElapsed) : null;
      var tHtml = TTQT.ICONS.clock + ' ' + TTQT.fmtTime(rem !== null ? rem : st.session.secondsElapsed);
      var tClass = 'timer-pill tabular-nums' + (rem === null ? '' : rem <= 180 ? ' danger' : rem <= 600 ? ' warn' : '');
      if (timerEl) { timerEl.innerHTML = tHtml; timerEl.className = tClass + ' hide-xs'; }
      if (timerXsEl) { timerXsEl.innerHTML = tHtml; timerXsEl.className = tClass; }
      if (st.session.secondsElapsed % 5 === 0) {
        writeJSON(KEYS.IN_PROGRESS, st.session);
      }
      if (dur > 0 && st.session.secondsElapsed >= dur) {
        TTQT.finalizeSubmit();
      }
    }, 1000);
  };

  function shuffleQuestionOptions(q, idx) {
    var opts = Object.assign({}, q.options);
    var ans = q.answer;
    var entries = TTQT.shuffle(TTQT.LETTERS.map(function (l) { return { text: q.options[l], ok: l === q.answer }; }));
    opts = {};
    entries.forEach(function (it, i) {
      opts[TTQT.LETTERS[i]] = it.text;
      if (it.ok) ans = TTQT.LETTERS[i];
    });
    q.displayNum = idx + 1;
    q.options = opts;
    q.answer = ans;
    return q;
  }

  TTQT.startExam = function (exam, cfg) {
    var st = TTQT.state;
    var qs = exam.questions.map(function (q) {
      return Object.assign({}, q, { options: Object.assign({}, q.options) });
    });
    if (cfg.shuffleQuestions) qs = TTQT.shuffle(qs);
    qs = qs.map(function (q, idx) {
      if (cfg.shuffleOptions) return shuffleQuestionOptions(q, idx);
      q.displayNum = idx + 1;
      return q;
    });

    st.modal = null;
    st.showKbMatchModal = false;
    st.session = {
      examId: exam.id,
      examTitle: exam.title,
      config: cfg,
      questions: qs,
      answers: {},
      flagged: [],
      eliminated: {},
      currentIndex: 0,
      secondsElapsed: 0,
      tabSwitches: 0,
      liveStreak: 0,
      retryQueue: [],
      questionShownAt: Date.now(),
      questionTimes: {},
    };
    st.inProgress = st.session;
    TTQT.saveSessionProgress();
    st.result = null;
    st.paletteFilter = 'all';
    st.showMobilePalette = false;
    st.showSubmitModal = false;
    st.tabWarning = false;
    TTQT.startTimer();
    TTQT.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /* Khởi chạy ngay Luyện Tập Thông Minh (hỗ trợ Liên tục ∞ hoặc số câu cố định) */
  TTQT.startSmartPractice = function (onlyWrong, conceptName) {
    var p = TTQT.state.prefs;
    var isContinuous = !onlyWrong && (p.practiceCount === 0 || p.practiceCount === undefined);
    var initCount = isContinuous ? 1 : onlyWrong ? 999 : p.practiceCount;

    var picked = TTQT.pickSmartQuestions({
      chapters: conceptName ? [1, 2, 3, 4, 5, 6] : p.practiceChapters,
      tiers: conceptName ? ['nhan_biet', 'thong_hieu', 'van_dung'] : p.practiceTiers,
      count: initCount,
      onlyWrong: Boolean(onlyWrong),
      concept: conceptName || null,
    });
    if (!picked.length) return false;

    var title = conceptName
      ? 'Luyện Chuyên Đề: ' + conceptName
      : onlyWrong
      ? 'Ôn Câu Hay Sai (' + picked.length + ' câu)'
      : isContinuous
      ? 'Luyện Liên Tục Siêu Tốc'
      : 'Luyện Tập Thông Minh (' + picked.length + ' câu)';

    TTQT.startExam(
      {
        id: (conceptName ? 'smart-concept-' : onlyWrong ? 'smart-wrong-' : 'smart-') + Date.now(),
        title: title,
        durationMinutes: 0,
        questions: picked,
      },
      {
        mode: (isContinuous || p.practiceInstantFeedback) ? 'practice' : 'exam',
        isSmartPractice: true,
        isContinuous: isContinuous,
        chapters: conceptName ? [1, 2, 3, 4, 5, 6] : p.practiceChapters,
        tiers: conceptName ? ['nhan_biet', 'thong_hieu', 'van_dung'] : p.practiceTiers,
        concept: conceptName || null,
        onlyWrong: Boolean(onlyWrong),
        durationMinutes: 0,
        shuffleQuestions: false,
        shuffleOptions: Boolean(p.practiceShuffleOptions),
        antiCheat: false,
        viewMode: isContinuous ? 'single' : (p.viewMode || 'single'),
      }
    );
    return true;
  };

  /* Tiến tới câu tiếp theo trong luồng Luyện Liên Tục */
  TTQT.advanceContinuous = function () {
    var st = TTQT.state;
    var sess = st.session;
    if (!sess) return;
    if (sess.currentIndex < sess.questions.length - 1) {
      sess.currentIndex += 1;
      sess.questionShownAt = Date.now();
      TTQT.saveSessionProgress();
      TTQT.render();
      return;
    }
    var nextQ = TTQT.pickNextContinuousQuestion(sess);
    if (!nextQ) return;
    var nextIdx = sess.questions.length;
    if (sess.config.shuffleOptions) shuffleQuestionOptions(nextQ, nextIdx);
    else nextQ.displayNum = nextIdx + 1;
    sess.questions.push(nextQ);
    sess.currentIndex = nextIdx;
    sess.questionShownAt = Date.now();
    TTQT.saveSessionProgress();
    TTQT.render();
  };

  TTQT.finalizeSubmit = function () {
    var st = TTQT.state;
    if (!st.session) return;
    TTQT.stopTimer();
    var sess = st.session;
    var flagSet = {};
    sess.flagged.forEach(function (i) { flagSet[i] = true; });

    var correctCount = 0;
    var wrongCount = 0;
    var skippedCount = 0;
    var correctUids = [];
    var wrongUids = [];

    var details = sess.questions.map(function (q, idx) {
      var userAns = sess.answers[q.uid + '_' + idx] || null;
      var isCorrect = userAns === q.answer;
      if (!userAns) {
        skippedCount += 1;
        wrongUids.push(q.uid);
      } else if (isCorrect) {
        correctCount += 1;
        correctUids.push(q.uid);
      } else {
        wrongCount += 1;
        wrongUids.push(q.uid);
      }

      // Cập nhật thuật toán AI (kèm thời gian suy nghĩ & trạng thái cắm cờ)
      var qMs = (sess.questionTimes && sess.questionTimes[idx]) || 12000;
      if (sess.config.mode !== 'practice' && userAns) {
        TTQT.recordQuestionOutcome(q.uid, isCorrect, { elapsedMs: qMs, wasFlagged: Boolean(flagSet[idx]) });
      } else if (!userAns) {
        TTQT.recordQuestionOutcome(q.uid, false, { elapsedMs: qMs, wasFlagged: true });
      }

      return {
        uid: q.uid,
        displayNum: q.displayNum || idx + 1,
        chapter: q.chapter,
        concept: q.concept || '',
        tier: q.tier,
        tierLabel: q.tierLabel,
        question: q.question,
        options: q.options,
        correctAnswer: q.answer,
        userAnswer: userAns,
        isCorrect: isCorrect,
        isFlagged: Boolean(flagSet[idx]),
        explanation: q.explanation,
      };
    });

    var total = sess.questions.length;
    var attempt = {
      id: 'att-' + Date.now(),
      examId: sess.examId,
      examTitle: sess.examTitle,
      isSmartPractice: Boolean(sess.config.isSmartPractice),
      submittedAt: Date.now(),
      secondsElapsed: sess.secondsElapsed,
      tabSwitches: sess.tabSwitches,
      totalCount: total,
      correctCount: correctCount,
      wrongCount: wrongCount,
      skippedCount: skippedCount,
      score10: total > 0 ? (correctCount / total) * 10 : 0,
      details: details,
    };

    st.attempts = [attempt].concat(st.attempts).slice(0, 100);
    writeJSON(KEYS.ATTEMPTS, st.attempts);

    var wMap = {};
    st.wrongIds.forEach(function (id) { wMap[id] = true; });
    correctUids.forEach(function (id) { delete wMap[id]; });
    wrongUids.forEach(function (id) { wMap[id] = true; });
    st.wrongIds = Object.keys(wMap);
    writeJSON(KEYS.WRONG_IDS, st.wrongIds);

    st.session = null;
    st.inProgress = null;
    localStorage.removeItem(KEYS.IN_PROGRESS);
    try { sessionStorage.removeItem('ttqt_active_room'); } catch (e) {}
    st.result = attempt;
    st.resultFilter = 'all';
    TTQT.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
})(window.TTQT = window.TTQT || {});
