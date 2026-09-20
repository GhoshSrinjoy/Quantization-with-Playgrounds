// State Management
const state = {
  currentPage: "home",
  theme: "light",
  quantizationSettings: {
    weightBits: 8,
    activationBits: 8,
    symmetric: true,
    perChannel: false,
    outlierProtection: false,
  },
  initialized: {
    basics: false,
    lab: false,
    playgrounds: false,
  },
};

// Utility Functions
function quantizeUniform(array, bits, symmetric, perChannel = false) {
  const maxVal = Math.max(...array.map(Math.abs));
  const minVal = symmetric ? -maxVal : Math.min(...array);

  const range = maxVal - minVal;
  const scale = range / ((1 << bits) - 1);
  const zeroPoint = symmetric ? 0 : Math.round(-minVal / scale);

  const quantized = array.map((x) => {
    const q = Math.round(x / scale) + zeroPoint;
    return Math.max(0, Math.min((1 << bits) - 1, q));
  });

  return { quantized, scale, zeroPoint };
}

function dequantizeUniform(q, scale, zeroPoint) {
  return q.map((x) => (x - zeroPoint) * scale);
}

function mse(a, b) {
  if (a.length !== b.length) return Infinity;
  const sum = a.reduce((acc, val, i) => acc + Math.pow(val - b[i], 2), 0);
  return sum / a.length;
}

function bytesFor(weightBits, actBits, paramsCount, kvBytesPerToken, seqLen) {
  const weightBytes = (paramsCount * weightBits) / 8;
  const actBytes = (paramsCount * actBits) / 8; // Simplified
  const kvBytes = kvBytesPerToken * seqLen;
  return (weightBytes + actBytes + kvBytes) / (1024 * 1024); // Convert to MB
}

// Navigation
function initNavigation() {
  const navItems = document.querySelectorAll(".nav-item");

  navItems.forEach((item) => {
    item.addEventListener("click", (e) => {
      const targetPage = e.currentTarget.dataset.page;
      navigateToPage(targetPage);
      updateURL(targetPage);
    });
  });

  // Handle URL hash changes
  window.addEventListener("hashchange", () => {
    const page = window.location.hash.slice(1) || "home";
    navigateToPage(page);
  });

  // Initial page from URL
  const initialPage = window.location.hash.slice(1) || "home";
  navigateToPage(initialPage);
}

function navigateToPage(pageName) {
  const requested = document.getElementById(pageName);
  if (!requested?.classList.contains("page")) pageName = "home";
  const changed = state.currentPage !== pageName;
  document
    .querySelectorAll(".page")
    .forEach((page) => page.classList.toggle("active", page.id === pageName));
  state.currentPage = pageName;
  document.querySelectorAll(".nav-item").forEach((item) => {
    const active = item.dataset.page === pageName;
    item.classList.toggle("active", active);
    if (active) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });
  updateURL(pageName);
  if (changed) window.scrollTo({ top: 0, behavior: "instant" });
  initializePageContent(pageName);
  window.dispatchEvent(
    new CustomEvent("pagechange", { detail: { page: pageName } }),
  );
}

function updateURL(pageName) {
  if (window.location.hash !== "#" + pageName)
    history.pushState(null, "", "#" + pageName);
}

function initializePageContent(pageName) {
  // Use setTimeout to ensure page is fully rendered before initializing
  setTimeout(() => {
    switch (pageName) {
      case "home":
        drawMemoryChart();
        break;
      case "basics":
        initQuantizationDemo();
        break;
      case "playgrounds":
        initPlaygrounds();
        break;
      case "lab":
        initMiniLab();
        break;
    }
  }, 100);
}

// Theme Management
function initThemeToggle() {
  const themeToggle = document.querySelector(".theme-toggle");
  themeToggle.addEventListener("click", () => {
    const currentTheme = document.documentElement.getAttribute("data-theme");
    const newTheme = currentTheme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", newTheme);
    state.theme = newTheme;
    window.dispatchEvent(new Event("themechange"));
  });
}

// Chart Drawing Functions
function drawMemoryChart() {
  const svg = document.getElementById("memoryChart");
  if (!svg) return;
  const params = [1, 7, 30, 175];
  const series = [
    { name: "FP16", bytes: 2, color: "var(--text-primary)" },
    { name: "INT8", bytes: 1, color: "var(--accent)" },
    { name: "INT4", bytes: 0.5, color: "var(--orange)" },
  ];
  let markup =
    "<title>Model weight memory by precision</title><desc>For 1B, 7B, 30B, and 175B parameter models, FP16 uses 2, 14, 60, and 350 GB; INT8 uses half as much; INT4 uses one quarter.</desc>";
  for (let i = 0; i <= 350; i += 70) {
    const y = 228 - (i / 350) * 170;
    markup += `<line x1="48" y1="${y}" x2="565" y2="${y}" stroke="var(--border)" stroke-dasharray="3 5"/><text x="36" y="${y + 3}" text-anchor="end" font-size="8" fill="var(--text-tertiary)">${i}</text>`;
  }
  series.forEach((series, j) => {
    markup += `<rect x="${230 + j * 106}" y="15" width="7" height="7" rx="1" fill="${series.color}"/><text x="${244 + j * 106}" y="22" font-size="9" fill="var(--text-secondary)">${series.name}</text>`;
    params.forEach((param, i) => {
      const memory = param * series.bytes;
      const height = (memory / 350) * 170;
      markup += `<rect x="${78 + i * 124 + j * 21}" y="${228 - height}" width="17" height="${Math.max(height, 1)}" rx="2" fill="${series.color}"><title>${param}B, ${series.name}: ${memory} GB</title></rect>`;
    });
  });
  params.forEach((param, i) => {
    markup += `<text x="${107 + i * 124}" y="249" text-anchor="middle" font-size="9" fill="var(--text-secondary)">${param}B</text>`;
  });
  markup +=
    '<text x="13" y="21" font-size="8" fill="var(--text-tertiary)">GB</text><text x="310" y="276" text-anchor="middle" font-size="8" fill="var(--text-tertiary)">MODEL PARAMETERS</text>';
  svg.innerHTML = markup;
}

function initQuantizationDemo() {
  // Prevent duplicate initialization
  if (state.initialized.basics) {
    return;
  }
  state.initialized.basics = true;

  const bitWidthSlider = document.getElementById("bitWidthSlider");
  const bitWidthValue = document.getElementById("bitWidthValue");
  const symmetricToggle = document.getElementById("symmetricToggle");

  if (!bitWidthSlider || !bitWidthValue || !symmetricToggle) {
    console.error("Quantization demo elements not found");
    state.initialized.basics = false;
    return;
  }

  const originalVector = [0.15, -0.32, 0.87, -1.23, 2.45];

  function updateDemo() {
    const bits = parseInt(bitWidthSlider.value);
    const symmetric = symmetricToggle.classList.contains("active");

    bitWidthValue.textContent = `${bits} bits`;

    const { quantized, scale, zeroPoint } = quantizeUniform(
      originalVector,
      bits,
      symmetric,
    );
    const dequantized = dequantizeUniform(quantized, scale, zeroPoint);
    const error = mse(originalVector, dequantized);

    const quantizedVectorEl = document.getElementById("quantizedVector");
    const quantizationErrorEl = document.getElementById("quantizationError");

    if (quantizedVectorEl) {
      quantizedVectorEl.textContent =
        "[" + dequantized.map((x) => x.toFixed(3)).join(", ") + "]";
    }
    if (quantizationErrorEl) {
      quantizationErrorEl.textContent = error.toFixed(6);
    }

    drawErrorChart(originalVector, dequantized);
  }

  bitWidthSlider.addEventListener("input", updateDemo);

  // Initialize toggle visual state
  if (state.quantizationSettings.symmetric) {
    symmetricToggle.classList.add("active");
  } else {
    symmetricToggle.classList.remove("active");
  }

  symmetricToggle.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();

    const isActive = this.classList.contains("active");
    if (isActive) {
      this.classList.remove("active");
    } else {
      this.classList.add("active");
    }

    // Force repaint
    void this.offsetHeight;

    // Use requestAnimationFrame to ensure style is applied
    requestAnimationFrame(() => {
      state.quantizationSettings.symmetric = this.classList.contains("active");
      updateDemo();
    });
  });

  updateDemo();
}
function drawErrorChart(original, dequantized) {
  const svg = document.getElementById("errorChart");
  if (!svg) return;

  const width = 800;
  const height = 300;
  const margin = { top: 40, right: 40, bottom: 60, left: 60 };
  const chartWidth = width - margin.left - margin.right;
  const chartHeight = height - margin.top - margin.bottom;

  svg.innerHTML = "";

  // Background
  svg.innerHTML += `<rect x="${margin.left}" y="${margin.top}" width="${chartWidth}" height="${chartHeight}" fill="var(--bg-secondary)" stroke="var(--border)"/>`;

  // Title
  svg.innerHTML += `<text x="${width / 2}" y="25" text-anchor="middle" font-size="16" font-weight="bold" fill="var(--text-primary)">Quantization Error Visualization</text>`;

  // Calculate scales
  const allValues = [...original, ...dequantized];
  const minY = Math.min(...allValues);
  const maxY = Math.max(...allValues);
  const yScale = (val) =>
    margin.top + chartHeight - ((val - minY) / (maxY - minY)) * chartHeight;
  const xStep = chartWidth / original.length;

  // Draw lines
  let pathOriginal = `M ${margin.left} ${yScale(original[0])}`;
  let pathDequant = `M ${margin.left} ${yScale(dequantized[0])}`;

  original.forEach((val, i) => {
    const x = margin.left + i * xStep;
    pathOriginal += ` L ${x} ${yScale(val)}`;
    pathDequant += ` L ${x} ${yScale(dequantized[i])}`;
  });

  svg.innerHTML += `<path d="${pathOriginal}" stroke="#4361ee" stroke-width="2" fill="none"/>`;
  svg.innerHTML += `<path d="${pathDequant}" stroke="#e03131" stroke-width="2" fill="none" stroke-dasharray="5,5"/>`;

  // Draw points
  original.forEach((val, i) => {
    const x = margin.left + i * xStep;
    const y = yScale(val);
    svg.innerHTML += `<circle cx="${x}" cy="${y}" r="4" fill="#4361ee"/>`;

    const ydq = yScale(dequantized[i]);
    svg.innerHTML += `<circle cx="${x}" cy="${ydq}" r="4" fill="#e03131"/>`;

    // Error line
    if (Math.abs(val - dequantized[i]) > 0.01) {
      svg.innerHTML += `<line x1="${x}" y1="${y}" x2="${x}" y2="${ydq}" stroke="#f59f00" stroke-width="1" stroke-dasharray="2,2"/>`;
    }
  });

  // X-axis labels
  original.forEach((_, i) => {
    const x = margin.left + i * xStep;
    svg.innerHTML += `<text x="${x}" y="${height - 20}" text-anchor="middle" font-size="12" fill="var(--text-secondary)">[${i}]</text>`;
  });

  // Legend
  svg.innerHTML += `<line x1="${width - 150}" y1="60" x2="${width - 130}" y2="60" stroke="#4361ee" stroke-width="2"/>`;
  svg.innerHTML += `<text x="${width - 125}" y="64" font-size="12" fill="var(--text-primary)">Original</text>`;

  svg.innerHTML += `<line x1="${width - 150}" y1="80" x2="${width - 130}" y2="80" stroke="#e03131" stroke-width="2" stroke-dasharray="5,5"/>`;
  svg.innerHTML += `<text x="${width - 125}" y="84" font-size="12" fill="var(--text-primary)">Dequantized</text>`;
}
// Mini Lab Functions
function initMiniLab() {
  // Prevent duplicate initialization
  if (state.initialized.lab) {
    return;
  }
  state.initialized.lab = true;

  const weightBitsSlider = document.getElementById("weightBitsSlider");
  const activationBitsSlider = document.getElementById("activationBitsSlider");
  const weightBitsValue = document.getElementById("weightBitsValue");
  const activationBitsValue = document.getElementById("activationBitsValue");
  const perChannelToggle = document.getElementById("perChannelToggle");
  const outlierToggle = document.getElementById("outlierToggle");
  const resetButton = document.getElementById("resetLab");

  if (
    !weightBitsSlider ||
    !activationBitsSlider ||
    !weightBitsValue ||
    !activationBitsValue ||
    !perChannelToggle ||
    !outlierToggle ||
    !resetButton
  ) {
    console.error("Mini lab elements not found");
    state.initialized.lab = false;
    return;
  }

  // Initialize toggle visual states
  if (state.quantizationSettings.perChannel) {
    perChannelToggle.classList.add("active");
  } else {
    perChannelToggle.classList.remove("active");
  }

  if (state.quantizationSettings.outlierProtection) {
    outlierToggle.classList.add("active");
  } else {
    outlierToggle.classList.remove("active");
  }

  // Sample layer data
  const weights = [
    [0.5, -0.3, 1.2],
    [-0.8, 0.7, -0.1],
  ];
  const activations = [0.7, -1.5, 0.3];
  const bias = [0.1, -0.2];

  function updateLab() {
    const weightBits = parseInt(weightBitsSlider.value);
    const activationBits = parseInt(activationBitsSlider.value);
    const perChannel = perChannelToggle.classList.contains("active");
    const outlier = outlierToggle.classList.contains("active");

    weightBitsValue.textContent = weightBits;
    activationBitsValue.textContent = activationBits;

    // Calculate memory estimate
    const params = weights.flat().length + bias.length;
    const memoryMB = bytesFor(weightBits, activationBits, params, 1024, 512);
    document.getElementById("memoryEstimate").textContent = memoryMB.toFixed(2);

    // Simple quantization simulation
    const flatWeights = weights.flat();
    const { quantized: qWeights, scale: wScale } = quantizeUniform(
      flatWeights,
      weightBits,
      true,
      perChannel,
    );
    const { quantized: qActs, scale: aScale } = quantizeUniform(
      activations,
      activationBits,
      true,
      false,
    );

    const dqWeights = dequantizeUniform(qWeights, wScale, 0);
    const dqActs = dequantizeUniform(qActs, aScale, 0);

    // Reshape back
    const quantizedWeights = [];
    for (let i = 0; i < weights.length; i++) {
      quantizedWeights.push(dqWeights.slice(i * 3, (i + 1) * 3));
    }

    // Calculate MSE
    const originalOutput = computeLayerOutput(weights, activations, bias);
    const quantizedOutput = computeLayerOutput(quantizedWeights, dqActs, bias);
    const error = mse(originalOutput, quantizedOutput);

    document.getElementById("mseError").textContent = error.toFixed(6);

    // Update example display
    document.getElementById("layerExample").innerHTML = `
W = [[${quantizedWeights[0].map((x) => x.toFixed(3)).join(", ")}],
     [${quantizedWeights[1].map((x) => x.toFixed(3)).join(", ")}]]
x = [${dqActs.map((x) => x.toFixed(3)).join(", ")}]
b = [${bias.join(", ")}]

Original Output: [${originalOutput.map((x) => x.toFixed(3)).join(", ")}]
Quantized Output: [${quantizedOutput.map((x) => x.toFixed(3)).join(", ")}]
                `;

    drawErrorBars(originalOutput, quantizedOutput);
  }

  weightBitsSlider.addEventListener("input", updateLab);
  activationBitsSlider.addEventListener("input", updateLab);
  perChannelToggle.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();

    const isActive = this.classList.contains("active");
    if (isActive) {
      this.classList.remove("active");
    } else {
      this.classList.add("active");
    }

    // Force repaint
    void this.offsetHeight;

    // Use requestAnimationFrame to ensure style is applied
    requestAnimationFrame(() => {
      state.quantizationSettings.perChannel = this.classList.contains("active");
      updateLab();
    });
  });

  outlierToggle.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();

    const isActive = this.classList.contains("active");
    if (isActive) {
      this.classList.remove("active");
    } else {
      this.classList.add("active");
    }

    // Force repaint
    void this.offsetHeight;

    // Use requestAnimationFrame to ensure style is applied
    requestAnimationFrame(() => {
      state.quantizationSettings.outlierProtection =
        this.classList.contains("active");
      updateLab();
    });
  });
  resetButton.addEventListener("click", () => {
    weightBitsSlider.value = 8;
    activationBitsSlider.value = 8;
    perChannelToggle.classList.remove("active");
    outlierToggle.classList.remove("active");
    updateLab();
  });

  updateLab();
}
function computeLayerOutput(weights, inputs, bias) {
  return weights.map(
    (row, i) => row.reduce((sum, w, j) => sum + w * inputs[j], 0) + bias[i],
  );
}

function drawErrorBars(original, quantized) {
  const canvas = document.getElementById("errorBarChart");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;

  // Clear canvas
  ctx.clearRect(0, 0, width, height);

  // Calculate errors
  const errors = original.map((orig, i) => Math.abs(orig - quantized[i]));
  const maxError = Math.max(...errors, Number.EPSILON);

  // Draw bars
  const barWidth = width / (errors.length * 2);
  const maxBarHeight = height - 40;

  errors.forEach((error, i) => {
    const x = (i * 2 + 0.5) * barWidth;
    const barHeight = (error / maxError) * maxBarHeight;
    const y = height - barHeight - 20;

    // Determine color based on error magnitude
    const intensity = error / maxError;
    ctx.fillStyle = getComputedStyle(document.documentElement)
      .getPropertyValue("--error")
      .trim();
    ctx.globalAlpha = 0.4 + intensity * 0.6;
    ctx.fillRect(x, y, barWidth, barHeight);
    ctx.globalAlpha = 1;

    // Add label
    ctx.fillStyle = getComputedStyle(document.documentElement)
      .getPropertyValue("--text-primary")
      .trim();
    ctx.font = '10px "IBM Plex Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText(`[${i}]`, x + barWidth / 2, height - 5);
    ctx.fillText(error.toFixed(3), x + barWidth / 2, y - 5);
  });

  // Add title
  ctx.fillStyle = getComputedStyle(document.documentElement)
    .getPropertyValue("--text-primary")
    .trim();
  ctx.font = '12px "Space Grotesk", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("Per-output Error", width / 2, 15);
}

// Initialize everything when DOM is ready

// Playgrounds Functions
function initPlaygrounds() {
  if (state.initialized.playgrounds) {
    return;
  }
  state.initialized.playgrounds = true;

  // Initialize GPTQ playground
  initGPTQPlayground();
  // Initialize AWQ playground
  initAWQPlayground();
  // Initialize SmoothQuant playground
  initSmoothQuantPlayground();
  // Initialize LLM.int8() playground
  initLLMInt8Playground();
  // Initialize QLoRA playground
  initQLoRAPlayground();
  // Initialize KV Cache playground
  initKVCachePlayground();
}

function initGPTQPlayground() {
  const bitsSlider = document.getElementById("gptq-bits");
  const blockSlider = document.getElementById("gptq-block");
  const bitsValue = document.getElementById("gptq-bits-value");
  const blockValue = document.getElementById("gptq-block-value");

  if (!bitsSlider || !blockSlider) return;

  function updateGPTQ() {
    const bits = parseInt(bitsSlider.value);
    const blockSize = parseInt(blockSlider.value);

    bitsValue.textContent = `${bits} bits`;
    blockValue.textContent = blockSize;

    // Calculate metrics
    const compression = 16 / bits;
    const memory = ((bits / 16) * 100).toFixed(0);
    const error = (Math.pow(2, 8 - bits) * 0.3).toFixed(1);

    document.getElementById("gptq-memory").innerHTML =
      `${100 - memory}<span class="result-unit">%</span>`;
    document.getElementById("gptq-compression").innerHTML =
      `${compression.toFixed(1)}<span class="result-unit">×</span>`;
    document.getElementById("gptq-error").innerHTML =
      `${error}<span class="result-unit">%</span>`;

    drawGPTQVisualization(bits, blockSize);
  }

  bitsSlider.addEventListener("input", updateGPTQ);
  blockSlider.addEventListener("input", updateGPTQ);
  updateGPTQ();
}

function drawGPTQVisualization(bits, blockSize) {
  const canvas = document.getElementById("gptq-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const palette = getComputedStyle(document.documentElement);
  const width = canvas.clientWidth || 600;
  const height = canvas.clientHeight || 220;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const levels = Math.pow(2, bits);
  const plotWidth = width - 36;
  const barWidth = plotWidth / levels;
  ctx.strokeStyle = palette.getPropertyValue("--border").trim();
  ctx.setLineDash([3, 5]);
  for (let y = 18; y <= height - 35; y += (height - 53) / 4) {
    ctx.beginPath();
    ctx.moveTo(18, y);
    ctx.lineTo(width - 18, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (let i = 0; i < levels; i++) {
    const t = (i + 0.5) / levels;
    const distribution = Math.exp(-Math.pow((t - 0.5) * 3.3, 2));
    const ripple = 0.9 + 0.1 * Math.cos(t * blockSize * 0.7);
    const barHeight = (20 + (height - 68) * distribution) * ripple;
    ctx.fillStyle = palette
      .getPropertyValue(i % 4 === 0 ? "--orange" : "--accent")
      .trim();
    ctx.globalAlpha = 0.5 + 0.5 * distribution;
    ctx.fillRect(
      18 + i * barWidth,
      height - 32 - barHeight,
      Math.max(1, barWidth - Math.min(4, barWidth * 0.15)),
      barHeight,
    );
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = palette.getPropertyValue("--text-secondary").trim();
  ctx.font = '10px "IBM Plex Mono", monospace';
  ctx.textAlign = "center";
  ctx.fillText(
    `${levels} levels / ${bits}-bit precision`,
    width / 2,
    height - 8,
  );
}

function initAWQPlayground() {
  const bitsSlider = document.getElementById("awq-bits");
  const salientSlider = document.getElementById("awq-salient");
  const bitsValue = document.getElementById("awq-bits-value");
  const salientValue = document.getElementById("awq-salient-value");

  if (!bitsSlider || !salientSlider) return;

  function updateAWQ() {
    const bits = parseInt(bitsSlider.value);
    const salient = parseFloat(salientSlider.value);

    bitsValue.textContent = `${bits} bits`;
    salientValue.textContent = `${salient}%`;

    const memory = ((bits / 16) * 100).toFixed(0);
    const protected = Math.floor(4096 * (salient / 100));
    const accuracy = (Math.pow(2, 8 - bits) * 0.2 * (2 - salient / 50)).toFixed(
      1,
    );

    document.getElementById("awq-memory").innerHTML =
      `${100 - memory}<span class="result-unit">%</span>`;
    document.getElementById("awq-protected").innerHTML =
      `${protected}<span class="result-unit"></span>`;
    document.getElementById("awq-accuracy").innerHTML =
      `${accuracy}<span class="result-unit">%</span>`;
  }

  bitsSlider.addEventListener("input", updateAWQ);
  salientSlider.addEventListener("input", updateAWQ);
  updateAWQ();
}

function initSmoothQuantPlayground() {
  const alphaSlider = document.getElementById("smooth-alpha");
  const wbitsSlider = document.getElementById("smooth-wbits");
  const abitsSlider = document.getElementById("smooth-abits");
  const alphaValue = document.getElementById("smooth-alpha-value");
  const wbitsValue = document.getElementById("smooth-wbits-value");
  const abitsValue = document.getElementById("smooth-abits-value");

  if (!alphaSlider || !wbitsSlider || !abitsSlider) return;

  function updateSmoothQuant() {
    const alpha = parseFloat(alphaSlider.value);
    const wbits = parseInt(wbitsSlider.value);
    const abits = parseInt(abitsSlider.value);

    alphaValue.textContent = alpha.toFixed(1);
    wbitsValue.textContent = `${wbits} bits`;
    abitsValue.textContent = `${abits} bits`;

    const avgBits = (wbits + abits) / 2;
    const memory = (100 - (avgBits / 16) * 100).toFixed(0);
    const throughput = (16 / avgBits).toFixed(1);
    const outlier = (alpha * 100).toFixed(0);

    document.getElementById("smooth-memory").innerHTML =
      `${memory}<span class="result-unit">%</span>`;
    document.getElementById("smooth-throughput").innerHTML =
      `${throughput}<span class="result-unit">×</span>`;
    document.getElementById("smooth-outlier").innerHTML =
      `${outlier}<span class="result-unit">%</span>`;
  }

  alphaSlider.addEventListener("input", updateSmoothQuant);
  wbitsSlider.addEventListener("input", updateSmoothQuant);
  abitsSlider.addEventListener("input", updateSmoothQuant);
  updateSmoothQuant();
}

function initLLMInt8Playground() {
  const thresholdSlider = document.getElementById("llmint8-threshold");
  const sizeSlider = document.getElementById("llmint8-size");
  const thresholdValue = document.getElementById("llmint8-threshold-value");
  const sizeValue = document.getElementById("llmint8-size-value");

  if (!thresholdSlider || !sizeSlider) return;

  function updateLLMInt8() {
    const threshold = parseFloat(thresholdSlider.value);
    const size = parseInt(sizeSlider.value);

    thresholdValue.textContent = threshold.toFixed(1);
    sizeValue.textContent = `${size}B`;

    const memory = (size * 1).toFixed(0); // Roughly 1GB per billion params at INT8
    const fp16Percent = (Math.pow(2, -(threshold - 4)) * 100).toFixed(1);
    const perf = (100 - fp16Percent * 0.5).toFixed(0);

    document.getElementById("llmint8-memory").innerHTML =
      `${memory}<span class="result-unit">GB</span>`;
    document.getElementById("llmint8-fp16").innerHTML =
      `${fp16Percent}<span class="result-unit">%</span>`;
    document.getElementById("llmint8-perf").innerHTML =
      `${perf}<span class="result-unit">%</span>`;
  }

  thresholdSlider.addEventListener("input", updateLLMInt8);
  sizeSlider.addEventListener("input", updateLLMInt8);
  updateLLMInt8();
}

function initQLoRAPlayground() {
  const rankSlider = document.getElementById("qlora-rank");
  const alphaSlider = document.getElementById("qlora-alpha");
  const dqToggle = document.getElementById("qlora-dq");
  const rankValue = document.getElementById("qlora-rank-value");
  const alphaValue = document.getElementById("qlora-alpha-value");

  if (!rankSlider || !alphaSlider || !dqToggle) return;

  function updateQLoRA() {
    const rank = parseInt(rankSlider.value);
    const alpha = parseInt(alphaSlider.value);
    const dq = dqToggle.classList.contains("active");

    rankValue.textContent = rank;
    alphaValue.textContent = alpha;

    const params = ((rank / 4096) * 100).toFixed(1);
    const memSavings = dq ? 80 : 75;
    const speed = (0.5 + rank / 128).toFixed(1);

    document.getElementById("qlora-params").innerHTML =
      `${params}<span class="result-unit">%</span>`;
    document.getElementById("qlora-memory").innerHTML =
      `-${memSavings}<span class="result-unit">%</span>`;
    document.getElementById("qlora-speed").innerHTML =
      `${speed}<span class="result-unit">×</span>`;
  }

  rankSlider.addEventListener("input", updateQLoRA);
  alphaSlider.addEventListener("input", updateQLoRA);

  dqToggle.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    this.classList.toggle("active");
    updateQLoRA();
  });

  updateQLoRA();
}

function initKVCachePlayground() {
  const bitsSlider = document.getElementById("kv-bits");
  const contextSlider = document.getElementById("kv-context");
  const layersSlider = document.getElementById("kv-layers");
  const bitsValue = document.getElementById("kv-bits-value");
  const contextValue = document.getElementById("kv-context-value");
  const layersValue = document.getElementById("kv-layers-value");

  if (!bitsSlider || !contextSlider || !layersSlider) return;

  function updateKVCache() {
    const bits = parseInt(bitsSlider.value);
    const context = parseInt(contextSlider.value);
    const layers = parseInt(layersSlider.value);

    bitsValue.textContent = `${bits} bits`;
    contextValue.textContent = context;
    layersValue.textContent = layers;

    // Rough calculation: layers * context * hidden_dim * 2 (K+V) * bits / 8 / 1e9
    const hiddenDim = 4096;
    const kvSize = (
      (layers * context * hiddenDim * 2 * bits) /
      8 /
      1e9
    ).toFixed(1);
    const savings = (((16 - bits) / 16) * 100).toFixed(0);
    const batchSize = Math.floor(24 / parseFloat(kvSize)); // Assuming 24GB VRAM

    document.getElementById("kv-size").innerHTML =
      `${kvSize}<span class="result-unit">GB</span>`;
    document.getElementById("kv-savings").innerHTML =
      `${savings}<span class="result-unit">%</span>`;
    document.getElementById("kv-batch").innerHTML =
      `${batchSize}<span class="result-unit"></span>`;
  }

  bitsSlider.addEventListener("input", updateKVCache);
  contextSlider.addEventListener("input", updateKVCache);
  layersSlider.addEventListener("input", updateKVCache);
  updateKVCache();
}
document.addEventListener("DOMContentLoaded", () => {
  initNavigation();
  initThemeToggle();
  initializePageContent("home");
});
