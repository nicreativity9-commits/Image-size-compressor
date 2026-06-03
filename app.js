const state = {
  items: [],
  activeOriginalId: null,
  activeResultId: null,
  zipUrl: "",
  nextId: 1,
};

const SETTINGS_STORAGE_KEY = "image-size-compressor-settings-v1";
const DEFAULT_SETTINGS = {
  targetSize: "200",
  targetUnit: "1024",
  targetSlider: "200",
  format: "image/jpeg",
  qualityMin: "45",
  qualityMax: "100",
  preserveSize: false,
  maxWidth: "2560",
  maxHeight: "2560",
  tolerance: "5",
  backgroundColor: "#ffffff",
  advancedOpen: false,
  compareZoom: 4,
};

const els = {
  dropZone: document.getElementById("dropZone"),
  fileInput: document.getElementById("fileInput"),
  form: document.getElementById("settingsForm"),
  targetSize: document.getElementById("targetSize"),
  targetUnit: document.getElementById("targetUnit"),
  targetSlider: document.getElementById("targetSlider"),
  targetDisplay: document.getElementById("targetDisplay"),
  targetHint: document.getElementById("targetHint"),
  presetButtons: [...document.querySelectorAll(".preset-button")],
  zoomButtons: [...document.querySelectorAll(".zoom-button")],
  advancedToggle: document.getElementById("advancedToggle"),
  advancedBody: document.getElementById("advancedBody"),
  qualityMin: document.getElementById("qualityMin"),
  qualityMax: document.getElementById("qualityMax"),
  qualityValue: document.getElementById("qualityValue"),
  preserveSize: document.getElementById("preserveSize"),
  maxWidth: document.getElementById("maxWidth"),
  maxHeight: document.getElementById("maxHeight"),
  tolerance: document.getElementById("tolerance"),
  backgroundColor: document.getElementById("backgroundColor"),
  compressButton: document.getElementById("compressButton"),
  downloadButton: document.getElementById("downloadButton"),
  resetButton: document.getElementById("resetButton"),
  clearMemoryButton: document.getElementById("clearMemoryButton"),
  factoryResetButton: document.getElementById("factoryResetButton"),
  selectAllButton: document.getElementById("selectAllButton"),
  originalQueue: document.getElementById("originalQueue"),
  resultQueue: document.getElementById("resultQueue"),
  resultCount: document.getElementById("resultCount"),
  resultCard: document.getElementById("resultCard"),
  comparisonStage: document.getElementById("comparisonStage"),
  compareOriginalPreview: document.getElementById("compareOriginalPreview"),
  compareSlider: document.getElementById("compareSlider"),
  originalPreview: document.getElementById("originalPreview"),
  resultPreview: document.getElementById("resultPreview"),
  originalBadge: document.getElementById("originalBadge"),
  resultBadge: document.getElementById("resultBadge"),
  originalSize: document.getElementById("originalSize"),
  originalDimensions: document.getElementById("originalDimensions"),
  originalFormat: document.getElementById("originalFormat"),
  resultSize: document.getElementById("resultSize"),
  resultDimensions: document.getElementById("resultDimensions"),
  compressionRatio: document.getElementById("compressionRatio"),
  statusText: document.getElementById("statusText"),
  attemptCount: document.getElementById("attemptCount"),
  finalQuality: document.getElementById("finalQuality"),
  targetDelta: document.getElementById("targetDelta"),
  memoryUsage: document.getElementById("memoryUsage"),
  heapUsage: document.getElementById("heapUsage"),
};

const formatExtensions = {
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/png": "png",
};

const lossyFormats = new Set(["image/jpeg", "image/webp"]);
const textEncoder = new TextEncoder();

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return "--";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value >= 10 || unitIndex === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[unitIndex]}`;
}

function setStatus(message, tone = "") {
  els.statusText.textContent = message;
  els.statusText.className = tone;
}

function readSavedSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) || "{}") };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function collectSettings() {
  return {
    targetSize: els.targetSize.value,
    targetUnit: els.targetUnit.value,
    targetSlider: els.targetSlider.value,
    format: getSelectedFormat(),
    qualityMin: els.qualityMin.value,
    qualityMax: els.qualityMax.value,
    preserveSize: els.preserveSize.checked,
    maxWidth: els.maxWidth.value,
    maxHeight: els.maxHeight.value,
    tolerance: els.tolerance.value,
    backgroundColor: els.backgroundColor.value,
    advancedOpen: els.advancedToggle.getAttribute("aria-expanded") === "true",
    compareZoom: Number(els.comparisonStage.style.getPropertyValue("--compare-zoom")) || DEFAULT_SETTINGS.compareZoom,
  };
}

function saveSettings() {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(collectSettings()));
}

function applySettings(settings) {
  els.targetSize.value = settings.targetSize;
  els.targetUnit.value = settings.targetUnit;
  els.targetSlider.value = settings.targetSlider;
  els.qualityMin.value = settings.qualityMin;
  els.qualityMax.value = settings.qualityMax;
  els.preserveSize.checked = Boolean(settings.preserveSize);
  els.maxWidth.value = settings.maxWidth;
  els.maxHeight.value = settings.maxHeight;
  els.tolerance.value = settings.tolerance;
  els.backgroundColor.value = settings.backgroundColor;
  els.advancedToggle.setAttribute("aria-expanded", String(Boolean(settings.advancedOpen)));
  els.advancedBody.hidden = !settings.advancedOpen;

  const formatInput = els.form.querySelector(`input[name="format"][value="${settings.format}"]`);
  if (formatInput) formatInput.checked = true;
  setCompareZoom(Number(settings.compareZoom) || DEFAULT_SETTINGS.compareZoom);
  updateControlLabels();
}

function factoryResetSettings() {
  localStorage.removeItem(SETTINGS_STORAGE_KEY);
  applySettings(DEFAULT_SETTINGS);
  saveSettings();
  setStatus("Settings restored to factory defaults.");
}

function setComparePosition(percent) {
  const safePercent = Math.max(0, Math.min(100, percent));
  els.compareSlider.value = String(Math.round(safePercent));
  els.comparisonStage.style.setProperty("--compare-position", `${safePercent}%`);
}

function setCompareZoom(zoom) {
  els.comparisonStage.style.setProperty("--compare-zoom", String(zoom));
  els.zoomButtons.forEach((button) => {
    button.classList.toggle("is-active", Number(button.dataset.zoom) === zoom);
  });
}

function getSelectedFormat() {
  return new FormData(els.form).get("format");
}

function getTargetBytes() {
  return Math.max(1, Number(els.targetSize.value || 1)) * Number(els.targetUnit.value);
}

function selectedItems() {
  return state.items.filter((item) => item.selected);
}

function resultItems() {
  return state.items.filter((item) => item.result);
}

function findItem(id) {
  return state.items.find((item) => item.id === id);
}

function setTargetFromKilobytes(kilobytes) {
  const safeKilobytes = Math.max(20, Math.min(5120, Math.round(kilobytes)));
  els.targetSlider.value = String(safeKilobytes);

  if (safeKilobytes >= 1024 && safeKilobytes % 1024 === 0) {
    els.targetSize.value = String(safeKilobytes / 1024);
    els.targetUnit.value = String(1024 * 1024);
  } else {
    els.targetSize.value = String(safeKilobytes);
    els.targetUnit.value = String(1024);
  }

  updateControlLabels();
}

function setTargetFromPreset(button) {
  els.targetSize.value = button.dataset.size;
  els.targetUnit.value = button.dataset.unit;
  const kilobytes = Number(button.dataset.size) * Number(button.dataset.unit) / 1024;
  els.targetSlider.value = String(kilobytes);
  updateControlLabels();
}

function updateControlLabels() {
  let min = Number(els.qualityMin.value);
  let max = Number(els.qualityMax.value);
  if (min > max) {
    [min, max] = [max, min];
  }
  els.qualityValue.textContent = `${min}-${max}`;
  const targetText = formatBytes(getTargetBytes());
  els.targetHint.textContent = targetText;
  els.targetDisplay.textContent = targetText;
  const currentKilobytes = getTargetBytes() / 1024;
  els.presetButtons.forEach((button) => {
    const presetKilobytes = Number(button.dataset.size) * Number(button.dataset.unit) / 1024;
    button.classList.toggle("is-active", Math.abs(presetKilobytes - currentKilobytes) < 1);
  });
}

function resetZipDownload() {
  if (state.zipUrl) URL.revokeObjectURL(state.zipUrl);
  state.zipUrl = "";
  els.downloadButton.removeAttribute("href");
  els.downloadButton.classList.add("disabled");
}

function releaseResultMemory() {
  resetZipDownload();
  state.items.forEach((item) => {
    if (item.resultUrl) URL.revokeObjectURL(item.resultUrl);
    item.resultUrl = "";
    item.result = null;
  });
  state.activeResultId = null;
  renderResultQueue();
  resetResultView();
  updateMemoryUsage();
}

function releaseAllMemory() {
  resetZipDownload();
  state.items.forEach((item) => {
    if (item.url) URL.revokeObjectURL(item.url);
    if (item.resultUrl) URL.revokeObjectURL(item.resultUrl);
  });
}

function resetApp() {
  releaseAllMemory();
  state.items = [];
  state.activeOriginalId = null;
  state.activeResultId = null;
  state.nextId = 1;
  els.fileInput.value = "";
  els.originalQueue.replaceChildren();
  els.resultQueue.replaceChildren();
  updateOriginalStats(null);
  resetResultView();
  updateQueueBadges();
  updateMemoryUsage();
  setStatus("App reset. Upload images to begin.");
}

function resetResultView() {
  els.resultPreview.removeAttribute("src");
  els.compareOriginalPreview.removeAttribute("src");
  els.comparisonStage.classList.remove("has-image");
  els.comparisonStage.classList.remove("is-hovering");
  setComparePosition(50);
  setCompareZoom(collectSettings().compareZoom);
  els.resultCard.hidden = resultItems().length === 0;
  els.resultBadge.textContent = "Not generated";
  els.resultSize.textContent = "--";
  els.resultDimensions.textContent = "--";
  els.compressionRatio.textContent = "--";
  els.attemptCount.textContent = "--";
  els.finalQuality.textContent = "--";
  els.targetDelta.textContent = "--";
}

function getRetainedBytes() {
  return state.items.reduce((sum, item) => {
    const resultSize = item.result?.blob?.size || 0;
    return sum + item.file.size + resultSize;
  }, 0);
}

function updateMemoryUsage() {
  els.memoryUsage.textContent = formatBytes(getRetainedBytes());
  if (performance.memory) {
    els.heapUsage.textContent = `${formatBytes(performance.memory.usedJSHeapSize)} / ${formatBytes(performance.memory.jsHeapSizeLimit)}`;
  } else {
    els.heapUsage.textContent = "Browser unavailable";
  }
}

async function loadImage(file) {
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.decoding = "async";
  const loaded = new Promise((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("The image could not be read. Check that your browser supports this file format."));
  });
  image.src = url;
  await loaded;
  return { image, url, width: image.naturalWidth, height: image.naturalHeight };
}

function updateOriginalStats(item) {
  if (!item) {
    els.originalPreview.removeAttribute("src");
    els.dropZone.classList.remove("has-image");
    els.originalSize.textContent = "--";
    els.originalDimensions.textContent = "--";
    els.originalFormat.textContent = "--";
    return;
  }

  els.originalPreview.src = item.url;
  els.dropZone.classList.add("has-image");
  els.originalSize.textContent = formatBytes(item.file.size);
  els.originalDimensions.textContent = `${item.width} × ${item.height}`;
  els.originalFormat.textContent = item.file.type || "Unknown";
}

function updateQueueBadges() {
  const selectedCount = selectedItems().length;
  if (state.items.length === 0) {
    els.originalBadge.textContent = "Waiting for upload";
  } else {
    els.originalBadge.textContent = `${state.items.length} uploaded · ${selectedCount} selected`;
  }
  els.compressButton.disabled = selectedCount === 0;
  els.selectAllButton.textContent = selectedCount === state.items.length && state.items.length > 0 ? "Clear all" : "Select all";

  const readyCount = resultItems().length;
  els.resultCount.textContent = `${readyCount} ready`;
  els.resultBadge.textContent = readyCount > 0 ? `${readyCount} ready` : "Not generated";
}

function createThumbButton(item, mode) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "thumb-card";
  button.classList.toggle("is-active", mode === "original" ? item.id === state.activeOriginalId : item.id === state.activeResultId);
  button.dataset.id = String(item.id);

  const img = document.createElement("img");
  img.src = mode === "original" ? item.url : item.resultUrl;
  img.alt = item.file.name;

  const name = document.createElement("span");
  name.className = "thumb-name";
  name.textContent = item.file.name;

  const meta = document.createElement("span");
  meta.className = "thumb-meta";
  meta.textContent = mode === "original"
    ? formatBytes(item.file.size)
    : formatBytes(item.result.blob.size);

  button.append(img, name, meta);

  if (mode === "original") {
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = item.selected;
    checkbox.setAttribute("aria-label", `Select ${item.file.name} for compression`);
    checkbox.addEventListener("click", (event) => event.stopPropagation());
    checkbox.addEventListener("change", () => {
      item.selected = checkbox.checked;
      renderOriginalQueue();
      updateQueueBadges();
      setStatus(`${selectedItems().length} image${selectedItems().length === 1 ? "" : "s"} selected for compression.`);
    });
    button.append(checkbox);
  }

  button.addEventListener("click", () => {
    if (mode === "original") {
      selectOriginal(item.id);
    } else {
      selectResult(item.id);
    }
  });

  return button;
}

function renderOriginalQueue() {
  els.originalQueue.replaceChildren(...state.items.map((item) => createThumbButton(item, "original")));
}

function renderResultQueue() {
  const items = resultItems();
  els.resultQueue.replaceChildren(...items.map((item) => createThumbButton(item, "result")));
  els.resultCard.hidden = items.length === 0;
  updateQueueBadges();
}

function selectOriginal(id) {
  const item = findItem(id);
  if (!item) return;
  state.activeOriginalId = id;
  updateOriginalStats(item);
  renderOriginalQueue();
}

function selectResult(id) {
  const item = findItem(id);
  if (!item || !item.result) return;
  state.activeResultId = id;
  state.activeOriginalId = id;
  updateOriginalStats(item);
  renderOriginalQueue();
  renderResultQueue();

  els.resultPreview.src = item.resultUrl;
  els.compareOriginalPreview.src = item.url;
  els.comparisonStage.classList.add("has-image");
  setComparePosition(50);
  setCompareZoom(collectSettings().compareZoom);
  els.resultCard.hidden = false;
  els.resultBadge.textContent = item.result.mimeType.replace("image/", "").toUpperCase();
  els.resultSize.textContent = formatBytes(item.result.blob.size);
  els.resultDimensions.textContent = `${item.result.width} × ${item.result.height}`;

  const savedRatio = Math.max(0, 1 - item.result.blob.size / item.file.size);
  els.compressionRatio.textContent = `${(savedRatio * 100).toFixed(1)}%`;
  els.attemptCount.textContent = String(item.result.attempts);
  els.finalQuality.textContent = lossyFormats.has(item.result.mimeType) && item.result.quality
    ? `${Math.round(item.result.quality * 100)}`
    : "Not adjustable";

  const delta = item.result.blob.size - item.result.targetBytes;
  const deltaPercent = (delta / item.result.targetBytes) * 100;
  els.targetDelta.textContent = `${delta >= 0 ? "+" : ""}${formatBytes(Math.abs(delta))} (${deltaPercent.toFixed(1)}%)`;
}

async function handleFiles(files) {
  const imageFiles = [...files].filter((file) => file.type.startsWith("image/"));
  if (imageFiles.length === 0) {
    setStatus("Choose one or more image files supported by your browser.", "error");
    return;
  }

  resetZipDownload();
  const loadedItems = [];
  for (const file of imageFiles) {
    try {
      const input = await loadImage(file);
      loadedItems.push({
        id: state.nextId,
        file,
        image: input.image,
        url: input.url,
        width: input.width,
        height: input.height,
        selected: true,
        result: null,
        resultUrl: "",
      });
      state.nextId += 1;
    } catch (error) {
      setStatus(`${file.name}: ${error.message}`, "error");
    }
  }

  if (loadedItems.length === 0) return;
  state.items.push(...loadedItems);
  if (!state.activeOriginalId) state.activeOriginalId = loadedItems[0].id;
  renderOriginalQueue();
  updateQueueBadges();
  selectOriginal(state.activeOriginalId);
  setStatus(`${loadedItems.length} image${loadedItems.length === 1 ? "" : "s"} added. All new images are selected by default.`);
  updateMemoryUsage();
}

function fitDimensions(width, height, maxWidth, maxHeight) {
  const ratio = Math.min(1, maxWidth / width, maxHeight / height);
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

function makeCanvas(source, width, height, mimeType, backgroundColor) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: mimeType !== "image/jpeg" });

  if (mimeType === "image/jpeg") {
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, width, height);
  return canvas;
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("This browser could not generate the selected output format."));
      },
      mimeType,
      quality,
    );
  });
}

async function encodeImage(source, dimensions, options, quality) {
  const canvas = makeCanvas(
    source,
    dimensions.width,
    dimensions.height,
    options.mimeType,
    options.backgroundColor,
  );
  const blob = await canvasToBlob(canvas, options.mimeType, quality);
  return { blob, width: dimensions.width, height: dimensions.height, quality };
}

function resultScore(blobSize, targetBytes) {
  return Math.abs(blobSize - targetBytes);
}

async function searchQuality(source, dimensions, options) {
  let low = options.qualityMin / 100;
  let high = options.qualityMax / 100;
  let best = null;
  let smallest = null;
  let attempts = 0;

  for (let i = 0; i < options.qualityIterations; i += 1) {
    const quality = (low + high) / 2;
    const encoded = await encodeImage(source, dimensions, options, quality);
    attempts += 1;

    if (!best || resultScore(encoded.blob.size, options.targetBytes) < resultScore(best.blob.size, options.targetBytes)) {
      best = encoded;
    }
    if (!smallest || encoded.blob.size < smallest.blob.size) {
      smallest = encoded;
    }

    const deltaRatio = Math.abs(encoded.blob.size - options.targetBytes) / options.targetBytes;
    if (deltaRatio <= options.toleranceRatio) {
      return { best: encoded, smallest, attempts, withinTolerance: true };
    }

    if (encoded.blob.size > options.targetBytes) {
      high = quality;
    } else {
      low = quality;
    }
  }

  return { best, smallest, attempts, withinTolerance: false };
}

async function searchPngSize(source, initialDimensions, options) {
  let dimensions = { ...initialDimensions };
  let best = null;
  let attempts = 0;

  for (let i = 0; i < options.resizeIterations; i += 1) {
    const encoded = await encodeImage(source, dimensions, options);
    attempts += 1;

    if (!best || resultScore(encoded.blob.size, options.targetBytes) < resultScore(best.blob.size, options.targetBytes)) {
      best = encoded;
    }

    const deltaRatio = Math.abs(encoded.blob.size - options.targetBytes) / options.targetBytes;
    if (deltaRatio <= options.toleranceRatio || options.preserveSize) {
      return { ...best, attempts, warning: deltaRatio <= options.toleranceRatio ? "" : "PNG quality cannot be adjusted directly in the browser. This is the closest result at the current dimensions." };
    }

    if (encoded.blob.size <= options.targetBytes) {
      return { ...best, attempts, warning: "PNG mainly relies on resizing to approach the target size and cannot be tuned as precisely as JPEG or WebP." };
    }

    const scale = Math.max(0.25, Math.min(0.92, Math.sqrt(options.targetBytes / encoded.blob.size) * 0.96));
    dimensions = {
      width: Math.max(16, Math.round(dimensions.width * scale)),
      height: Math.max(16, Math.round(dimensions.height * scale)),
    };
  }

  return { ...best, attempts, warning: "The target size is very small. PNG resizing was attempted, but the result may still not be exact." };
}

async function compressImage(imageInput, options) {
  let dimensions = options.preserveSize
    ? { width: imageInput.width, height: imageInput.height }
    : fitDimensions(imageInput.width, imageInput.height, options.maxWidth, options.maxHeight);

  if (options.mimeType === "image/png") {
    return searchPngSize(imageInput.image, dimensions, options);
  }

  let best = null;
  let totalAttempts = 0;
  let warning = "";

  for (let resizePass = 0; resizePass < options.resizeIterations; resizePass += 1) {
    const searched = await searchQuality(imageInput.image, dimensions, options);
    totalAttempts += searched.attempts;

    if (!best || resultScore(searched.best.blob.size, options.targetBytes) < resultScore(best.blob.size, options.targetBytes)) {
      best = searched.best;
    }

    if (searched.withinTolerance) {
      return { ...searched.best, attempts: totalAttempts, warning };
    }

    const minStillTooLarge = searched.smallest.blob.size > options.targetBytes;
    if (options.preserveSize || !minStillTooLarge) {
      if (options.preserveSize && minStillTooLarge) {
        warning = "The target size cannot be reached while preserving dimensions. Lower the minimum quality or allow resizing.";
      }
      return { ...best, attempts: totalAttempts, warning };
    }

    const scale = Math.max(0.25, Math.min(0.92, Math.sqrt(options.targetBytes / searched.smallest.blob.size) * 0.96));
    dimensions = {
      width: Math.max(16, Math.round(dimensions.width * scale)),
      height: Math.max(16, Math.round(dimensions.height * scale)),
    };
    warning = "The target size is small, so the image dimensions were reduced in addition to quality compression.";
  }

  return { ...best, attempts: totalAttempts, warning: warning || "The target size is very small. The closest available result was returned." };
}

function collectOptions() {
  let qualityMin = Number(els.qualityMin.value);
  let qualityMax = Number(els.qualityMax.value);
  if (qualityMin > qualityMax) {
    [qualityMin, qualityMax] = [qualityMax, qualityMin];
  }

  return {
    targetBytes: getTargetBytes(),
    mimeType: getSelectedFormat(),
    qualityMin,
    qualityMax,
    preserveSize: els.preserveSize.checked,
    maxWidth: Math.max(16, Number(els.maxWidth.value || 16)),
    maxHeight: Math.max(16, Number(els.maxHeight.value || 16)),
    toleranceRatio: Math.max(1, Number(els.tolerance.value || 5)) / 100,
    backgroundColor: els.backgroundColor.value || "#ffffff",
    qualityIterations: 12,
    resizeIterations: 8,
  };
}

function makeDownloadName(fileName, mimeType) {
  const extension = formatExtensions[mimeType] || "img";
  const cleanName = fileName.replace(/\.[^.]+$/, "");
  return `${cleanName || "image"}-compressed.${extension}`;
}

async function prepareZipDownload() {
  resetZipDownload();
  const files = resultItems().map((item) => ({
    name: `compressed/${item.result.downloadName}`,
    blob: item.result.blob,
  }));
  if (files.length === 0) return;
  const zipBlob = await createZip(files);
  state.zipUrl = URL.createObjectURL(zipBlob);
  els.downloadButton.href = state.zipUrl;
  els.downloadButton.download = "compressed-images.zip";
  els.downloadButton.classList.remove("disabled");
}

async function runCompression(event) {
  event.preventDefault();
  const queue = selectedItems();
  if (queue.length === 0) {
    setStatus("Select at least one image to compress.", "error");
    return;
  }

  resetZipDownload();
  const options = collectOptions();
  els.compressButton.disabled = true;
  els.compressButton.textContent = "Processing";

  let firstResultId = null;
  let totalAttempts = 0;
  let latestWarning = "";

  try {
    for (let index = 0; index < queue.length; index += 1) {
      const item = queue[index];
      setStatus(`Compressing ${index + 1} of ${queue.length}: ${item.file.name}`);
      const result = await compressImage(item, options);
      totalAttempts += result.attempts;
      latestWarning = result.warning || latestWarning;

      if (item.resultUrl) URL.revokeObjectURL(item.resultUrl);
      item.resultUrl = URL.createObjectURL(result.blob);
      item.result = {
        ...result,
        mimeType: options.mimeType,
        targetBytes: options.targetBytes,
        downloadName: makeDownloadName(item.file.name, options.mimeType),
      };
      firstResultId ||= item.id;
      renderResultQueue();
      updateMemoryUsage();
      await new Promise((resolve) => setTimeout(resolve, 0));
    }

    if (firstResultId) selectResult(firstResultId);
    els.attemptCount.textContent = String(totalAttempts);
    await prepareZipDownload();
    updateMemoryUsage();

    if (latestWarning) {
      setStatus(`Compression complete. ${latestWarning}`, "warning");
    } else {
      setStatus(`Compression complete. ${queue.length} image${queue.length === 1 ? "" : "s"} ready in the ZIP download.`);
    }
  } catch (error) {
    setStatus(error.message, "error");
  } finally {
    els.compressButton.disabled = selectedItems().length === 0;
    els.compressButton.textContent = "Compress Selected";
  }
}

function crc32(bytes) {
  let crc = -1;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ bytes[i]) & 0xff];
  }
  return (crc ^ -1) >>> 0;
}

function writeUint16(view, offset, value) {
  view.setUint16(offset, value, true);
}

function writeUint32(view, offset, value) {
  view.setUint32(offset, value, true);
}

function dosTimeDate(date = new Date()) {
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const dosDate = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { time, date: dosDate };
}

async function createZip(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  const stamp = dosTimeDate();

  for (const file of files) {
    const nameBytes = textEncoder.encode(file.name);
    const data = new Uint8Array(await file.blob.arrayBuffer());
    const crc = crc32(data);

    const localHeader = new ArrayBuffer(30 + nameBytes.length);
    const localView = new DataView(localHeader);
    writeUint32(localView, 0, 0x04034b50);
    writeUint16(localView, 4, 20);
    writeUint16(localView, 6, 0);
    writeUint16(localView, 8, 0);
    writeUint16(localView, 10, stamp.time);
    writeUint16(localView, 12, stamp.date);
    writeUint32(localView, 14, crc);
    writeUint32(localView, 18, data.length);
    writeUint32(localView, 22, data.length);
    writeUint16(localView, 26, nameBytes.length);
    writeUint16(localView, 28, 0);
    new Uint8Array(localHeader, 30).set(nameBytes);
    localParts.push(localHeader, data);

    const centralHeader = new ArrayBuffer(46 + nameBytes.length);
    const centralView = new DataView(centralHeader);
    writeUint32(centralView, 0, 0x02014b50);
    writeUint16(centralView, 4, 20);
    writeUint16(centralView, 6, 20);
    writeUint16(centralView, 8, 0);
    writeUint16(centralView, 10, 0);
    writeUint16(centralView, 12, stamp.time);
    writeUint16(centralView, 14, stamp.date);
    writeUint32(centralView, 16, crc);
    writeUint32(centralView, 20, data.length);
    writeUint32(centralView, 24, data.length);
    writeUint16(centralView, 28, nameBytes.length);
    writeUint16(centralView, 30, 0);
    writeUint16(centralView, 32, 0);
    writeUint16(centralView, 34, 0);
    writeUint16(centralView, 36, 0);
    writeUint32(centralView, 38, 0);
    writeUint32(centralView, 42, offset);
    new Uint8Array(centralHeader, 46).set(nameBytes);
    centralParts.push(centralHeader);

    offset += localHeader.byteLength + data.byteLength;
  }

  const centralSize = centralParts.reduce((sum, part) => sum + part.byteLength, 0);
  const end = new ArrayBuffer(22);
  const endView = new DataView(end);
  writeUint32(endView, 0, 0x06054b50);
  writeUint16(endView, 4, 0);
  writeUint16(endView, 6, 0);
  writeUint16(endView, 8, files.length);
  writeUint16(endView, 10, files.length);
  writeUint32(endView, 12, centralSize);
  writeUint32(endView, 16, offset);
  writeUint16(endView, 20, 0);

  return new Blob([...localParts, ...centralParts, end], { type: "application/zip" });
}

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let value = i;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[i] = value >>> 0;
  }
  return table;
})();

els.dropZone.addEventListener("click", () => els.fileInput.click());
els.dropZone.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    els.fileInput.click();
  }
});

els.dropZone.addEventListener("dragover", (event) => {
  event.preventDefault();
  els.dropZone.classList.add("is-dragging");
});

els.dropZone.addEventListener("dragleave", () => {
  els.dropZone.classList.remove("is-dragging");
});

els.dropZone.addEventListener("drop", (event) => {
  event.preventDefault();
  els.dropZone.classList.remove("is-dragging");
  handleFiles(event.dataTransfer.files);
});

els.fileInput.addEventListener("change", () => {
  handleFiles(els.fileInput.files);
  els.fileInput.value = "";
});

els.selectAllButton.addEventListener("click", () => {
  const shouldSelect = selectedItems().length !== state.items.length;
  state.items.forEach((item) => {
    item.selected = shouldSelect;
  });
  renderOriginalQueue();
  updateQueueBadges();
});

els.resetButton.addEventListener("click", () => {
  resetApp();
});

els.clearMemoryButton.addEventListener("click", () => {
  releaseResultMemory();
  setStatus("Generated results and ZIP memory were cleared. Uploaded originals are still available.");
});

els.factoryResetButton.addEventListener("click", () => {
  factoryResetSettings();
});

[
  els.qualityMin,
  els.qualityMax,
  els.tolerance,
].forEach((control) => {
  control.addEventListener("input", () => {
    updateControlLabels();
    saveSettings();
  });
});

els.targetSlider.addEventListener("input", () => {
  setTargetFromKilobytes(Number(els.targetSlider.value));
  saveSettings();
});

els.presetButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setTargetFromPreset(button);
    saveSettings();
  });
});

els.advancedToggle.addEventListener("click", () => {
  const expanded = els.advancedToggle.getAttribute("aria-expanded") === "true";
  els.advancedToggle.setAttribute("aria-expanded", String(!expanded));
  els.advancedBody.hidden = expanded;
  saveSettings();
});

[
  els.preserveSize,
  els.maxWidth,
  els.maxHeight,
  els.backgroundColor,
].forEach((control) => {
  control.addEventListener("input", saveSettings);
  control.addEventListener("change", saveSettings);
});

els.form.querySelectorAll('input[name="format"]').forEach((control) => {
  control.addEventListener("change", saveSettings);
});

function updateCompareOrigin(event) {
  const rect = els.comparisonStage.getBoundingClientRect();
  const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
  const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
  els.comparisonStage.style.setProperty("--compare-origin-x", `${x}%`);
  els.comparisonStage.style.setProperty("--compare-origin-y", `${y}%`);
}

els.comparisonStage.addEventListener("pointerenter", (event) => {
  if (!els.comparisonStage.classList.contains("has-image")) return;
  els.comparisonStage.classList.add("is-hovering");
  updateCompareOrigin(event);
});

els.comparisonStage.addEventListener("pointermove", (event) => {
  if (!els.comparisonStage.classList.contains("has-image")) return;
  updateCompareOrigin(event);
});

els.comparisonStage.addEventListener("pointerleave", () => {
  els.comparisonStage.classList.remove("is-hovering");
});

els.compareSlider.addEventListener("input", () => {
  setComparePosition(Number(els.compareSlider.value));
});

els.zoomButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setCompareZoom(Number(button.dataset.zoom));
    saveSettings();
  });
});

els.form.addEventListener("submit", runCompression);
applySettings(readSavedSettings());
updateQueueBadges();
updateMemoryUsage();
setInterval(updateMemoryUsage, 1000);
