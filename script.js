const GAS_URL = "https://script.google.com/macros/s/AKfycby8zw5RffYJnqr_BOt-WUL3ddwG1Tchx2reHM1BTRagcKFa8LL9yYAuwap3r1PfqGo/exec";
const TAX_RATE = 0.10;
const TARGET_SUBTOTAL = 50000;
const TARGET_FINAL = 55000;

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
  nameListMessage: document.getElementById("name-list-message"),
  retryNameList: document.getElementById("retry-name-list"),
  manualGroup: document.getElementById("manual-name-group"),
  manualName: document.getElementById("nama-baru"),
  food: document.getElementById("makanan"),
  drink: document.getElementById("minuman"),
  recommendation: document.getElementById("recommendation-box"),
  summaryName: document.getElementById("summary-name"),
  summaryFood: document.getElementById("summary-food"),
  summaryDrink: document.getElementById("summary-drink"),
  status: document.getElementById("status-target"),
  submit: document.getElementById("submit-btn"),
  message: document.getElementById("form-message"),
  reset: document.getElementById("resetChoices"),
  posterPreview: document.querySelector(".poster-preview"),
  posterTabs: [...document.querySelectorAll(".poster-tab")],
  dialog: document.getElementById("poster-dialog"),
  dialogImage: document.querySelector("#poster-dialog img")
};

let pesertaDaftar = [];

function findItem(menu, name) {
  return menu.find((item) => item.nama === name);
}

function renderDaftarNama(selectedValue = "") {
  el.nama.replaceChildren(new Option("Pilih namamu", ""));
  pesertaDaftar.forEach((item) => {
    const option = document.createElement("option");
    option.value = item.nama;
    const statusLabel = item.status === "Sudah" ? "Sudah pesan" : "Belum pesan";
    option.textContent = `${item.nama} — ${statusLabel}`;
    el.nama.append(option);
  });
  el.nama.append(new Option("+ Nama lain (Tambah baru)", "__NEW__"));
  el.nama.disabled = false;
  if (selectedValue && [...el.nama.options].some((option) => option.value === selectedValue)) {
    el.nama.value = selectedValue;
  }
}

async function loadDaftarNama(preferredName = "") {
  const previousName = preferredName || el.nama.value;
  el.nama.disabled = true;
  el.nama.replaceChildren(new Option("Memuat daftar nama...", ""));
  el.nameListMessage.classList.add("hidden");
  el.retryNameList.classList.add("hidden");
  try {
    const response = await fetch(GAS_URL, { method: "GET" });
    if (!response.ok) throw new Error("Daftar nama belum dapat dimuat.");
    const data = await response.json();
    if (data?.status !== "sukses" || !Array.isArray(data.peserta)) {
      throw new Error("Format daftar nama dari server tidak sesuai.");
    }
    pesertaDaftar = data.peserta.filter((item) => item && typeof item.nama === "string" && item.nama.trim());
    renderDaftarNama(previousName);
    setNameVisibility();
  } catch (error) {
    el.nama.disabled = true;
    el.nama.replaceChildren(new Option("Daftar nama tidak tersedia", ""));
    el.nameListMessage.textContent = "Tidak dapat memuat daftar nama. Periksa koneksi lalu coba muat ulang halaman.";
    el.nameListMessage.classList.remove("hidden");
    el.retryNameList.classList.remove("hidden");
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
}

function getOrderName() {
  return el.nama.value === "__NEW__" ? el.manualName.value.trim() : el.nama.value;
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

  const subtotal = (food?.harga || 0) + (drink?.harga || 0);
  const isComplete = Boolean(name && food && drink);
  const isValid = isComplete && subtotal === TARGET_SUBTOTAL && Math.round(subtotal * TAX_RATE) === 5000 && subtotal + Math.round(subtotal * TAX_RATE) === TARGET_FINAL;

  el.status.classList.remove("ok", "error");
  if (isValid) {
    el.status.classList.add("ok");
    el.status.textContent = "Paket sesuai kriteria";
  } else if (food && drink) {
    el.status.classList.add("error");
    el.status.textContent = `Paket belum sesuai kriteria. Pilih pasangan menu yang tepat`;
  } else if (food || drink) {
    el.status.textContent = "Pilih satu makanan dan satu minuman";
  } else {
    el.status.textContent = "Pilih makanan dan minuman";
  }
  el.submit.disabled = !isValid;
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

function setNameVisibility() {
  const isManual = el.nama.value === "__NEW__";
  el.manualGroup.classList.toggle("hidden", !isManual);
  el.manualName.required = isManual;
  if (!isManual) el.manualName.value = "";
  updateSummary();
}

function selectFood() {
  const food = findItem(makananMenu, el.food.value);
  const previousDrink = el.drink.value;
  if (food) {
    const validDrinks = minumanMenu.filter((item) => food.harga + item.harga === TARGET_SUBTOTAL);
    const remainder = minumanMenu.filter((item) => !validDrinks.includes(item));
    fillSelect(el.drink, [...validDrinks, ...remainder], "Pilih minuman", previousDrink);
    if (previousDrink && !validDrinks.some((item) => item.nama === previousDrink)) el.drink.value = "";
    updateRecommendation("food");
  } else {
    fillSelect(el.drink, minumanMenu, "Pilih minuman", previousDrink);
    updateRecommendation("");
  }
  clearMessage();
  updateSummary();
}

function selectDrink() {
  const drink = findItem(minumanMenu, el.drink.value);
  const previousFood = el.food.value;
  if (drink) {
    const validFoods = makananMenu.filter((item) => item.harga + drink.harga === TARGET_SUBTOTAL);
    const remainder = makananMenu.filter((item) => !validFoods.includes(item));
    fillSelect(el.food, [...validFoods, ...remainder], "Pilih makanan", previousFood);
    if (previousFood && !validFoods.some((item) => item.nama === previousFood)) el.food.value = "";
    updateRecommendation("drink");
  } else {
    fillSelect(el.food, makananMenu, "Pilih makanan", previousFood);
    updateRecommendation("");
  }
  clearMessage();
  updateSummary();
}

function resetChoices() {
  el.food.value = "";
  el.drink.value = "";
  fillSelect(el.food, makananMenu, "Pilih makanan");
  fillSelect(el.drink, minumanMenu, "Pilih minuman");
  updateRecommendation("");
  clearMessage();
  updateSummary();
}

async function submitOrder(event) {
  event.preventDefault();
  clearMessage();
  if (!updateSummary()) {
    setMessage("Lengkapi nama serta pasangan makanan dan minuman yang sesuai sebelum mengirim.", "error");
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
    total_akhir: totalAkhir
  };

  el.submit.disabled = true;
  el.submit.classList.add("is-loading");
  el.submit.setAttribute("aria-busy", "true");
  el.submit.querySelector(".button-label").textContent = "Mengirim pesanan";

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
      throw new Error(result?.pesan || result?.message || "Server belum dapat menerima pesanan. Silakan coba lagi.");
    }
    if (result?.status === "sukses") {
      setMessage(result.pesan || result.message || "Pesanan berhasil dicatat. Terima kasih!", "success");
      await loadDaftarNama(payload.nama);
    } else if (result?.status === "ditolak" || result?.status === "gagal") {
      setMessage(result.pesan || result.message || "Pesanan belum berhasil dicatat. Silakan periksa pilihan lalu coba lagi.", "error");
    } else {
      setMessage("Respons server tidak dikenali. Pesanan belum terkonfirmasi; silakan chat Aldi sebelum mengirim ulang.", "error");
    }
  } catch (error) {
    const networkIssue = error instanceof TypeError;
    setMessage(networkIssue
      ? "Koneksi atau izin CORS bermasalah. Pesanan belum dapat dikonfirmasi—jangan kirim ulang sebelum chat Aldi."
      : (error.message || "Terjadi kendala saat mengirim. Pesanan belum terkonfirmasi."), "error");
  } finally {
    el.submit.classList.remove("is-loading");
    el.submit.removeAttribute("aria-busy");
    el.submit.querySelector(".button-label").textContent = "Kirim pesanan";
    updateSummary();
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
    image.src = src;
    image.alt = `Poster menu Frekuensi Kitchen & Space, ${label}`;
    el.posterPreview.setAttribute("aria-label", `Perbesar poster ${label}`);
    el.dialogImage.src = src;
    el.dialogImage.alt = `Poster menu Frekuensi Kitchen & Space, ${label}, diperbesar`;
  }));

  el.posterPreview.addEventListener("click", () => {
    if (typeof el.dialog.showModal === "function") el.dialog.showModal();
  });
  el.dialog.querySelector(".dialog-close").addEventListener("click", () => el.dialog.close());
  el.dialog.addEventListener("click", (event) => {
    if (event.target === el.dialog) el.dialog.close();
  });
}

fillSelect(el.food, makananMenu, "Pilih makanan");
fillSelect(el.drink, minumanMenu, "Pilih minuman");
el.nama.addEventListener("change", () => { setNameVisibility(); clearMessage(); });
el.manualName.addEventListener("input", () => { updateSummary(); clearMessage(); });
el.food.addEventListener("change", selectFood);
el.drink.addEventListener("change", selectDrink);
el.reset.addEventListener("click", resetChoices);
el.retryNameList.addEventListener("click", () => loadDaftarNama());
el.form.addEventListener("submit", submitOrder);
configurePosters();
updateSummary();
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => loadDaftarNama(), { once: true });
} else {
  loadDaftarNama();
}
