/* Bộ test case tự động (Zero-dependency, chạy bằng `node tests/run_tests.js`) */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');

function createAppHarness(initialLocal = {}, initialSession = {}) {
  const store = Object.assign({}, initialLocal);
  const sStore = Object.assign({}, initialSession);
  const appEl = { innerHTML: '', addEventListener: () => {} };

  const doc = {
    getElementById: (id) => (id === 'app' ? appEl : null),
    documentElement: { setAttribute: () => {}, style: { setProperty: () => {} } },
    addEventListener: () => {},
    querySelector: () => null,
  };

  const ctx = {
    window: null,
    document: doc,
    localStorage: {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
    },
    sessionStorage: {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(sStore, k) ? sStore[k] : null),
      setItem: (k, v) => { sStore[k] = String(v); },
      removeItem: (k) => { delete sStore[k]; },
    },
    console,
    setInterval: () => 1,
    clearInterval: () => {},
    setTimeout: () => 1,
    clearTimeout: () => {},
    Date, Math, JSON, Object, Array, String, Number, Boolean, RegExp, URL, Blob, Function,
  };
  ctx.window = ctx;
  ctx.window.addEventListener = () => {};
  ctx.window.scrollTo = () => {};
  vm.createContext(ctx);

  const loadOrder = [
    'data/exams.js',
    'data/knowledge.js',
    'js/icons.js',
    'js/state.js',
    'js/smartEngine.js',
    'js/views/navbar.js',
    'js/views/dashboard.js',
    'js/views/modals.js',
    'js/views/quizRoom.js',
    'js/views/result.js',
    'js/views/practice.js',
    'js/views/knowledge.js',
    'js/views/history.js',
    'js/app.js',
  ];

  for (const rel of loadOrder) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    vm.runInContext(code, ctx, { filename: rel });
  }

  return { ctx, store, sStore, appEl };
}

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  [FAIL] ${name}\n         ${err.stack || err.message}`);
  }
}

console.log('=== TTQT STUDIO AUTOMATED TEST SUITE ===\n');

// ---------------------------------------------------------------------------
console.log('1. Data Integrity & Concept Tagging');
// ---------------------------------------------------------------------------
test('9 exams x 50 questions and 266 unique bank items load validly', () => {
  const { ctx } = createAppHarness();
  const { EXAMS, BANK, KB } = ctx.TTQT;
  assert.strictEqual(EXAMS.length, 9);
  assert.strictEqual(BANK.length, 266);
  assert.strictEqual(KB.chapters.length, 6);

  EXAMS.forEach((ex) => {
    assert.strictEqual(ex.questions.length, 50, `${ex.id} must have 50 questions`);
    ex.questions.forEach((q) => {
      assert.ok(['A', 'B', 'C', 'D'].includes(q.answer), `Invalid answer on ${ex.id} Q${q.num}`);
      ['A', 'B', 'C', 'D'].forEach((l) => {
        assert.ok(q.options[l] && q.options[l].length > 0, `Missing option ${l}`);
      });
      assert.ok(q.chapter >= 1 && q.chapter <= 6);
      assert.ok(q.concept && q.concept.length > 0);
    });
  });
});

// ---------------------------------------------------------------------------
console.log('\n2. Progress Persistence, Reload Recovery & Grading');
// ---------------------------------------------------------------------------
test('Exam session persists to localStorage and restores automatically on F5 reload', () => {
  const h1 = createAppHarness();
  const exam1 = h1.ctx.TTQT.EXAMS[0];
  h1.ctx.TTQT.startExam(exam1, {
    mode: 'exam',
    durationMinutes: 75,
    shuffleQuestions: false,
    shuffleOptions: false,
    antiCheat: false,
    viewMode: 'single',
  });

  // Simulate answering Q1 and jumping to Q5
  const q0 = h1.ctx.TTQT.state.session.questions[0];
  h1.ctx.TTQT.state.session.answers[q0.uid + '_0'] = q0.answer;
  h1.ctx.TTQT.state.session.currentIndex = 4;
  h1.ctx.TTQT.saveSessionProgress();

  assert.ok(h1.store['ttqt_in_progress_v1'], 'inProgress should be saved');
  assert.strictEqual(h1.sStore['ttqt_active_room'], '1', 'active_room flag should be set');

  // Simulate browser F5 reload with same localStorage + sessionStorage
  const h2 = createAppHarness(h1.store, h1.sStore);
  assert.ok(h2.ctx.TTQT.state.session !== null, 'Session should auto-restore on F5 reload');
  assert.strictEqual(h2.ctx.TTQT.state.session.currentIndex, 4);
  assert.strictEqual(h2.ctx.TTQT.state.session.answers[q0.uid + '_0'], q0.answer);

  // Simulate opening a new tab (empty sessionStorage, existing localStorage)
  const h3 = createAppHarness(h1.store, {});
  assert.strictEqual(h3.ctx.TTQT.state.session, null, 'New tab should open Home, not jump into room');
  assert.ok(h3.ctx.TTQT.state.inProgress !== null, 'New tab should show Resume banner');
});

test('Grading calculates exact score10, wrongIds, and clears inProgress', () => {
  const { ctx, store } = createAppHarness();
  const exam1 = ctx.TTQT.EXAMS[0];
  ctx.TTQT.startExam(exam1, {
    mode: 'exam',
    durationMinutes: 75,
    shuffleQuestions: false,
    shuffleOptions: false,
    antiCheat: false,
    viewMode: 'single',
  });

  // Answer first 40 right, 5 wrong, 5 skipped
  ctx.TTQT.state.session.questions.forEach((q, idx) => {
    if (idx < 40) {
      ctx.TTQT.state.session.answers[q.uid + '_' + idx] = q.answer;
    } else if (idx < 45) {
      const wrongOpt = ['A', 'B', 'C', 'D'].find((l) => l !== q.answer);
      ctx.TTQT.state.session.answers[q.uid + '_' + idx] = wrongOpt;
    }
  });

  ctx.TTQT.finalizeSubmit();
  const res = ctx.TTQT.state.result;
  assert.strictEqual(res.correctCount, 40);
  assert.strictEqual(res.wrongCount, 5);
  assert.strictEqual(res.skippedCount, 5);
  assert.strictEqual(res.score10, 8);
  assert.strictEqual(ctx.TTQT.state.wrongIds.length, 10);
  assert.strictEqual(store['ttqt_in_progress_v1'], undefined);
});

// ---------------------------------------------------------------------------
console.log('\n3. AI Adaptive Engine (SM-2, Speed/Confidence & Diagnostics)');
// ---------------------------------------------------------------------------
test('Fast confident answer grows ease & interval faster than slow/flagged answer', () => {
  const { ctx } = createAppHarness();
  const [qFast, qSlow, qWrong] = ctx.TTQT.BANK.slice(0, 3);

  ctx.TTQT.recordQuestionOutcome(qFast.uid, true, { elapsedMs: 5000, wasFlagged: false });
  ctx.TTQT.recordQuestionOutcome(qFast.uid, true, { elapsedMs: 4500, wasFlagged: false });

  ctx.TTQT.recordQuestionOutcome(qSlow.uid, true, { elapsedMs: 32000, wasFlagged: true });
  ctx.TTQT.recordQuestionOutcome(qSlow.uid, true, { elapsedMs: 30000, wasFlagged: false });

  ctx.TTQT.recordQuestionOutcome(qWrong.uid, false, { elapsedMs: 12000, wasFlagged: false });

  const stats = ctx.TTQT.getQStats();
  assert.ok(stats[qFast.uid].ease > stats[qSlow.uid].ease, 'Fast answer should have higher ease');
  assert.ok(stats[qFast.uid].intervalHrs > stats[qSlow.uid].intervalHrs, 'Fast answer should get longer interval');
  assert.strictEqual(stats[qSlow.uid].hesitations, 2);
  assert.strictEqual(stats[qWrong.uid].streak, 0);
  assert.strictEqual(stats[qWrong.uid].intervalHrs, 0.5);
});

test('AI diagnostics detects weakest concept and prioritizes it in smart selection', () => {
  const { ctx } = createAppHarness();
  const bctQs = ctx.TTQT.BANK.filter((q) => q.concept === 'Chứng từ & Kiểm tra BCT').slice(0, 8);
  bctQs.forEach((q) => {
    ctx.TTQT.recordQuestionOutcome(q.uid, false, { elapsedMs: 15000, wasFlagged: false });
    ctx.TTQT.updateWrongIdImmediate(q.uid, false);
  });

  const diag = ctx.TTQT.getAIDiagnostics();
  assert.strictEqual(diag.weakestConcept.name, 'Chứng từ & Kiểm tra BCT');
  assert.strictEqual(diag.weakestConcept.acc, 0);

  const picked = ctx.TTQT.pickSmartQuestions({ count: 20 });
  const bctPicked = picked.filter((q) => q.concept === 'Chứng từ & Kiểm tra BCT').length;
  assert.ok(bctPicked >= 5, `Expected >=5 weak-concept questions (vs ~3.6 random baseline), got ${bctPicked}`);
});

// ---------------------------------------------------------------------------
console.log('\n4. Continuous 100x Stream (Micro-Retry, Confusion Twin, Retire, Load Balancer)');
// ---------------------------------------------------------------------------
test('Continuous stream injects Confusion Twin (+2) and Micro-Retry (+4) on wrong answer', () => {
  const { ctx } = createAppHarness();
  ctx.TTQT.startSmartPractice(false);
  const sess = ctx.TTQT.state.session;
  assert.strictEqual(sess.config.isContinuous, true);

  const dpQ = ctx.TTQT.BANK.find((q) => q.confusionGroup === 'D/P vs D/A');
  assert.ok(dpQ, 'Should find a D/P vs D/A question');
  sess.questions[0] = Object.assign({}, dpQ, { displayNum: 1 });

  ctx.TTQT.scheduleContinuousFollowUp(sess, dpQ, false);
  assert.strictEqual(sess.retryQueue.length, 2);

  const labels = [];
  for (let i = 0; i < 5; i++) {
    ctx.TTQT.advanceContinuous();
    const cur = sess.questions[sess.currentIndex];
    labels.push(cur.aiReason && cur.aiReason.label);
  }
  assert.ok(labels.includes('Đối chiếu: D/P vs D/A'), 'Should serve Confusion Twin in stream');
  assert.ok(labels.includes('Nhắc lại câu sai'), 'Should serve Micro-Retry in stream');
});

test('Retire hides question permanently until un-retired or answered wrong', () => {
  const { ctx } = createAppHarness();
  const target = ctx.TTQT.BANK[0];
  ctx.TTQT.retireQuestion(target.uid);
  assert.ok(ctx.TTQT.getRetiredMap()[target.uid], 'Question should be in retired map');

  const picked = ctx.TTQT.pickSmartQuestions({ count: 50 });
  assert.ok(!picked.some((q) => q.uid === target.uid), 'Retired question should not appear in smart pick');

  ctx.TTQT.clearRetired();
  assert.strictEqual(Object.keys(ctx.TTQT.getRetiredMap()).length, 0);
});

test('Cognitive load balancer avoids 3 heavy questions in a row in continuous stream', () => {
  const { ctx } = createAppHarness();
  ctx.TTQT.startSmartPractice(false);
  const sess = ctx.TTQT.state.session;

  const heavy1 = ctx.TTQT.BANK.find((q) => q.isHeavy);
  const heavy2 = ctx.TTQT.BANK.find((q) => q.isHeavy && q.uid !== heavy1.uid);
  sess.questions = [Object.assign({}, heavy1), Object.assign({}, heavy2)];
  sess.currentIndex = 1;

  // Test across 10 trials — strong majority should pick a light question next
  let lightCount = 0;
  for (let t = 0; t < 10; t++) {
    const nextQ = ctx.TTQT.pickNextContinuousQuestion(sess);
    if (nextQ && !nextQ.isHeavy) lightCount += 1;
  }
  assert.ok(lightCount >= 7, `Expected load balancer to prefer light Q after 2 heavy Qs, got ${lightCount}/10`);
});

// ---------------------------------------------------------------------------
console.log('\n5. Knowledge Matcher & Azota Text Parser');
// ---------------------------------------------------------------------------
test('findKnowledgeMatch maps questions to relevant sections across all 6 chapters', () => {
  const { ctx } = createAppHarness();
  for (let ch = 1; ch <= 6; ch++) {
    const sample = ctx.TTQT.BANK.find((q) => q.chapter === ch);
    const match = ctx.TTQT.findKnowledgeMatch(sample);
    assert.ok(match && match.section && match.section.title, `Failed KB match for chapter ${ch}`);
  }
});

test('parseTextToQuestions parses *, tick, Đáp án, and Giải thích formats', () => {
  const { ctx } = createAppHarness();
  const raw = `
Câu 1. Ai phát hành Hối phiếu đòi nợ?
*A. Người xuất khẩu (Drawer).
B. Người nhập khẩu (Drawee).
C. Ngân hàng thông báo.
D. Hãng tàu.
Giải thích: Người ký phát là người bán/xuất khẩu.

Câu 2. Điều 14b UCP 600 quy định ngân hàng có tối đa bao nhiêu ngày làm việc?
A. 3 ngày.
B. 5 ngày làm việc. ✓
C. 7 ngày.
D. 10 ngày.
  `;
  const qs = ctx.TTQT.parseTextToQuestions(raw);
  assert.strictEqual(qs.length, 2);
  assert.strictEqual(qs[0].answer, 'A');
  assert.strictEqual(qs[0].explanation, 'Người ký phát là người bán/xuất khẩu.');
  assert.strictEqual(qs[1].answer, 'B');
});

// ---------------------------------------------------------------------------
console.log('\n6. All Views & Modals Render Cleanly');
// ---------------------------------------------------------------------------
test('Every view, modal, QuizRoom mode, and ResultView renders without error', () => {
  const { ctx, appEl } = createAppHarness();

  // Home + modals
  ctx.TTQT.render();
  assert.ok(appEl.innerHTML.includes('Luyện Tập Thông Minh'));

  ctx.TTQT.state.modal = 'examPicker'; ctx.TTQT.render();
  assert.ok(appEl.innerHTML.includes('Đề chuẩn 09'));

  for (const stab of ['practice', 'exam', 'import', 'system']) {
    ctx.TTQT.state.modal = 'settings'; ctx.TTQT.state.settingsTab = stab; ctx.TTQT.render();
    assert.ok(appEl.innerHTML.includes('Cài đặt'));
  }
  ctx.TTQT.state.modal = null;

  // Subviews
  for (const v of ['knowledge', 'flashcard', 'stats']) {
    ctx.TTQT.state.view = v; ctx.TTQT.render();
    assert.ok(appEl.innerHTML.length > 2000);
  }

  // Continuous QuizRoom + KB snippet modal + Fixed large font check
  ctx.TTQT.startSmartPractice(false);
  ctx.TTQT.state.showKbMatchModal = true; ctx.TTQT.render();
  assert.ok(appEl.innerHTML.includes('Quay lại làm tiếp'));
  ctx.TTQT.state.showKbMatchModal = false;

  assert.strictEqual(ctx.TTQT.state.prefs.fontSize, 18, 'Default question fontSize should be fixed large 18px');

  ctx.TTQT.finalizeSubmit();
  assert.ok(appEl.innerHTML.includes('THANG 10'));
});

console.log(`\n=== RESULT: ${passed} passed, ${failed} failed ===`);
if (failed > 0) process.exit(1);
