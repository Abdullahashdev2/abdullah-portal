/* 📜 يعبّي بيانات النشاط من config.js (PORTAL.legal) + الشريط فوق + الفهرس + التذييل
   أي حقل فاضي يطلع «يُضاف قريباً» — عشان الصفحات تشتغل قبل ما تكتمل البيانات */
(function () {
  const P = window.PORTAL || {}, L = P.legal || {}, brand = (P.brand && P.brand.name) || "بوابة عبدالله";
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const AR = (s) => String(s).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
  const soon = '<span class="ph">(يُضاف قريباً)</span>';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const date = (d) => { try { return new Date(d + "T12:00:00").toLocaleDateString("ar-SA-u-ca-gregory", { year: "numeric", month: "long", day: "numeric" }); } catch (e) { return d; } };

  const val = {
    brand: esc(brand),
    business: L.business ? esc(L.business) : esc(brand),
    cr: L.cr ? esc(L.cr) : soon,
    vat: L.vat ? esc(L.vat) : "",
    email: L.email ? `<a href="mailto:${esc(L.email)}">${esc(L.email)}</a>` : soon,
    phone: L.phone ? `<a href="https://wa.me/${esc(String(L.phone).replace(/\D/g, ""))}" rel="noopener">${esc(L.phone)}</a>` : "",
    city: esc(L.city || "المملكة العربية السعودية"),
    updated: date(L.updated || "2026-12-11"),
  };
  $$("[data-l]").forEach((el) => { const k = el.dataset.l; if (val[k]) el.innerHTML = val[k]; else el.closest("[data-opt]") ? el.closest("[data-opt]").remove() : (el.innerHTML = soon); });

  // الشريط فوق
  const page = location.pathname.split("/").pop() || "";
  const tabs = [["terms.html", "الشروط"], ["privacy.html", "الخصوصية"], ["refund.html", "الاسترجاع"]];
  const top = document.createElement("header"); top.className = "top";
  top.innerHTML = `<a class="brand" href="index.html" aria-label="الرجوع للبوابة"><img src="assets/icon/favicon-32.png" alt="" /><span>${val.brand}</span></a>
    <nav class="tabs" aria-label="الصفحات القانونية">${tabs.map(([h, t]) => `<a href="${h}"${h === page ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`;
  document.body.prepend(top);

  // الفهرس من عناوين الأقسام + ترقيم
  const secs = $$("main section[id]"), toc = $("#toc");
  secs.forEach((s, i) => { const h = $("h2", s); if (h && !$(".n", h)) h.insertAdjacentHTML("afterbegin", `<span class="n">${AR(i + 1)}</span>`); });
  if (toc && secs.length) toc.innerHTML = `<b>المحتويات</b><ol>${secs.map((s) => `<li><a href="#${s.id}">${esc($("h2", s).textContent.replace(/^[٠-٩]+/, "").trim())}</a></li>`).join("")}</ol>`;

  // التذييل
  const f = document.createElement("footer");
  f.innerHTML = `<span>© ${AR(new Date().getFullYear())} ${val.business}${L.cr ? " · س.ت " + esc(L.cr) : ""}${L.vat ? " · الرقم الضريبي " + esc(L.vat) : ""}</span>
    <span>${tabs.map(([h, t]) => `<a href="${h}">${t}</a>`).join(" · ")} · <a href="index.html">البوابة</a></span>`;
  document.body.append(f);
})();
