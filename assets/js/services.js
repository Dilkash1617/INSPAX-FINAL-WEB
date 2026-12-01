/* Shared components and service registry. All URLs resolve relative to site root. */
(() => {
  "use strict";
  const base = new URL("../../", document.currentScript.src);
  const url = (path) => new URL(path, base).href;
  const get = async (path) => {
    const r = await fetch(url(path));
    if (!r.ok) throw Error(path + ": " + r.status);
    return r;
  };
  const displayName = (s) =>
    s.url === "TPI,BGAS-service.html" ? "Third-Party Inspection (TPI)" : s.name;
  const link = (name, href) => {
    const a = document.createElement("a");
    a.textContent = name;
    a.href = url(href);
    return a;
  };
  function normalize(mount) {
    mount.querySelectorAll("a[href]").forEach((a) => {
      const h = a.getAttribute("href");
      if (!/^(?:[a-z]+:|#)/i.test(h)) a.href = url(h);
    });
  }
  function setupNav() {
    const header = document.querySelector(".ix-header");
    if (!header) return;
    const nav = header.querySelector("nav"),
      toggle = header.querySelector(".ix-toggle"),
      buttons = [...header.querySelectorAll(".ix-drop button")];
    const set = (b, open) => {
      b.setAttribute("aria-expanded", String(open));
      document.getElementById(b.getAttribute("aria-controls")).hidden = !open;
    };
    const mobile = (open) => {
      nav.classList.toggle("ix-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      if (!open) buttons.forEach((b) => set(b, false));
    };
    toggle.addEventListener("click", () =>
      mobile(!nav.classList.contains("ix-open")),
    );
    buttons.forEach((b) =>
      b.addEventListener("click", () => {
        const open = b.getAttribute("aria-expanded") !== "true";
        buttons.forEach((x) => set(x, x === b && open));
      }),
    );
    document.addEventListener("click", (e) => {
      if (!header.contains(e.target)) mobile(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const b = buttons.find((x) => x.getAttribute("aria-expanded") === "true");
      if (b) {
        set(b, false);
        b.focus();
      } else if (nav.classList.contains("ix-open")) {
        mobile(false);
        toggle.focus();
      }
    });
    window
      .matchMedia("(max-width:1450px)")
      .addEventListener("change", () => mobile(false));
  }
  function render(data) {
    const groups = new Map();
    data.forEach((s) => {
      if (!groups.has(s.category)) groups.set(s.category, []);
      groups.get(s.category).push(s);
    });
    const menu = document.querySelector("[data-service-menu]");
    const search = document.querySelector("[data-menu-search]");
    function drawMenu() {
      if (!menu) return;
      menu.replaceChildren();
      const q = (search?.value || "").toLowerCase();
      for (const [category, items] of groups) {
        const found = items.filter((s) =>
          (s.name + " " + category).toLowerCase().includes(q),
        );
        if (!found.length) continue;
        const h = document.createElement("h3");
        h.textContent = category;
        menu.append(h, ...found.map((s) => link(displayName(s), s.url)));
      }
      if (!menu.children.length) menu.textContent = "No matching services.";
    }
    drawMenu();
    search?.addEventListener("input", drawMenu);
    const foot = document.querySelector("[data-footer-categories]");
    if (foot) {
      foot.replaceChildren(
        ...[...groups.keys()].map((c) =>
          link(c, "services.html?category=" + encodeURIComponent(c)),
        ),
      );
    }
    const select = document.querySelector("[data-category]"),
      input = document.querySelector("[data-directory-search]"),
      cards = document.querySelector("[data-directory]");
    if (cards && select && input) {
      const sort = document.querySelector("[data-sort]"),
        clear = document.querySelector("[data-clear]"),
        more = document.querySelector("[data-more]"),
        moreWrap = document.querySelector("[data-more-wrap]"),
        controls = document.querySelector("[data-directory-controls]");
      const normalizeText = (value) =>
        String(value || "")
          .toLowerCase()
          .replace(/[^\p{L}\p{N}]+/gu, " ")
          .trim();
      const indexed = data.map((s) => ({
        s,
        text: normalizeText([s.name, s.description, s.category].join(" ")),
      }));
      select.replaceChildren(
        new Option("All categories", ""),
        ...[...groups.keys()]
          .sort()
          .map((c) => new Option(c + " (" + groups.get(c).length + ")", c)),
      );
      const params = new URLSearchParams(location.search),
        initial = params.get("category");
      if (groups.has(initial)) select.value = initial;
      input.value = params.get("q") || "";
      let limit = 24;
      function draw(append = false) {
        const terms = normalizeText(input.value).split(/\s+/).filter(Boolean);
        const matches = indexed
          .filter(
            ({ s, text }) =>
              (!select.value || s.category === select.value) &&
              terms.every((t) => text.includes(t)),
          )
          .map((x) => x.s);
        if (sort?.value === "az" || sort?.value === "za")
          matches.sort(
            (a, b) =>
              a.name.localeCompare(b.name) * (sort.value === "az" ? 1 : -1),
          );
        const start = append ? cards.children.length : 0;
        if (!append) cards.replaceChildren();
        for (const s of matches.slice(start, limit)) {
          const card = document.createElement("article");
          card.className = "ix-card";
          if (s.image) {
            const img = document.createElement("img");
            /* IMAGE 01: DIRECTORY IMAGE - EDIT image FIELD IN data/services.json */ img.src =
              url(s.image);
            img.alt = s.name;
            img.loading = "lazy";
            img.decoding = "async";
            img.width = 960;
            img.height = 540;
            card.append(img);
          }
          const small = document.createElement("small");
          small.textContent = s.category;
          const h = document.createElement("h2");
          h.textContent = s.name;
          const p = document.createElement("p");
          p.textContent = s.description;
          const actions = document.createElement("div");
          actions.className = "ix-dir-actions";
          const details = link("View details", s.url);
          details.className = "ix-dir-primary";
          details.setAttribute("aria-label", "View details: " + s.name);
          const quote = link(
            "Request a quote",
            "mailto:info@inspax.in?subject=" + encodeURIComponent(s.name),
          );
          quote.className = "ix-dir-secondary";
          quote.dataset.quoteService = s.name;
          actions.append(details, quote);
          card.append(small, h, p, actions);
          cards.append(card);
        }
        if (!matches.length) {
          const empty = document.createElement("p");
          empty.className = "ix-dir-empty";
          empty.textContent =
            "No matching services. Try a different keyword or clear the filters.";
          cards.append(empty);
        }
        document.querySelector("[data-count]").textContent =
          "Showing " +
          Math.min(limit, matches.length) +
          " of " +
          matches.length +
          " matching services (" +
          data.length +
          " total)";
        if (moreWrap) moreWrap.hidden = matches.length <= limit;
      }
      function reset() {
        limit = 24;
        draw();
      }
      input.addEventListener("input", reset);
      select.addEventListener("change", reset);
      sort?.addEventListener("change", reset);
      clear?.addEventListener("click", () => {
        input.value = "";
        select.value = "";
        if (sort) sort.value = "default";
        reset();
        input.focus();
      });
      more?.addEventListener("click", () => {
        limit += 24;
        draw(true);
      });
      if (controls) controls.hidden = false;
      draw();
    }

    const related = document.querySelector("[data-related]");
    if (related) {
      const current = data.find(
        (s) => url(s.url) === location.href.split(/[?#]/)[0],
      );
      if (current) {
        const matches = data
          .filter((s) => s !== current && s.category === current.category)
          .slice(0, 4);
        if (matches.length)
          related.append(...matches.map((s) => link(s.name, s.url)));
        else related.append(link("Browse all services", "services.html"));
      }
    }
  }
  async function init() {
    await Promise.all(
      [...document.querySelectorAll("[data-component]")].map(async (m) => {
        try {
          const response = await get(
            "components/" + m.dataset.component + ".html",
          );
          m.innerHTML = await response.text();
        } catch (e) {
          console.warn("Using static component fallback", e);
        }
        normalize(m);
      }),
    );
    setupNav();
    document
      .querySelectorAll("[data-year]")
      .forEach((e) => (e.textContent = new Date().getFullYear()));
    try {
      render(await (await get("data/services.json")).json());
    } catch (e) {
      console.warn("Service registry unavailable; static links remain.", e);
    }
  }

  // Shared quotation form: delegated clicks also support dynamically rendered cards.
  let quoteRegistry = [],
    quoteDialogPromise;
  const priority = [
    "Paint & Coating Inspection",
    "Non-Destructive Testing",
    "Structural & Asset Integrity",
    "Material & Product Testing",
    "Technical Training",
  ];
  function fillQuote(input, selected = "") {
    const core = [
      "Paint and Coating TPI and Site Technical Services",
      "Third-Party Inspection (TPI)",
      "Non-Destructive Testing (NDT)",
      "Technical Services / QA/QC Staffing",
    ];
    const names = [
      ...new Set([
        ...core,
        ...quoteRegistry
          .slice()
          .sort(
            (a, b) =>
              priority.indexOf(a.category) - priority.indexOf(b.category),
          )
          .map(displayName),
        "Other / multiple services",
      ]),
    ];
    const choices =
      selected && !names.includes(selected) ? [...names, selected] : names;
    input.replaceChildren(
      new Option("Select your service", ""),
      ...choices.map((n) => new Option(n, n)),
    );
    input.value = selected;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function setupMobileService(dialog, form) {
    const select = form.elements.service;
    const nativeLabel = select.closest("label");
    const mobile = dialog.querySelector(".ix-mobile-service");
    const toggle = mobile.querySelector("[data-service-toggle]");
    const panel = mobile.querySelector("#ix-mobile-service-options");
    const filter = mobile.querySelector("[data-service-filter]");
    const list = mobile.querySelector("[data-service-options]");
    const value = mobile.querySelector("#ix-mobile-service-value");
    const media = matchMedia("(max-width: 767px), (pointer: coarse)");
    function close() {
      panel.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
    }
    function refresh() {
      value.textContent = select.value || "Select your service";
      toggle.removeAttribute("aria-invalid");
      list.replaceChildren(
        ...Array.from(select.options)
          .filter((o) => o.value)
          .map((o) => {
            const b = document.createElement("button");
            b.type = "button";
            b.textContent = o.text;
            b.dataset.value = o.value;
            b.setAttribute("aria-pressed", String(o.value === select.value));
            return b;
          }),
      );
      filter.value = "";
    }
    function mode() {
      mobile.hidden = !media.matches;
      nativeLabel.classList.toggle("ix-service-native-hidden", media.matches);
      select.required = !media.matches;
      close();
    }
    toggle.addEventListener("click", () => {
      if (!panel.hidden) {
        close();
        return;
      }
      refresh();
      panel.hidden = false;
      toggle.setAttribute("aria-expanded", "true");
    });
    filter.addEventListener("input", () => {
      const q = filter.value.trim().toLowerCase();
      for (const b of list.children)
        b.hidden = !b.textContent.toLowerCase().includes(q);
    });
    list.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-value]");
      if (!b) return;
      select.value = b.dataset.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      close();
      toggle.focus();
    });
    select.addEventListener("change", refresh);
    dialog.addEventListener("close", close);
    if (media.addEventListener) media.addEventListener("change", mode);
    else media.addListener(mode);
    mode();
    refresh();
    return () => {
      if (!media.matches || select.value) return true;
      toggle.setAttribute("aria-invalid", "true");
      form.querySelector("[data-quote-status]").textContent =
        "Please select your required service.";
      toggle.focus();
      return false;
    };
  }
  function loadQuote() {
    return (quoteDialogPromise ||= (async () => {
      const host = document.createElement("div");
      host.innerHTML = await (await get("components/quote-form.html")).text();
      document.body.append(host);
      const dialog = host.querySelector("dialog"),
        form = dialog.querySelector("form");
      dialog
        .querySelector("[data-quote-close]")
        .addEventListener("click", () => dialog.close());
      const validateService = setupMobileService(dialog, form);
      let submitting = false;
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (submitting || !form.reportValidity() || !validateService()) return;
        const status = form.querySelector("[data-quote-status]"),
          button = e.submitter || form.querySelector("button[type=submit]");
        const file = form.elements.document.files[0];
        if (file && file.size > 5 * 1024 * 1024) {
          status.textContent = "Maximum attachment size is 5 MB.";
          return;
        }
        submitting = true;
        button.disabled = true;
        status.textContent = "Sending enquiry…";
        try {
          const r = await fetch(url("send-enquiry.php"), {
            method: "POST",
            body: new FormData(form),
            signal: AbortSignal.timeout(30000),
          });
          const result = await r.json();
          if (!r.ok || !result.ok)
            throw Error(result.message || "Email could not be sent.");
          status.textContent = "Enquiry accepted for email delivery.";
          form.reset();
          fillQuote(form.elements.service);
        } catch (err) {
          status.textContent =
            "Enquiry delivery not confirmed. Please try again or email info@inspax.in directly.";
        } finally {
          submitting = false;
          button.disabled = false;
        }
      });
      return dialog;
    })().catch((e) => {
      quoteDialogPromise = null;
      throw e;
    }));
  }
  document.addEventListener("click", async (e) => {
    const a = e.target.closest("a,button");
    if (!a || a.closest("#ix-quote-dialog")) return;
    const text = a.textContent.trim();
    if (
      !a.hasAttribute("data-quote") &&
      !/^(?:enquire now|send an enquiry|submit requirement)$/i.test(text) &&
      !/request\s+(?:a\s+)?quot(?:e|ation)|get\s+(?:a\s+)?quot(?:e|ation)/i.test(
        text,
      )
    )
      return;
    e.preventDefault();
    try {
      const dialog = await loadQuote();
      const select = dialog.querySelector("[name=service]");
      if (!quoteRegistry.length)
        quoteRegistry = await (await get("data/services.json")).json();
      const current = quoteRegistry.find(
        (s) => url(s.url) === location.href.split(/[?#]/)[0],
      );
      const card = a.closest(".ix-card");
      const selected =
        a.dataset.quoteService ||
        card?.querySelector("h2")?.textContent ||
        (current ? displayName(current) : "") ||
        "";
      fillQuote(select, selected);
      if (!dialog.open) {
        dialog.showModal();
        dialog.addEventListener("close", () => a.focus(), { once: true });
      }
    } catch (err) {
      console.error(err);
      alert("Unable to open the enquiry form. Please contact info@inspax.in.");
    }
  });

  init();
})();

/* Equipment search: independent of service registry and quotation form. */
(() => {
  const norm = (value) =>
    String(value || "")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  const matches = (value, query) =>
    norm(query)
      .split(" ")
      .every((word) => norm(value).includes(word));
  function setupEquipmentSearch() {
    const input = document.querySelector("[data-equipment-search]");
    const results = document.querySelector("[data-equipment-results]");
    if (input && results && !input.dataset.equipmentReady) {
      input.dataset.equipmentReady = "true";
      const status = document.querySelector("[data-equipment-status]");
      const disciplines = [];
      let discipline, group;
      for (const el of results.children) {
        if (el.tagName === "H3") {
          discipline = { el, groups: [] };
          disciplines.push(discipline);
        } else if (el.querySelector("strong")) {
          group = { el, items: [] };
          discipline.groups.push(group);
        } else if (group) group.items.push(el);
      }
      function filter() {
        let count = 0;
        for (const d of disciplines) {
          let visible = false;
          for (const g of d.groups) {
            const context = d.el.textContent + " " + g.el.textContent;
            const groupMatch = matches(context, input.value);
            let itemMatch = false;
            for (const item of g.items) {
              const show = matches(
                context + " " + item.textContent,
                input.value,
              );
              item.hidden = !show;
              itemMatch ||= show;
              if (show) count++;
            }
            g.el.hidden = !(groupMatch || itemMatch);
            visible ||= !g.el.hidden;
          }
          d.el.hidden = !visible;
        }
        if (status)
          status.textContent = count
            ? `${count} matching equipment entries`
            : "No matching equipment found.";
        results.scrollTop = 0;
      }
      input.addEventListener("input", filter);
      filter();
    }
    const search = document.querySelector("[data-equipment-directory-search]");
    if (search && !search.dataset.equipmentReady) {
      search.dataset.equipmentReady = "true";
      const status = document.querySelector(
        "[data-equipment-directory-status]",
      );
      const sections = [...document.querySelectorAll(".eq-page section")];
      function filter() {
        let count = 0;
        for (const section of sections) {
          let visible = false;
          for (const card of section.querySelectorAll(".eq-card")) {
            const context =
              section.querySelector("h2").textContent +
              " " +
              card.querySelector("h3").textContent;
            let found = false;
            for (const item of card.querySelectorAll("li")) {
              const name = [...item.childNodes]
                .filter((n) => n.nodeType === 3)
                .map((n) => n.textContent)
                .join(" ");
              const show = matches(context + " " + name, search.value);
              item.hidden = !show;
              found ||= show;
              if (show) count++;
            }
            card.hidden = !(found || matches(context, search.value));
            visible ||= !card.hidden;
          }
          section.hidden = !visible;
        }
        if (status)
          status.textContent = count
            ? `${count} matching equipment entries`
            : "No matching equipment found.";
      }
      search.addEventListener("input", filter);
      filter();
    }
  }
  // The shared navbar is fetched asynchronously and can replace fallback markup.
  const start = () => {
    setupEquipmentSearch();
    const mount = document.querySelector('[data-component="navbar"]');
    if (mount)
      new MutationObserver(setupEquipmentSearch).observe(mount, {
        childList: true,
      });
  };
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
