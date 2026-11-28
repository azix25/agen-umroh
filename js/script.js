document.addEventListener("DOMContentLoaded",()=>{const menu=document.querySelector(".menu-toggle");const nav=document.querySelector(".nav");menu?.addEventListener("click",()=>{const open=nav.classList.toggle("open");menu.setAttribute("aria-expanded",String(open));});nav?.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>{nav.classList.remove("open");menu?.setAttribute("aria-expanded","false");}));const year=document.getElementById("year");if(year)year.textContent=new Date().getFullYear();const SUPABASE_URL="https://nqwqlhcwiwprsbcdadhy.supabase.co";const SUPABASE_KEY="sb_publishable_HSLy26SUHWwpow0smZrB2Q_sNchYRDx";const bucket="darul-haramain-images";document.querySelectorAll(".brand-mark").forEach(mark=>{const logo=mark.querySelector(".site-logo-image");if(!logo)return;logo.loading="eager";logo.decoding="async";logo.src=SUPABASE_URL+"/storage/v1/object/public/"+bucket+"/logo-main";logo.addEventListener("load",()=>mark.classList.add("has-logo"),{once:true});logo.addEventListener("error",()=>{mark.classList.remove("has-logo");logo.removeAttribute("src");},{once:true});});const files=[["schedule-main","schedule-preview"],...Array.from({length:7},(_,i)=>["package-"+(i+1),"package-preview-"+(i+1)])];files.forEach(([path,imgId])=>{const img=document.getElementById(imgId);if(!img)return;const url=SUPABASE_URL+"/storage/v1/object/public/"+bucket+"/"+path;img.loading=imgId==="schedule-preview"?"eager":"lazy";img.decoding="async";img.fetchPriority=imgId==="schedule-preview"?"high":"low";img.src=url;img.addEventListener("error",()=>{img.src=imgId==="schedule-preview"?"images/jadwal-placeholder.svg":"images/paket-placeholder.svg";},{once:true});});const db=window.supabase?.createClient(SUPABASE_URL,SUPABASE_KEY);if(db){db.from("package_details").select("package_no,package_name,trip_name,price").order("package_no").then(({data,error})=>{if(error){console.error("Gagal memuat informasi paket:",error.message);return;}data?.forEach(item=>{const card=document.querySelectorAll(".package-card")[item.package_no-1];if(!card)return;const title=card.querySelector("h3");const desc=card.querySelector("p");if(title)title.textContent=item.package_name||"Nama Paket Perjalanan";const details=[item.trip_name,item.price===null||item.price===undefined?"":"Harga: "+new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(item.price)].filter(Boolean);if(desc)desc.textContent=details.join(" · ")||"Hubungi kami untuk informasi paket.";const link=card.querySelector(".player-link");if(link){const message="Assalamualaikum, saya ingin bertanya tentang "+(item.package_name||"paket perjalanan")+(item.trip_name?" ("+item.trip_name+")":"")+(item.price===null||item.price===undefined?"":" dengan harga "+new Intl.NumberFormat("id-ID").format(item.price)+" rupiah") ;link.href="https://wa.me/6281316635003?text="+encodeURIComponent(message);}});});}});

/* Tampilan gambar utuh saat pengunjung mengetuk foto */
const lightbox=document.createElement("div");
lightbox.className="image-lightbox";
lightbox.setAttribute("role","dialog");
lightbox.setAttribute("aria-modal","true");
lightbox.setAttribute("aria-label","Tampilan gambar penuh");
lightbox.hidden=true;
lightbox.innerHTML='<button class="lightbox-close" type="button" aria-label="Kembali">×</button><div class="lightbox-content"><img class="lightbox-image" alt=""><span class="lightbox-caption"></span></div><button class="lightbox-back" type="button">Kembali</button>';
document.body.appendChild(lightbox);
const lightboxImage=lightbox.querySelector(".lightbox-image");
const lightboxCaption=lightbox.querySelector(".lightbox-caption");
const closeLightbox=()=>{lightbox.hidden=true;document.body.classList.remove("lightbox-open");lightboxImage.removeAttribute("src");};
lightbox.querySelectorAll(".lightbox-close,.lightbox-back").forEach(button=>button.addEventListener("click",closeLightbox));
lightbox.addEventListener("click",event=>{if(event.target===lightbox)closeLightbox();});
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!lightbox.hidden)closeLightbox();});
document.querySelectorAll(".image-frame img").forEach(img=>{
  img.tabIndex=0;
  img.setAttribute("role","button");
  img.setAttribute("aria-label","Lihat gambar utuh: "+(img.alt||"foto"));
  img.addEventListener("click",()=>{
    if(!img.src)return;
    lightboxImage.src=img.currentSrc||img.src;
    lightboxImage.alt=img.alt||"Gambar";
    lightboxCaption.textContent=img.alt||"";
    lightbox.hidden=false;
    document.body.classList.add("lightbox-open");
    lightbox.querySelector(".lightbox-close").focus();
  });
  img.addEventListener("keydown",event=>{
    if(event.key==="Enter"||event.key===" "){event.preventDefault();img.click();}
  });
});
