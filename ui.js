/* Shared navigation, accessible controls, and experiment workspaces. */
(() => {
  const paths = {
    home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
    layers: '<path d="m12 3 10 5-10 5L2 8Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
    nodes:
      '<rect x="2" y="8" width="5" height="8" rx="1"/><rect x="17" y="2" width="5" height="6" rx="1"/><rect x="17" y="16" width="5" height="6" rx="1"/><path d="M7 12h5V5h5m-5 7v7h5"/>',
    sliders:
      '<path d="M4 3v10m0 5v3M12 3v3m0 5v10m8-18v11m0 5v2M1 13h6m2-7h6m2 8h6"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    code: '<path d="m7 6-5 6 5 6m10-12 5 6-5 6m-3-15-4 18"/>',
    play: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m10 8 6 4-6 4Z"/>',
    flask:
      '<path d="M9 3h6m-5 0v7L4 19a1.3 1.3 0 0 0 1 2h14a1.3 1.3 0 0 0 1-2l-6-9V3M7 15h10"/>',
    chart: '<path d="M3 3v18h18M7 16l4-5 4 2 6-8M17 5h4v4"/>',
    book: '<path d="M12 5C9 3 6 3 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1Zm0 0v15"/>',
    link: '<path d="m10 13 4-4m-6 7-2 2a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m4 0 2-2a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0" transform="translate(1 -1)"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    spark:
      '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z"/>',
  };
  const icon = (name) =>
    `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" aria-hidden="true">${paths[name] || paths.spark}</svg>`;
  document
    .querySelectorAll("[data-icon]")
    .forEach((el) =>
      el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon)),
    );

  const pageInfo = {
    home: ["Overview", "The field guide"],
    transformers: ["Transformers", "The field guide", "01 / THE FOUNDATIONS"],
    "weights-activations": [
      "Weights & activations",
      "The field guide",
      "02 / THE BUILDING BLOCKS",
    ],
    basics: [
      "Quantization basics",
      "The field guide",
      "03 / A NEW KIND OF PRECISION",
    ],
    categories: ["Categories", "The field guide", "04 / THE BIG PICTURE"],
    methods: ["Methods", "The field guide", "05 / FROM THEORY TO TECHNIQUE"],
    playgrounds: ["Playgrounds", "Learn by doing", "THE EXPERIMENT WORKSPACE"],
    lab: ["Mini lab", "Learn by doing", "A CLOSER LOOK / THE LINEAR LAYER"],
    performance: ["Performance", "Learn by doing", "FINDING THE RIGHT BALANCE"],
    glossary: ["Glossary", "Keep exploring", "THE LANGUAGE OF QUANTIZATION"],
    references: ["References", "Keep exploring", "GO STRAIGHT TO THE SOURCE"],
  };
  Object.entries(pageInfo).forEach(([id, info]) => {
    const page = document.getElementById(id);
    const heading = page.querySelector(".page-title");
    if (heading) {
      heading.id = `${id}-title`;
      page.setAttribute("aria-labelledby", heading.id);
      heading.insertAdjacentHTML(
        "beforebegin",
        `<p class="page-index">${info[2]}</p>`,
      );
    }
  });

  const sidebar = document.getElementById("sidebar");
  const menuToggle = document.querySelector(".menu-toggle");
  const backdrop = document.querySelector(".nav-backdrop");
  const setMenu = (open) => {
    sidebar.dataset.open = String(open);
    backdrop.dataset.open = String(open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute(
      "aria-label",
      open ? "Close navigation" : "Open navigation",
    );
    sidebar.inert = matchMedia("(max-width: 760px)").matches && !open;
  };
  menuToggle.addEventListener("click", () => {
    const open = sidebar.dataset.open !== "true";
    setMenu(open);
    if (open) sidebar.querySelector(".nav-item.active").focus();
  });
  backdrop.addEventListener("click", () => {
    setMenu(false);
    menuToggle.focus();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && sidebar.dataset.open === "true") {
      setMenu(false);
      menuToggle.focus();
    }
    if (
      event.key === "Tab" &&
      sidebar.dataset.open === "true" &&
      matchMedia("(max-width: 760px)").matches
    ) {
      const items = [...sidebar.querySelectorAll("a, button")];
      if (event.shiftKey && document.activeElement === items[0]) {
        event.preventDefault();
        items.at(-1).focus();
      }
      if (!event.shiftKey && document.activeElement === items.at(-1)) {
        event.preventDefault();
        items[0].focus();
      }
    }
  });
  matchMedia("(max-width: 760px)").addEventListener("change", () =>
    setMenu(false),
  );
  setMenu(false);

  window.addEventListener("pagechange", (event) => {
    const info = pageInfo[event.detail.page];
    document.getElementById("current-page-label").textContent = info[0];
    document.querySelector(".breadcrumb>span").textContent = info[1];
    document.title = `${info[0]} — Quantization Explorer`;
    const menuWasOpen = sidebar.dataset.open === "true";
    setMenu(false);
    if (menuWasOpen)
      document.getElementById("main-content").focus({ preventScroll: true });
  });

  const experiments = [
    [
      "gptq",
      "GPTQ",
      "Start with the bits.",
      "Try 4 bits, then 8. Watch how weight memory and the illustrative error estimate respond.",
    ],
    [
      "awq",
      "AWQ",
      "Some weights matter more.",
      "Increase the salient channel percentage to explore the effect of protecting important channels.",
    ],
    [
      "smoothquant",
      "SmoothQuant",
      "A balancing act.",
      "Adjust smoothing to explore the balance between weight and activation quantization.",
    ],
    [
      "llmint8",
      "LLM.int8()",
      "Give outliers a little room.",
      "Lower the threshold to send more channels through the higher-precision path.",
    ],
    [
      "qlora",
      "QLoRA",
      "Small updates. Big potential.",
      "Change the adapter rank to explore trainable parameter count, then compare double quantization.",
    ],
    [
      "kvcache",
      "KV cache",
      "Context comes at a cost.",
      "Double the context length and watch the cache grow. Lower precision can give some of that memory back.",
    ],
  ];
  const playground = document.getElementById("playgrounds");
  const layout = document.createElement("div");
  layout.className = "playground-layout";
  layout.innerHTML = `<div class="experiment-menu" role="tablist" aria-label="Quantization methods"><p class="eyebrow">PICK AN EXPERIMENT</p>${experiments.map(([id, name], i) => `<button class="experiment-tab" id="tab-${id}" role="tab" aria-controls="playground-${id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-experiment="${id}"><span>0${i + 1}</span>${name}</button>`).join("")}<p class="experiment-note">A space to explore tradeoffs.<br>These are simplified educational estimates, not model benchmarks.</p></div><div class="experiment-content"></div>`;
  const panels = layout.querySelector(".experiment-content");
  playground.querySelectorAll(".playground-card").forEach((card, i) => {
    card.setAttribute("role", "tabpanel");
    card.setAttribute("aria-labelledby", `tab-${experiments[i][0]}`);
    card.hidden = i !== 0;
    const title = card.querySelector(".playground-title");
    title.textContent = title.textContent.replace(" Playground", "");
    panels.append(card);
  });
  panels.insertAdjacentHTML(
    "beforeend",
    `<div class="experiment-context">${icon("spark")}<p id="experiment-tip"></p></div>`,
  );
  playground.append(layout);
  window.selectExperiment = (id, focus = false) => {
    const selected =
      experiments.find((item) => item[0] === id) || experiments[0];
    document.querySelectorAll(".experiment-tab").forEach((tab) => {
      const active = tab.dataset.experiment === selected[0];
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && focus) tab.focus();
    });
    playground.querySelectorAll(".playground-card").forEach((panel) => {
      panel.hidden = panel.id !== `playground-${selected[0]}`;
    });
    document.getElementById("experiment-tip").innerHTML =
      `<strong>${selected[2]}</strong> ${selected[3]}`;
  };
  layout.querySelectorAll(".experiment-tab").forEach((tab, index) => {
    tab.addEventListener("click", () =>
      selectExperiment(tab.dataset.experiment),
    );
    tab.addEventListener("keydown", (event) => {
      let next = index;
      if (["ArrowRight", "ArrowDown"].includes(event.key))
        next = (index + 1) % experiments.length;
      else if (["ArrowLeft", "ArrowUp"].includes(event.key))
        next = (index + experiments.length - 1) % experiments.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = experiments.length - 1;
      else return;
      event.preventDefault();
      selectExperiment(experiments[next][0], true);
    });
  });
  selectExperiment("gptq");
  document
    .querySelector("#playground-gptq .visualization")
    .insertAdjacentHTML(
      "afterbegin",
      '<div class="visualization-heading"><span>QUANTIZATION LEVELS</span><span>ILLUSTRATIVE DISTRIBUTION</span></div>',
    );
  new ResizeObserver(() => {
    const canvas = document.getElementById("gptq-canvas");
    if (canvas.clientWidth && state.initialized.playgrounds) {
      drawGPTQVisualization(
        Number(document.getElementById("gptq-bits").value),
        Number(document.getElementById("gptq-block").value),
      );
    }
  }).observe(document.getElementById("gptq-canvas"));
  document.querySelectorAll("[onclick]").forEach((button) => {
    const match = button
      .getAttribute("onclick")
      .match(/playground-([a-z0-9]+)/);
    if (match) {
      button.removeAttribute("onclick");
      button.addEventListener("click", () => {
        navigateToPage("playgrounds");
        selectExperiment(match[1]);
      });
    }
  });

  const tips = {
    transformers: [
      "Every layer has a footprint.",
      "Next, meet the numbers that flow through the architecture.",
      "weights-activations",
      "Meet the building blocks",
    ],
    "weights-activations": [
      "Ready to turn down the bits?",
      "See how a floating-point value becomes a quantized number.",
      "basics",
      "Try the basics",
    ],
    basics: [
      "You have the building blocks.",
      "Now explore how different methods put them to work.",
      "methods",
      "Discover the methods",
    ],
    categories: [
      "Theory meets practice.",
      "Take a closer look at the methods in each family.",
      "methods",
      "Explore the methods",
    ],
    methods: [
      "Let’s make it tangible.",
      "Choose a method, move a slider, and explore its tradeoffs.",
      "playgrounds",
      "Enter the playground",
    ],
    lab: [
      "Keep experimenting.",
      "Explore six techniques in the dedicated playgrounds.",
      "playgrounds",
      "Try a method",
    ],
    performance: [
      "Find your balance.",
      "Explore memory, precision, and performance in the playgrounds.",
      "playgrounds",
      "Run an experiment",
    ],
    glossary: [
      "Put the words to work.",
      "See these concepts in action with an interactive experiment.",
      "playgrounds",
      "Start exploring",
    ],
    references: [
      "From paper to playground.",
      "Build your intuition with interactive demonstrations.",
      "playgrounds",
      "Try it yourself",
    ],
  };
  Object.entries(tips).forEach(([id, tip]) => {
    document
      .getElementById(id)
      .insertAdjacentHTML(
        "beforeend",
        `<aside class="page-companion"><div class="page-companion-copy"><span class="mini-crt" aria-hidden="true"><i></i><i></i></span><p><strong>${tip[0]}</strong>${tip[1]}</p></div><a href="#${tip[2]}">${tip[3]} ↗</a></aside>`,
      );
  });
  document.querySelectorAll("table").forEach((table) => {
    const wrapper = document.createElement("div");
    wrapper.className = "table-scroll";
    wrapper.tabIndex = 0;
    wrapper.setAttribute("role", "region");
    wrapper.setAttribute(
      "aria-label",
      table.closest(".card")?.querySelector(".card-title")?.textContent ||
        "Data table",
    );
    table.before(wrapper);
    wrapper.append(table);
  });
  document.querySelectorAll("input[type=range]").forEach((input) => {
    const label = input.closest(".control-group")?.querySelector("label");
    if (label) label.htmlFor = input.id;
    else
      input.setAttribute(
        "aria-label",
        input
          .closest(".slider-container")
          ?.querySelector(".slider-label span")
          ?.textContent.replace(":", "") || input.id,
      );
  });
  function syncRange(input) {
    const progress =
      ((Number(input.value) - Number(input.min)) /
        (Number(input.max) - Number(input.min))) *
      100;
    input.style.setProperty("--range-progress", `${progress}%`);
  }
  document.addEventListener("input", (event) => {
    if (event.target.matches("input[type=range]")) syncRange(event.target);
  });
  document.addEventListener("click", (event) => {
    if (event.target.closest("#resetLab"))
      requestAnimationFrame(() =>
        document.querySelectorAll("input[type=range]").forEach(syncRange),
      );
  });
  document.querySelectorAll("input[type=range]").forEach(syncRange);
  const switchObserver = new MutationObserver((mutations) => {
    mutations.forEach(({ target }) =>
      target.setAttribute(
        "aria-checked",
        String(target.classList.contains("active")),
      ),
    );
  });
  function setupSwitches() {
    document.querySelectorAll(".toggle-switch").forEach((toggle) => {
      toggle.setAttribute("role", "switch");
      toggle.tabIndex = 0;
      toggle.setAttribute(
        "aria-checked",
        String(toggle.classList.contains("active")),
      );
      toggle.setAttribute(
        "aria-label",
        toggle.closest(".control-group")?.querySelector("label")?.textContent ||
          toggle.previousElementSibling?.textContent?.replace(":", "") ||
          "Toggle setting",
      );
      switchObserver.observe(toggle, {
        attributes: true,
        attributeFilter: ["class"],
      });
    });
  }
  document.addEventListener("keydown", (event) => {
    if (
      event.target.matches(".toggle-switch") &&
      [" ", "Enter"].includes(event.key)
    ) {
      event.preventDefault();
      event.target.click();
    }
  });
  window.addEventListener("pagechange", () => setTimeout(setupSwitches, 140));
  setupSwitches();

  document.querySelectorAll("[data-precision]").forEach((button) => {
    button.addEventListener("click", () => {
      const bits = Number(button.dataset.precision);
      document
        .querySelectorAll("[data-precision]")
        .forEach((option) =>
          option.setAttribute("aria-pressed", String(option === button)),
        );
      document.getElementById("hero-memory").textContent =
        `${(7 * bits) / 8} GB`;
      document.getElementById("visualizer-caption").textContent = {
        16: "Full precision. A little more to carry.",
        8: "Half the weight memory. A new balance.",
        4: "Less precision. A lighter footprint.",
      }[bits];
      window.dispatchEvent(
        new CustomEvent("precisionchange", { detail: { bits } }),
      );
    });
  });
  try {
    const savedTheme = localStorage.getItem("quantization-theme");
    if (savedTheme === "dark" || savedTheme === "light")
      document.documentElement.dataset.theme = savedTheme;
  } catch {
    /* Storage can be unavailable in a local-file or private context. */
  }
  const syncTheme = () => {
    const dark = document.documentElement.dataset.theme === "dark";
    document
      .querySelector(".theme-toggle")
      .setAttribute("aria-label", `Switch to ${dark ? "light" : "dark"} theme`);
    document.querySelector('meta[name="theme-color"]').content = dark
      ? "#181e1b"
      : "#f7f7f2";
    try {
      localStorage.setItem("quantization-theme", dark ? "dark" : "light");
    } catch {
      /* Optional preference. */
    }
    if (state.initialized.playgrounds)
      drawGPTQVisualization(
        Number(document.getElementById("gptq-bits").value),
        Number(document.getElementById("gptq-block").value),
      );
    if (state.initialized.lab)
      document
        .getElementById("weightBitsSlider")
        .dispatchEvent(new Event("input", { bubbles: true }));
  };
  window.addEventListener("themechange", syncTheme);
  syncTheme();
})();
