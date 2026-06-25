// 1. Inisialisasi Data Keranjang dari localStorage
let cart = JSON.parse(localStorage.getItem("bitzz_cart")) || [];
updateCartCountBadge();

// 2. Fungsi Fitur Pencarian Produk
function searchApp() {
  const input = document.getElementById("mainSearch").value.toLowerCase().trim();
  const cards = document.querySelectorAll(".product-card");
  cards.forEach((card) => {
    const title = card.getAttribute("data-title");
    if (input === "") {
      card.style.display = "block";
    } else {
      card.style.display = title.includes(input) ? "block" : "none";
    }
  });
}

// 3. Tambah Item ke Keranjang Belanja
function addToCart(nama, harga, idQty) {
  const qtyInput = document.getElementById(idQty);
  const qty = parseInt(qtyInput.value) || 1;

  const existingItemIndex = cart.findIndex(item => item.nama === nama);
  if (existingItemIndex > -1) {
    cart[existingItemIndex].qty += qty;
  } else {
    cart.push({ nama, harga, qty });
  }

  localStorage.setItem("bitzz_cart", JSON.stringify(cart));
  qtyInput.value = 1; // Reset kuantitas input
  
  updateCartCountBadge();
  alert(`${nama} (${qty} Unit) berhasil dimasukkan ke keranjang.`);
}

// 4. Update Angka Badge Jumlah Item di Navbar
function updateCartCountBadge() {
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  document.getElementById("cartCount").innerText = totalItems;
}

// 5. Buka Modal dan Render Antarmuka Keranjang / Checkout
function openCartModal() {
  renderCartOrCheckoutUI();
  document.getElementById("modal").style.display = "flex";
}

function closeModal() {
  document.getElementById("modal").style.display = "none";
}

// Menutup modal jika area luar diklik
window.onclick = function (e) {
  if (e.target == document.getElementById("modal")) closeModal();
};

// 6. Menghapus Item Tertentu dari Keranjang
function removeFromCart(index) {
  cart.splice(index, 1);
  localStorage.setItem("bitzz_cart", JSON.stringify(cart));
  updateCartCountBadge();
  renderCartOrCheckoutUI();
}

// 7. Render Layout Keranjang Belanja dan Form Pengiriman (Gaya Shopee/TikTok Shop)
function renderCartOrCheckoutUI() {
  const modalContent = document.getElementById("modalContent");

  if (cart.length === 0) {
    modalContent.innerHTML = `
      <h2 style="font-family: 'Playfair Display'">Keranjang Belanja</h2>
      <hr style="margin: 15px 0; opacity: 0.1" />
      <p style='text-align:center; color:#888; padding: 20px 0;'>Keranjang belanja Anda kosong.</p>
      <button onclick="closeModal()" style="margin-top: 10px; padding: 10px 20px; border-radius:8px; border:none; cursor:pointer;">Kembali</button>
    `;
    return;
  }

  let itemsHtml = "";
  let grandTotal = 0;

  cart.forEach((item, index) => {
    const itemTotal = item.harga * item.qty;
    grandTotal += itemTotal;
    const fmtHarga = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(item.harga);
    const fmtTotal = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(itemTotal);

    itemsHtml += `
      <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #eee; padding: 8px 0; color:#000;">
        <div>
          <strong style="font-size:0.9rem">${item.nama}</strong><br>
          <small style="color:#666">${fmtHarga} x ${item.qty}</small>
        </div>
        <div style="text-align:right">
          <span style="font-size:0.9rem; font-weight:600">${fmtTotal}</span><br>
          <button onclick="removeFromCart(${index})" style="background:none; border:none; color:#f03e3e; cursor:pointer; font-size:0.75rem;">Hapus</button>
        </div>
      </div>
    `;
  });

  const fmtGrandTotal = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(grandTotal);

  // Menyusun struktur modal gabungan Keranjang + Form Checkout Instan
  modalContent.innerHTML = `
    <h2 style="font-family: 'Playfair Display'; text-align:center;">Checkout Pesanan</h2>
    <hr style="margin: 15px 0; opacity: 0.1" />
    
    <div style="max-height: 150px; overflow-y: auto; margin-bottom: 15px;">
      ${itemsHtml}
    </div>
    
    <div style="text-align:right; font-weight:bold; margin-bottom: 20px; color:#000; font-size:1.1rem;">
      Total Pembayaran: <span style="color:#c5a059;">${fmtGrandTotal}</span>
    </div>

    <form class="form-checkout" id="orderForm" onsubmit="processPaymentGateway(event, '${fmtGrandTotal}')">
      <label for="buyerName">Nama Lengkap *</label>
      <input type="text" id="buyerName" required placeholder="Masukkan nama penerima" />

      <label for="buyerAddress">Alamat Pengiriman *</label>
      <input type="text" id="buyerAddress" required placeholder="Nama jalan, nomor rumah, kota" />

      <label for="paymentMethod">Metode Pembayaran *</label>
      <select id="paymentMethod" required>
        <option value="QRIS">QRIS Instan (Bitzz store)</option>
        <option value="SeaBank">Transfer Bank SeaBank</option>
        <option value="DANA">E-Wallet DANA</option>
      </select>

      <div class="motto-box">
        <strong>MOTO TOKO: Gadget Premium, Pelayanan Bintang Lima!</strong>
      </div>

      <button type="submit" class="btn-pay-now">BAYAR SEKARANG</button>
    </form>
  `;
}

// 8. Simulasi Sistem Payment Gateway & Pembuatan Invoice Otomatis
function processPaymentGateway(event, totalFormatted) {
  event.preventDefault();

  const name = document.getElementById("buyerName").value.trim();
  const address = document.getElementById("buyerAddress").value.trim();
  const method = document.getElementById("paymentMethod").value;
  const invoiceNo = "INV-" + Math.floor(100000 + Math.random() * 900000);
  const dateNow = new Date().toLocaleString("id-ID");

  // Salin ringkasan item belanja untuk dicantumkan ke lembar invoice sebelum keranjang direset
  let itemsSummaryHtml = "";
  cart.forEach(item => {
    const totalItemHarga = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(item.harga * item.qty);
    itemsSummaryHtml += `<li>${item.nama} (x${item.qty}) - <strong>${totalItemHarga}</strong></li>`;
  });

  // Tentukan info detail rekening tujuan sesuai pilihan pembayaran user
  let paymentInstruction = "";
  if (method === "QRIS") {
    paymentInstruction = `
      <p style="font-size:0.9rem; margin-bottom:5px;">Silakan scan kode QRIS resmi <strong>Bitzz store</strong> berikut:</p>
      <!-- Memanggil asset file QRIS internal secara presisi -->
      <img src="WhatsApp Image 2026-06-25 at 15.15.40.jpeg" alt="QRIS Bitzz Store" class="qris-image" />
      <p style="font-size:0.8rem; text-align:center; color:#666;">NMID: ID1026531348849</p>
    `;
  } else if (method === "SeaBank") {
    paymentInstruction = `
      <p>Silakan transfer ke rekening berikut:</p>
      <p>Bank: <strong>SeaBank</strong></p>
      <p>No. Rekening: <strong style="font-size:1.1rem; color:#f03e3e;">9016 8120 0790</strong></p>
      <p>Atas Nama: <strong>ILHAM HIDAYAT</strong></p>
    `;
  } else if (method === "DANA") {
    paymentInstruction = `
      <p>Silakan lakukan transfer E-Wallet:</p>
      <p>Aplikasi: <strong>DANA</strong></p>
      <p>No. HP DANA: <strong style="font-size:1.1rem; color:#f03e3e;">0856 0086 5191</strong></p>
      <p>Atas Nama: <strong>ILHAM HIDAYAT</strong></p>
    `;
  }

  // Mengosongkan data keranjang belanja belanjaan (Sistem Otomatis clear setelah Checkout)
  cart = [];
  localStorage.removeItem("bitzz_cart");
  updateCartCountBadge();

  // Tampilkan Lembaran Invoice Resmi ke Layar Pengguna
  const modalContent = document.getElementById("modalContent");
  modalContent.innerHTML = `
    <div class="invoice-container">
      <div class="invoice-header">
        <h2 style="font-family: 'Playfair Display'; color: #c5a059;">INVOICE PEMESANAN</h2>
        <span class="invoice-status">Menunggu Pembayaran</span>
      </div>

      <div style="font-size: 0.85rem; border-bottom: 1px solid #eee; padding-bottom:10px; margin-bottom:15px; color:#333;">
        <p><strong>No. Invoice:</strong> ${invoiceNo}</p>
        <p><strong>Waktu Transaksi:</strong> ${dateNow}</p>
        <p><strong>Nama Pelanggan:</strong> ${name}</p>
        <p><strong>Alamat Tujuan:</strong> ${address}</p>
      </div>

      <div style="color:#000; font-size:0.9rem; margin-bottom:15px;">
        <p style="font-weight:bold; margin-bottom:5px;">Rincian Produk:</p>
        <ul style="padding-left:20px; line-height:1.6;">
          ${itemsSummaryHtml}
        </ul>
      </div>

      <div style="text-align:right; font-weight:bold; font-size:1.1rem; color:#000; margin-bottom:15px;">
        Total Tagihan: <span style="color:#f03e3e;">${totalFormatted}</span>
      </div>

      <div class="payment-details">
        <p style="font-weight:bold; border-bottom:1px solid #ddd; padding-bottom:4px; margin-bottom:8px;">Metode Pembayaran: ${method}</p>
        ${paymentInstruction}
      </div>

      <p style="font-size:0.75rem; color:#777; text-align:center; margin-top:15px; line-height:1.4;">
        Sistem e-commerce mendeteksi pembayaran secara otomatis. Pesanan Anda akan segera diproses setelah dana masuk. Terima kasih telah berbelanja di BITZZ PHONE!
      </p>

      <button onclick="closeModal()" style="display:block; width:100%; margin-top:20px; padding:12px; background:#343a40; color:#fff; border:none; border-radius:10px; font-weight:bold; cursor:pointer;">
        Selesai & Kembali Ke Toko
      </button>
    </div>
  `;
}