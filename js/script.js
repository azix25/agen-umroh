document.addEventListener("DOMContentLoaded", async () => {
  const SUPABASE_URL = "https://nqwqlhcwiwprsbcdadhy.supabase.co";
  const SUPABASE_KEY = "sb_publishable_HSLy26SUHWwpow0smZrB2Q_sNchYRDx";
  const CATALOG = document.body.dataset.catalog === "rohman" ? "rohman" : "darul";
  const CATALOG_NAME = CATALOG === "rohman" ? "ROHMAN UMROH" : "DARUL HAROMAIN";
  const BUCKET = CATALOG === "rohman" ? "rohman-umroh-images" : "darul-haramain-images";

  const menu = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav");
  menu?.addEventListener("click", () => {
    const open = nav?.classList.toggle("open") ?? false;
    menu.setAttribute("aria-expanded", String(open));
  });
  nav?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
    nav.classList.remove("open");
    menu?.setAttribute("aria-expanded", "false");
  }));

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  // Siapkan lightbox lebih dahulu agar foto paket yang dimuat belakangan tetap bisa dibuka.
  const lightbox = document.createElement("div");
  lightbox.className = "image-lightbox";
  lightbox.setAttribute("role", "dialog");
  lightbox.setAttribute("aria-modal", "true");
  lightbox.setAttribute("aria-label", "Tampilan gambar penuh");
  lightbox.hidden = true;
  lightbox.innerHTML = '<button class="lightbox-close" type="button" aria-label="Kembali">×</button><div class="lightbox-content"><img class="lightbox-image" alt=""><span class="lightbox-caption"></span></div><button class="lightbox-back" type="button">Kembali</button>';
  document.body.appendChild(lightbox);
  const lightboxImage = lightbox.querySelector(".lightbox-image");
  const lightboxCaption = lightbox.querySelector(".lightbox-caption");
  const closeLightbox = () => {
    lightbox.hidden = true;
    document.body.classList.remove("lightbox-open");
    lightboxImage.removeAttribute("src");
  };
  lightbox.querySelectorAll(".lightbox-close, .lightbox-back").forEach((button) => button.addEventListener("click", closeLightbox));
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !lightbox.hidden) closeLightbox();
  });

  // Delegasi event membuat foto dari Supabase yang muncul belakangan tetap dapat diklik.
  const openImage = (img) => {
    if (!img || !img.src || img.src.endsWith("paket-placeholder.svg")) return;
    lightboxImage.src = img.currentSrc || img.src;
    lightboxImage.alt = img.alt || "Gambar";
    lightboxCaption.textContent = img.alt || "";
    lightbox.hidden = false;
    document.body.classList.add("lightbox-open");
    lightbox.querySelector(".lightbox-close").focus();
  };
  document.addEventListener("click", (event) => {
    const img = event.target.closest?.(".image-frame img");
    if (img) openImage(img);
  });
  document.addEventListener("keydown", (event) => {
    const img = event.target.closest?.(".image-frame img");
    if (img && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      openImage(img);
    }
  });

  // Admin sudah memakai fallback CDN; halaman utama kini memakai fallback yang sama.
  async function ensureSupabase() {
    if (window.supabase?.createClient) return true;
    const sources = [
      "https://unpkg.com/@supabase/supabase-js@2.57.0/dist/umd/supabase.min.js",
      "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.0/dist/umd/supabase.min.js"
    ];
    for (const src of sources) {
      const loaded = await new Promise((resolve) => {
        const tag = document.createElement("script");
        tag.src = src;
        tag.onload = () => resolve(true);
        tag.onerror = () => resolve(false);
        document.head.appendChild(tag);
      });
      if (loaded && window.supabase?.createClient) return true;
    }
    return false;
  }

  const grid = document.getElementById("dynamic-package-grid");
  const scheduleImg = document.getElementById("schedule-preview");
  if (scheduleImg) {
    scheduleImg.tabIndex = 0;
    scheduleImg.setAttribute("role", "button");
    scheduleImg.setAttribute("aria-label", "Lihat gambar jadwal dalam ukuran penuh");
  }

  const supabaseReady = await ensureSupabase();
  if (!supabaseReady) {
    console.error("Supabase JS tidak dapat dimuat dari CDN utama maupun cadangan.");
    if (grid) grid.textContent = "Gambar dan informasi paket belum dapat dimuat. Silakan muat ulang halaman.";
    return;
  }

  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const publicImageUrl = (path) => {
    const { data } = db.storage.from(BUCKET).getPublicUrl(path);
    return data.publicUrl;
  };

  document.querySelectorAll(".brand-mark").forEach((mark) => {
    const logo = mark.querySelector(".site-logo-image");
    if (!logo) return;
    logo.loading = "eager";
    logo.decoding = "async";
    logo.src = publicImageUrl("logo-main");
    logo.addEventListener("load", () => mark.classList.add("has-logo"), { once: true });
    logo.addEventListener("error", () => {
      mark.classList.remove("has-logo");
      logo.removeAttribute("src");
    }, { once: true });
  });

  if (scheduleImg) {
    scheduleImg.src = publicImageUrl("schedule-main");
    scheduleImg.addEventListener("error", () => {
      scheduleImg.src = "images/jadwal-placeholder.svg";
    }, { once: true });
  }

  const formatPackagePrice = (value) => {
    const amount = Number(value);
    if (!Number.isFinite(amount)) return "Hubungi Kami";
    if (amount === 0) return "0 jt";
    // Data lama kadang tersimpan dalam satuan ribuan rupiah (contoh 31500 = 31,5 jt).
    // Data baru yang tersimpan sebagai rupiah penuh (contoh 31500000) tetap didukung.
    if (amount >= 1000000) {
      const millions = amount / 1000000;
      const formatted = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(millions);
      return formatted + " jt";
    }
    if (amount >= 10000) {
      // Data lama menyimpan ribuan rupiah: 31500 berarti Rp31.500.000.
      const formatted = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(amount / 1000);
      return formatted + " jt";
    }
    // Semua harga paket ditampilkan tanpa simbol atau kata mata uang.
    return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(amount);
  };

  if (!grid) return;
  grid.textContent = "Memuat paket perjalanan…";
  const { data, error } = await db
    .from(CATALOG === "rohman" ? "rohman_package_details" : "package_details")
    .select("package_no, package_name, trip_name, price, quad_price, triple_price, double_price, departure_date, duration_days, makkah_hotel, madinah_hotel, airline, airport, available_seats, package_description, albaik_included, full_equipment")
    .order("package_no");

  if (error) {
    console.error("Gagal memuat paket dari Supabase:", error.message);
    grid.textContent = "Informasi paket belum dapat dimuat. Silakan coba beberapa saat lagi.";
    return;
  }

  grid.replaceChildren();
  if (!Array.isArray(data) || data.length === 0) {
    grid.textContent = "Belum ada paket perjalanan yang tersedia.";
    return;
  }

  // Satu parser dipakai untuk harga mulai dan kalkulasi pemesanan agar format admin konsisten.
  const parseRoomPrice = (raw) => {
    if (raw === null || raw === undefined || raw === "") return null;
    const source = String(raw).trim();
    if (!/^(?:rp\\s*)?[0-9][0-9.,\\s]*(?:\\s*(?:jt|juta))?$/i.test(source)) return null;
    const isMillion = /(?:jt|juta)$/i.test(source);
    let numberText = source.replace(/^rp\\s*/i, "").replace(/\\s*(?:jt|juta)$/i, "").replace(/\\s/g, "");
    if (numberText.includes(",") && numberText.includes(".")) numberText = numberText.replace(/\\./g, "").replace(",", ".");
    else if (isMillion) numberText = numberText.replace(",", ".");
    else numberText = numberText.replace(/[.,]/g, "");
    const amount = Number(numberText);
    if (!Number.isFinite(amount) || amount < 0) return null;
    return amount * (isMillion ? 1000000 : 1);
  };

  data.forEach((item) => {
    const card = document.createElement("article");
    card.className = "package-card";

    const frame = document.createElement("div");
    frame.className = "package-image image-frame";

    const img = document.createElement("img");
    img.alt = "Foto " + (item.package_name || "paket perjalanan");
    img.loading = "lazy";
    img.decoding = "async";
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", "Lihat gambar utuh: " + img.alt);
    img.src = publicImageUrl("package-" + item.package_no);
    img.addEventListener("error", () => {
      img.onerror = null;
      img.src = "images/paket-placeholder.svg";
      img.removeAttribute("role");
      img.removeAttribute("tabindex");
    }, { once: true });
    frame.append(img);

    const info = document.createElement("div");
    info.className = "package-info";

    const number = document.createElement("span");
    number.className = "package-number";
    number.textContent = "PAKET " + String(item.package_no).padStart(2, "0");

    const title = document.createElement("h3");
    title.textContent = (item.package_name || "Nama Paket Perjalanan") + (item.duration_days ? " " + item.duration_days + " HARI" : "");

    const description = document.createElement("p");
    description.className = "package-description";
    description.textContent = item.package_description || item.trip_name || "Hubungi kami untuk informasi paket.";

    const details = document.createElement("ul");
    details.className = "package-details";
    const detailItems = [
      ["📅", item.departure_date ? new Date(item.departure_date + "T00:00:00").toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : ""],
      ["🏨", item.makkah_hotel ? "Hotel " + item.makkah_hotel + " (Makkah)" : ""],
      ["🏨", item.madinah_hotel ? "Hotel " + item.madinah_hotel + " (Madinah)" : ""],
      ["✈️", item.airline || ""],
      ["📍", item.airport || ""]
    ];
    detailItems.forEach(([symbol, value]) => {
      if (!value) return;
      const li = document.createElement("li");
      const icon = document.createElement("span");
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = symbol;
      const text = document.createElement("span");
      text.textContent = value;
      li.append(icon, text);
      details.append(li);
    });
    const seats = document.createElement("p");
    seats.className = "package-seats";
    if (item.available_seats !== null && item.available_seats !== undefined) {
      seats.textContent = "Sisa Seat : " + item.available_seats;
    }

    const rates = document.createElement("div");
    rates.className = "package-rates";
    const rateItems = [["QUAD", item.quad_price], ["TRIPLE", item.triple_price], ["DOUBLE", item.double_price]];
    const hasTierRates = rateItems.some(([, value]) => value !== null && value !== undefined && value !== "");
    rateItems.forEach(([label, value]) => {
      const rate = document.createElement("div");
      rate.className = "package-rate";
      const rateLabel = document.createElement("span");
      rateLabel.textContent = label;
      const rateValue = document.createElement("strong");
      rateValue.textContent = value === null || value === undefined || value === ""
        ? "Hubungi Kami"
        : String(value);
      rate.append(rateLabel, rateValue);
      rates.append(rate);
    });

    // Harga umum lama tetap ditampilkan bila harga tipe kamar belum diisi.
    if (!hasTierRates && item.price !== null && item.price !== undefined && item.price !== "") {
      const legacyRate = document.createElement("div");
      legacyRate.className = "package-rate package-rate-legacy";
      const legacyLabel = document.createElement("span");
      legacyLabel.textContent = "HARGA UMUM";
      const legacyValue = document.createElement("strong");
      const numericLegacyPrice = Number(item.price);
      legacyValue.textContent = Number.isFinite(numericLegacyPrice)
        ? formatPackagePrice(numericLegacyPrice)
        : String(item.price);
      legacyRate.append(legacyLabel, legacyValue);
      rates.append(legacyRate);
    }

    const link = document.createElement("button");
    link.type = "button";
    link.className = "player-link detail-toggle";
    link.setAttribute("aria-expanded", "false");
    const linkText = document.createElement("span");
    linkText.textContent = "Lihat Lebih Detail";
    const arrow = document.createElement("span");
    arrow.textContent = "⌄";
    arrow.setAttribute("aria-hidden", "true");
    link.append(linkText, arrow);

    const inclusions = document.createElement("div");
    inclusions.className = "package-inclusions";
    if (item.albaik_included) {
      const tag = document.createElement("span");
      tag.textContent = "+ FREE ALBAIK";
      inclusions.append(tag);
    }
    if (item.full_equipment) {
      const tag = document.createElement("span");
      tag.textContent = "+ FULL PERLENGKAPAN";
      inclusions.append(tag);
    }
    const priceHeading = document.createElement("p");
    priceHeading.className = "package-price-heading";
    priceHeading.textContent = "Harga mulai :";
    const startingPrice = document.createElement("strong");
    startingPrice.className = "package-starting-price";
    const validPrices = rateItems.map(([, value]) => parseRoomPrice(value)).filter(value => value !== null && value > 0);
    const legacyPrice = Number(item.price);
    const lowestPrice = validPrices.length ? Math.min(...validPrices) : (Number.isFinite(legacyPrice) && legacyPrice > 0 ? legacyPrice : null);
    startingPrice.textContent = lowestPrice === null ? "Hubungi Kami" : "IDR " + new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(lowestPrice);
    const detailPanel = document.createElement("section");
    detailPanel.className = "package-booking-panel";
    detailPanel.hidden = true;
    detailPanel.setAttribute("aria-label", "Form pemesanan " + (item.package_name || "paket perjalanan"));

    const closeDetail = document.createElement("button");
    closeDetail.type = "button";
    closeDetail.className = "booking-close";
    closeDetail.textContent = "Tutup ×";
    closeDetail.setAttribute("aria-label", "Tutup detail paket");
    closeDetail.addEventListener("click", () => {
      detailPanel.hidden = true;
      info.append(detailPanel);
      link.setAttribute("aria-expanded", "false");
      arrow.textContent = "⌄";
    });
    detailPanel.append(closeDetail);
    const bookingTitle = document.createElement("h4");
    bookingTitle.textContent = "Pesan Paket";
    detailPanel.append(bookingTitle);

    const makeSelectField = (labelText, value, displayValue) => {
      const label = document.createElement("label");
      label.className = "booking-field";
      const caption = document.createElement("strong");
      caption.textContent = labelText;
      const select = document.createElement("select");
      const option = document.createElement("option");
      option.value = value || "";
      option.textContent = displayValue || "Informasi belum diisi";
      select.append(option);
      label.append(caption, select);
      return label;
    };
    const durationText = item.duration_days ? "Umrah " + item.duration_days + " Hari" : "Program perjalanan";
    const dateText = item.departure_date
      ? new Date(item.departure_date + "T00:00:00").toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) + (item.available_seats !== null && item.available_seats !== undefined ? " (" + item.available_seats + " Seat Tersedia)" : "")
      : "Tanggal belum ditentukan";
    const airportText = item.airport || "Bandara belum ditentukan";
    detailPanel.append(
      makeSelectField("Program Hari", String(item.duration_days || ""), durationText),
      makeSelectField("Bandara Keberangkatan", item.airport || "", airportText),
      makeSelectField("Tanggal Keberangkatan", item.departure_date || "", dateText)
    );

    const roomHeading = document.createElement("h4");
    roomHeading.className = "booking-room-heading";
    roomHeading.textContent = "Pilihan Kamar";
    detailPanel.append(roomHeading);

    const bookingRates = [
      { key: "double", name: "Double", capacity: "1 Kamar ber-2", price: item.double_price },
      { key: "triple", name: "Triple", capacity: "1 Kamar ber-3", price: item.triple_price },
      { key: "quad", name: "Quad", capacity: "1 Kamar ber-4", price: item.quad_price }
    ];
    const paxInputs = [];
    const moneyValue = parseRoomPrice;
    const moneyText = (amount) => "IDR " + new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(amount);
    bookingRates.forEach((room) => {
      const roomCard = document.createElement("div");
      roomCard.className = "booking-room";
      const roomName = document.createElement("strong");
      roomName.textContent = room.name + " ";
      const capacity = document.createElement("span");
      capacity.textContent = "(" + room.capacity + ")";
      const roomPrice = document.createElement("p");
      roomPrice.append(document.createTextNode("Harga : "));
      const priceStrong = document.createElement("strong");
      const amount = moneyValue(room.price);
      priceStrong.textContent = room.price === null || room.price === undefined || room.price === "" ? "Hubungi Kami" : String(room.price) + "/Pax";
      roomPrice.append(priceStrong);
      const quantity = document.createElement("div");
      quantity.className = "booking-quantity";
      const quantityLabel = document.createElement("span");
      quantityLabel.textContent = "Jumlah";
      const input = document.createElement("input");
      input.type = "number";
      input.min = "0";
      input.step = "1";
      input.value = "";
      input.inputMode = "numeric";
      input.setAttribute("aria-label", "Jumlah Pax " + room.name);
      const pax = document.createElement("span");
      pax.textContent = "Pax";
      quantity.append(quantityLabel, input, pax);
      roomCard.append(roomName, capacity, roomPrice, quantity);
      detailPanel.append(roomCard);
      paxInputs.push({ room, input, amount });
    });

    const total = document.createElement("p");
    total.className = "booking-total";
    total.textContent = "Total : IDR 0";
    const updateTotal = () => {
      let sum = 0;
      paxInputs.forEach(({ input, amount }) => {
        const count = Math.max(0, Math.floor(Number(input.value) || 0));
        if (amount !== null) sum += count * amount;
      });
      total.textContent = "Total : " + moneyText(sum);
      return sum;
    };
    paxInputs.forEach(({ input }) => input.addEventListener("input", updateTotal));
    detailPanel.append(total);

    const actionButton = (text, className) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "booking-action " + className;
      button.textContent = text;
      return button;
    };
    const customerForm = document.createElement("section");
    customerForm.className = "booking-customer-form";
    customerForm.hidden = true;
    const customerHeading = document.createElement("h4");
    customerHeading.textContent = "Data Pemesanan";
    customerForm.append(customerHeading);
    const makeCustomerInput = (captionText, type, placeholder) => {
      const label = document.createElement("label");
      label.className = "booking-field";
      const caption = document.createElement("strong");
      caption.textContent = captionText;
      const field = type === "textarea" ? document.createElement("textarea") : document.createElement("input");
      if (type !== "textarea") field.type = type;
      field.placeholder = placeholder;
      field.required = true;
      field.autocomplete = type === "tel" ? "tel" : (captionText === "Nama Lengkap" ? "name" : "street-address");
      label.append(caption, field);
      customerForm.append(label);
      return field;
    };
    const customerName = makeCustomerInput("Nama Lengkap", "text", "Masukkan nama sesuai identitas");
    const customerPhone = makeCustomerInput("Nomor Telepon / WhatsApp", "tel", "Contoh: 081234567890");
    const customerAddress = makeCustomerInput("Alamat Lengkap", "textarea", "Masukkan alamat domisili");
    const orderButton = actionButton("Pesan Paket", "booking-order");
    let customerFormShown = false;
    orderButton.addEventListener("click", async () => {
      if (!customerFormShown) {
        customerForm.hidden = false;
        customerFormShown = true;
        orderButton.textContent = "Buat PDF & Kirim ke WhatsApp";
        customerName.focus();
        customerForm.scrollIntoView({ behavior: "smooth", block: "nearest" });
        return;
      }
      const customer = {
        name: customerName.value.trim(),
        phone: customerPhone.value.trim(),
        address: customerAddress.value.trim()
      };
      if (!customer.name || !customer.phone || !customer.address) {
        total.textContent = "Lengkapi nama, nomor telepon, dan alamat terlebih dahulu.";
        (!customer.name ? customerName : !customer.phone ? customerPhone : customerAddress).focus();
        return;
      }
      const selected = paxInputs.map(({ room, input, amount }) => ({
        name: room.name,
        count: Math.max(0, Math.floor(Number(input.value) || 0)),
        amount
      })).filter(entry => entry.count > 0);
      if (!selected.length) {
        total.textContent = "Silakan isi jumlah Pax terlebih dahulu.";
        return;
      }
      const sum = updateTotal();
      const message = [
        "Assalamualaikum, saya ingin memesan paket " + (item.package_name || "Umrah"),
        "Nama: " + customer.name,
        "Nomor Telepon: " + customer.phone,
        "Alamat: " + customer.address,
        "Program: " + durationText,
        "Bandara: " + airportText,
        "Keberangkatan: " + dateText,
        ...selected.map(entry => entry.name + ": " + entry.count + " Pax"),
        "Total estimasi: " + moneyText(sum),
        ...(selected.some(entry => entry.amount === null) ? ["Catatan: Harga kamar yang belum tercantum akan dikonfirmasi admin."] : [])
      ].join("\n");

      // Buka tab WhatsApp ketika klik masih langsung dari pengguna agar tidak diblokir setelah await.
      let whatsappWindow = null;
      try {
        whatsappWindow = window.open("about:blank", "_blank");
        if (whatsappWindow) {
          whatsappWindow.document.write("<!doctype html><html><meta charset='utf-8'><title>Menyiapkan pesanan</title><body style='font:16px Arial;padding:24px'>Menyiapkan WhatsApp…</body></html>");
          whatsappWindow.document.close();
        }
      } catch (popupError) {
        console.warn("Tab WhatsApp tidak dapat disiapkan:", popupError);
      }

      orderButton.disabled = true;
      orderButton.textContent = "Membuat PDF...";
      const loadPdfLibrary = async () => {
        if (window.jspdf?.jsPDF) return window.jspdf.jsPDF;

        // Gunakan beberapa CDN agar PDF tetap bisa dibuat jika salah satu CDN diblokir/jaringan gagal.
        const sources = [
          "https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js",
          "https://unpkg.com/jspdf@2.5.2/dist/jspdf.umd.min.js",
          "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.2/jspdf.umd.min.js"
        ];
        for (const src of sources) {
          const loaded = await new Promise(resolve => {
            const script = document.createElement("script");
            const timeout = window.setTimeout(() => {
              script.remove();
              resolve(false);
            }, 12000);
            script.src = src;
            script.async = true;
            script.onload = () => {
              window.clearTimeout(timeout);
              resolve(Boolean(window.jspdf?.jsPDF));
            };
            script.onerror = () => {
              window.clearTimeout(timeout);
              script.remove();
              resolve(false);
            };
            document.head.appendChild(script);
          });
          if (loaded && window.jspdf?.jsPDF) return window.jspdf.jsPDF;
        }
        return null;
      };
      const safeFilePart = value => String(value || "paket").normalize("NFKD")
        .replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 45) || "paket";
      try {
        const JsPDF = await loadPdfLibrary();
        if (!JsPDF) throw new Error("Pustaka PDF tidak dapat dimuat. Periksa koneksi internet.");
        const doc = new JsPDF({ unit: "mm", format: "a4" });
        const pageWidth = doc.internal.pageSize.getWidth();
        const margin = 18;
        const usableWidth = pageWidth - margin * 2;
        let y = 20;
        const addLine = (label, value, options = {}) => {
          const textValue = String(value ?? "-").trim() || "-";
          const lines = doc.splitTextToSize((label ? label + ": " : "") + textValue, usableWidth);
          const lineHeight = options.lineHeight || 6;
          if (y + lines.length * lineHeight > 278) {
            doc.addPage();
            y = 20;
          }
          if (options.bold) doc.setFont("helvetica", "bold");
          else doc.setFont("helvetica", "normal");
          doc.setFontSize(options.size || 10);
          doc.text(lines, margin, y);
          y += lines.length * lineHeight + (options.after ?? 2);
        };
        doc.setFillColor(16, 43, 54);
        doc.rect(0, 0, pageWidth, 34, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(17);
        doc.text(CATALOG_NAME, margin, 15);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text("RINCIAN PEMESANAN PAKET UMROH & HAJI", margin, 23);
        y = 45;
        doc.setTextColor(30, 45, 50);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(15);
        const packageTitle = doc.splitTextToSize(item.package_name || "Paket Perjalanan", usableWidth);
        doc.text(packageTitle, margin, y);
        y += packageTitle.length * 7 + 4;
        doc.setDrawColor(201, 166, 107);
        doc.line(margin, y, pageWidth - margin, y);
        y += 9;
        addLine("Nama pemesan", customer.name);
        addLine("Nomor telepon", customer.phone);
        addLine("Alamat", customer.address);
        addLine("Program", durationText);
        addLine("Tanggal keberangkatan", dateText);
        addLine("Bandara", airportText);
        addLine("Hotel Makkah", item.makkah_hotel || "-");
        addLine("Hotel Madinah", item.madinah_hotel || "-");
        addLine("Maskapai", item.airline || "-");
        addLine("Sisa kursi", item.available_seats ?? "-");
        if (item.package_description || item.trip_name) addLine("Keterangan", item.package_description || item.trip_name);
        y += 3;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.text("RINCIAN PILIHAN KAMAR", margin, y);
        y += 8;
        selected.forEach(entry => {
          const priceLine = entry.amount === null ? "Harga dikonfirmasi admin" : moneyText(entry.amount) + " / Pax";
          addLine(entry.name + " (" + entry.count + " Pax)", priceLine, { after: 3 });
        });
        y += 2;
        doc.setFillColor(246, 244, 239);
        doc.roundedRect(margin, y, usableWidth, 18, 2, 2, "F");
        doc.setTextColor(80, 80, 80);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.text("TOTAL ESTIMASI", margin + 4, y + 7);
        doc.setTextColor(189, 85, 72);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.text(moneyText(sum), margin + 4, y + 14);
        y += 27;
        doc.setTextColor(70, 80, 82);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        addLine("", "Dokumen ini merupakan rincian permintaan pemesanan, bukan bukti pembayaran atau tiket keberangkatan.", { size: 8, after: 3 });
        addLine("", "Konfirmasi ketersediaan dan pembayaran melalui WhatsApp 081316635003.", { size: 8, after: 3 });
        addLine("", "Dibuat: " + new Date().toLocaleString("id-ID"), { size: 8, after: 0 });
        const filename = "Pemesanan-" + safeFilePart(item.package_name) + ".pdf";
        const blob = doc.output("blob");
        if (!(blob instanceof Blob) || blob.size < 100) {
          throw new Error("PDF kosong atau gagal dibuat. Silakan coba lagi.");
        }
        const url = URL.createObjectURL(blob);
        const download = document.createElement("a");
        download.href = url;
        download.download = filename;
        download.style.display = "none";
        document.body.append(download);
        download.click();
        download.remove();
        // Beri browser mobile waktu memulai unduhan sebelum URL dicabut.
        setTimeout(() => URL.revokeObjectURL(url), 5 * 60 * 1000);

        // WhatsApp hanya menerima teks dari tautan web; PDF harus dilampirkan pengguna.
        const whatsappUrl = "https://wa.me/6281316635003?text=" + encodeURIComponent(
          message + "\nPDF rincian pemesanan sudah diunduh dan akan saya lampirkan."
        );
        if (whatsappWindow && !whatsappWindow.closed) {
          whatsappWindow.location.replace(whatsappUrl);
          total.textContent = "PDF sedang diunduh. WhatsApp dibuka dengan rincian pesanan; lampirkan PDF dari folder Unduhan.";
        } else {
          total.textContent = "PDF sudah dibuat. Pop-up WhatsApp diblokir. ";
          const waLink = document.createElement("a");
          waLink.href = whatsappUrl;
          waLink.target = "_blank";
          waLink.rel = "noopener";
          waLink.textContent = "Ketuk di sini untuk membuka WhatsApp";
          waLink.style.display = "inline-block";
          waLink.style.marginLeft = "6px";
          waLink.style.fontWeight = "700";
          total.append(waLink);
        }
        const pdfLink = document.createElement("a");
        pdfLink.href = url;
        pdfLink.download = filename;
        pdfLink.textContent = "Unduh PDF jika belum terunduh";
        pdfLink.style.display = "inline-block";
        pdfLink.style.marginLeft = "8px";
        pdfLink.style.fontWeight = "700";
        total.append(pdfLink);
      } catch (error) {
        if (whatsappWindow && !whatsappWindow.closed) whatsappWindow.close();
        if (error?.name === "AbortError") {
          total.textContent = "Proses dibatalkan. Jika PDF belum terunduh, tekan Pesan Paket kembali.";
        } else {
          console.error("Gagal membuat atau membagikan PDF pemesanan:", error);
          total.textContent = error?.message || "PDF gagal dibuat. Silakan coba lagi.";
        }
      } finally {
        orderButton.disabled = false;
        orderButton.textContent = customerFormShown ? "Buat PDF & Kirim ke WhatsApp" : "Pesan Paket";
      }
    });
    const consultButton = actionButton("Konsultasi Paket", "booking-consult");
    consultButton.addEventListener("click", () => {
      const message = "Assalamualaikum, saya ingin konsultasi paket " + (item.package_name || "Umrah") + ". Mohon informasi lebih lanjut.";
      window.open("https://wa.me/6281316635003?text=" + encodeURIComponent(message), "_blank", "noopener");
    });
    const brochureButton = actionButton("Download Brosur", "booking-brochure");
    brochureButton.addEventListener("click", () => {
      const brochure = window.open("", "_blank");
      if (!brochure) {
        alert("Izinkan pop-up untuk membuka brosur dan menyimpannya sebagai PDF.");
        return;
      }
      const safe = (value) => String(value ?? "").replace(/[&<>"]/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[char]));
      const roomLines = bookingRates.map(room => "<li>" + safe(room.name) + " — " + safe(room.price == null ? "Hubungi Kami" : moneyText(moneyValue(room.price))) + "/Pax</li>").join("");
      brochure.document.write("<!doctype html><html lang='id'><meta charset='utf-8'><title>Brosur " + safe(item.package_name) + "</title><style>body{font:16px Arial,sans-serif;color:#263238;max-width:760px;margin:40px auto;padding:24px}h1{color:#78a936}li{margin:12px 0}.meta{line-height:1.9}button{padding:12px 20px;background:#78a936;color:white;border:0;border-radius:5px}@media print{button{display:none}}</style><h1>" + safe(item.package_name) + "</h1><p>" + safe(item.package_description || item.trip_name || "") + "</p><div class='meta'>Program: " + safe(durationText) + "<br>Tanggal: " + safe(dateText) + "<br>Hotel Makkah: " + safe(item.makkah_hotel || "-") + "<br>Hotel Madinah: " + safe(item.madinah_hotel || "-") + "<br>Maskapai: " + safe(item.airline || "-") + "<br>Bandara: " + safe(airportText) + "</div><h2>Pilihan Harga</h2><ul>" + roomLines + "</ul><p>Hubungi WhatsApp 081316635003 untuk konfirmasi.</p><button onclick='window.print()'>Cetak / Simpan PDF</button></html>");
      brochure.document.close();
      brochure.focus();
    });
    detailPanel.append(customerForm, orderButton, consultButton, brochureButton);

    link.addEventListener("click", () => {
      const willOpen = detailPanel.hidden;
      if (willOpen) {
        document.body.append(detailPanel);
        detailPanel.hidden = false;
        detailPanel.scrollTop = 0;
        link.setAttribute("aria-expanded", "true");
        arrow.textContent = "⌃";
        closeDetail.focus();
      } else {
        detailPanel.hidden = true;
        info.append(detailPanel);
        link.setAttribute("aria-expanded", "false");
        arrow.textContent = "⌄";
      }
    });

    info.append(number, title, description, details, seats, priceHeading, startingPrice, rates, inclusions, link, detailPanel);
    card.append(frame, info);
    grid.append(card);
  });
});
