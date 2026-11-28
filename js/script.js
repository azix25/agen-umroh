document.addEventListener("DOMContentLoaded", async () => {
  const SUPABASE_URL = "https://nqwqlhcwiwprsbcdadhy.supabase.co";
  const SUPABASE_KEY = "sb_publishable_HSLy26SUHWwpow0smZrB2Q_sNchYRDx";
  const BUCKET = "darul-haramain-images";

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
    .from("package_details")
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
      const numericPrice = Number(value);
      rateValue.textContent = value === null || value === undefined || value === ""
        ? "Hubungi Kami"
        : formatPackagePrice(numericPrice);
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

    const link = document.createElement("a");
    link.className = "player-link";
    link.target = "_blank";
    link.rel = "noopener";
    const message = "Assalamualaikum, saya ingin bertanya tentang "
      + (item.package_name || "paket perjalanan")
      + (item.trip_name ? " (" + item.trip_name + ")" : "")
      + (item.price == null ? "" : " dengan harga " + formatPackagePrice(item.price));
    link.href = "https://wa.me/6281316635003?text=" + encodeURIComponent(message);

    const linkText = document.createElement("span");
    linkText.textContent = "Tanya Paket via WhatsApp";
    const arrow = document.createElement("span");
    arrow.textContent = "↗";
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
    const validPrices = rateItems.map(([, value]) => Number(value)).filter(value => Number.isFinite(value) && value > 0).map(value => value >= 10000 && value < 1000000 ? value * 1000 : value);
    const legacyPrice = Number(item.price);
    const lowestPrice = validPrices.length ? Math.min(...validPrices) : (Number.isFinite(legacyPrice) && legacyPrice > 0 ? legacyPrice : null);
    startingPrice.textContent = lowestPrice === null ? "Hubungi Kami" : "IDR " + new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(lowestPrice);
    info.append(number, title, description, details, seats, priceHeading, startingPrice, rates, inclusions, link);
    card.append(frame, info);
    grid.append(card);
  });
});
