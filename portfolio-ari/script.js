(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const VALID_TABS = ["experience", "capabilities", "credentials", "contact"];
  const VALID_EXP = ["pln", "telkom", "diskominfo", "all"];
  const ROLES = ["HR Generalist", "Talent Acquisition", "HRIS & E-Filing", "People Analytics", "Customer Experience"];

  const root = document.documentElement;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  root.classList.add("js-ready");

  // 1. Theme Toggle
  const themeToggle = $("#theme-toggle");
  const themeLabel = $(".theme-label", themeToggle || root);
  const themeMeta = $('meta[name="theme-color"]');

  function applyTheme(theme, persist = false) {
    const isDark = theme === "dark";
    root.dataset.theme = theme;
    themeToggle?.setAttribute("aria-pressed", String(isDark));
    if (themeLabel) themeLabel.textContent = isDark ? "Light" : "Dark";
    themeMeta?.setAttribute("content", isDark ? "#09090b" : "#ffffff");
    if (persist) {
      try { localStorage.setItem("portfolio-theme", theme); } catch {}
    }
  }

  applyTheme(root.dataset.theme || "light");
  themeToggle?.addEventListener("click", () => applyTheme(root.dataset.theme === "dark" ? "light" : "dark", true));

  // 2. Scroll Progress Bar
  const progressEl = $("#scroll-progress");
  let scrollQueued = false;

  function updateProgress() {
    scrollQueued = false;
    if (!progressEl) return;
    const max = root.scrollHeight - innerHeight;
    const ratio = max > 4 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    progressEl.style.setProperty("--scroll-progress", ratio.toFixed(4));
  }

  addEventListener("scroll", () => {
    if (!scrollQueued) {
      scrollQueued = true;
      requestAnimationFrame(updateProgress);
    }
  }, { passive: true });
  addEventListener("resize", updateProgress, { passive: true });
  updateProgress();

  // 3. Fine-Pointer Effects (Spotlight, 3D Tilt, Magnetic)
  if (finePointer && !reducedMotion) {
    const hero = $(".hero");
    hero?.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      hero.classList.add("has-pointer");
      hero.style.setProperty("--spot-x", `${(e.clientX - r.left).toFixed(1)}px`);
      hero.style.setProperty("--spot-y", `${(e.clientY - r.top).toFixed(1)}px`);
    });
    hero?.addEventListener("pointerleave", () => hero.classList.remove("has-pointer"));

    const tilt = $("[data-tilt]");
    tilt?.addEventListener("pointermove", (e) => {
      const r = tilt.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      tilt.classList.add("is-tilting");
      tilt.style.setProperty("--tilt-x", `${((0.5 - py) * 10).toFixed(2)}deg`);
      tilt.style.setProperty("--tilt-y", `${((px - 0.5) * 10).toFixed(2)}deg`);
      tilt.style.setProperty("--sheen-x", `${(px * 100).toFixed(1)}%`);
      tilt.style.setProperty("--sheen-y", `${(py * 100).toFixed(1)}%`);
    });
    tilt?.addEventListener("pointerleave", () => {
      tilt.classList.remove("is-tilting");
      tilt.style.setProperty("--tilt-x", "0deg");
      tilt.style.setProperty("--tilt-y", "0deg");
    });

    $$("[data-magnetic]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mag-x", `${((e.clientX - (r.left + r.width / 2)) * 0.18).toFixed(2)}px`);
        el.style.setProperty("--mag-y", `${((e.clientY - (r.top + r.height / 2)) * 0.22).toFixed(2)}px`);
      });
      el.addEventListener("pointerleave", () => {
        el.style.setProperty("--mag-x", "0px");
        el.style.setProperty("--mag-y", "0px");
      });
    });

    $$(".spotlight-card").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(1)}px`);
        card.style.setProperty("--my", `${(e.clientY - r.top).toFixed(1)}px`);
      });
    });
  }

  // 4. Hero Role Rotator
  const rotator = $("#role-rotator");
  const roleItem = $(".role-rotator-item", rotator || root);
  let roleIdx = 0;
  let rolePaused = false;
  let roleBusy = false;

  function cycleRole() {
    if (!roleItem || roleBusy) return;
    roleIdx = (roleIdx + 1) % ROLES.length;
    if (reducedMotion) {
      roleItem.textContent = ROLES[roleIdx];
      return;
    }
    roleBusy = true;
    roleItem.classList.add("is-exiting");
    setTimeout(() => {
      roleItem.textContent = ROLES[roleIdx];
      roleItem.classList.replace("is-exiting", "is-entering");
      requestAnimationFrame(() => requestAnimationFrame(() => {
        roleItem.classList.remove("is-entering");
        setTimeout(() => { roleBusy = false; }, 240);
      }));
    }, 210);
  }

  if (rotator) {
    rotator.title = "Click to cycle specialization";
    rotator.addEventListener("click", cycleRole);
    rotator.addEventListener("pointerenter", () => { rolePaused = true; });
    rotator.addEventListener("pointerleave", () => { rolePaused = false; });
    if (!reducedMotion) {
      setInterval(() => { if (!rolePaused && !document.hidden) cycleRole(); }, 3200);
    }
  }

  // 5. Counters & Scroll Reveal
  function animateCounter(el) {
    if (el.dataset.counted) return;
    el.dataset.counted = "1";
    const raw = el.dataset.countTarget || "";
    const target = Number(raw);
    if (!Number.isFinite(target) || reducedMotion) return;

    const decimals = (raw.split(".")[1] || "").length;
    const prefix = el.dataset.countPrefix || "";
    const suffix = el.dataset.countSuffix || "";
    const start = performance.now();

    function step(now) {
      const p = Math.min((now - start) / 720, 1);
      const val = (1 - Math.pow(1 - p, 3)) * target;
      el.textContent = `${prefix}${decimals ? val.toFixed(decimals) : Math.round(val)}${suffix}`;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function revealEl(el) {
    el.classList.add("is-revealed");
    $$("[data-count-target]", el).forEach(animateCounter);
  }

  const revealItems = $$(".reveal-item");
  if (reducedMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach((el) => el.classList.add("is-revealed"));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        revealEl(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.14 });
    revealItems.forEach((el) => io.observe(el));
  }

  // 6. Tabs, Header Dropdown & Nested Experience Filter
  const subTabs = $$(".sub-tab[data-tab]");
  const tabPanels = $$(".tab-panel");
  const workspaceBar = $("#workspace");
  const dropdownWrap = $("#header-dropdown");
  const dropdownTrigger = $("#dropdown-trigger");
  const dropdownMenu = $("#header-dropdown-menu");
  const dropdownItems = $$("[data-tab-jump]");
  const expControls = $("#exp-view-controls");
  const expTabs = $$(".exp-filter-btn[data-exp-tab]");
  const expPanels = $$(".exp-panel");

  expPanels.forEach((panel) => {
    $$(".artifact-card", panel).forEach((card, i) => card.style.setProperty("--item-idx", String(i)));
  });

  function setDropdown(open) {
    if (!dropdownTrigger || !dropdownMenu) return;
    dropdownMenu.hidden = !open;
    dropdownTrigger.setAttribute("aria-expanded", String(open));
  }

  dropdownTrigger?.addEventListener("click", (e) => {
    e.stopPropagation();
    setDropdown(dropdownTrigger.getAttribute("aria-expanded") !== "true");
  });
  document.addEventListener("click", (e) => {
    if (dropdownMenu && !dropdownMenu.hidden && !dropdownWrap?.contains(e.target)) setDropdown(false);
  });

  function updateExpGlider() {
    if (!expControls || !expTabs.length || !expControls.offsetParent) return;
    const active = expTabs.find((b) => b.classList.contains("is-active"));
    const singleRow = expTabs.every((b) => Math.abs(b.offsetTop - expTabs[0].offsetTop) <= 4);
    expControls.classList.toggle("has-glider", Boolean(active && singleRow));
    if (active && singleRow) {
      expControls.style.setProperty("--glider-x", `${active.offsetLeft}px`);
      expControls.style.setProperty("--glider-w", `${active.offsetWidth}px`);
    }
  }

  function setActiveTab(name, { updateHash = false, scrollToBar = false } = {}) {
    if (!VALID_TABS.includes(name)) return;
    subTabs.forEach((btn) => {
      const active = btn.dataset.tab === name;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
      btn.tabIndex = active ? 0 : -1;
    });
    dropdownItems.forEach((item) => item.classList.toggle("is-active", item.dataset.tabJump === name));
    tabPanels.forEach((panel) => {
      const active = panel.id === name;
      panel.hidden = !active;
      if (active) $$(".reveal-item", panel).forEach(revealEl);
    });
    if (name === "experience") requestAnimationFrame(updateExpGlider);
    if (updateHash) history.replaceState?.(null, "", `#${name}`);
    if (scrollToBar && workspaceBar) {
      const headerH = $(".site-header")?.offsetHeight || 68;
      scrollTo({ top: Math.max(0, workspaceBar.getBoundingClientRect().top + scrollY - headerH), behavior: reducedMotion ? "auto" : "smooth" });
    }
    requestAnimationFrame(updateProgress);
  }

  function setActiveCompany(key) {
    const target = VALID_EXP.includes(key) ? key : "pln";
    expTabs.forEach((btn) => {
      const active = btn.dataset.expTab === target;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
      btn.tabIndex = active ? 0 : -1;
    });
    expPanels.forEach((panel) => { panel.hidden = target !== "all" && panel.id !== `exp-${target}`; });
    requestAnimationFrame(() => { updateExpGlider(); updateProgress(); });
  }

  function bindArrowKeys(buttons, onSelect) {
    buttons.forEach((btn, i) => {
      btn.addEventListener("keydown", (e) => {
        const moves = { ArrowRight: (i + 1) % buttons.length, ArrowLeft: (i - 1 + buttons.length) % buttons.length, Home: 0, End: buttons.length - 1 };
        if (!(e.key in moves)) return;
        e.preventDefault();
        const next = buttons[moves[e.key]];
        next.focus();
        onSelect(next);
      });
    });
  }

  subTabs.forEach((btn) => btn.addEventListener("click", () => {
    setActiveTab(btn.dataset.tab, { updateHash: true, scrollToBar: true });
    btn.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", inline: "center", block: "nearest" });
  }));
  bindArrowKeys(subTabs, (btn) => setActiveTab(btn.dataset.tab, { updateHash: true }));

  dropdownItems.forEach((item) => item.addEventListener("click", () => {
    setDropdown(false);
    setActiveTab(item.dataset.tabJump, { updateHash: true, scrollToBar: true });
  }));

  expTabs.forEach((btn) => btn.addEventListener("click", () => setActiveCompany(btn.dataset.expTab)));
  bindArrowKeys(expTabs, (btn) => setActiveCompany(btn.dataset.expTab));

  addEventListener("resize", () => requestAnimationFrame(updateExpGlider), { passive: true });
  document.fonts?.ready?.then(() => requestAnimationFrame(updateExpGlider));

  function syncFromHash() {
    const raw = location.hash.slice(1).toLowerCase();
    const hash = raw === "certifications" ? "credentials" : raw;
    if (VALID_TABS.includes(hash)) {
      setActiveTab(hash);
    } else {
      setActiveTab("experience");
      setActiveCompany(VALID_EXP.includes(hash) ? hash : "pln");
    }
  }
  syncFromHash();
  addEventListener("hashchange", syncFromHash);

  // 7. KPI Proof Jump
  let highlightTimer = null;
  function jumpToProof(company) {
    setActiveTab("experience");
    setActiveCompany(company);
    const panel = $(`#exp-${company}`);
    if (!panel) return;
    expPanels.forEach((p) => p.classList.remove("is-highlighted"));
    panel.classList.add("is-highlighted");
    clearTimeout(highlightTimer);
    highlightTimer = setTimeout(() => panel.classList.remove("is-highlighted"), 1500);

    const headerH = $(".site-header")?.offsetHeight || 68;
    const barH = workspaceBar && getComputedStyle(workspaceBar).position === "sticky" ? workspaceBar.offsetHeight : 0;
    scrollTo({ top: Math.max(0, panel.getBoundingClientRect().top + scrollY - headerH - barH - 20), behavior: reducedMotion ? "auto" : "smooth" });
  }

  $$("[data-kpi-jump]").forEach((card) => {
    const role = card.dataset.kpiJump;
    card.addEventListener("click", () => jumpToProof(role));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); jumpToProof(role); }
    });
  });

  // 8. Capabilities: Skill-to-Tool Mapper & Category Filter
  const skills = $$("#hard-skills-list li[data-skill-tools]");
  const tools = $$("#tool-pills-list li[data-tool-id]");
  const filterChips = $$(".tool-filter-chip[data-tool-filter]");
  const countTag = $("#tools-count-tag");
  let activeCat = "all";
  let pinnedSkill = null;

  function setCountLabel(mapped = null) {
    if (!countTag) return;
    const n = mapped ?? tools.filter((t) => !t.classList.contains("is-tool-hidden")).length;
    countTag.textContent = `${String(n).padStart(2, "0")} ${mapped !== null ? "MAPPED" : "ACTIVE"}`;
  }

  function highlightSkill(skillEl) {
    skills.forEach((el) => el.classList.toggle("is-skill-active", el === skillEl));
    const mapped = new Set((skillEl.dataset.skillTools || "").split(",").map((s) => s.trim()).filter(Boolean));
    tools.forEach((pill) => {
      pill.classList.remove("is-tool-hidden");
      const match = mapped.has(pill.dataset.toolId);
      pill.classList.toggle("is-tool-matched", match);
      pill.classList.toggle("is-tool-dimmed", !match);
    });
    setCountLabel(mapped.size);
  }

  function filterTools(cat) {
    activeCat = cat;
    pinnedSkill = null;
    skills.forEach((el) => el.classList.remove("is-skill-active"));
    filterChips.forEach((chip) => chip.classList.toggle("is-active", chip.dataset.toolFilter === cat));
    tools.forEach((pill) => {
      pill.classList.remove("is-tool-matched", "is-tool-dimmed");
      pill.classList.toggle("is-tool-hidden", cat !== "all" && pill.dataset.toolCat !== cat);
    });
    setCountLabel();
  }

  skills.forEach((item) => {
    item.tabIndex = 0;
    item.addEventListener("pointerenter", () => { if (!pinnedSkill && finePointer) highlightSkill(item); });
    item.addEventListener("pointerleave", () => { if (!pinnedSkill && finePointer) filterTools(activeCat); });
    item.addEventListener("focus", () => { if (!pinnedSkill) highlightSkill(item); });
    item.addEventListener("blur", () => { if (!pinnedSkill) filterTools(activeCat); });
    item.addEventListener("click", () => {
      if (pinnedSkill === item) filterTools(activeCat);
      else { pinnedSkill = item; highlightSkill(item); }
    });
    item.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); item.click(); }
    });
  });

  filterChips.forEach((chip) => chip.addEventListener("click", () => filterTools(chip.dataset.toolFilter)));

  // 9. Copy to Clipboard & Toast
  const toastEl = $("#toast");
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2400);
  }

  $$("[data-copy]").forEach((btn) => {
    let resetTimer = null;
    const labelEl = $(".copy-btn-label", btn);
    const initialText = labelEl?.textContent;

    btn.addEventListener("click", async () => {
      const text = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const ta = Object.assign(document.createElement("textarea"), { value: text });
        ta.style.cssText = "position:fixed;opacity:0";
        document.body.append(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      showToast(`${btn.dataset.label || "Text"} copied: ${text}`);
      btn.classList.add("is-copied");
      if (labelEl) labelEl.textContent = "Copied!";
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        btn.classList.remove("is-copied");
        if (labelEl && initialText) labelEl.textContent = initialText;
      }, 1800);
    });
  });

  // 10. Lightbox Modal & Zoom
  const triggers = $$("[data-lightbox-src]");
  const lightbox = $("#lightbox");
  const lbStage = $(".lightbox-stage", lightbox || root);
  const lbImg = $("#lightbox-img");
  const lbTitle = $("#lightbox-title");
  const lbDesc = $("#lightbox-desc");
  const lbCounter = $("#lightbox-counter");
  const lbZoom = $("#lb-zoom");
  let visible = [];
  let activeIdx = -1;
  let lastFocus = null;

  function setZoom(zoomed) {
    lbStage?.classList.toggle("is-zoomed", zoomed);
    lbZoom?.setAttribute("aria-pressed", String(zoomed));
  }
  const toggleZoom = () => setZoom(!lbStage?.classList.contains("is-zoomed"));

  function showSlide(index) {
    if (!lightbox || !visible.length) return;
    setZoom(false);
    activeIdx = (index + visible.length) % visible.length;
    const item = visible[activeIdx];
    lbImg.src = item.dataset.lightboxSrc;
    lbImg.alt = item.dataset.lightboxTitle || "Preview";
    lbTitle.textContent = item.dataset.lightboxTitle || "";
    lbDesc.textContent = item.dataset.lightboxDesc || "";
    if (lbCounter) lbCounter.textContent = `${activeIdx + 1} / ${visible.length}`;
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    setZoom(false);
    lightbox.hidden = true;
    document.body.style.overflow = "";
    lbImg.src = "";
    lastFocus?.focus();
  }

  triggers.forEach((el) => el.addEventListener("click", () => {
    lastFocus = el;
    visible = triggers.filter((t) => t.offsetParent !== null);
    const idx = visible.indexOf(el);
    if (idx === -1) visible = [el];
    showSlide(Math.max(0, idx));
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    $("#lb-next")?.focus();
  }));

  $$("[data-lightbox-close]").forEach((el) => el.addEventListener("click", closeLightbox));
  $("#lb-prev")?.addEventListener("click", () => showSlide(activeIdx - 1));
  $("#lb-next")?.addEventListener("click", () => showSlide(activeIdx + 1));
  lbZoom?.addEventListener("click", toggleZoom);
  lbImg?.addEventListener("click", toggleZoom);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (dropdownMenu && !dropdownMenu.hidden) {
        setDropdown(false);
        dropdownTrigger?.focus();
      }
      closeLightbox();
    }
    if (!lightbox || lightbox.hidden) return;
    if (e.key === "ArrowLeft") showSlide(activeIdx - 1);
    if (e.key === "ArrowRight") showSlide(activeIdx + 1);
    if (e.key.toLowerCase() === "z") toggleZoom();
  });
})();
