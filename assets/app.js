window.__levelupReady = true;

(() => {
  "use strict";

  /* ------------------------------------------------------------------
     NASTAVITVE
     E-pošta, Formspree in Stripe so v assets/config.js.
     ------------------------------------------------------------------ */
  const CONFIG = window.LEVELUP_CONFIG || {
    email: "kontakt@levelup.si",
    formEndpoint: "",
    newsletterEndpoint: ""
  };

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const endpoint = CONFIG.formEndpoint.trim();

  /* ---------- Header + mobile bar ---------- */

  const head = $(".site-head");
  const mobileBar = $("#mobile-bar");
  const footer = $(".footer");
  let footerVisible = false;
  let formVisible = false;

  function updateOnScroll() {
    head?.classList.toggle("scrolled", window.scrollY > 12);
    if (mobileBar) {
      mobileBar.classList.toggle("show", window.scrollY > 680 && !footerVisible && !formVisible);
    }
  }

  window.addEventListener("scroll", updateOnScroll, { passive: true });
  updateOnScroll();

  if (footer && "IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        footerVisible = entries[0].isIntersecting;
        updateOnScroll();
      },
      { threshold: 0.05 }
    ).observe(footer);
  }

  const storySection = $("#zgodba");
  if (storySection && "IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        formVisible = entries[0].isIntersecting;
        updateOnScroll();
      },
      { threshold: 0.01 }
    ).observe(storySection);
  }

  /* ---------- Mobile menu ---------- */

  const menuToggle = $(".menu-toggle");
  const mobileMenu = $("#mobile-menu");
  const menuLabel = $(".menu-label");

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

  /* ---------- Reveal on scroll ---------- */

  const revealItems = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -7% 0px" }
    );
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("in"));
  }

  /* ---------- Animated score bars ---------- */

  const barTargets = $$(".bars-target");
  if ("IntersectionObserver" in window) {
    const barObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("bars-in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.2 }
    );
    barTargets.forEach((target) => barObserver.observe(target));
  } else {
    barTargets.forEach((target) => target.classList.add("bars-in"));
  }

  /* ---------- Story form ---------- */

  const storyForm = $("#story-form");
  const storySuccess = $("#story-success");
  const successTitle = $("#story-success-title");
  const successText = $("#story-success-text");
  const mailtoLink = $("#story-mailto");
  const copyButton = $("#story-copy");
  const resetButton = $("#story-reset");
  const copyStatus = $("#story-copy-status");
  const errorBox = $("#story-error");
  const storyText = $("#story-text");
  const storyCount = $("#story-count span");
  const focusSelect = $("#story-focus");

  let preparedSubject = "";
  let preparedBody = "";

  function updateCounter() {
    if (!storyText || !storyCount) return;
    const length = storyText.value.trim().length;
    storyCount.textContent = String(length);
    const counter = storyCount.closest(".counter");
    if (counter) counter.style.color = length >= 140 ? "var(--ink-2)" : "";
    if (length >= 140) {
      storyText.setCustomValidity("");
      if (errorBox) errorBox.hidden = true;
    }
  }

  storyText?.addEventListener("input", updateCounter);
  updateCounter();

  /* Package buttons preselect the matching option in the form. */
  $$("[data-plan]").forEach((link) => {
    link.addEventListener("click", () => {
      const requested = link.dataset.plan || "";
      if (!focusSelect) return;
      const option = Array.from(focusSelect.options).find((item) =>
        item.value.toLowerCase().startsWith(requested.toLowerCase())
      );
      if (option) focusSelect.value = option.value;
    });
  });

  function buildBody(data) {
    return [
      `Ime: ${data.get("name") || ""}`,
      `E-pošta: ${data.get("email") || ""}`,
      `Zanima: ${data.get("focus") || ""}`,
      `Anonimna objava: ${data.get("publish") ? "da" : "ne"}`,
      "Starost 18+: potrjeno",
      "",
      "ZGODBA:",
      data.get("story") || "",
      "",
      "— poslano prek levelup.si"
    ].join("\n");
  }

  function showSuccess() {
    if (!storyForm || !storySuccess) return;
    storyForm.hidden = true;
    storySuccess.hidden = false;
    if (!reduceMotion) {
      storySuccess.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    storySuccess.focus({ preventScroll: true });
  }

  function showFormAgain() {
    if (!storyForm || !storySuccess) return;
    storySuccess.hidden = true;
    storyForm.hidden = false;
    if (copyStatus) copyStatus.textContent = "";
    if (errorBox) errorBox.hidden = true;
    if (storyText) storyText.setCustomValidity("");
    storyText?.focus({ preventScroll: true });
  }

  function prepareMailto(data) {
    preparedSubject = `Nova zgodba — ${data.get("focus") || "brez paketa"} — ${data.get("name") || "neznan"}`;
    preparedBody = buildBody(data);

    const href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(
      preparedSubject
    )}&body=${encodeURIComponent(preparedBody)}`;

    if (mailtoLink) mailtoLink.href = href;
    if (successTitle) successTitle.innerHTML = "Hvala. <em>Zdaj jo le pošlji.</em>";
    if (successText) {
      successText.textContent =
        preparedBody.length > 1600
          ? "Tvoja zgodba je dolga, zato je nekateri e-poštni odjemalci morda ne bodo prikazali v celoti. Odpri e-pošto ali kopiraj besedilo in ga prilepi v sporočilo na kontakt@levelup.si."
          : "Odpri svojo e-poštno aplikacijo in pritisni »Pošlji«. Če se ne odpre, kopiraj besedilo in ga pošlji na kontakt@levelup.si.";
    }
    if (mailtoLink) mailtoLink.hidden = false;
    if (copyButton) copyButton.hidden = false;
    if (resetButton) resetButton.hidden = false;
    if (copyStatus) copyStatus.textContent = "";
    showSuccess();
  }

  function prepareSentByForm() {
    if (successTitle) successTitle.innerHTML = "Hvala. <em>Zgodba je poslana.</em>";
    if (successText) {
      successText.textContent =
        "Prejeli smo jo. Odgovorimo v 48 urah na e-poštni naslov, ki si ga navedel/a. Hvala za zaupanje.";
    }
    if (mailtoLink) mailtoLink.hidden = true;
    if (copyButton) copyButton.hidden = true;
    if (resetButton) resetButton.hidden = true;
    if (copyStatus) copyStatus.textContent = "";
    showSuccess();
  }

  storyForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (errorBox) errorBox.hidden = true;

    // Native minlength counts whitespace; require real characters before submitting.
    const trimmedStory = storyText ? storyText.value.trim() : "";
    if (storyText && trimmedStory.length < 140) {
      storyText.setCustomValidity(
        "Zgodba mora imeti vsaj 140 znakov brez presledkov na začetku in koncu."
      );
      storyText.reportValidity();
      storyText.focus({ preventScroll: false });
      if (errorBox) {
        errorBox.textContent =
          "Dodaj vsaj 140 smiselnih znakov. Sami presledki ne štejejo.";
        errorBox.hidden = false;
      }
      return;
    }
    if (storyText) storyText.setCustomValidity("");

    if (!storyForm.checkValidity()) {
      storyForm.reportValidity();
      return;
    }

    const data = new FormData(storyForm);

    // Honeypot: bots fill hidden fields. Pretend success without sending.
    if (String(data.get("company") || "").trim()) {
      prepareSentByForm();
      return;
    }

    if (endpoint) {
      const submitButton = storyForm.querySelector('button[type="submit"]');
      const originalMarkup = submitButton?.innerHTML;
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Pošiljam …";
      }

      try {
        const response = await fetch(endpoint, {
          method: "POST",
          body: data,
          headers: { Accept: "application/json" }
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        prepareSentByForm();
      } catch (error) {
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.innerHTML = originalMarkup;
        }
        // Keep the lead: fall back to a pre-filled email instead of losing it.
        prepareMailto(data);
        if (successTitle) {
          successTitle.innerHTML = "Skoraj. <em>Pošlji prek e-pošte.</em>";
        }
        if (successText) {
          successText.textContent =
            "Spletno pošiljanje trenutno ni uspelo. Pripravili smo e-pošto z vso tvojo zgodbo — odpri jo in pritisni »Pošlji«, da ne izgubiš besedila.";
        }
      }
      return;
    }

    prepareMailto(data);
  });

  copyButton?.addEventListener("click", async () => {
    const text = `Za: ${CONFIG.email}\nZadeva: ${preparedSubject}\n\n${preparedBody}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error("Clipboard API unavailable");
      }
      if (copyStatus) copyStatus.textContent = "Kopirano. Prilepi v e-pošto in pošlji.";
    } catch (error) {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
        if (copyStatus) copyStatus.textContent = "Kopirano. Prilepi v e-pošto in pošlji.";
      } catch (fallbackError) {
        if (copyStatus) {
          copyStatus.textContent = "Kopiranje ni uspelo. Besedilo je v e-pošti, ki se odpre z gumbom zgoraj.";
        }
      }
      area.remove();
    }
  });

  resetButton?.addEventListener("click", showFormAgain);

  /* ---------- Newsletter ---------- */

  const newsletterForm = $("#newsletter-form");
  const newsletterStatus = $("#newsletter-status");

  newsletterForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!newsletterForm.checkValidity()) {
      newsletterForm.reportValidity();
      return;
    }

    const email = String(new FormData(newsletterForm).get("email") || "").trim();
    const newsletterEndpoint = (CONFIG.newsletterEndpoint || CONFIG.formEndpoint).trim();

    if (newsletterEndpoint) {
      if (newsletterStatus) newsletterStatus.textContent = "Prijavljam …";
      try {
        const response = await fetch(newsletterEndpoint, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email,
            _subject: "Prijava na Pismo LEVELUP"
          })
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        newsletterForm.reset();
        if (newsletterStatus) newsletterStatus.textContent = "Prijava poslana. Hvala.";
      } catch (error) {
        if (newsletterStatus) {
          newsletterStatus.textContent = `Prijava ni uspela. Piši na ${CONFIG.email}.`;
        }
      }
      return;
    }

    const href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(
      "Prijava na Pismo LEVELUP"
    )}&body=${encodeURIComponent(`Prijavi me na Pismo LEVELUP.\n\nE-pošta: ${email}`)}`;

    if (newsletterStatus) newsletterStatus.textContent = "Odpiramo e-pošto …";
    window.location.href = href;
    window.setTimeout(() => {
      if (newsletterStatus) {
        newsletterStatus.textContent = `Če se e-pošta ni odprla, piši na ${CONFIG.email}.`;
      }
    }, 1400);
  });

  /* ---------- FAQ: one answer open at a time ---------- */

  const faqItems = $$(".faq-list details");
  faqItems.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (!item.open) return;
      faqItems.forEach((other) => {
        if (other !== item) other.open = false;
      });
    });
  });
})();
