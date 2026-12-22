(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  $("#year").textContent = new Date().getFullYear();
  const SECTION_IDS = ["about", "experience", "capabilities", "credentials", "contact"];
  const VALID_EXP = ["all", "freelance", "pln", "telkom", "diskominfo", "hima"];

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
    if (themeLabel) themeLabel.textContent = isDark ? "Switch to light mode" : "Switch to dark mode";
    themeMeta?.setAttribute("content", isDark ? "#0B1120" : "#FFFFFF");
    if (persist) {
      try { localStorage.setItem("portfolio-theme", theme); } catch {}
    }
  }

  applyTheme(root.dataset.theme || "light");
  themeToggle?.addEventListener("click", () => applyTheme(root.dataset.theme === "dark" ? "light" : "dark", true));

  // 2. Mobile Navigation Drawer
  const mobileMenuBtn = $("#mobile-menu-btn");
  const mobileDrawer = $("#mobile-nav-drawer");

  function setMobileMenu(open) {
    if (!mobileMenuBtn || !mobileDrawer) return;
    mobileDrawer.hidden = !open;
    mobileMenuBtn.setAttribute("aria-expanded", String(open));
  }

  mobileMenuBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    setMobileMenu(mobileMenuBtn.getAttribute("aria-expanded") !== "true");
  });

  $$("a", mobileDrawer || root).forEach((link) => {
    if (mobileDrawer?.contains(link)) link.addEventListener("click", () => setMobileMenu(false));
  });

  document.addEventListener("click", (e) => {
    if (mobileDrawer && !mobileDrawer.hidden && !mobileDrawer.contains(e.target) && !mobileMenuBtn?.contains(e.target)) {
      setMobileMenu(false);
    }
  });

  // 3. Active navigation and folder stack
  const navLinks = $$("[data-nav-link]");
  const sections = SECTION_IDS.map((id) => $(`#${id}`)).filter(Boolean);
  let scrollQueued = false;

  function setActiveNav(id) {
    navLinks.forEach((link) => link.classList.toggle("is-active", link.dataset.navLink === id));
  }

  const folderLayers = $$(".folder-layer");
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");

  // Pin only after the last line is visible, even on a short screen.
  const sizes = new ResizeObserver(entries => {
    for (const entry of entries) {
      entry.target.style.setProperty("--folder-height", entry.borderBoxSize[0].blockSize + "px");
    }
    measureStack();
    requestAnimationFrame(updateOnScroll);
  });
  const footer = $(".site-footer");
  new ResizeObserver(() => {
    $("#contact").style.setProperty("--footer-height", footer.offsetHeight + "px");
  }).observe(footer);

  const starts = folderLayers.map((layer, index) => {
    const start = document.createElement("div");
    start.setAttribute("aria-hidden", "true");
    start.style.scrollMarginTop = (index * 22 - 8) + "px";
    start.className = "folder-start";
    layer.before(start);
    layer.style.setProperty("--level", index);
    sizes.observe(layer);
    return start;
  });

  // Clip the content at its sticky heading. The tabs stay visible above it.
  const pins = folderLayers.map(layer => parseFloat(getComputedStyle($(".folder-trigger", layer)).top));
  const nativeClip = CSS.supports("animation-timeline: scroll(root)") &&
    CSS.supports("animation-range: 0px 100px");
  function measureStack() {
    if (!nativeClip) return;
    const ranges = starts.map((start, i) => {
      const from = start.getBoundingClientRect().top + scrollY - pins[i];
      const travel = folderLayers[i].getBoundingClientRect().height + pins[i] + 28 - innerHeight;
      return { from, travel };
    });
    ranges.forEach(({ from, travel }, i) => {
      const layer = folderLayers[i];
      layer.classList.toggle("scroll-clip", travel > 0 && layer.id !== "contact");
      layer.style.setProperty("--clip-start", from + "px");
      layer.style.setProperty("--clip-end", (from + travel) + "px");
      layer.style.setProperty("--clip-distance", Math.max(0, travel - 1) + "px");
    });
  }
  addEventListener("resize", measureStack);
  document.fonts.ready.then(measureStack);

  function updateFolders() {

    const bounds = folderLayers.map(layer => layer.getBoundingClientRect());
    const bands = folderLayers.map(layer => $(".folder-band", layer).getBoundingClientRect());

    folderLayers.forEach((layer, i) => {
      if (!nativeClip) {
        const cut = Math.max(0, pins[i] - bounds[i].top - 1) + "px";
        layer.style.setProperty("--cut", cut);
      }
      if (!bounds[i + 1]) return;
      // A short or collapsed folder can be covered before its body fades.
      const covered = bands[i + 1].top < bands[i].bottom - 2;
      layer.classList.toggle("is-covered", covered);
      const overlap = bounds[i].bottom - bounds[i + 1].top;
      const t = Math.min(1, Math.max(0, overlap / (innerHeight * 0.55)));
      const depth = (t * t * (3 - 2 * t)).toFixed(3);
      if (layer.style.getPropertyValue("--depth") !== depth) {
        layer.style.setProperty("--depth", depth);
      }
    });
  }
  function updateOnScroll() {
    scrollQueued = false;

    const offset = ($(".site-header")?.offsetHeight || 86) + 120;
    let activeId = "about";
    for (const sec of sections) {
      if (sec.getBoundingClientRect().top <= offset) activeId = sec.id;
    }
    if (innerHeight + scrollY >= root.scrollHeight - 24 && sections.length) {
      activeId = sections[sections.length - 1].id;
    }
    setActiveNav(activeId);
    updateFolders();
  }

  addEventListener("scroll", () => {
    if (!scrollQueued) {
      scrollQueued = true;
      requestAnimationFrame(updateOnScroll);
    }
  }, { passive: true });
  addEventListener("resize", updateOnScroll, { passive: true });
  updateOnScroll();

  // 4. Counters & Scroll Reveal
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
    revealItems.forEach(revealEl);
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        revealEl(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.1 });
    revealItems.forEach((el) => io.observe(el));
  }

  // 6. Experience Company Filter (Open Vertical Scroll, defaults to All)
  const expControls = $("#exp-view-controls");
  const expTabs = $$(".exp-filter-btn[data-exp-tab]");
  const expPanels = $$(".exp-panel");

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

  function setActiveCompany(key) {
    const target = VALID_EXP.includes(key) ? key : "all";
    expTabs.forEach((btn) => {
      const active = btn.dataset.expTab === target;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    expPanels.forEach((panel) => {
      const show = target === "all" || panel.id === `exp-${target}`;
      panel.hidden = !show;
      if (show) revealEl(panel);
    });
    requestAnimationFrame(() => { updateExpGlider(); updateOnScroll(); });
  }

  expTabs.forEach((btn, i) => {
    btn.addEventListener("click", () => setActiveCompany(btn.dataset.expTab));
    btn.addEventListener("keydown", (e) => {
      const moves = {
        ArrowRight: (i + 1) % expTabs.length,
        ArrowLeft: (i - 1 + expTabs.length) % expTabs.length,
        Home: 0,
        End: expTabs.length - 1
      };
      if (!(e.key in moves)) return;
      e.preventDefault();
      const next = expTabs[moves[e.key]];
      next.focus();
      setActiveCompany(next.dataset.expTab);
    });
  });

  addEventListener("resize", () => requestAnimationFrame(updateExpGlider), { passive: true });
  document.fonts?.ready?.then(() => requestAnimationFrame(updateExpGlider));

  function syncFromHash() {
    const raw = location.hash.slice(1).toLowerCase();
    if (VALID_EXP.includes(raw) && raw !== "all") {
      setFolderOpen($(`#experience`), true);
      setActiveCompany(raw);
    } else {
      setActiveCompany("all");
      if (SECTION_IDS.includes(raw)) {
        setFolderOpen($(`#${raw}`), true);
      }
    }
  }

  // 6b. Stacked Folder-Tabs Controller


  function setFolderOpen(layer, open) {
    if (!layer) return;
    const btn = $(".folder-trigger", layer);
    const body = $(".folder-body", layer);
    if (!body || layer.classList.contains("is-open") === open) return;
    const start = body.getBoundingClientRect().height;
    body.getAnimations().filter(animation => animation.timeline === document.timeline)
      .forEach(animation => animation.cancel());
    body.hidden = false;
    layer.classList.toggle("is-open", open);
    btn?.setAttribute("aria-expanded", String(open));
    if (motion.matches) {
      const end = open ? body.getBoundingClientRect().height : 0;
      const folded = { height: "0px", opacity: 0, transform: "translateY(-24px) scale(.96)" };
      const expanded = { height: (open ? end : start) + "px", opacity: 1, transform: "none" };
      const frames = open ? [{ ...folded, height: start + "px" }, expanded] : [expanded, folded];
      const animation = body.animate(frames.map(frame => ({ ...frame, overflow: "clip", transformOrigin: "top" })), {
        duration: open ? 720 : 520,
        fill: "forwards",
        easing: open ? "cubic-bezier(.48,.06,.24,1)" : "cubic-bezier(.55,.05,.62,1)"
      });
      animation.onfinish = () => {
        body.hidden = !layer.classList.contains("is-open");
        animation.cancel();
        updateOnScroll();
      };
    } else {
      body.hidden = !open;
    }
    if (open) {
      $$(".reveal-item", layer).forEach(revealEl);
      if (layer.id === "experience") requestAnimationFrame(updateExpGlider);
    }
  }

  folderLayers.forEach((layer) => {
    const btn = $(".folder-trigger", layer);
    btn?.addEventListener("click", () => {
      if (layer.getBoundingClientRect().top < btn.getBoundingClientRect().top - 2) {
        starts[folderLayers.indexOf(layer)].scrollIntoView();
        return;
      }
      const next = !layer.classList.contains("is-open");
      setFolderOpen(layer, next);
      updateOnScroll();
    });
  });

  navLinks.forEach((link) => {
    link.addEventListener("click", event => {
      const target = $(`#${link.dataset.navLink}`);
      setFolderOpen(target, true);
      if (target) {
        event.preventDefault();
        history.pushState(null, "", link.hash);
        $(".folder-trigger", target).focus({ preventScroll: true });
        starts[folderLayers.indexOf(target)].scrollIntoView();
      }
    });
  });

  syncFromHash();
  addEventListener("hashchange", syncFromHash);

  // 7. KPI Proof Jump
  let highlightTimer = null;
  function jumpToProof(company) {
    setFolderOpen($("#experience"), true);
    const panel = $(`#exp-${company}`);
    if (!panel) return;
    if (panel.hidden) setActiveCompany(company);
    panel.tabIndex = -1;
    panel.focus({ preventScroll: true });
    expPanels.forEach((p) => p.classList.remove("is-highlighted"));
    panel.classList.add("is-highlighted");
    clearTimeout(highlightTimer);
    highlightTimer = setTimeout(() => panel.classList.remove("is-highlighted"), 1600);

    const headerH = pins[1] + $("#experience .folder-trigger").offsetHeight;
    scrollTo({
      top: Math.max(0, panel.getBoundingClientRect().top + scrollY - headerH - 18),
      behavior: reducedMotion ? "auto" : "smooth"
    });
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
    countTag.textContent = `${n} ${mapped !== null ? "mapped" : "in use"}`;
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
      let copied = false;
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {
        const ta = Object.assign(document.createElement("textarea"), { value: text });
        ta.style.cssText = "position:fixed;opacity:0";
        document.body.append(ta);
        try {
          ta.select();
          copied = document.execCommand("copy");
        } catch {
          copied = false;
        } finally {
          ta.remove();
          btn.focus({ preventScroll: true });
        }
      }
      clearTimeout(resetTimer);
      if (!copied) {
        btn.classList.remove("is-copied");
        if (labelEl) labelEl.textContent = initialText;
        showToast("Couldn't copy. Select the email address and copy it manually.");
        return;
      }
      showToast(`${btn.dataset.label || "Text"} copied: ${text}`);
      btn.classList.add("is-copied");
      if (labelEl) labelEl.textContent = "Copied!";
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
    lbImg.removeAttribute("src");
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
      if (mobileDrawer && !mobileDrawer.hidden) {
        setMobileMenu(false);
        mobileMenuBtn?.focus();
      }
      closeLightbox();
    }
    if (!lightbox || lightbox.hidden) return;
    if (e.key === "Tab") {
      const focusables = $$("button:not([disabled]), [tabindex]:not([tabindex='-1'])", lightbox);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    if (e.key === "ArrowLeft") showSlide(activeIdx - 1);
    if (e.key === "ArrowRight") showSlide(activeIdx + 1);
    if (e.key.toLowerCase() === "z") toggleZoom();
  });
})();
