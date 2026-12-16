/* Bộ điều phối chính, gắn sự kiện & khởi chạy ứng dụng */
(function (TTQT) {
  'use strict';

  var appEl = document.getElementById('app');
  var autoAdvanceTimer = null;

  function clearAutoAdvance() {
    if (autoAdvanceTimer) {
      clearTimeout(autoAdvanceTimer);
      autoAdvanceTimer = null;
    }
  }

  function handleAnswerSelection(idx, lettr) {
    var st = TTQT.state;
    var sess = st.session;
    if (!sess) return;
    var q = sess.questions[idx];
    var key = q.uid + '_' + idx;
    if (sess.config.mode === 'practice' && sess.answers[key]) return;

    clearAutoAdvance();
    var nowTs = Date.now();
    var elapsedMs = nowTs - (sess.questionShownAt || nowTs);
    if (!sess.questionTimes) sess.questionTimes = {};
    sess.questionTimes[idx] = (sess.questionTimes[idx] || 0) + elapsedMs;
    sess.questionShownAt = nowTs;
    sess.answers[key] = lettr;

    var ok = lettr === q.answer;
    if (sess.config.mode === 'practice') {
      var isFl = sess.flagged.indexOf(idx) !== -1;
      TTQT.recordQuestionOutcome(q.uid, ok, { elapsedMs: sess.questionTimes[idx], wasFlagged: isFl });
      TTQT.updateWrongIdImmediate(q.uid, ok);
      sess.liveStreak = ok ? (sess.liveStreak || 0) + 1 : 0;

      if (sess.config.isContinuous) {
        TTQT.scheduleContinuousFollowUp(sess, q, ok);
        if (ok && st.prefs.practiceAutoNext) {
          autoAdvanceTimer = setTimeout(function () {
            autoAdvanceTimer = null;
            if (TTQT.state.session && TTQT.state.session.config.isContinuous && !TTQT.state.showKbMatchModal && !TTQT.state.showSubmitModal) {
              TTQT.advanceContinuous();
            }
          }, 700);
        }
      }
    }

    TTQT.saveSessionProgress();
    TTQT.render();

    if (sess.config.mode === 'practice' && !ok) {
      var expBox = document.querySelector('.explanation-box');
      if (expBox && expBox.scrollIntoView) {
        expBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }

  TTQT.render = function () {
    var st = TTQT.state;
    TTQT.applyThemeAndFont();

    // Lưu vị trí cuộn nội bộ để không bị giật khi cập nhật DOM
    var qBodyEl = document.querySelector('.q-card-body');
    var omrEl = document.querySelector('.omr-scroll-wrap');
    var savedQScroll = qBodyEl ? qBodyEl.scrollTop : 0;
    var savedOmrScroll = omrEl ? omrEl.scrollTop : 0;
    var savedWinScroll = window.scrollY || 0;

    if (st.session) {
      appEl.innerHTML = TTQT.renderQuizRoom();
      var nextQBody = document.querySelector('.q-card-body');
      var nextOmr = document.querySelector('.omr-scroll-wrap');
      if (nextQBody && savedQScroll) nextQBody.scrollTop = savedQScroll;
      if (nextOmr && savedOmrScroll) nextOmr.scrollTop = savedOmrScroll;
      if ((st.prefs.viewMode || st.session.config.viewMode) === 'all' && savedWinScroll) {
        window.scrollTo(0, savedWinScroll);
      }
    } else {
      var main = st.result ? TTQT.renderResult()
        : st.view === 'knowledge' ? TTQT.renderKnowledge()
        : st.view === 'flashcard' ? TTQT.renderFlashcard()
        : st.view === 'stats' ? TTQT.renderHistory()
        : TTQT.renderDashboard();
      appEl.innerHTML =
        '<div style="min-height:100vh;display:flex;flex-direction:column">' +
          TTQT.renderNavbar() +
          '<main style="flex:1">' + main + '</main>' +
          TTQT.renderModals() +
        '</div>';
    }
    bindInputs();
  };

  function bindInputs() {
    var st = TTQT.state;

    var ks = document.getElementById('kb-search-input');
    if (ks) {
      ks.oninput = function (e) {
        var pos = e.target.selectionStart;
        st.kbSearch = e.target.value;
        TTQT.render();
        var el = document.getElementById('kb-search-input');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      };
    }

    // Settings checkboxes
    var mapCheck = [
      ['set-p-autonext', 'practiceAutoNext'],
      ['set-p-instant', 'practiceInstantFeedback'],
      ['set-p-shufopt', 'practiceShuffleOptions'],
      ['set-e-shufq', 'examShuffleQuestions'],
      ['set-e-shufo', 'examShuffleOptions'],
      ['set-e-anticheat', 'examAntiCheat'],
    ];
    mapCheck.forEach(function (pair) {
      var cb = document.getElementById(pair[0]);
      if (cb) {
        cb.onchange = function (e) {
          st.prefs[pair[1]] = Boolean(e.target.checked);
          TTQT.savePrefs();
        };
      }
    });

    // Import inside Settings
    var it = document.getElementById('imp-title');
    if (it) it.oninput = function (e) { st.impTitle = e.target.value; };

    var ir = document.getElementById('imp-raw');
    if (ir) {
      ir.oninput = function (e) {
        st.impRaw = e.target.value;
        var parsed = st.impRaw.trim() ? TTQT.parseTextToQuestions(st.impRaw) : [];
        var cntEl = document.getElementById('imp-count-txt');
        if (cntEl) cntEl.textContent = 'Nhận diện: ' + parsed.length + ' câu';
        var btn = document.querySelector('[data-action="imp-save"]');
        if (btn) btn.disabled = parsed.length === 0;
      };
    }

    var ifile = document.getElementById('imp-file');
    if (ifile) {
      ifile.onchange = function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          var content = String(reader.result || '');
          try {
            var json = JSON.parse(content);
            if (json.questions && Array.isArray(json.questions)) {
              var ex = {
                id: 'custom-' + Date.now(),
                title: json.title || file.name.replace(/\.json$/i, ''),
                subtitle: 'Đề nhập từ file JSON',
                isCustom: true,
                durationMinutes: json.durationMinutes || 60,
                questions: json.questions.map(function (q, idx) {
                  return {
                    uid: q.uid || ('custom-' + Date.now() + '-' + idx),
                    num: idx + 1,
                    chapter: q.chapter || 1,
                    chapterName: q.chapterName || 'Đề tự nhập',
                    tier: q.tier || 'thong_hieu',
                    tierLabel: q.tierLabel || 'Tùy chỉnh',
                    question: q.question,
                    options: q.options,
                    answer: q.answer,
                    explanation: q.explanation || '',
                  };
                }),
              };
              st.customExams = [ex].concat(st.customExams);
              TTQT.writeJSON(TTQT.KEYS.CUSTOM_EXAMS, st.customExams);
              st.impNotice = 'Đã nhập "' + ex.title + '" (' + ex.questions.length + ' câu) vào mục Thi Thử!';
              TTQT.render();
              return;
            }
          } catch (err) {}
          st.impRaw = content;
          if (!st.impTitle) st.impTitle = file.name.replace(/\.\w+$/, '');
          TTQT.render();
        };
        reader.readAsText(file, 'utf-8');
      };
    }
  }

  function launchExamWithPrefs(exam) {
    var p = TTQT.state.prefs;
    TTQT.startExam(exam, {
      mode: 'exam',
      isSmartPractice: false,
      durationMinutes: p.examDuration != null ? p.examDuration : (exam.durationMinutes || 75),
      shuffleQuestions: Boolean(p.examShuffleQuestions),
      shuffleOptions: Boolean(p.examShuffleOptions),
      antiCheat: Boolean(p.examAntiCheat),
      viewMode: p.viewMode || 'single',
    });
  }

  appEl.addEventListener('click', function (e) {
    var st = TTQT.state;
    var stop = e.target.closest('[data-stop]');
    var el = e.target.closest('[data-view], [data-nav], [data-open-modal], [data-stab], [data-start-exam], [data-start-concept], [data-action], [data-set-pcount], [data-set-pch], [data-set-ptier], [data-set-edur], [data-set-view], [data-set-theme], [data-set-font], [data-pick], [data-elim], [data-flag], [data-bm], [data-jump], [data-pfilter], [data-calc], [data-rfilter], [data-retake], [data-fsrc], [data-kb-ch], [data-view-att]');
    if (!el) return;

    var conceptTarget = el.getAttribute('data-start-concept');
    if (conceptTarget) {
      TTQT.startSmartPractice(false, conceptTarget);
      return;
    }

    // Open subviews from home
    var viewTarget = el.getAttribute('data-view') || el.getAttribute('data-nav');
    if (viewTarget) {
      st.result = null;
      st.modal = null;
      st.view = viewTarget;
      TTQT.render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // Open modal (Exam Picker / Settings)
    var modalName = el.getAttribute('data-open-modal');
    if (modalName) {
      st.modal = modalName;
      var stabInit = el.getAttribute('data-stab');
      if (stabInit) st.settingsTab = stabInit;
      st.impNotice = '';
      TTQT.render();
      return;
    }

    // Switch Settings tab
    var stab = el.getAttribute('data-stab');
    if (stab) {
      st.settingsTab = stab;
      TTQT.render();
      return;
    }

    // Start specific exam from picker
    var examId = el.getAttribute('data-start-exam');
    if (examId) {
      var found = TTQT.findExamById(examId);
      if (found) launchExamWithPrefs(found);
      return;
    }

    // Settings updates
    var pCnt = el.getAttribute('data-set-pcount');
    if (pCnt !== null) { st.prefs.practiceCount = Number(pCnt); TTQT.savePrefs(); TTQT.render(); return; }

    var pCh = el.getAttribute('data-set-pch');
    if (pCh !== null) {
      var cid = Number(pCh);
      var idxC = st.prefs.practiceChapters.indexOf(cid);
      if (idxC === -1) st.prefs.practiceChapters.push(cid);
      else if (st.prefs.practiceChapters.length > 1) st.prefs.practiceChapters.splice(idxC, 1);
      TTQT.savePrefs(); TTQT.render(); return;
    }

    var pTier = el.getAttribute('data-set-ptier');
    if (pTier) {
      var idxT = st.prefs.practiceTiers.indexOf(pTier);
      if (idxT === -1) st.prefs.practiceTiers.push(pTier);
      else if (st.prefs.practiceTiers.length > 1) st.prefs.practiceTiers.splice(idxT, 1);
      TTQT.savePrefs(); TTQT.render(); return;
    }

    var eDur = el.getAttribute('data-set-edur');
    if (eDur !== null) { st.prefs.examDuration = Number(eDur); TTQT.savePrefs(); TTQT.render(); return; }

    var eView = el.getAttribute('data-set-view');
    if (eView) { st.prefs.viewMode = eView; TTQT.savePrefs(); TTQT.render(); return; }

    var sTheme = el.getAttribute('data-set-theme');
    if (sTheme) { st.prefs.theme = sTheme; TTQT.savePrefs(); TTQT.render(); return; }

    var sFont = el.getAttribute('data-set-font');
    if (sFont !== null) { st.prefs.fontSize = Number(sFont); TTQT.savePrefs(); TTQT.render(); return; }

    // Quiz Room actions
    var elim = el.getAttribute('data-elim');
    if (elim && st.session) {
      e.stopPropagation();
      var ep = elim.split(':');
      var ek = ep[0] + '_' + ep[1];
      if (st.session.eliminated[ek]) delete st.session.eliminated[ek];
      else st.session.eliminated[ek] = true;
      TTQT.saveSessionProgress();
      TTQT.render();
      return;
    }

    var pick = el.getAttribute('data-pick');
    if (pick && st.session) {
      var pp = pick.split(':');
      handleAnswerSelection(Number(pp[0]), pp[1]);
      return;
    }

    var flagIdx = el.getAttribute('data-flag');
    if (flagIdx !== null && st.session) {
      var fi = Number(flagIdx);
      var pos = st.session.flagged.indexOf(fi);
      if (pos === -1) st.session.flagged.push(fi);
      else st.session.flagged.splice(pos, 1);
      TTQT.saveSessionProgress();
      TTQT.render();
      return;
    }

    var bmUid = el.getAttribute('data-bm');
    if (bmUid) {
      e.stopPropagation();
      var bPos = st.bookmarks.indexOf(bmUid);
      if (bPos === -1) st.bookmarks.push(bmUid);
      else st.bookmarks.splice(bPos, 1);
      TTQT.writeJSON(TTQT.KEYS.BOOKMARKS, st.bookmarks);
      TTQT.render();
      return;
    }

    var jump = el.getAttribute('data-jump');
    if (jump !== null && st.session) {
      var ji = Number(jump);
      var prevIdx = st.session.currentIndex;
      var nowJ = Date.now();
      if (!st.session.questionTimes) st.session.questionTimes = {};
      st.session.questionTimes[prevIdx] = (st.session.questionTimes[prevIdx] || 0) + (nowJ - (st.session.questionShownAt || nowJ));
      st.session.questionShownAt = nowJ;
      st.session.currentIndex = ji;
      st.showMobilePalette = false;
      TTQT.saveSessionProgress();
      TTQT.render();
      var qBodyReset = document.querySelector('.q-card-body');
      if (qBodyReset) qBodyReset.scrollTop = 0;
      if ((st.prefs.viewMode || st.session.config.viewMode) === 'all') {
        var target = document.getElementById('quiz-q-' + ji);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }

    var pf = el.getAttribute('data-pfilter');
    if (pf) { st.paletteFilter = pf; TTQT.render(); return; }

    var ck = el.getAttribute('data-calc');
    if (ck) {
      if (ck === 'C') { st.calcExpr = ''; st.calcResult = '0'; }
      else if (ck === 'DEL') { st.calcExpr = st.calcExpr.slice(0, -1); }
      else if (ck === '=') {
        try {
          var san = st.calcExpr.replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '.');
          if (/^[0-9+\-*/().\s%]+$/.test(san)) {
            var val = Function('"use strict";return (' + san + ')')();
            st.calcResult = typeof val === 'number' && isFinite(val) ? String(Math.round(val * 1000000) / 1000000) : 'Lỗi';
          } else st.calcResult = 'Lỗi';
        } catch (err) { st.calcResult = 'Lỗi'; }
      } else {
        st.calcExpr += ck;
      }
      TTQT.render();
      return;
    }

    var rf = el.getAttribute('data-rfilter');
    if (rf) { st.resultFilter = rf; TTQT.render(); return; }

    var retakeId = el.getAttribute('data-retake');
    if (retakeId) {
      if (retakeId.indexOf('smart-') === 0) {
        TTQT.startSmartPractice(false);
      } else {
        var ex = TTQT.findExamById(retakeId);
        if (ex) launchExamWithPrefs(ex);
        else { st.result = null; st.view = 'home'; TTQT.render(); }
      }
      return;
    }

    var fsrc = el.getAttribute('data-fsrc');
    if (fsrc) {
      st.flashSource = fsrc;
      st.flashIdx = 0;
      st.flashFlipped = false;
      st.flashDeckOrder = null;
      TTQT.render();
      return;
    }

    var kbCh = el.getAttribute('data-kb-ch');
    if (kbCh !== null) { st.kbChapter = Number(kbCh); TTQT.render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }

    var vAtt = el.getAttribute('data-view-att');
    if (vAtt !== null) { st.result = st.attempts[Number(vAtt)]; st.resultFilter = 'all'; TTQT.render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }

    // General actions
    var act = el.getAttribute('data-action');
    if (!act) return;

    if (act === 'go-home' || act === 'back-home') {
      st.result = null;
      st.modal = null;
      st.view = 'home';
      TTQT.render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    else if (act === 'toggle-theme') {
      st.prefs.theme = st.prefs.theme === 'dark' ? 'light' : 'dark';
      TTQT.savePrefs();
      TTQT.render();
    }
    else if (act === 'close-modal') {
      if (!stop || el.classList.contains('icon-btn') || el.classList.contains('btn')) {
        st.modal = null;
        TTQT.render();
      }
    }
    else if (act === 'start-smart') {
      TTQT.startSmartPractice(false);
    }
    else if (act === 'quick-wrong') {
      TTQT.startSmartPractice(true);
    }
    else if (act === 'quick-random') {
      var nb = TTQT.shuffle(TTQT.BANK.filter(function (q) { return q.tier === 'nhan_biet'; })).slice(0, 15);
      var th = TTQT.shuffle(TTQT.BANK.filter(function (q) { return q.tier === 'thong_hieu'; })).slice(0, 18);
      var vd = TTQT.shuffle(TTQT.BANK.filter(function (q) { return q.tier === 'van_dung'; })).slice(0, 17);
      launchExamWithPrefs({
        id: 'random-' + Date.now(),
        title: 'Đề Thi Thử Ngẫu Nhiên Chuẩn VHU',
        durationMinutes: 75,
        questions: nb.concat(th, vd),
      });
    }
    else if (act === 'resume-exam' && st.inProgress) {
      st.session = st.inProgress;
      st.result = null;
      TTQT.saveSessionProgress();
      TTQT.startTimer();
      TTQT.render();
    }
    else if (act === 'discard-progress') {
      st.inProgress = null;
      localStorage.removeItem(TTQT.KEYS.IN_PROGRESS);
      try { sessionStorage.removeItem('ttqt_active_room'); } catch (e) {}
      TTQT.render();
    }
    else if (act === 'set-all-ch') {
      st.prefs.practiceChapters = st.prefs.practiceChapters.length === 6 ? [1] : [1, 2, 3, 4, 5, 6];
      TTQT.savePrefs();
      TTQT.render();
    }
    else if (act === 'pause-exit') {
      clearAutoAdvance();
      TTQT.writeJSON(TTQT.KEYS.IN_PROGRESS, st.session);
      st.inProgress = st.session;
      try { sessionStorage.removeItem('ttqt_active_room'); } catch (e) {}
      TTQT.stopTimer();
      st.session = null;
      st.view = 'home';
      TTQT.render();
    }
    else if (act === 'prev-q' && st.session) {
      clearAutoAdvance();
      var nowP = Date.now();
      if (!st.session.questionTimes) st.session.questionTimes = {};
      st.session.questionTimes[st.session.currentIndex] = (st.session.questionTimes[st.session.currentIndex] || 0) + (nowP - (st.session.questionShownAt || nowP));
      st.session.questionShownAt = nowP;
      st.session.currentIndex = Math.max(0, st.session.currentIndex - 1);
      TTQT.saveSessionProgress(); TTQT.render();
      var qb1 = document.querySelector('.q-card-body'); if (qb1) qb1.scrollTop = 0;
    }
    else if (act === 'next-q' && st.session) {
      clearAutoAdvance();
      var nowN = Date.now();
      if (!st.session.questionTimes) st.session.questionTimes = {};
      st.session.questionTimes[st.session.currentIndex] = (st.session.questionTimes[st.session.currentIndex] || 0) + (nowN - (st.session.questionShownAt || nowN));
      st.session.questionShownAt = nowN;
      if (st.session.config.isContinuous) {
        TTQT.advanceContinuous();
      } else {
        st.session.currentIndex = Math.min(st.session.questions.length - 1, st.session.currentIndex + 1);
        TTQT.saveSessionProgress(); TTQT.render();
      }
      var qb2 = document.querySelector('.q-card-body'); if (qb2) qb2.scrollTop = 0;
    }
    else if (act === 'retire-current' && st.session) {
      clearAutoAdvance();
      var curQ = st.session.questions[st.session.currentIndex];
      if (curQ) {
        TTQT.retireQuestion(curQ.uid);
        TTQT.updateWrongIdImmediate(curQ.uid, true);
        if (!st.session.answers[curQ.uid + '_' + st.session.currentIndex]) {
          st.session.answers[curQ.uid + '_' + st.session.currentIndex] = curQ.answer;
        }
      }
      if (st.session.config.isContinuous) {
        TTQT.advanceContinuous();
      } else if (st.session.currentIndex < st.session.questions.length - 1) {
        st.session.currentIndex += 1;
        TTQT.saveSessionProgress(); TTQT.render();
      } else {
        TTQT.saveSessionProgress(); TTQT.render();
      }
    }
    else if (act === 'toggle-autonext') {
      st.prefs.practiceAutoNext = !st.prefs.practiceAutoNext;
      TTQT.savePrefs();
      clearAutoAdvance();
      TTQT.render();
    }
    else if (act === 'open-kb-match') {
      clearAutoAdvance();
      st.showKbMatchModal = true;
      TTQT.render();
    }
    else if (act === 'close-kb-match') {
      if (!stop || el.classList.contains('icon-btn') || el.classList.contains('btn')) {
        st.showKbMatchModal = false;
        TTQT.render();
      }
    }
    else if (act === 'clear-retired') {
      TTQT.clearRetired();
      TTQT.render();
    }
    else if (act === 'toggle-calc') { st.showCalc = !st.showCalc; TTQT.render(); }
    else if (act === 'cycle-font') { var sz = [16, 18, 20]; st.prefs.fontSize = sz[(sz.indexOf(st.prefs.fontSize || 18) + 1) % sz.length]; TTQT.savePrefs(); TTQT.render(); }
    else if (act === 'toggle-view') { st.prefs.viewMode = (st.prefs.viewMode || 'single') === 'single' ? 'all' : 'single'; TTQT.savePrefs(); TTQT.render(); }
    else if (act === 'ask-submit') { clearAutoAdvance(); st.showMobilePalette = false; st.showSubmitModal = true; TTQT.render(); }
    else if (act === 'close-submit') { if (!stop || el.classList.contains('btn')) { st.showSubmitModal = false; TTQT.render(); } }
    else if (act === 'confirm-submit') { clearAutoAdvance(); st.showSubmitModal = false; TTQT.finalizeSubmit(); }
    else if (act === 'open-mpalette') { st.showMobilePalette = true; TTQT.render(); }
    else if (act === 'close-mpalette') { if (!stop || el.classList.contains('icon-btn')) { st.showMobilePalette = false; TTQT.render(); } }
    else if (act === 'dismiss-tabwarn') { st.tabWarning = false; TTQT.render(); }
    else if (act === 'print-page') { window.print(); }
    else if (act === 'export-csv' && st.result) {
      var att = st.result;
      var rows = [['STT','Chương','Mức độ','Câu hỏi','Bạn chọn','Đáp án đúng','Kết quả']];
      att.details.forEach(function (d, i) {
        rows.push([i + 1, 'Chương ' + d.chapter, d.tierLabel, '"' + (d.question || '').replace(/"/g, '""') + '"', d.userAnswer || 'Bỏ qua', d.correctAnswer, d.isCorrect ? 'Đúng' : 'Sai']);
      });
      var blob = new Blob(['\uFEFF' + rows.map(function (r) { return r.join(','); }).join('\n')], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var aTag = document.createElement('a');
      aTag.href = url;
      aTag.download = 'ket-qua-' + att.examId + '.csv';
      aTag.click();
      URL.revokeObjectURL(url);
    }
    else if (act === 'retry-wrong' && st.result) {
      var wd = st.result.details.filter(function (d) { return !d.isCorrect; }).map(function (d, i) {
        return { uid: d.uid, num: i + 1, chapter: d.chapter, tier: d.tier, tierLabel: d.tierLabel, question: d.question, options: d.options, answer: d.correctAnswer, explanation: d.explanation };
      });
      if (wd.length) TTQT.startExam({ id: 'retry-' + Date.now(), title: 'Làm lại ' + wd.length + ' câu chưa đúng', durationMinutes: 0, questions: wd }, { mode: 'practice', isSmartPractice: true, durationMinutes: 0, shuffleQuestions: true, shuffleOptions: false, antiCheat: false, viewMode: 'single' });
    }
    else if (act === 'flash-flip') { st.flashFlipped = !st.flashFlipped; TTQT.render(); }
    else if (act === 'flash-prev') { st.flashIdx = Math.max(0, st.flashIdx - 1); st.flashFlipped = false; TTQT.render(); }
    else if (act === 'flash-next') { st.flashIdx += 1; st.flashFlipped = false; TTQT.render(); }
    else if (act === 'flash-shuffle') {
      var base = st.flashSource === 'wrong'
        ? TTQT.BANK.filter(function (q) { return st.wrongIds.indexOf(q.uid) !== -1; })
        : st.flashSource === 'bookmark'
        ? TTQT.BANK.filter(function (q) { return st.bookmarks.indexOf(q.uid) !== -1; })
        : st.flashSource === 'smart'
        ? TTQT.pickSmartQuestions({ count: 40 })
        : TTQT.BANK;
      st.flashDeckOrder = TTQT.shuffle(base.map(function (q) { return q.uid; }));
      st.flashIdx = 0; st.flashFlipped = false; TTQT.render();
    }
    else if (act === 'clear-wrong') { st.wrongIds = []; TTQT.writeJSON(TTQT.KEYS.WRONG_IDS, []); TTQT.render(); }
    else if (act === 'clear-smart') { TTQT.clearQStats(); TTQT.render(); }
    else if (act === 'clear-history') { st.attempts = []; TTQT.writeJSON(TTQT.KEYS.ATTEMPTS, []); TTQT.render(); }
    else if (act === 'imp-sample') {
      st.impRaw = 'Câu 1. Trong phương thức Nhờ thu kèm chứng từ theo URC 522, điều kiện D/P có nghĩa là gì?\nA. Trao chứng từ khi người mua ký chấp nhận hối phiếu.\n*B. Trao chứng từ khi người mua thanh toán tiền ngay.\nC. Ngân hàng phát hành cam kết trả tiền vô điều kiện.\nD. Giao hàng xong mới chuyển tiền bằng điện T/T.\nGiải thích: D/P (Documents against Payment) là giao chứng từ khi thanh toán.\n\nCâu 2. Thời hạn tối đa để ngân hàng kiểm tra bộ chứng từ theo Điều 14b UCP 600 là bao lâu?\nA. 3 ngày làm việc.\n*B. 5 ngày làm việc kể từ ngày tiếp theo ngày xuất trình.\nC. 7 ngày làm việc.\nD. 21 ngày lịch.';
      if (!st.impTitle) st.impTitle = 'Đề mẫu UCP 600 & URC 522';
      TTQT.render();
    }
    else if (act === 'imp-save') {
      var parsed = TTQT.parseTextToQuestions(st.impRaw);
      if (!parsed.length) return;
      var ex = {
        id: 'custom-' + Date.now(),
        title: (st.impTitle || '').trim() || ('Đề tự tạo (' + parsed.length + ' câu)'),
        subtitle: 'Đề tạo nhanh chuẩn Azota',
        isCustom: true,
        durationMinutes: st.prefs.examDuration || 45,
        questions: parsed,
      };
      st.customExams = [ex].concat(st.customExams);
      TTQT.writeJSON(TTQT.KEYS.CUSTOM_EXAMS, st.customExams);
      st.impTitle = ''; st.impRaw = '';
      st.impNotice = 'Đã lưu "' + ex.title + '" vào mục Thi Thử!';
      TTQT.render();
    }
  });

  window.addEventListener('keydown', function (e) {
    var st = TTQT.state;
    if (!st.session) return;
    if ((st.prefs.viewMode || st.session.config.viewMode) !== 'single') return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    var k = e.key.toUpperCase();
    var ci = st.session.currentIndex;
    var q = st.session.questions[ci];
    if (['A', 'B', 'C', 'D'].indexOf(k) !== -1) {
      handleAnswerSelection(ci, k);
    } else if (['1', '2', '3', '4'].indexOf(k) !== -1) {
      handleAnswerSelection(ci, TTQT.LETTERS[Number(k) - 1]);
    } else if (k === 'K' && st.session.config.isSmartPractice) {
      clearAutoAdvance();
      TTQT.retireQuestion(q.uid);
      TTQT.updateWrongIdImmediate(q.uid, true);
      if (!st.session.answers[q.uid + '_' + ci]) st.session.answers[q.uid + '_' + ci] = q.answer;
      if (st.session.config.isContinuous) TTQT.advanceContinuous();
      else { TTQT.saveSessionProgress(); TTQT.render(); }
    } else if (e.key === ' ' || e.key === 'Enter') {
      if (st.session.answers[q.uid + '_' + ci] && (st.session.config.isContinuous || ci < st.session.questions.length - 1)) {
        e.preventDefault();
        clearAutoAdvance();
        if (st.session.config.isContinuous) TTQT.advanceContinuous();
        else { st.session.currentIndex += 1; TTQT.saveSessionProgress(); TTQT.render(); }
      }
    } else if (e.key === 'ArrowRight') {
      clearAutoAdvance();
      var nowKR = Date.now();
      if (!st.session.questionTimes) st.session.questionTimes = {};
      st.session.questionTimes[ci] = (st.session.questionTimes[ci] || 0) + (nowKR - (st.session.questionShownAt || nowKR));
      st.session.questionShownAt = nowKR;
      if (st.session.config.isContinuous) {
        TTQT.advanceContinuous();
      } else {
        st.session.currentIndex = Math.min(st.session.questions.length - 1, ci + 1);
        TTQT.saveSessionProgress(); TTQT.render();
      }
      var qbR = document.querySelector('.q-card-body'); if (qbR) qbR.scrollTop = 0;
    } else if (e.key === 'ArrowLeft') {
      clearAutoAdvance();
      var nowKL = Date.now();
      if (!st.session.questionTimes) st.session.questionTimes = {};
      st.session.questionTimes[ci] = (st.session.questionTimes[ci] || 0) + (nowKL - (st.session.questionShownAt || nowKL));
      st.session.questionShownAt = nowKL;
      st.session.currentIndex = Math.max(0, ci - 1);
      TTQT.saveSessionProgress();
      TTQT.render();
      var qbL = document.querySelector('.q-card-body'); if (qbL) qbL.scrollTop = 0;
    } else if (k === 'F') {
      var pos = st.session.flagged.indexOf(ci);
      if (pos === -1) st.session.flagged.push(ci);
      else st.session.flagged.splice(pos, 1);
      TTQT.saveSessionProgress();
      TTQT.render();
    }
  });

  window.addEventListener('beforeunload', function () {
    if (TTQT.state.session) {
      TTQT.saveSessionProgress();
    }
  });

  document.addEventListener('visibilitychange', function () {
    var st = TTQT.state;
    if (document.hidden && st.session && st.session.config.antiCheat) {
      st.session.tabSwitches += 1;
      st.tabWarning = true;
      TTQT.saveSessionProgress();
      TTQT.render();
    }
  });

  if (TTQT.state.session) {
    TTQT.startTimer();
  }
  TTQT.render();
})(window.TTQT = window.TTQT || {});
