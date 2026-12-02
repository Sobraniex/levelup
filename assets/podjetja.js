(() => {
  "use strict";

  const CONFIG = window.LEVELUP_CONFIG || {
    email: "kontakt@levelup.si",
    formEndpoint: "",
    b2bEndpoint: ""
  };

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  /* ---------- Header ---------- */

  const head = $(".site-head");
  const onScroll = () => head?.classList.toggle("scrolled", window.scrollY > 12);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */

  const menuToggle = $(".b2b-menu-toggle");
  const mobileMenu = $("#b2b-mobile-menu");
  const menuLabel = $(".b2b-menu-toggle .menu-label");

  function setMenu(open) {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute("aria-expanded", String(open));
    mobileMenu.classList.toggle("open", open);
    document.body.classList.toggle("menu-open", open);
    if (menuLabel) menuLabel.textContent = open ? "Zapri" : "Meni";
  }

  menuToggle?.addEventListener("click", () => {
    setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
  });

  $$("a", mobileMenu || document.createElement("div")).forEach((link) => {
    link.addEventListener("click", () => setMenu(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenu(false);
  });

  document.addEventListener("click", (event) => {
    if (!mobileMenu?.classList.contains("open")) return;
    if (mobileMenu.contains(event.target) || menuToggle?.contains(event.target)) return;
    setMenu(false);
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 960) setMenu(false);
  });

  /* ---------- B2B inquiry ---------- */

  const form = $("#b2b-form");
  const success = $("#b2b-success");
  const successTitle = $("#b2b-success-title");
  const successKicker = $("#b2b-success-kicker");
  const successText = $("#b2b-success-text");
  const mailtoLink = $("#b2b-mailto");
  const copyButton = $("#b2b-copy");
  const resetButton = $("#b2b-reset");
  const copyStatus = $("#b2b-copy-status");
  const errorBox = $("#b2b-error");
  const endpoint = (CONFIG.b2bEndpoint || CONFIG.formEndpoint || "").trim();

  let preparedSubject = "";
  let preparedBody = "";

  function buildBody(data) {
    return [
      "POVPRAŠEVANJE ZA BRINO",
      "",
      `Podjetje: ${data.get("company") || ""}`,
      `Ime in priimek: ${data.get("name") || ""}`,
      `Vloga: ${data.get("role") || ""}`,
      `E-pošta: ${data.get("email") || ""}`,
      `Število zaposlenih: ${data.get("size") || ""}`,
      `Zanima: ${data.get("interest") || ""}`,
      "",
      "KAJ SE TRENUTNO ZATIKA:",
      data.get("message") || "",
      "",
      "— poslano Brini"
    ].join("\n");
  }

  function showSuccess() {
    if (!form || !success) return;
    form.classList.add("is-sent");
    success.hidden = false;
    success.focus({ preventScroll: true });
    success.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function prepareMailto(data) {
    if (successKicker) {
      successKicker.innerHTML = '<span aria-hidden="true">✳</span> Povpraševanje pripravljeno';
    }
    const company = data.get("company") || "podjetje";
    preparedSubject = `Povpraševanje za Brino — ${company}`;
    preparedBody = buildBody(data);
    const href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(preparedSubject)}&body=${encodeURIComponent(preparedBody)}`;

    if (mailtoLink) mailtoLink.href = href;
    if (successTitle) successTitle.innerHTML = "Hvala. <em>Zdaj ga le pošljite.</em>";
    if (successText) {
      successText.textContent = `Odprite svojo e-poštno aplikacijo in pritisnite »Pošlji«. Če se ne odpre, kopirajte besedilo in ga pošljite na ${CONFIG.email}.`;
    }
    if (mailtoLink) mailtoLink.hidden = false;
    if (copyButton) copyButton.hidden = false;
    if (resetButton) resetButton.hidden = false;
    if (copyStatus) copyStatus.textContent = "";
    showSuccess();
  }

  function prepareSent() {
    if (successKicker) {
      successKicker.innerHTML = '<span aria-hidden="true">✳</span> Povpraševanje poslano';
    }
    if (successTitle) successTitle.innerHTML = "Hvala. <em>Povpraševanje je pri meni.</em>";
    if (successText) {
      successText.textContent = "Prejela sem ga. Oglasim se v 48 urah. Hvala za zaupanje.";
    }
    if (mailtoLink) mailtoLink.hidden = true;
    if (copyButton) copyButton.hidden = true;
    if (resetButton) resetButton.hidden = false;
    if (copyStatus) copyStatus.textContent = "";
    showSuccess();
  }

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (errorBox) errorBox.hidden = true;

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const data = new FormData(form);

    if (String(data.get("website") || "").trim()) {
      prepareSent();
      return;
    }

    if (endpoint) {
      const submit = form.querySelector('button[type="submit"]');
      const original = submit?.innerHTML;
      if (submit) {
        submit.disabled = true;
        submit.textContent = "Pošiljam …";
      }

      try {
        const response = await fetch(endpoint, {
          method: "POST",
          body: data,
          headers: { Accept: "application/json" }
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        prepareSent();
      } catch (error) {
        if (submit) {
          submit.disabled = false;
          submit.innerHTML = original;
        }
        prepareMailto(data);
        if (successTitle) {
          successTitle.innerHTML = "Skoraj. <em>Pošljite prek e-pošte.</em>";
        }
        if (successText) {
          successText.textContent =
            "Spletno pošiljanje ni uspelo. Pripravila sem e-pošto s povpraševanjem — odprite jo in pritisnite »Pošlji«.";
        }
      }
      return;
    }

    prepareMailto(data);
  });

  copyButton?.addEventListener("click", async () => {
    const text = `Za: ${CONFIG.email}\nZadeva: ${preparedSubject}\n\n${preparedBody}`;
    try {
      await navigator.clipboard.writeText(text);
      if (copyStatus) copyStatus.textContent = "Kopirano. Prilepite v e-pošto in pošljite.";
    } catch (error) {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        const copied = document.execCommand("copy");
        if (!copied) throw new Error("copy failed");
        if (copyStatus) copyStatus.textContent = "Kopirano. Prilepite v e-pošto in pošljite.";
      } catch (fallbackError) {
        if (copyStatus) copyStatus.textContent = "Kopiranje ni uspelo. Odprite e-pošto ali besedilo prepišite ročno.";
      }
      area.remove();
    }
  });

  resetButton?.addEventListener("click", () => {
    if (!form || !success) return;
    form.classList.remove("is-sent");
    success.hidden = true;
    const submit = form.querySelector('button[type="submit"]');
    if (submit) {
      submit.disabled = false;
      submit.innerHTML =
        'Pošljite povpraševanje <span class="arr" aria-hidden="true">↗</span>';
    }
    if (copyStatus) copyStatus.textContent = "";
    $("#b2b-company")?.focus({ preventScroll: true });
  });
})();
