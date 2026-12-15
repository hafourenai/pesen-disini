const GAS_URL = "https://script.google.com/macros/s/AKfycby8zw5RffYJnqr_BOt-WUL3ddwG1Tchx2reHM1BTRagcKFa8LL9yYAuwap3r1PfqGo/exec";
const TAX_RATE = 0.10;
const TARGET_SUBTOTAL = 50000;
const TARGET_FINAL = 55000;
const MAX_PROOF_BYTES = 5 * 1024 * 1024; // 5 MB batas sebelum kompresi
const MAX_PDF_BYTES = 3 * 1024 * 1024;   // 3 MB batas untuk PDF

const makananMenu = [
  { nama: "Indomie Goreng Telur", harga: 20000 },
  { nama: "Ramen Spicy", harga: 25000 },
  { nama: "Ramen Creamy", harga: 25000 },
  { nama: "Nasi Goreng", harga: 28000 },
  { nama: "Mie Goreng Frekuensi", harga: 28000 },
  { nama: "Kwetiau Goreng", harga: 28000 },
  { nama: "Chicken Katsu", harga: 30000 },
  { nama: "Chicken Teriyaki", harga: 30000 },
  { nama: "Sate Taichan", harga: 30000 },
  { nama: "Nasi Ayam Rica", harga: 35000 },
  { nama: "Nasi Tuna Rica", harga: 35000 },
  { nama: "Nasi Ayam Lengkuas", harga: 35000 },
  { nama: "Nasi Paru Lengkuas", harga: 35000 },
  { nama: "Mie Ayam Chili Oil", harga: 35000 },
  { nama: "Burger & Kentang", harga: 35000 },
  { nama: "Dry Beef Ramen", harga: 40000 }
];

const minumanMenu = [
  { nama: "Air Mineral", harga: 10000 },
  { nama: "Ice/Hot Tea", harga: 15000 },
  { nama: "Ice/Hot Lemon Tea", harga: 20000 },
  { nama: "Ice/Hot Tea Jumbo", harga: 20000 },
  { nama: "Jeruk Panas", harga: 20000 },
  { nama: "Honey Lemon Ginger Tea", harga: 22000 },
  { nama: "Kopi Sinyal", harga: 25000 },
  { nama: "Ice/Hot Café Latte", harga: 25000 },
  { nama: "Ice/Hot Cappucino", harga: 25000 },
  { nama: "Vietnam Drip", harga: 25000 },
  { nama: "Ice/Hot Tea 1 Liter", harga: 25000 },
  { nama: "Kopi Gelombang", harga: 30000 },
  { nama: "Ice/Hot Mocchacino", harga: 30000 },
  { nama: "Coffee Rum Latte", harga: 30000 }
];

const el = {
  form: document.getElementById("orderForm"),
  nama: document.getElementById("nama"),
  autocompleteList: document.getElementById("autocomplete-list"),
  nameStatus: document.getElementById("name-status"),
  nameListMessage: document.getElementById("name-list-message"),
  retryNameList: document.getElementById("retry-name-list"),
  food: document.getElementById("makanan"),
  drink: document.getElementById("minuman"),
  recommendation: document.getElementById("recommendation-box"),
  proofInput: document.getElementById("bukti-bayar"),
  uploadZone: document.getElementById("upload-zone"),
  uploadEmpty: document.getElementById("upload-empty"),
  uploadPreview: document.getElementById("upload-preview"),
  uploadThumb: document.getElementById("upload-thumb"),
  uploadFilename: document.getElementById("upload-filename"),
  uploadFilesize: document.getElementById("upload-filesize"),
  removeProof: document.getElementById("remove-proof"),
  proofStatus: document.getElementById("proof-status"),
  summaryName: document.getElementById("summary-name"),
  summaryFood: document.getElementById("summary-food"),
  summaryDrink: document.getElementById("summary-drink"),
  summaryProof: document.getElementById("summary-proof"),
  status: document.getElementById("status-target"),
  slide: document.getElementById("slide-submit"),
  knob: document.getElementById("slide-knob"),
  slideLabel: document.getElementById("slide-label"),
  nameSkeleton: document.getElementById("name-skeleton"),
  nameLoadingSr: document.getElementById("name-loading-sr"),
  pairingAlert: document.getElementById("pairing-alert"),
  pairingAlertText: document.getElementById("pairing-alert-text"),
  message: document.getElementById("form-message"),
  reset: document.getElementById("resetChoices"),
  posterPreview: document.querySelector(".poster-preview"),
  posterTabs: [...document.querySelectorAll(".poster-tab")],
  dialog: document.getElementById("poster-dialog"),
  dialogImage: document.querySelector("#poster-dialog img")
};

let pesertaDaftar = [];
let isLoadingPeserta = true;
let matchedPeserta = null;
let proofPayload = null; // { base64, mime, name, sizeLabel, previewUrl }
let isProcessingProof = false;
let slideEnabled = false;
let slideBusy = false;
let slideDragging = false;
let slideStartX = 0;
let slideX = 0;

const DEFAULT_ALERT_HTML = "<strong>Paket harus sesuai rekomendasi.</strong> Pilih makanan dulu, minuman otomatis menyesuaikan, atau sebaliknya. Mau ganti prioritas? Tekan Reset pilihan.";

// ---------- Alert pairing ----------
function setPairingAlert(type, message) {
  el.pairingAlert.classList.toggle("is-warning", type === "warning");
  el.pairingAlertText.replaceChildren();
  if (type === "default") {
    el.pairingAlertText.innerHTML = DEFAULT_ALERT_HTML;
    return;
  }
  const strong = document.createElement("strong");
  strong.textContent = message.title;
  el.pairingAlertText.append(strong, ` ${message.body}`);
}

// ---------- Slide to send ----------
function slideMax() {
  const knobW = el.knob.offsetWidth;
  const pad = parseFloat(getComputedStyle(el.slide).getPropertyValue("--pad")) || 3.5;
  return Math.max(0, el.slide.clientWidth - knobW - pad * 2);
}

function setSlideX(x) {
  slideX = x;
  const max = slideMax();
  el.slide.style.setProperty("--x", `${x}px`);
  el.slide.style.setProperty("--p", max ? String(Math.min(1, x / max)) : "0");
}

function setSlideEnabled(enabled) {
  slideEnabled = enabled;
  el.slide.classList.toggle("is-disabled", !enabled);
  el.slide.setAttribute("aria-disabled", String(!enabled));
  el.knob.setAttribute("aria-disabled", String(!enabled));
}

function shakeSlide() {
  el.slide.classList.remove("is-shake");
  void el.slide.offsetWidth;
  el.slide.classList.add("is-shake");
}

async function completeSlide() {
  if (slideBusy) return;
  if (!slideEnabled) {
    shakeSlide();
    setMessage("Lengkapi nama, pasangan menu yang sesuai, dan bukti pembayaran sebelum mengirim.", "error");
    setSlideX(0);
    return;
  }
  slideBusy = true;
  setSlideX(slideMax());
  el.slide.classList.add("is-sending");
  el.slide.setAttribute("aria-busy", "true");
  el.slideLabel.textContent = "Mengunggah & mengirim";
  try {
    await submitOrder();
  } finally {
    slideBusy = false;
    el.slide.classList.remove("is-sending");
    el.slide.removeAttribute("aria-busy");
    el.slideLabel.textContent = "Geser untuk kirim pesanan";
    setSlideX(0);
    updateSummary();
  }
}

function onKnobDown(event) {
  if (slideBusy) return;
  if (!slideEnabled) {
    shakeSlide();
    setMessage("Lengkapi nama, pasangan menu yang sesuai, dan bukti pembayaran sebelum mengirim.", "error");
    return;
  }
  slideDragging = true;
  slideStartX = event.clientX - slideX;
  el.slide.classList.add("is-dragging");
  el.knob.setPointerCapture(event.pointerId);
}

function onKnobMove(event) {
  if (!slideDragging) return;
  setSlideX(Math.min(Math.max(0, event.clientX - slideStartX), slideMax()));
}

function onKnobUp() {
  if (!slideDragging) return;
  slideDragging = false;
  el.slide.classList.remove("is-dragging");
  if (slideMax() > 0 && slideX >= slideMax() * 0.88) {
    completeSlide();
  } else {
    setSlideX(0);
  }
}

function onKnobKey(event) {
  if (["Enter", " ", "ArrowRight"].includes(event.key)) {
    event.preventDefault();
    if (event.type === "keydown" && !event.repeat) completeSlide();
  }
}

function findItem(menu, name) {
  return menu.find((item) => item.nama === name);
}

function findPeserta(inputName) {
  const normalized = inputName.trim().toLowerCase();
  return pesertaDaftar.find((p) => p.nama.toLowerCase() === normalized);
}

function validateNamaInput() {
  const inputValue = el.nama.value.trim();
  el.nameStatus.classList.remove("hidden", "valid", "invalid", "warning");

  if (!inputValue) {
    matchedPeserta = null;
    el.nameStatus.classList.add("hidden");
    updateSummary();
    return;
  }

  if (isLoadingPeserta) {
    el.nameStatus.textContent = "Tunggu, daftar peserta sedang dimuat...";
    el.nameStatus.classList.remove("hidden");
    el.nameStatus.classList.add("warning");
    matchedPeserta = null;
    updateSummary();
    return;
  }

  matchedPeserta = findPeserta(inputValue);

  if (matchedPeserta) {
    el.nameStatus.classList.remove("hidden");
    el.nameStatus.classList.add("valid");
    if (matchedPeserta.status === "Sudah") {
      const payInfo = matchedPeserta.status_pembayaran ? ` (${matchedPeserta.status_pembayaran})` : "";
      el.nameStatus.textContent = `Nama terdaftar — Kamu sudah pernah memesan${payInfo}. Mengirim ulang akan memperbarui pesanan & bukti bayarmu.`;
    } else {
      el.nameStatus.textContent = "Nama terdaftar";
    }
  } else {
    el.nameStatus.classList.remove("hidden");
    el.nameStatus.classList.add("invalid");
    el.nameStatus.textContent = "Nama tidak ditemukan di daftar kehadiran. Pastikan penulisan nama lengkap sudah sesuai, atau hubungi Aldi jika namamu belum terdaftar.";
  }
  updateSummary();
}

function showAutocompleteSuggestions() {
  const inputValue = el.nama.value.trim().toLowerCase();

  if (inputValue.length < 2 || isLoadingPeserta) {
    el.autocompleteList.classList.add("hidden");
    el.autocompleteList.replaceChildren();
    return;
  }

  const matches = pesertaDaftar.filter((p) => p.nama.toLowerCase().includes(inputValue));

  if (!matches.length) {
    el.autocompleteList.classList.add("hidden");
    el.autocompleteList.replaceChildren();
    return;
  }

  el.autocompleteList.replaceChildren();
  matches.forEach((peserta, index) => {
    const item = document.createElement("div");
    item.className = "autocomplete-item";
    item.setAttribute("role", "option");
    item.setAttribute("data-index", index);

    const nameSpan = document.createElement("span");
    nameSpan.className = "autocomplete-name";
    nameSpan.textContent = peserta.nama;

    const statusSpan = document.createElement("span");
    statusSpan.className = `autocomplete-status ${peserta.status === "Sudah" ? "sudah" : "belum"}`;
    statusSpan.textContent = peserta.status === "Sudah" ? "Sudah pesan" : "Belum pesan";

    item.append(nameSpan, statusSpan);
    item.addEventListener("click", () => selectAutocompleteName(peserta.nama));
    el.autocompleteList.append(item);
  });

  el.autocompleteList.classList.remove("hidden");
}

function selectAutocompleteName(nama) {
  el.nama.value = nama;
  el.autocompleteList.classList.add("hidden");
  el.autocompleteList.replaceChildren();
  validateNamaInput();
  el.nama.focus();
}

function handleAutocompleteKeydown(event) {
  const items = [...el.autocompleteList.querySelectorAll(".autocomplete-item")];
  if (!items.length) return;

  const currentIndex = items.findIndex((item) => item.classList.contains("active"));

  if (event.key === "ArrowDown") {
    event.preventDefault();
    const nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
    items.forEach((item, i) => item.classList.toggle("active", i === nextIndex));
    items[nextIndex]?.scrollIntoView({ block: "nearest" });
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    const prevIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
    items.forEach((item, i) => item.classList.toggle("active", i === prevIndex));
    items[prevIndex]?.scrollIntoView({ block: "nearest" });
  } else if (event.key === "Enter" && currentIndex >= 0) {
    event.preventDefault();
    const activeName = items[currentIndex]?.querySelector(".autocomplete-name")?.textContent;
    if (activeName) selectAutocompleteName(activeName);
  } else if (event.key === "Escape") {
    el.autocompleteList.classList.add("hidden");
    el.autocompleteList.replaceChildren();
  }
}

async function loadDaftarNama(preferredName = "") {
  isLoadingPeserta = true;
  matchedPeserta = null;
  el.nama.disabled = true;
  el.nameSkeleton.classList.remove("hidden");
  el.nameLoadingSr.textContent = "Memuat daftar peserta";
  el.nameListMessage.classList.add("hidden");
  el.nameStatus.classList.add("hidden");
  el.retryNameList.classList.add("hidden");

  try {
    const response = await fetch(GAS_URL, { method: "GET" });
    if (!response.ok) throw new Error("Daftar nama belum dapat dimuat.");
    const data = await response.json();
    if (data?.status !== "sukses" || !Array.isArray(data.peserta)) {
      throw new Error("Format daftar nama dari server tidak sesuai.");
    }
    pesertaDaftar = data.peserta.filter((item) => item && typeof item.nama === "string" && item.nama.trim());
    isLoadingPeserta = false;
    el.nama.disabled = false;
    el.nameSkeleton.classList.add("hidden");
    el.nameLoadingSr.textContent = "";
    el.nameListMessage.classList.add("hidden");

    if (preferredName) {
      el.nama.value = preferredName;
      validateNamaInput();
    }
  } catch (error) {
    isLoadingPeserta = false;
    el.nama.disabled = true;
    el.nameSkeleton.classList.add("hidden");
    el.nameLoadingSr.textContent = "";
    el.nameListMessage.textContent = "Tidak dapat memuat daftar peserta. Periksa koneksi lalu coba muat ulang.";
    el.nameListMessage.classList.remove("hidden");
    el.retryNameList.classList.remove("hidden");
  }
  updateSummary();
}

// ---------- Bukti pembayaran (tanpa API eksternal) ----------
function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function setProofStatus(text, type) {
  el.proofStatus.className = `name-status ${type}`;
  el.proofStatus.textContent = text;
}

function clearProofStatus() {
  el.proofStatus.className = "name-status hidden";
  el.proofStatus.textContent = "";
}

function clearProofFile() {
  if (proofPayload?.previewUrl) {
    URL.revokeObjectURL(proofPayload.previewUrl);
  }
  proofPayload = null;
  el.proofInput.value = "";
  el.uploadZone.classList.remove("has-file");
  el.uploadEmpty.classList.remove("hidden");
  el.uploadPreview.classList.add("hidden");
  el.uploadThumb.replaceChildren();
  el.uploadFilename.textContent = "";
  el.uploadFilesize.textContent = "";
  clearProofStatus();
  updateSummary();
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Gagal membaca file."));
    reader.readAsDataURL(file);
  });
}

function compressImageFile(file, maxDim = 1280, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      const base64 = dataUrl.split(",")[1] || "";
      const approxBytes = Math.round((base64.length * 3) / 4);
      resolve({ dataUrl, base64, mime: "image/jpeg", approxBytes });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("File gambar tidak dapat diproses."));
    };
    img.src = objectUrl;
  });
}

async function handleProofFile(file) {
  if (!file) return;
  clearMessage();
  clearProofStatus();

  const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"];
  if (!allowedTypes.includes(file.type)) {
    clearProofFile();
    setProofStatus("Format file tidak didukung. Gunakan JPG, PNG, WEBP, atau PDF.", "invalid");
    return;
  }

  if (file.size > MAX_PROOF_BYTES) {
    clearProofFile();
    setProofStatus("Ukuran file terlalu besar (maksimal 5 MB).", "invalid");
    return;
  }

  if (file.type === "application/pdf" && file.size > MAX_PDF_BYTES) {
    clearProofFile();
    setProofStatus("Ukuran file PDF maksimal 3 MB.", "invalid");
    return;
  }

  isProcessingProof = true;
  setProofStatus("Memproses file bukti pembayaran...", "warning");
  updateSummary();

  try {
    let base64 = "";
    let mime = file.type;
    let sizeLabel = formatBytes(file.size);
    let previewUrl = "";

    if (file.type === "application/pdf") {
      const dataUrl = await readFileAsDataUrl(file);
      base64 = String(dataUrl).split(",")[1] || "";
    } else {
      const compressed = await compressImageFile(file);
      base64 = compressed.base64;
      mime = compressed.mime;
      sizeLabel = `${formatBytes(compressed.approxBytes)} (siap kirim)`;
      previewUrl = URL.createObjectURL(file);
    }

    if (!base64) throw new Error("Data file kosong.");

    proofPayload = {
      base64,
      mime,
      name: file.name,
      sizeLabel,
      previewUrl
    };

    el.uploadThumb.replaceChildren();
    if (previewUrl) {
      const img = document.createElement("img");
      img.src = previewUrl;
      img.alt = `Pratinjau ${file.name}`;
      el.uploadThumb.append(img);
    } else {
      el.uploadThumb.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M9 14h6M9 17h4"/></svg>';
    }

    el.uploadFilename.textContent = file.name;
    el.uploadFilesize.textContent = sizeLabel;
    el.uploadZone.classList.add("has-file");
    el.uploadEmpty.classList.add("hidden");
    el.uploadPreview.classList.remove("hidden");
    setProofStatus("Bukti pembayaran siap dikirim bersama pesanan.", "valid");
  } catch (error) {
    clearProofFile();
    setProofStatus(error.message || "Gagal memproses bukti pembayaran.", "invalid");
  } finally {
    isProcessingProof = false;
    updateSummary();
  }
}

function makeOption(item) {
  const option = document.createElement("option");
  option.value = item.nama;
  option.textContent = item.nama;
  return option;
}

function fillSelect(select, menu, placeholder, selectedName = "") {
  select.replaceChildren(new Option(placeholder, ""));
  menu.forEach((item) => select.append(makeOption(item)));
  select.value = menu.some((item) => item.nama === selectedName) ? selectedName : "";
  refreshDropdown(select);
}

function getOrderName() {
  return matchedPeserta ? matchedPeserta.nama : "";
}

function getSelectedItems() {
  return {
    food: findItem(makananMenu, el.food.value),
    drink: findItem(minumanMenu, el.drink.value)
  };
}

function updateRecommendation(anchor) {
  const { food, drink } = getSelectedItems();
  if (!anchor || (anchor === "food" && !food) || (anchor === "drink" && !drink)) {
    el.recommendation.classList.add("hidden");
    el.recommendation.replaceChildren();
    return;
  }

  const source = anchor === "food" ? food : drink;
  const oppositeMenu = anchor === "food" ? minumanMenu : makananMenu;
  const matches = oppositeMenu.filter((item) => source.harga + item.harga === TARGET_SUBTOTAL);
  const targetLabel = anchor === "food" ? "minuman" : "makanan";

  el.recommendation.classList.remove("hidden");
  if (matches.length) {
    const lead = document.createTextNode(`${source.nama} cocok dipasangkan dengan `);
    const matchNames = matches.map((item) => item.nama).join(", ");
    const strong = document.createElement("strong");
    strong.textContent = matchNames;
    const tail = document.createTextNode(" sebagai pasangan menu yang sesuai.");
    el.recommendation.replaceChildren(lead, strong, tail);
  } else {
    el.recommendation.textContent = `Belum ada ${targetLabel} yang dapat dipasangkan dengan ${source.nama}. Coba pilihan lain.`;
  }
}

function updateSummary() {
  const { food, drink } = getSelectedItems();
  const name = getOrderName();
  el.summaryName.textContent = name || "—";
  el.summaryFood.textContent = food?.nama || "—";
  el.summaryDrink.textContent = drink?.nama || "—";
  el.summaryProof.textContent = proofPayload ? proofPayload.name : "Belum diunggah";

  const subtotal = (food?.harga || 0) + (drink?.harga || 0);
  const isMenuValid = Boolean(name && food && drink && matchedPeserta) &&
    subtotal === TARGET_SUBTOTAL &&
    Math.round(subtotal * TAX_RATE) === 5000 &&
    subtotal + Math.round(subtotal * TAX_RATE) === TARGET_FINAL &&
    !isLoadingPeserta;
  const hasProof = Boolean(proofPayload && proofPayload.base64) && !isProcessingProof;
  const isValid = isMenuValid && hasProof;

  el.status.classList.remove("ok", "error");
  if (isValid) {
    el.status.classList.add("ok");
    el.status.textContent = "Paket & bukti bayar siap dikirim";
  } else if (isMenuValid && !hasProof) {
    el.status.textContent = isProcessingProof
      ? "Memproses bukti pembayaran..."
      : "Unggah bukti pembayaran untuk melanjutkan";
  } else if (food && drink) {
    el.status.classList.add("error");
    el.status.textContent = "Paket belum sesuai kriteria. Pilih pasangan menu yang tepat";
  } else if (food || drink) {
    el.status.textContent = "Pilih satu makanan dan satu minuman";
  } else {
    el.status.textContent = "Pilih makanan, minuman, dan bukti bayar";
  }
  setSlideEnabled(isValid && !slideBusy);
  return isValid;
}

function setMessage(message, type) {
  el.message.textContent = message;
  el.message.className = `form-message ${type}`;
}

function clearMessage() {
  el.message.textContent = "";
  el.message.className = "form-message hidden";
}

// ---------- Prioritas & penyaringan menu ----------
let anchor = ""; // "food" | "drink" | "" — pilihan pertama mengunci prioritas

function handleChange(kind) {
  const isFood = kind === "food";
  const sel = isFood ? el.food : el.drink;
  const other = isFood ? el.drink : el.food;
  const selMenu = isFood ? makananMenu : minumanMenu;
  const otherMenu = isFood ? minumanMenu : makananMenu;
  const otherPlaceholder = isFood ? "Pilih minuman" : "Pilih makanan";
  const otherNoun = isFood ? "Minuman" : "Makanan";
  const selNoun = isFood ? "makanan" : "minuman";
  const item = findItem(selMenu, sel.value);

  if (!item) { resetChoices(); return; }

  // Pilihan di daftar yang sudah disaring: tidak mengubah prioritas
  if (anchor && anchor !== kind) {
    clearMessage();
    updateSummary();
    return;
  }

  anchor = kind;
  const previousOther = other.value;
  const valid = otherMenu.filter((m) => item.harga + m.harga === TARGET_SUBTOTAL);
  fillSelect(other, valid, otherPlaceholder, previousOther);
  setDropdownFiltered(other, true);
  updateRecommendation(kind);

  if (previousOther && other.value === "") {
    setPairingAlert("warning", {
      title: `${otherNoun} dikosongkan.`,
      body: `${previousOther} tidak cocok dengan ${item.nama}. Pilih ulang dari daftar yang sudah disaring.`
    });
  } else {
    setPairingAlert("info", {
      title: `Kamu memprioritaskan ${selNoun}.`,
      body: `Daftar ${otherNoun.toLowerCase()} sudah disaring, hanya yang cocok yang tampil. Tekan reset untuk mengubah prioritas`
    });
  }
  clearMessage();
  updateSummary();
}

function selectFood() { handleChange("food"); }
function selectDrink() { handleChange("drink"); }

function resetChoices() {
  anchor = "";
  fillSelect(el.food, makananMenu, "Pilih makanan");
  fillSelect(el.drink, minumanMenu, "Pilih minuman");
  setDropdownFiltered(el.food, false);
  setDropdownFiltered(el.drink, false);
  updateRecommendation("");
  setPairingAlert("default");
  clearMessage();
  updateSummary();
}

// ---------- Dropdown kustom beranimasi ----------
const dropdowns = new Map();
const CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

function createDropdown(select) {
  const group = select.closest(".form-group");
  const label = group.querySelector("label");
  label.id = `${select.id}-label`;

  const wrap = document.createElement("div");
  wrap.className = "dropdown";

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "dropdown-trigger";
  trigger.id = `${select.id}-trigger`;
  trigger.setAttribute("role", "combobox");
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-controls", `${select.id}-menu`);

  const valueEl = document.createElement("span");
  valueEl.className = "dropdown-value";
  valueEl.id = `${select.id}-value`;
  const tag = document.createElement("span");
  tag.className = "dropdown-tag";
  tag.textContent = "Cocok";
  const chevron = document.createElement("span");
  chevron.className = "dropdown-chevron";
  chevron.innerHTML = CHEVRON;
  trigger.append(valueEl, tag, chevron);
  trigger.setAttribute("aria-labelledby", `${label.id} ${valueEl.id}`);

  const menu = document.createElement("ul");
  menu.className = "dropdown-menu";
  menu.id = `${select.id}-menu`;
  menu.setAttribute("role", "listbox");
  menu.setAttribute("aria-labelledby", label.id);

  wrap.append(trigger, menu);
  select.classList.add("native-select");
  select.tabIndex = -1;
  select.setAttribute("aria-hidden", "true");
  select.after(wrap);

  const state = { select, wrap, trigger, valueEl, menu, active: -1, open: false };
  dropdowns.set(select, state);

  label.addEventListener("click", (event) => { event.preventDefault(); trigger.focus(); });
  trigger.addEventListener("click", () => (state.open ? closeDropdown(state) : openDropdown(state)));
  trigger.addEventListener("keydown", (event) => dropdownKeydown(event, state));
  menu.addEventListener("click", (event) => {
    const li = event.target.closest(".dropdown-item");
    if (li) chooseDropdown(state, li.dataset.value);
  });
  menu.addEventListener("pointermove", (event) => {
    const li = event.target.closest(".dropdown-item");
    if (li) setActive(state, Number(li.dataset.index), false);
  });
  refreshDropdown(select);
}

function dropdownItems(state) {
  return [...state.menu.querySelectorAll(".dropdown-item")];
}

function refreshDropdown(select) {
  const state = dropdowns.get(select);
  if (!state) return;
  const placeholder = select.options[0]?.textContent || "";
  const options = [...select.options].filter((o) => o.value !== "");
  state.menu.replaceChildren();
  options.forEach((option, index) => {
    const li = document.createElement("li");
    li.className = "dropdown-item";
    li.id = `${select.id}-opt-${index}`;
    li.setAttribute("role", "option");
    li.dataset.value = option.value;
    li.dataset.index = String(index);
    li.style.setProperty("--i", String(index));
    const selected = option.value === select.value;
    li.setAttribute("aria-selected", String(selected));
    const text = document.createElement("span");
    text.textContent = option.textContent;
    const check = document.createElement("span");
    check.className = "dropdown-check";
    check.innerHTML = CHECK;
    li.append(text, check);
    state.menu.append(li);
  });
  if (!options.length) {
    const empty = document.createElement("li");
    empty.className = "dropdown-empty";
    empty.setAttribute("role", "presentation");
    empty.textContent = "Tidak ada menu yang cocok";
    state.menu.append(empty);
  }
  const chosen = select.value ? select.selectedOptions[0]?.textContent : "";
  state.valueEl.textContent = chosen || placeholder;
  state.wrap.classList.toggle("has-value", Boolean(chosen));
  state.active = -1;
  state.trigger.removeAttribute("aria-activedescendant");
}

function setDropdownFiltered(select, filtered) {
  const state = dropdowns.get(select);
  if (!state) return;
  state.wrap.classList.toggle("is-filtered", filtered);
  state.wrap.classList.remove("is-flash");
  if (filtered) {
    void state.wrap.offsetWidth;
    state.wrap.classList.add("is-flash");
  }
}

function setActive(state, index, scroll = true) {
  const items = dropdownItems(state);
  items.forEach((item, i) => item.classList.toggle("is-active", i === index));
  state.active = index;
  const current = items[index];
  if (current) {
    state.trigger.setAttribute("aria-activedescendant", current.id);
    if (scroll) current.scrollIntoView({ block: "nearest" });
  } else {
    state.trigger.removeAttribute("aria-activedescendant");
  }
}

function openDropdown(state) {
  dropdowns.forEach((other) => { if (other !== state && other.open) closeDropdown(other); });
  if (state.select.disabled) return;
  const rect = state.trigger.getBoundingClientRect();
  const spaceBelow = window.innerHeight - rect.bottom;
  const spaceAbove = rect.top;
  state.wrap.classList.toggle("drop-up", spaceBelow < 270 && spaceAbove > spaceBelow);
  state.open = true;
  state.wrap.classList.add("is-open");
  state.trigger.setAttribute("aria-expanded", "true");
  const items = dropdownItems(state);
  const selectedIndex = items.findIndex((item) => item.getAttribute("aria-selected") === "true");
  setActive(state, selectedIndex >= 0 ? selectedIndex : (items.length ? 0 : -1));
}

function closeDropdown(state) {
  state.open = false;
  state.wrap.classList.remove("is-open");
  state.trigger.setAttribute("aria-expanded", "false");
  state.trigger.removeAttribute("aria-activedescendant");
}

function chooseDropdown(state, value) {
  state.select.value = value;
  refreshDropdown(state.select);
  closeDropdown(state);
  state.wrap.classList.remove("is-picked");
  void state.wrap.offsetWidth;
  state.wrap.classList.add("is-picked");
  state.select.dispatchEvent(new Event("change", { bubbles: true }));
  state.trigger.focus();
}

function dropdownKeydown(event, state) {
  const items = dropdownItems(state);
  const key = event.key;
  if (!state.open) {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(key)) {
      event.preventDefault();
      openDropdown(state);
    }
    return;
  }
  if (key === "ArrowDown") { event.preventDefault(); setActive(state, items.length ? (state.active + 1) % items.length : -1); }
  else if (key === "ArrowUp") { event.preventDefault(); setActive(state, items.length ? (state.active - 1 + items.length) % items.length : -1); }
  else if (key === "Home") { event.preventDefault(); setActive(state, 0); }
  else if (key === "End") { event.preventDefault(); setActive(state, items.length - 1); }
  else if (key === "Enter" || key === " ") { event.preventDefault(); if (items[state.active]) chooseDropdown(state, items[state.active].dataset.value); }
  else if (key === "Escape") { event.preventDefault(); closeDropdown(state); }
  else if (key === "Tab") { closeDropdown(state); }
}

document.addEventListener("pointerdown", (event) => {
  dropdowns.forEach((state) => { if (state.open && !state.wrap.contains(event.target)) closeDropdown(state); });
});

async function submitOrder() {
  clearMessage();
  if (!updateSummary()) {
    setMessage("Lengkapi nama, pasangan menu yang sesuai, dan bukti pembayaran sebelum mengirim.", "error");
    return;
  }

  const { food, drink } = getSelectedItems();
  const subtotal = food.harga + drink.harga;
  const pajak = Math.round(subtotal * TAX_RATE);
  const totalAkhir = subtotal + pajak;
  if (subtotal !== TARGET_SUBTOTAL || totalAkhir !== TARGET_FINAL) {
    setMessage("Pilihan berubah atau tidak valid. Periksa kembali pasangan menu sebelum mengirim.", "error");
    updateSummary();
    return;
  }

  const payload = {
    nama: getOrderName(),
    makanan: food.nama,
    harga_makanan: food.harga,
    minuman: drink.nama,
    harga_minuman: drink.harga,
    subtotal,
    pajak,
    total_akhir: totalAkhir,
    bukti_base64: proofPayload.base64,
    bukti_mime: proofPayload.mime,
    bukti_nama: proofPayload.name
  };

  try {
    const response = await fetch(GAS_URL, {
      method: "POST",
      body: JSON.stringify(payload)
    });

    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error("Respons server tidak dapat dibaca. Pesanan belum terkonfirmasi; periksa koneksi atau hubungi Aldi.");
    }

    if (!response.ok) {
      throw new Error(result?.pesan || result?.message || result?.error || "Server belum dapat menerima pesanan. Silakan coba lagi.");
    }
    if (result?.status === "sukses") {
      setMessage(result.pesan || result.message || "Pesanan dan bukti pembayaran berhasil dicatat. Terima kasih!", "success");
      const submittedName = payload.nama;
      clearProofFile();
      await loadDaftarNama(submittedName);
    } else if (result?.status === "ditolak" || result?.status === "gagal") {
      setMessage(result.pesan || result.message || result.error || "Pesanan belum berhasil dicatat. Silakan periksa pilihan lalu coba lagi.", "error");
    } else {
      setMessage("Respons server tidak dikenali. Pesanan belum terkonfirmasi; silakan chat Aldi sebelum mengirim ulang.", "error");
    }
  } catch (error) {
    const networkIssue = error instanceof TypeError;
    setMessage(networkIssue
      ? "Koneksi atau izin CORS bermasalah. Pesanan belum dapat dikonfirmasi—jangan kirim ulang sebelum chat Aldi."
      : (error.message || "Terjadi kendala saat mengirim. Pesanan belum terkonfirmasi."), "error");
  }
}

function configurePosters() {
  el.posterTabs.forEach((tab) => tab.addEventListener("click", () => {
    el.posterTabs.forEach((item) => {
      const active = item === tab;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-selected", String(active));
    });
    const src = tab.dataset.poster;
    const label = tab.dataset.label;
    const image = el.posterPreview.querySelector("img");
    if (!image.src.endsWith(src)) {
      el.posterPreview.classList.add("is-loading");
      image.src = src;
    }
    image.alt = `Poster menu Frekuensi Kitchen & Space, ${label}`;
    el.posterPreview.setAttribute("aria-label", `Perbesar poster ${label}`);
    el.dialogImage.src = src;
    el.dialogImage.alt = `Poster menu Frekuensi Kitchen & Space, ${label}, diperbesar`;
  }));

  const posterImage = el.posterPreview.querySelector("img");
  const posterDone = () => el.posterPreview.classList.remove("is-loading");
  posterImage.addEventListener("load", posterDone);
  posterImage.addEventListener("error", posterDone);
  if (posterImage.complete && posterImage.naturalWidth) posterDone();

  el.posterPreview.addEventListener("click", () => {
    if (typeof el.dialog.showModal === "function") el.dialog.showModal();
  });
  el.dialog.querySelector(".dialog-close").addEventListener("click", () => el.dialog.close());
  el.dialog.addEventListener("click", (event) => {
    if (event.target === el.dialog) el.dialog.close();
  });
}

createDropdown(el.food);
createDropdown(el.drink);
fillSelect(el.food, makananMenu, "Pilih makanan");
fillSelect(el.drink, minumanMenu, "Pilih minuman");
el.nama.addEventListener("input", () => {
  showAutocompleteSuggestions();
  validateNamaInput();
  clearMessage();
});
el.nama.addEventListener("blur", () => {
  setTimeout(() => {
    el.autocompleteList.classList.add("hidden");
    el.autocompleteList.replaceChildren();
  }, 200);
});
el.nama.addEventListener("keydown", handleAutocompleteKeydown);
el.food.addEventListener("change", selectFood);
el.drink.addEventListener("change", selectDrink);
el.reset.addEventListener("click", resetChoices);
el.retryNameList.addEventListener("click", () => loadDaftarNama());
el.proofInput.addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  if (file) handleProofFile(file);
});
el.uploadZone.addEventListener("dragover", (event) => {
  event.preventDefault();
  el.uploadZone.classList.add("is-dragover");
});
el.uploadZone.addEventListener("dragleave", () => {
  el.uploadZone.classList.remove("is-dragover");
});
el.uploadZone.addEventListener("drop", (event) => {
  event.preventDefault();
  el.uploadZone.classList.remove("is-dragover");
  const file = event.dataTransfer?.files?.[0];
  if (file) handleProofFile(file);
});
el.removeProof.addEventListener("click", () => {
  clearProofFile();
  el.proofInput.click();
});
el.form.addEventListener("submit", (event) => event.preventDefault());
el.knob.addEventListener("pointerdown", onKnobDown);
el.knob.addEventListener("pointermove", onKnobMove);
el.knob.addEventListener("pointerup", onKnobUp);
el.knob.addEventListener("pointercancel", onKnobUp);
el.knob.addEventListener("keydown", onKnobKey);
el.knob.addEventListener("keyup", onKnobKey);
el.knob.addEventListener("click", (event) => event.preventDefault());
window.addEventListener("resize", () => { if (!slideBusy && !slideDragging) setSlideX(0); });
configurePosters();
updateSummary();
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => loadDaftarNama(), { once: true });
} else {
  loadDaftarNama();
}
