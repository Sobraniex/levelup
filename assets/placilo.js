(() => {
  "use strict";

  const CONFIG = window.LEVELUP_CONFIG || {
    email: "kontakt@levelup.si",
    formEndpoint: "",
    portraitPrice: 49
  };
  const DATA = window.LEVELUP_PORTRAIT;
  if (!DATA) return;

  const { chapters, questions, hasAnswer, formatAnswer } = DATA;
  const STATE_KEY = "levelup-portrait-v1";
  const RECEIPT_KEY = "levelup-portrait-receipt-v1";
  const PRICE = Number(CONFIG.portraitPrice) || 49;
  const params = new URLSearchParams(window.location.search);
  const sessionId = params.get("session_id");
  const isDemo = params.get("demo") === "1" || sessionId === "demo";

  const $ = (selector) => document.querySelector(selector);
  const receiptView = $("#receipt-view");
  const errorView = $("#error-view");
  const receiptStatus = $("#receipt-status");
  const receiptOrder = $("#receipt-order");
  const receiptDate = $("#receipt-date");
  const receiptEmail = $("#receipt-email");
  const receiptCount = $("#receipt-count");
  const receiptNote = $("#receipt-note");
  const receiptSub = $("#receipt-sub");
  const receiptTitle = $("#receipt-title");
  const sendStatus = $("#send-status");
  const sendActions = $("#send-actions");
  const sendNote = $("#send-note");
  const demoBadge = $("#demo-badge");
  const printBtn = $("#print-btn");
  const errorText = $("#error-text");

  let currentState = null;
  let currentSummary = "";
  let currentMailto = "";
  let currentOrder = "";
  let currentDemo = isDemo;

  function setPrices() {
    document.querySelectorAll(".js-price").forEach((node) => {
      node.textContent = `${PRICE} €`;
    });
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STATE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1 || !parsed.answers) return null;
      return parsed;
    } catch (error) {
      return null;
    }
  }

  function loadReceipt() {
    try {
      const raw = window.localStorage.getItem(RECEIPT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  function saveReceipt(receipt) {
    try {
      window.localStorage.setItem(RECEIPT_KEY, JSON.stringify(receipt));
    } catch (error) {
      /* ignore */
    }
  }

  function saveState(state) {
    try {
      window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      return false;
    }
  }

  function clearState() {
    try {
      window.localStorage.removeItem(STATE_KEY);
    } catch (error) {
      /* ignore */
    }
  }

  function countAnswers(state) {
    return questions.reduce((sum, question) => (hasAnswer(state.answers[question.id]) ? sum + 1 : sum), 0);
  }

  function formatDate(timestamp) {
    const date = new Date(timestamp || Date.now());
    return `${date.toLocaleDateString("sl-SI", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    })} ob ${date.toLocaleTimeString("sl-SI", { hour: "2-digit", minute: "2-digit" })}`;
  }

  function buildSummary(state) {
    const lines = [
      "TRIADA PORTRAIT — PLAČANO",
      `Naročilo: ${state.orderId || "—"}`,
      `Stripe seja: ${sessionId || "—"}`,
      `Ime: ${state.contact?.name || "—"}`,
      `E-pošta: ${state.contact?.email || "—"}`,
      `Datum: ${formatDate(state.finishedAt)}`,
      `Cena: ${PRICE} €`,
      `Odgovorjenih: ${countAnswers(state)} / ${questions.length}`,
      "",
      "— ODGOVORI —"
    ];

    chapters.forEach((chapter) => {
      lines.push("", `## ${chapter.number} / ${chapter.title}`);
      questions
        .filter((question) => question.chapter === chapter.id)
        .forEach((question) => {
          const value = state.answers[question.id];
          lines.push(`${question.id.toUpperCase()} · ${question.title}`);
          lines.push(hasAnswer(value) ? formatAnswer(question, value) : "— (preskočeno)");
          lines.push("");
        });
    });

    lines.push("— konec portreta —");
    return lines.join("\n");
  }

  function buildMailto(state, summary) {
    const subject = `TRIADA Portret — plačano — ${state.orderId || "brez naročila"}`;
    return `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(summary)}`;
  }

  function showError(message) {
    if (receiptView) receiptView.hidden = true;
    if (errorView) errorView.hidden = false;
    if (errorText && message) errorText.textContent = message;
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function showReceipt(state, options = {}) {
    currentState = state;
    currentDemo = Boolean(options.demo);
    currentOrder = state.orderId || options.orderId || "—";
    currentSummary = buildSummary({
      ...state,
      orderId: currentOrder,
      finishedAt: state.finishedAt || options.date || Date.now(),
      contact: state.contact || { email: options.email || "" }
    });
    currentMailto = buildMailto(
      {
        ...state,
        orderId: currentOrder
      },
      currentSummary
    );

    if (receiptView) receiptView.hidden = false;
    if (errorView) errorView.hidden = true;
    if (demoBadge) demoBadge.hidden = !currentDemo;
    if (receiptStatus) receiptStatus.textContent = currentDemo ? "Demo potrditev" : "Plačilo prejeto";
    if (receiptOrder) receiptOrder.textContent = currentOrder;
    if (receiptDate) receiptDate.textContent = formatDate(state.finishedAt || options.date);
    if (receiptEmail) receiptEmail.textContent = state.contact?.email || options.email || "—";
    if (receiptCount) {
      receiptCount.textContent = `${countAnswers(state)} / ${questions.length}`;
    }

    if (receiptTitle) {
      receiptTitle.innerHTML = currentDemo
        ? "Demo potrditev. <em>Ni pravega plačila.</em>"
        : "Plačilo prejeto. <em>Tvoja zgodba je shranjena.</em>";
    }
    if (receiptSub) {
      receiptSub.textContent = currentDemo
        ? "To je demo predogled potrditve. Pravo plačilo ni bilo izvedeno in odgovori niso bili poslani ekipi."
        : "Hvala za zaupanje. Tvoje odgovore bomo ročno pregledali, portret pa prejmeš v 72 urah.";
    }
    if (receiptNote) {
      receiptNote.textContent = currentDemo
        ? "Demo način. Odgovori ostanejo v tvojem brskalniku in jih lahko preneseš za pregled."
        : "Potrdilo je shranjeno v tem brskalniku. Plačilo preverimo v Stripe; če se stanje ne ujema, te kontaktiramo.";
    }

    setPrices();
    window.scrollTo({ top: 0, behavior: "auto" });

    if (!currentDemo && !options.alreadySent && !options.missingAnswers) {
      state.status = "paid";
      state.paidAt = Date.now();
      state.sessionId = sessionId;
      saveState(state);
    }

    if (receiptTitle) {
      receiptTitle.focus({ preventScroll: true });
    }

    if (options.missingAnswers) {
      if (sendStatus) {
        sendStatus.textContent =
          "Plačilo je prejeto, a odgovorov v tem brskalniku ne najdemo. Piši nam na " + CONFIG.email + ".";
      }
      if (sendActions) sendActions.innerHTML = "";
      if (receiptNote) {
        receiptNote.textContent = "Plačilo je prejeto. Odgovorov ne najdemo v tem brskalniku; kontaktiraj nas za ročni prenos.";
      }
      return;
    }

    if (options.alreadySent) {
      if (sendStatus) {
        sendStatus.textContent = currentDemo
          ? "Demo: odgovori niso bili poslani."
          : "Odgovori so bili poslani. Hvala.";
      }
      if (sendActions) sendActions.innerHTML = "";
      return;
    }

    if (currentDemo) {
      if (sendStatus) {
        sendStatus.textContent = "Demo: odgovori niso bili poslani. Lahko jih kopiraš ali preneseš za pregled.";
      }
      renderFallbackActions();
      const demoReceipt = {
        orderId: currentOrder,
        date: state.finishedAt || Date.now(),
        amount: PRICE,
        email: state.contact?.email || "",
        answeredCount: countAnswers(state),
        sessionId: sessionId || "demo",
        demo: true,
        sentAt: null
      };
      saveReceipt(demoReceipt);
      return;
    }

    if (CONFIG.formEndpoint && CONFIG.formEndpoint.trim()) {
      sendToFormspree(state);
    } else {
      if (sendStatus) {
        sendStatus.textContent = "Plačilo je prejeto. Odgovore še pošlji ekipi — en klik spodaj.";
      }
      renderFallbackActions();
      saveReceipt({
        orderId: currentOrder,
        date: state.finishedAt || Date.now(),
        amount: PRICE,
        email: state.contact?.email || "",
        answeredCount: countAnswers(state),
        sessionId,
        demo: false,
        sentAt: null
      });
    }
  }

  function addSendAction(label, onClick, className = "btn btn-sm") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    button.addEventListener("click", onClick);
    return button;
  }

  function renderFallbackActions() {
    if (!sendActions) return;
    sendActions.innerHTML = "";
    if (sendNote) {
      sendNote.hidden = false;
      sendNote.textContent = "Če se e-pošta ne odpre, kopiraj besedilo ali prenesi .txt in ga pošlji na " + CONFIG.email + ".";
    }

    if (!currentDemo) {
      const mailLink = document.createElement("a");
      mailLink.className = "btn btn-sm";
      mailLink.href = currentMailto;
      mailLink.innerHTML = 'Odpri e-pošto <span class="arr" aria-hidden="true">↗</span>';
      sendActions.appendChild(mailLink);
    }

    sendActions.appendChild(
      addSendAction("Kopiraj odgovore", async () => {
        try {
          await navigator.clipboard.writeText(currentSummary);
          if (sendStatus) sendStatus.textContent = "Kopirano. Prilepi v e-pošto in pošlji.";
        } catch (error) {
          const area = document.createElement("textarea");
          area.value = currentSummary;
          area.style.position = "fixed";
          area.style.opacity = "0";
          document.body.appendChild(area);
          area.select();
          try {
            document.execCommand("copy");
            if (sendStatus) sendStatus.textContent = "Kopirano. Prilepi v e-pošto in pošlji.";
          } catch (fallbackError) {
            if (sendStatus) sendStatus.textContent = "Kopiranje ni uspelo; uporabi prenos .txt.";
          }
          area.remove();
        }
      }, "copy-btn")
    );

    sendActions.appendChild(
      addSendAction("Prenesi .txt", () => {
        const blob = new Blob([currentSummary], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `TRIADA-portret-${currentOrder}.txt`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        if (sendStatus) sendStatus.textContent = "Prenos se je začel. Datoteko lahko priložiš e-pošti.";
      }, "copy-btn")
    );
  }

  async function sendToFormspree(state) {
    if (sendStatus) sendStatus.textContent = "Pošiljamo odgovore …";
    if (sendActions) sendActions.innerHTML = "";
    if (sendNote) sendNote.hidden = true;

    const payload = {
      _subject: `TRIADA Portret — plačano — ${currentOrder}`,
      orderId: currentOrder,
      sessionId,
      name: state.contact?.name || "",
      email: state.contact?.email || "",
      amount: PRICE,
      answeredCount: countAnswers(state),
      answers: currentSummary,
      demo: false
    };

    try {
      const response = await fetch(CONFIG.formEndpoint, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      if (sendStatus) {
        sendStatus.textContent = "Odgovori so varni. Hvala — portret prejmeš v 72 urah.";
      }
      if (sendActions) sendActions.innerHTML = "";
      if (receiptNote) {
        receiptNote.textContent = "Plačilo in odgovori so shranjeni. Hvala, ker si si vzel/-a čas zase.";
      }
      saveReceipt({
        orderId: currentOrder,
        date: state.finishedAt || Date.now(),
        amount: PRICE,
        email: state.contact?.email || "",
        answeredCount: countAnswers(state),
        sessionId,
        demo: false,
        sentAt: Date.now()
      });
      clearState();
    } catch (error) {
      if (sendStatus) {
        sendStatus.textContent =
          "Plačilo je prejeto, a pošiljanje odgovorov ni uspelo. Pošlji jih z gumbi spodaj — nič ni izgubljeno.";
      }
      renderFallbackActions();
      saveReceipt({
        orderId: currentOrder,
        date: state.finishedAt || Date.now(),
        amount: PRICE,
        email: state.contact?.email || "",
        answeredCount: countAnswers(state),
        sessionId,
        demo: false,
        sentAt: null
      });
    }
  }

  function init() {
    setPrices();
    if (!sessionId) {
      showError("Manjkajo podatki o plačilu. Če si plačal/-a, nam piši na " + CONFIG.email + " z datumom in zneskom.");
      return;
    }
    if (isDemo && demoBadge) demoBadge.hidden = false;

    const state = loadState();
    if (state && (state.status === "awaiting-payment" || state.status === "review" || state.status === "paid")) {
      if (state.status === "review") {
        showError("Ta seja še ni bila pripravljena na plačilo. Vrni se na portret in zaključi pregled.");
        return;
      }
      showReceipt(state, { demo: isDemo });
      return;
    }

    const receipt = loadReceipt();
    if (receipt && (!receipt.sessionId || receipt.sessionId === sessionId)) {
      // A receipt can be shown after the answers were sent and the state cleared.
      const receiptState = {
        version: 1,
        orderId: receipt.orderId,
        finishedAt: receipt.date,
        answers: {},
        contact: { email: receipt.email || "" }
      };
      showReceipt(receiptState, {
        demo: Boolean(receipt.demo),
        date: receipt.date,
        email: receipt.email,
        orderId: receipt.orderId,
        alreadySent: Boolean(receipt.sentAt),
        missingAnswers: !receipt.sentAt && !receipt.demo
      });
      if (receiptCount) receiptCount.textContent = `${receipt.answeredCount || 0} / ${questions.length}`;
      if (receipt.sentAt && sendStatus) {
        sendStatus.textContent = receipt.demo
          ? "Demo: odgovori niso bili poslani."
          : "Odgovori so bili poslani. Hvala.";
      }
      if (sendActions) sendActions.innerHTML = "";
      return;
    }

    showError(
      "Plačilo je morda prejeto, a odgovorov ne najdemo v tem brskalniku. Piši nam na " +
        CONFIG.email +
        " z datumom in približnim zneskom; preverili bomo plačilo v Stripe."
    );
  }

  if (printBtn) printBtn.addEventListener("click", () => window.print());
  init();
})();
