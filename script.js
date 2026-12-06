const GAS_URL = "https://script.google.com/macros/s/AKfycby8zw5RffYJnqr_BOt-WUL3ddwG1Tchx2reHM1BTRagcKFa8LL9yYAuwap3r1PfqGo/exec";
const TARGET_HARGA = 55000;

// DATABASE MENU 
const dataMakanan = [
    { nama: "Nasi Goreng", harga: 28000 },
    { nama: "Mie Goreng", harga: 28000 },
    { nama: "Kwetiau Goreng", harga: 28000 },
    { nama: "Risol Rogut + Pancong", harga: 33000 },
    { nama: "Chicken Katsu", harga: 30000 },
    { nama: "Chicken Teriyaki", harga: 30000 },
    { nama: "Nasi Ayam Rica", harga: 35000 },
    { nama: "Nasi Tuna Rica", harga: 35000 },
    { nama: "Nasi Paru Lengkuas", harga: 35000 },
    { nama: "Mie Ayam Chili Oil", harga: 35000 },
    { nama: "Beef Bulgogi", harga: 38000 },
    { nama: "Spaghetti Bolognese", harga: 45000 },
    { nama: "Dimsum Ori", harga: 25000 },
    { nama: "Ramen Spicy", harga: 25000 },
    { nama: "Sate Taichan", harga: 30000 },
    { nama: "Indomie Goreng Telur", harga: 20000 }
];

const dataMinuman = [
    { nama: "Air Mineral", harga: 10000 },
    { nama: "Ice/Hot Tea", harga: 15000 },
    { nama: "Ice/Hot Lemon Tea", harga: 20000 },
    { nama: "Jeruk Panas", harga: 20000 },
    { nama: "Ice/Hot Tea Jumbo", harga: 20000 },
    { nama: "Honey Lemon Ginger Tea", harga: 22000 },
    { nama: "Kopi Sinyal", harga: 25000 },
    { nama: "Ice/Hot Cafe Latte", harga: 25000 },
    { nama: "Ice/Hot Cappucino", harga: 25000 },
    { nama: "Ice/Hot Lyche Tea", harga: 27000 },
    { nama: "Ice/Hot Matcha Latte", harga: 27000 },
    { nama: "Ice/Hot Choco Latte", harga: 27000 },
    { nama: "Kopi Satelit", harga: 27000 },
    { nama: "Kopi Gelombang", harga: 30000 },
    { nama: "Ice/Hot Mocchacino", harga: 30000 },
    { nama: "Coffee Rum Latte", harga: 30000 },
    { nama: "Mocktail Bloody Merry", harga: 35000 }
];

// ELEMEN DOM 
const elMakanan = document.getElementById('makanan');
const elMinuman = document.getElementById('minuman');
const elRecBox = document.getElementById('recommendation-box');
const elTotalHarga = document.getElementById('total-harga');
const elStatusTarget = document.getElementById('status-target');
const btnSubmit = document.getElementById('submit-btn');

// INISIALISASI
function init() {
    // Populate Makanan
    dataMakanan.forEach(m => {
        let opt = document.createElement('option');
        opt.value = m.nama;
        opt.dataset.harga = m.harga;
        opt.textContent = `${m.nama} (Rp ${m.harga.toLocaleString('id-ID')})`;
        elMakanan.appendChild(opt);
    });
}

// LOGIKA REKOMENDASI
elMakanan.addEventListener('change', function() {
    const hargaMakanan = parseInt(this.options[this.selectedIndex].dataset.harga);
    const sisaBudget = TARGET_HARGA - hargaMakanan;
    
    // Tampilkan pesan rekomendasi
    elRecBox.classList.remove('hidden');
    elRecBox.innerHTML = `Sisa budget untuk mencapai 55k adalah <strong>Rp ${sisaBudget.toLocaleString('id-ID')}</strong>. Silakan pilih minuman rekomendasi di bawah.`;
    
    // Reset minuman & enable
    elMinuman.innerHTML = '<option value="" disabled selected>Pilih minuman...</option>';
    elMinuman.disabled = false;
    
    // Hanya tampilkan minuman yang membuat total tepat Rp55.000.
    const minumanPas = dataMinuman.filter(m => m.harga === sisaBudget);

    if (minumanPas.length > 0) {
        minumanPas.forEach(m => {
            const opt = document.createElement('option');
            opt.value = m.nama;
            opt.dataset.harga = m.harga;
            opt.textContent = `${m.nama} (Rp ${m.harga.toLocaleString('id-ID')})`;
            elMinuman.appendChild(opt);
        });
        elRecBox.innerHTML = `Pilih salah satu minuman berikut untuk total tepat <strong>Rp ${TARGET_HARGA.toLocaleString('id-ID')}</strong>.`;
    } else {
        elMinuman.disabled = true;
        elMinuman.innerHTML = '<option value="" disabled selected>Tidak ada kombinasi yang pas</option>';
        elRecBox.innerHTML = `Maaf, tidak ada minuman yang tersedia seharga Rp ${sisaBudget.toLocaleString('id-ID')}. Pilihan makanan ini tidak bisa mencapai total tepat Rp ${TARGET_HARGA.toLocaleString('id-ID')}.`;
    }

    kalkulasiTotal();
});

elMinuman.addEventListener('change', kalkulasiTotal);

// HITUNG TOTAL
function kalkulasiTotal() {
    btnSubmit.disabled = true;

    if (!elMakanan.value || !elMinuman.value) {
        elTotalHarga.textContent = 'Rp 0';
        elStatusTarget.textContent = 'Belum memenuhi total tepat';
        elStatusTarget.className = 'status-badge';
        return;
    }

    const hMakanan = Number(elMakanan.options[elMakanan.selectedIndex].dataset.harga);
    const hMinuman = Number(elMinuman.options[elMinuman.selectedIndex].dataset.harga);
    const total = hMakanan + hMinuman;

    elTotalHarga.textContent = `Rp ${total.toLocaleString('id-ID')}`;

    if (total === TARGET_HARGA) {
        elStatusTarget.textContent = '✅ Total tepat Rp55.000';
        elStatusTarget.className = 'status-badge ok';
        btnSubmit.disabled = false;
    } else {
        const selisih = Math.abs(TARGET_HARGA - total);
        elStatusTarget.textContent = total < TARGET_HARGA
            ? `Kurang Rp ${selisih.toLocaleString('id-ID')}`
            : `Lebih Rp ${selisih.toLocaleString('id-ID')}`;
        elStatusTarget.className = 'status-badge';
    }
}

// --- SUBMIT DATA KE SPREADSHEET ---
document.getElementById('orderForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const namaPemesan = document.getElementById('nama').value;
    const hMakanan = Number(elMakanan.options[elMakanan.selectedIndex]?.dataset.harga);
    const hMinuman = Number(elMinuman.options[elMinuman.selectedIndex]?.dataset.harga);
    const total = hMakanan + hMinuman;

    if (!namaPemesan || !Number.isFinite(hMakanan) || !Number.isFinite(hMinuman) || total !== TARGET_HARGA) {
        kalkulasiTotal();
        return;
    }

    const payload = {
        nama: namaPemesan,
        makanan: elMakanan.value,
        harga_makanan: hMakanan,
        minuman: elMinuman.value,
        harga_minuman: hMinuman,
        total
    };
    
    // UI Update
    btnSubmit.classList.add('hidden');
    document.getElementById('loading').classList.remove('hidden');
    
    fetch(GAS_URL, {
        method: 'POST',

        body: JSON.stringify(payload) 
    })
    .then(response => {
        document.getElementById('loading').classList.add('hidden');
        document.getElementById('success-msg').classList.remove('hidden');
        
        // Reset form setelah 3 detik
        setTimeout(() => {
            document.getElementById('orderForm').reset();
            elMinuman.disabled = true;
            elRecBox.classList.add('hidden');
            elTotalHarga.textContent = "Rp 0";
            elStatusTarget.textContent = "Belum Memenuhi Target";
            elStatusTarget.className = "status-badge";
            btnSubmit.disabled = true;
            kalkulasiTotal();

            btnSubmit.classList.remove('hidden');
            document.getElementById('success-msg').classList.add('hidden');
        }, 3000);
    })
    .catch(error => {
        alert("Terjadi kesalahan koneksi!");
        btnSubmit.classList.remove('hidden');
        document.getElementById('loading').classList.add('hidden');
    });
});

// Run Init
init();