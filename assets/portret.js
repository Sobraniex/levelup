(() => {
  "use strict";

  const CONFIG = window.LEVELUP_CONFIG || {
    email: "kontakt@levelup.si",
    formEndpoint: "",
    paymentLink: "",
    portraitPrice: 49
  };
  const DATA = window.LEVELUP_PORTRAIT;
  if (!DATA) return;

  const { chapters, questions, hasAnswer, formatAnswer } = DATA;
  const STORAGE_KEY = "levelup-portrait-v1";
  const WRITE_LIMIT = 30 * 60 * 1000;
  const PAY_LIMIT = 30 * 60 * 1000;
  const MIN_ANSWERS = 3;
  const PRICE = Number(CONFIG.portraitPrice) || 49;
  const demo = new URLSearchParams(window.location.search).has("demo");

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  };

  const introView = $("#portrait-intro");
  const quizView = $("#quiz-view");
  const reviewView = $("#review-view");
  const startBtn = $("#start-btn");
  const resumeBox = $("#resume-box");
  const resumeText = $("#resume-text");
  const resumeBtn = $("#resume-btn");
  const restartBtn = $("#restart-btn");
  const restoreNotice = $("#intro-notice");
  const demoBadge = $("#demo-badge");

  const timerEl = $("#timer");
  const progressBar = $("#quiz-progress-bar");
  const progressWrap = $("#quiz-progress");
  const positionEl = $("#quiz-position");
  const answeredEl = $("#quiz-answered");
  const saveStatus = $("#save-status");
  const chapterRail = $("#chapter-rail");
  const finishNow = $("#finish-now");
  const questionChapter = $("#question-chapter");
  const questionCard = $(".question-card");
  const questionTitle = $("#question-title");
  const questionHint = $("#question-hint");
  const questionPermission = $("#question-permission");
  const answerArea = $("#answer-area");
  const inlineNote = $("#quiz-inline-note");
  const backBtn = $("#back-btn");
  const nextBtn = $("#next-btn");
  const navCount = $("#quiz-nav-count");

  const reviewTitle = $("#review-title");
  const reviewSub = $("#review-sub");
  const reviewTimeNote = $("#review-time-note");
  const reviewAnswered = $("#review-answered");
  const reviewTotal = $("#review-total");
  const reviewChapters = $("#review-chapters");
  const reviewAdvice = $("#review-advice");
  const backToQuestions = $("#back-to-questions");
  const restartReview = $("#restart-review");
  const checkoutForm = $("#checkout-form");
  const contactName = $("#contact-name");
  const contactEmail = $("#contact-email");
  const checkoutConsent = $("#checkout-consent");
  const payBtn = $("#pay-btn");
  const demoPayBtn = $("#demo-pay-btn");
  const paymentSetup = $("#payment-setup");
  const checkoutNote = $("#checkout-note");

  let state = null;
  let timerId = null;
  let paymentExpiryId = null;
  let persistenceOk = true;

  function setPrices() {
    $$(".js-price").forEach((node) => {
      node.textContent = `${PRICE} €`;
    });
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1 || !parsed.answers || !parsed.deadline) {
        return null;
      }
      return parsed;
    } catch (error) {
      persistenceOk = false;
      return null;
    }
  }

  function saveState() {
    if (!state) return false;
    try {
      const serialized = JSON.stringify(state);
      window.localStorage.setItem(STORAGE_KEY, serialized);
      if (window.localStorage.getItem(STORAGE_KEY) !== serialized) {
        throw new Error("Storage verification failed");
      }
      persistenceOk = true;
      if (saveStatus) saveStatus.textContent = "Shranjeno v tem brskalniku";
      return true;
    } catch (error) {
      persistenceOk = false;
      if (saveStatus) saveStatus.textContent = "Shranjevanje ni na voljo — ne zapiraj strani.";
      return false;
    }
  }

  function verifyStorage() {
    if (!state) return false;
    try {
      const serialized = JSON.stringify(state);
      window.localStorage.setItem(STORAGE_KEY, serialized);
      if (window.localStorage.getItem(STORAGE_KEY) !== serialized) return false;
      persistenceOk = true;
      return true;
    } catch (error) {
      persistenceOk = false;
      return false;
    }
  }

  function clearState() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      /* ignore */
    }
  }

  function createState() {
    const now = Date.now();
    return {
      version: 1,
      status: "draft",
      startedAt: now,
      deadline: now + WRITE_LIMIT,
      answers: {},
      index: 0,
      contact: {},
      consent: false,
      finishedAt: null,
      paymentDeadline: null,
      orderId: null
    };
  }

  function answeredCount() {
    if (!state) return 0;
    return questions.reduce((sum, question) => (hasAnswer(state.answers[question.id]) ? sum + 1 : sum), 0);
  }

  function chapterCount(chapterId) {
    if (!state) return 0;
    return questions
      .filter((question) => question.chapter === chapterId)
      .reduce((sum, question) => (hasAnswer(state.answers[question.id]) ? sum + 1 : sum), 0);
  }

  function currentChapter() {
    const question = questions[state.index] || questions[0];
    return chapters.find((chapter) => chapter.id === question.chapter) || chapters[0];
  }

  function formatClock(ms) {
    const safe = Math.max(0, ms);
    const minutes = Math.floor(safe / 60000);
    const seconds = Math.floor((safe % 60000) / 1000);
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  function questionWord(count) {
    const mod100 = count % 100;
    if (mod100 === 1) return "vprašanje";
    if (mod100 === 2) return "vprašanji";
    if (mod100 === 3 || mod100 === 4) return "vprašanja";
    return "vprašanj";
  }

  function formatDateTime(timestamp) {
    if (!timestamp) return "kmalu";
    return new Date(timestamp).toLocaleTimeString("sl-SI", {
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function makeOrderId() {
    const time = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `LUP-${time}-${random}`;
  }

  function isWritingExpired() {
    return Boolean(state) && state.status === "draft" && Date.now() >= state.deadline;
  }

  function isPaymentExpired() {
    return Boolean(state) && state.paymentDeadline && Date.now() >= state.paymentDeadline;
  }

  function stopTimer() {
    if (timerId) {
      window.clearInterval(timerId);
      timerId = null;
    }
  }

  function clearPaymentExpiry() {
    if (paymentExpiryId) {
      window.clearTimeout(paymentExpiryId);
      paymentExpiryId = null;
    }
  }

  function handlePaidState(paidState) {
    state = paidState;
    if (paidState.sessionId) {
      window.location.replace(
        `placilo-uspesno.html?session_id=${encodeURIComponent(paidState.sessionId)}`
      );
      return;
    }
    showIntro(
      "Tvoj portret je plačan. Potrditveno povezavo odpri iz e-pošte ali piši na " +
        CONFIG.email +
        "."
    );
    if (startBtn) startBtn.hidden = true;
    if (resumeBox) resumeBox.hidden = true;
  }

  function expirePayment() {
    const latest = loadState();
    if (latest && latest.status === "paid") {
      handlePaidState(latest);
      return;
    }
    if (latest && latest.status === "draft") {
      state = latest;
      return;
    }
    if (latest && state && latest.startedAt !== state.startedAt) {
      return;
    }
    clearState();
    state = null;
    showIntro("Čas za plačilo je potekel. Odgovori so bili izbrisani.");
  }

  function schedulePaymentExpiry() {
    clearPaymentExpiry();
    if (!state || state.status === "draft" || !state.paymentDeadline) return;
    const latest = loadState();
    if (latest && latest.status === "paid") {
      handlePaidState(latest);
      return;
    }
    const remaining = state.paymentDeadline - Date.now();
    if (remaining <= 0) {
      expirePayment();
      return;
    }
    paymentExpiryId = window.setTimeout(expirePayment, remaining);
  }

  function updateTimer() {
    if (!state || state.status !== "draft") return;
    const remaining = state.deadline - Date.now();
    if (remaining <= 0) {
      timerEl.textContent = "00:00";
      finishQuiz(true);
      return;
    }
    timerEl.textContent = formatClock(remaining);
    const seconds = Math.ceil(remaining / 1000);
    timerEl.classList.toggle("is-low", seconds <= 5 * 60);
    timerEl.classList.toggle("is-critical", seconds <= 60);
    timerEl.setAttribute("aria-label", `Preostali čas: ${formatClock(remaining)}`);
  }

  function startTimer() {
    stopTimer();
    if (!state || state.status !== "draft") return;
    updateTimer();
    timerId = window.setInterval(updateTimer, 1000);
  }

  function showScreen(screen) {
    introView.hidden = screen !== "intro";
    quizView.hidden = screen !== "quiz";
    reviewView.hidden = screen !== "review";
  }

  function showIntro(notice) {
    stopTimer();
    clearPaymentExpiry();
    showScreen("intro");
    if (notice && restoreNotice) {
      restoreNotice.textContent = notice;
      restoreNotice.hidden = false;
    } else if (restoreNotice) {
      restoreNotice.hidden = true;
      restoreNotice.textContent = "";
    }

    if (state && state.status === "draft") {
      const remaining = Math.max(0, state.deadline - Date.now());
      startBtn.hidden = true;
      resumeBox.hidden = false;
      resumeText.textContent = `Našli smo tvoj portret: ${answeredCount()} / ${questions.length} odgovorov. Do konca pisanja ${formatClock(remaining)}.`;
      resumeBtn.textContent = "Nadaljuj";
    } else if (state && (state.status === "review" || state.status === "awaiting-payment")) {
      startBtn.hidden = true;
      resumeBox.hidden = false;
      resumeText.textContent = `Tvoj portret čaka na plačilo. Oddaja je shranjena do ${formatDateTime(state.paymentDeadline)}.`;
      resumeBtn.textContent = "Nadaljuj na plačilo";
    } else {
      startBtn.hidden = false;
      resumeBox.hidden = true;
    }

    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function startFresh() {
    clearState();
    clearPaymentExpiry();
    state = createState();
    saveState();
    showScreen("quiz");
    renderQuestion(0);
    startTimer();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function resume() {
    if (!state) {
      startFresh();
      return;
    }
    if (state.status === "review" || state.status === "awaiting-payment") {
      showReview(false);
      return;
    }
    if (isWritingExpired()) {
      finishQuiz(true);
      return;
    }
    showScreen("quiz");
    renderQuestion(state.index || 0);
    startTimer();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function finishQuiz(expiredNow) {
    if (!state || state.status !== "draft") return;
    state.status = "review";
    state.finishedAt = Date.now();
    state.paymentDeadline = Date.now() + PAY_LIMIT;
    state.expired = Boolean(expiredNow);
    saveState();
    stopTimer();
    showReview(Boolean(expiredNow));
  }

  function renderChapterRail() {
    if (!chapterRail) return;
    chapterRail.innerHTML = "";
    const active = currentChapter();
    chapters.forEach((chapter) => {
      const item = el("li");
      const button = el("button");
      button.type = "button";
      button.dataset.chapter = chapter.id;
      if (chapter.id === active.id) {
        button.classList.add("is-current");
        button.setAttribute("aria-current", "step");
      }
      if (chapterCount(chapter.id) > 0) button.classList.add("is-done");
      button.append(el("span", "n", chapter.number), el("span", "", chapter.title));
      button.addEventListener("click", () => {
        if (state.status !== "draft") return;
        const first = questions.findIndex((question) => question.chapter === chapter.id);
        if (first >= 0) renderQuestion(first);
      });
      item.appendChild(button);
      chapterRail.appendChild(item);
    });
  }

  function updateAnsweredDisplays() {
    const count = answeredCount();
    if (answeredEl) answeredEl.textContent = `${count} odgovorjenih`;
    if (navCount) navCount.textContent = `Odgovorjenih ${count} / ${questions.length}`;
    renderChapterRail();
  }

  function updateProgress(index) {
    const position = index + 1;
    if (progressBar) progressBar.style.width = `${(position / questions.length) * 100}%`;
    if (progressWrap) {
      progressWrap.setAttribute("aria-valuenow", String(position));
      progressWrap.setAttribute("aria-valuemax", String(questions.length));
    }
    if (positionEl) positionEl.textContent = `${String(position).padStart(2, "0")} / ${questions.length}`;
  }

  function answerHint(question) {
    if (question.guidance === false) return "";
    if (question.hint) return question.hint;
    if (question.type === "single") return "Izberi eno. Prva misel je običajno najbolj iskrena.";
    if (question.type === "multi") return "Izberi največ tri.";
    if (question.type === "short") return "En stavek je dovolj. Lahko tudi preskočiš.";
    if (question.type === "long") return "Lahko pišeš ali preskočiš. Tvoja meja je tvoja.";
    return "";
  }

  function renderAnswer(question) {
    answerArea.innerHTML = "";
    inlineNote.textContent = "";
    const existing = state.answers[question.id];

    if (question.type === "single" || question.type === "multi") {
      const group = el("div", "choices");
      group.setAttribute("role", "group");
      group.setAttribute("aria-labelledby", "question-title");
      const selected = question.type === "multi"
        ? (Array.isArray(existing) ? existing : [])
        : existing;

      question.options.forEach((option) => {
        const button = el("button", "choice", option);
        button.type = "button";
        const isSelected = question.type === "multi" ? selected.includes(option) : selected === option;
        button.setAttribute("aria-pressed", String(isSelected));
        if (isSelected) button.classList.add("is-selected");

        button.addEventListener("click", () => {
          if (question.type === "single") {
            state.answers[question.id] = option;
            Array.from(group.querySelectorAll(".choice")).forEach((node) => {
              const active = node === button;
              node.classList.toggle("is-selected", active);
              node.setAttribute("aria-pressed", String(active));
            });
          } else {
            const current = Array.isArray(state.answers[question.id])
              ? [...state.answers[question.id]]
              : [];
            const position = current.indexOf(option);
            if (position >= 0) {
              current.splice(position, 1);
            } else if (current.length >= 3) {
              inlineNote.textContent = "Največ tri. Odkljukaj eno, preden dodaš novo.";
              return;
            } else {
              current.push(option);
            }
            if (current.length) state.answers[question.id] = current;
            else delete state.answers[question.id];
            Array.from(group.querySelectorAll(".choice")).forEach((node) => {
              const active = Array.isArray(state.answers[question.id])
                ? state.answers[question.id].includes(node.textContent)
                : false;
              node.classList.toggle("is-selected", active);
              node.setAttribute("aria-pressed", String(active));
            });
          }
          inlineNote.textContent = "";
          saveState();
          updateAnsweredDisplays();
        });

        group.appendChild(button);
      });

      answerArea.appendChild(group);
      return;
    }

    if (question.type === "scale") {
      const group = el("div", "scale");
      group.setAttribute("role", "group");
      group.setAttribute("aria-labelledby", "question-title");
      for (let value = 1; value <= 10; value += 1) {
        const button = el("button", "", String(value));
        button.type = "button";
        button.setAttribute("aria-pressed", String(existing === value));
        if (existing === value) button.classList.add("is-selected");
        button.addEventListener("click", () => {
          state.answers[question.id] = value;
          Array.from(group.querySelectorAll("button")).forEach((node) => {
            const active = node === button;
            node.classList.toggle("is-selected", active);
            node.setAttribute("aria-pressed", String(active));
          });
          saveState();
          updateAnsweredDisplays();
        });
        group.appendChild(button);
      }
      answerArea.appendChild(group);
      const labels = el("div", "scale-labels");
      labels.append(el("span", "", question.minLabel || "1"), el("span", "", question.maxLabel || "10"));
      answerArea.appendChild(labels);
      return;
    }

    const wrapper = el("div", question.type === "free" ? "text-wrap free-answer" : "text-wrap");
    const label = el("label", "sr-only", "Tvoj odgovor");
    const fieldId = `answer-${question.id}`;
    label.setAttribute("for", fieldId);
    const isLong = question.type === "long" || question.type === "free";
    const field = isLong ? el("textarea") : el("input");
    field.id = fieldId;
    if (!isLong) field.type = "text";
    field.placeholder = question.placeholder || "Tvoj odgovor …";
    field.value = typeof existing === "string" ? existing : "";
    field.addEventListener("input", () => {
      const value = field.value;
      if (value.trim()) state.answers[question.id] = value;
      else delete state.answers[question.id];
      saveState();
      updateAnsweredDisplays();
    });
    wrapper.append(label, field, el("span", "text-note", "Neobvezno — lahko preskočiš."));
    answerArea.appendChild(wrapper);
  }

  function renderQuestion(index) {
    if (!state || state.status !== "draft") return;
    const bounded = Math.max(0, Math.min(questions.length - 1, index));
    state.index = bounded;
    saveState();
    const question = questions[bounded];
    const chapter = chapters.find((item) => item.id === question.chapter) || chapters[0];

    questionChapter.textContent = `${chapter.number} / ${chapter.title} — ${chapter.tagline}`;
    questionTitle.textContent = question.title;
    const hint = answerHint(question);
    questionHint.textContent = hint;
    questionHint.hidden = !hint;
    if (questionPermission) {
      if (question.type === "free") {
        questionPermission.textContent =
          "To ni performance. Samo tvoj prostor — piši, kar pride. Ni pravil.";
        questionPermission.hidden = false;
      } else if (question.type === "long") {
        questionPermission.textContent =
          "Ni pravega odgovora. Tudi nedokončan stavek šteje.";
        questionPermission.hidden = false;
      } else {
        questionPermission.hidden = true;
        questionPermission.textContent = "";
      }
    }
    questionCard?.classList.toggle("is-free", question.type === "free");
    renderAnswer(question);
    updateProgress(bounded);
    updateAnsweredDisplays();

    backBtn.disabled = bounded === 0;
    nextBtn.innerHTML =
      bounded === questions.length - 1
        ? 'Poglej svoj portret <span class="arr" aria-hidden="true">↗</span>'
        : 'Naprej <span class="arr" aria-hidden="true">→</span>';

    window.scrollTo({ top: 0, behavior: "auto" });
    window.requestAnimationFrame(() => {
      questionTitle.focus({ preventScroll: true });
    });
  }

  function goNext() {
    if (!state || state.status !== "draft") return;
    if (state.index >= questions.length - 1) {
      finishQuiz(false);
      return;
    }
    renderQuestion(state.index + 1);
  }

  function goBack() {
    if (!state || state.status !== "draft" || state.index <= 0) return;
    renderQuestion(state.index - 1);
  }

  function renderReview(expiredNow) {
    if (!state) return;
    const count = answeredCount();
    const timeExpired = Boolean(expiredNow) || Boolean(state.expired) || Date.now() >= state.deadline;
    const awaiting = state.status === "awaiting-payment";

    reviewTitle.textContent = timeExpired
      ? "Čas je potekel. Tvoj portret je shranjen."
      : awaiting
        ? "Tvoj portret čaka na plačilo."
        : "Tvoj portret je pripravljen.";
    reviewSub.textContent = `Odgovoril/a si na ${count} od ${questions.length} vprašanj. Ni bilo pravil — tudi prazna mesta so del slike. ${count < 15 ? "Globlji portret dobiš z več materialom — lahko se vrneš in dopolniš." : "Dovolj materiala za resen portret."}`;
    if (reviewTotal) reviewTotal.textContent = String(questions.length);
    reviewTimeNote.hidden = !timeExpired;
    if (timeExpired) {
      reviewTimeNote.textContent =
        "Čas za pisanje je potekel. Odgovori so shranjeni v tem brskalniku in jih lahko še vedno zaključiš ter plačaš.";
    }

    reviewAnswered.textContent = String(count);
    reviewChapters.innerHTML = "";
    chapters.forEach((chapter) => {
      const total = questions.filter((question) => question.chapter === chapter.id).length;
      const row = el("div");
      row.append(
        el("span", "", `${chapter.number} / ${chapter.title}`),
        el("b", "", `${chapterCount(chapter.id)} / ${total}`)
      );
      reviewChapters.appendChild(row);
    });

    if (count < MIN_ANSWERS) {
      reviewAdvice.textContent = timeExpired
        ? "Čas je potekel in odgovorov je premalo za portret. Začni znova — tokrat z vsaj tremi odgovori."
        : `Za portret potrebujemo vsaj ${MIN_ANSWERS} odgovore. Vrni se in odgovori na nekaj vprašanj — tudi kratek odgovor šteje.`;
    } else if (count < 15) {
      reviewAdvice.textContent = `Odgovoril/a si na ${count} ${questionWord(count)}. Za globlji portret priporočamo vsaj 15, a lahko zaključiš tudi zdaj.`;
    } else {
      reviewAdvice.textContent = "Dovolj materiala za portret. Lahko še dopolniš odgovore ali zaključiš.";
    }

    if (contactName) contactName.value = state.contact?.name || "";
    if (contactEmail) contactEmail.value = state.contact?.email || "";
    if (checkoutConsent) checkoutConsent.checked = Boolean(state.consent);

    verifyStorage();
    const canPay = count >= MIN_ANSWERS;
    const hasPaymentLink = Boolean(CONFIG.paymentLink && CONFIG.paymentLink.trim());
    const noPaymentConfig = !hasPaymentLink && !demo;
    const storageOk = persistenceOk;
    const payable = canPay && (hasPaymentLink || demo) && storageOk;

    backToQuestions.hidden = timeExpired || awaiting;
    restartReview.hidden = false;
    if (paymentSetup) {
      if (!storageOk) {
        paymentSetup.hidden = false;
        paymentSetup.innerHTML =
          "<p><strong>Shranjevanje ni na voljo.</strong> Tvoj brskalnik ne dovoljuje lokalnega shranjevanja (zasebni način, omejitve). Onemogoči zasebno brskanje ali piši na <a href=\"mailto:" +
          CONFIG.email +
          "\">" +
          CONFIG.email +
          "</a>, da se dogovorimo za ročni postopek.</p>";
      } else {
        paymentSetup.hidden = hasPaymentLink || demo || !canPay;
        if (noPaymentConfig && canPay) {
          paymentSetup.innerHTML =
            "<p><strong>Plačilo še ni povezano.</strong> V <code>assets/config.js</code> vpiši Stripe Payment Link. Za testiranje odpri stran z <code>?demo=1</code>.</p>";
        }
      }
    }
    payBtn.hidden = demo;
    demoPayBtn.hidden = !demo;
    payBtn.disabled = !payable;
    demoPayBtn.disabled = !canPay || !storageOk;
    payBtn.innerHTML = !canPay
      ? `Dodaj vsaj ${MIN_ANSWERS} odgovore`
      : !storageOk
        ? "Shranjevanje ni na voljo"
        : noPaymentConfig
          ? "Plačilo še ni povezano"
          : awaiting
            ? `Nadaljuj na plačilo <span class="arr" aria-hidden="true">↗</span>`
            : `Plačaj ${PRICE} € in zaključi <span class="arr" aria-hidden="true">↗</span>`;
    if (demo && !canPay) {
      demoPayBtn.innerHTML = `Dodaj vsaj ${MIN_ANSWERS} odgovore`;
    } else if (demo) {
      demoPayBtn.innerHTML = 'Demo: pokaži potrditev <span class="arr" aria-hidden="true">↗</span>';
    }

    if (!storageOk) {
      checkoutNote.textContent = "Brez lokalnega shranjevanja ne moremo varno nadaljevati s plačilom.";
    } else if (state.paymentDeadline) {
      checkoutNote.textContent = `Plačilo je možno dokončati do ${formatDateTime(state.paymentDeadline)}. Podatkov o kartici ne vidimo.`;
    } else {
      checkoutNote.textContent = "Plačilo prek Stripe. Podatkov o kartici ne vidimo in jih ne shranjujemo.";
    }

    reviewTitle.setAttribute("tabindex", "-1");
    showScreen("review");
    window.scrollTo({ top: 0, behavior: "auto" });
    window.requestAnimationFrame(() => reviewTitle.focus({ preventScroll: true }));
  }

  function showReview(expiredNow) {
    stopTimer();
    schedulePaymentExpiry();
    renderReview(Boolean(expiredNow));
  }

  function backToQuestionsHandler() {
    if (!state || state.status !== "review") return;
    if (Date.now() >= state.deadline) return;
    clearPaymentExpiry();
    state.status = "draft";
    state.paymentDeadline = null;
    saveState();
    showScreen("quiz");
    renderQuestion(state.index || 0);
    startTimer();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function resetToIntro() {
    clearState();
    clearPaymentExpiry();
    state = null;
    stopTimer();
    showIntro("");
  }

  function handleStart() {
    if (state && state.status === "draft") {
      resume();
      return;
    }
    if (state && (state.status === "review" || state.status === "awaiting-payment")) {
      showReview(false);
      return;
    }
    startFresh();
  }

  function showStorageError() {
    persistenceOk = false;
    if (saveStatus) saveStatus.textContent = "Shranjevanje ni na voljo — ne zapiraj strani.";
    if (paymentSetup) {
      paymentSetup.hidden = false;
      paymentSetup.innerHTML =
        "<p><strong>Shranjevanje ni na voljo.</strong> Brskalnik ne dovoljuje lokalnega shranjevanja. Onemogoči zasebni način ali piši na <a href=\"mailto:" +
        CONFIG.email +
        "\">" +
        CONFIG.email +
        "</a>, da se dogovorimo za ročni postopek.</p>";
    }
    if (payBtn) payBtn.disabled = true;
    if (demoPayBtn) demoPayBtn.disabled = true;
    if (checkoutNote) {
      checkoutNote.textContent = "Brez shranjevanja ne moremo varno nadaljevati s plačilom.";
    }
  }

  function handleCheckout(event) {
    event.preventDefault();
    if (!state || (state.status !== "review" && state.status !== "awaiting-payment")) return;
    if (answeredCount() < MIN_ANSWERS) {
      renderReview(false);
      return;
    }
    if (!checkoutForm.checkValidity()) {
      checkoutForm.reportValidity();
      return;
    }

    const email = contactEmail.value.trim();
    const name = contactName.value.trim();
    if (!email) {
      contactEmail.focus();
      return;
    }

    state.contact = { name, email };
    state.consent = Boolean(checkoutConsent.checked);

    if (!saveState()) {
      showStorageError();
      return;
    }

    const hasPaymentLink = Boolean(CONFIG.paymentLink && CONFIG.paymentLink.trim());
    if (!hasPaymentLink && !demo) {
      if (paymentSetup) paymentSetup.hidden = false;
      if (checkoutNote) {
        checkoutNote.textContent = "Plačilo še ni povezano. Nastavi Stripe Payment Link v assets/config.js.";
      }
      return;
    }

    if (state.status !== "awaiting-payment") {
      state.status = "awaiting-payment";
      state.orderId = state.orderId || makeOrderId();
      state.paymentDeadline = Date.now() + PAY_LIMIT;
    }
    if (!saveState()) {
      state.status = "review";
      state.paymentDeadline = Date.now() + PAY_LIMIT;
      state.orderId = null;
      showStorageError();
      return;
    }

    if (demo) {
      window.location.href = "placilo-uspesno.html?session_id=demo&demo=1";
      return;
    }

    try {
      const url = new URL(CONFIG.paymentLink, window.location.href);
      url.searchParams.set("prefilled_email", email);
      url.searchParams.set("client_reference_id", state.orderId);
      payBtn.disabled = true;
      payBtn.textContent = "Preusmerjam na plačilo …";
      window.location.href = url.toString();
    } catch (error) {
      state.status = "review";
      state.paymentDeadline = Date.now() + PAY_LIMIT;
      saveState();
      schedulePaymentExpiry();
      if (paymentSetup) {
        paymentSetup.hidden = false;
        paymentSetup.innerHTML =
          "<p><strong>Povezava do plačila ni veljavna.</strong> Preveri Stripe Payment Link v <code>assets/config.js</code>.</p>";
      }
    }
  }

  function handleSavedOnLoad() {
    const saved = loadState();
    if (!saved) {
      state = null;
      showIntro("");
      return;
    }

    state = saved;
    if (state.status === "draft") {
      if (Date.now() >= state.deadline) {
        clearState();
        state = null;
        showIntro("Prejšnji portret je potekel. Začni znova.");
        return;
      }
      showIntro("");
      return;
    }

    if (state.status === "paid") {
      handlePaidState(state);
      return;
    }

    if (state.status === "review" || state.status === "awaiting-payment") {
      if (isPaymentExpired()) {
        clearState();
        state = null;
        showIntro("Rezervacija je potekla in odgovori so bili izbrisani. Začni znova.");
        return;
      }
      showReview(false);
      return;
    }

    clearState();
    state = null;
    showIntro("");
  }

  function bind() {
    startBtn?.addEventListener("click", handleStart);
    resumeBtn?.addEventListener("click", resume);
    restartBtn?.addEventListener("click", () => {
      clearState();
      state = null;
      startFresh();
    });
    finishNow?.addEventListener("click", () => finishQuiz(false));
    backBtn?.addEventListener("click", goBack);
    nextBtn?.addEventListener("click", goNext);
    backToQuestions?.addEventListener("click", backToQuestionsHandler);
    restartReview?.addEventListener("click", resetToIntro);
    checkoutForm?.addEventListener("submit", handleCheckout);

    contactName?.addEventListener("input", () => {
      if (!state) return;
      state.contact = state.contact || {};
      state.contact.name = contactName.value;
      saveState();
    });
    contactEmail?.addEventListener("input", () => {
      if (!state) return;
      state.contact = state.contact || {};
      state.contact.email = contactEmail.value;
      saveState();
    });
    checkoutConsent?.addEventListener("change", () => {
      if (!state) return;
      state.consent = checkoutConsent.checked;
      saveState();
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden || !state || state.status !== "draft") return;
      if (isWritingExpired()) finishQuiz(true);
      else updateTimer();
    });

    window.addEventListener("pageshow", (event) => {
      if (!event.persisted) return;
      const saved = loadState();
      if (!saved) return;
      state = saved;
      if (state.status === "paid") {
        handlePaidState(state);
        return;
      }
      if (state.status === "review" || state.status === "awaiting-payment") {
        if (isPaymentExpired()) {
          clearState();
          state = null;
          showIntro("Rezervacija je potekla in odgovori so bili izbrisani. Začni znova.");
        } else {
          showReview(false);
        }
      }
    });
  }

  /* ------------------------------------------------------------------ */
  setPrices();
  if (demo) {
    if (demoBadge) demoBadge.hidden = false;
    document.body.classList.add("is-demo");
  }
  bind();
  handleSavedOnLoad();
})();
