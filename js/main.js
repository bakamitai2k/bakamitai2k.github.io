/* Портфолио: тема, шапка, reveal-анимации, параллакс, активный раздел.
   Все эффекты уважают prefers-reduced-motion. */
(function () {
  "use strict";

  var root = document.documentElement;
  var btn = document.getElementById("themeBtn");

  function stored() {
    try { return localStorage.getItem("theme"); } catch (e) { return null; }
  }

  function apply(theme) {
    if (theme === "dark" || theme === "light") {
      root.setAttribute("data-theme", theme);
    } else {
      root.removeAttribute("data-theme");
    }
  }

  // Приоритет: ?theme= (превью/скриншоты) → сохранённый выбор → системная схема
  var param = new URLSearchParams(location.search).get("theme");
  apply(param || stored());

  if (btn) {
    btn.addEventListener("click", function () {
      var current = root.getAttribute("data-theme") ||
        (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      var next = current === "dark" ? "light" : "dark";
      var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (document.startViewTransition && !calm) {
        // Круг расходуется от центра кнопки: координаты и радиус — в переменные,
        // их читают ::view-transition-new(root) в style.css
        var rect = btn.getBoundingClientRect();
        var x = rect.left + rect.width / 2;
        var y = rect.top + rect.height / 2;
        var r = Math.hypot(Math.max(x, (window.innerWidth || 0) - x),
                           Math.max(y, (window.innerHeight || 0) - y));
        root.style.setProperty("--vt-x", x + "px");
        root.style.setProperty("--vt-y", y + "px");
        root.style.setProperty("--vt-r", Math.ceil(r) + "px");
        document.startViewTransition(function () { apply(next); });
      } else {
        apply(next);
      }

      // Полоса браузера следует за выбранной темой
      var metaColor = next === "dark" ? "#000000" : "#FFFFFF";
      var metas = document.querySelectorAll('meta[name="theme-color"]');
      for (var i = 0; i < metas.length; i++) {
        metas[i].setAttribute("content", metaColor);
      }

      try { localStorage.setItem("theme", next); } catch (e) { /* приватный режим */ }
    });
  }

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Шапка: линия появляется после начала прокрутки
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  // Появление блоков: каскад внутри одной группы
  var revealables = Array.prototype.slice.call(document.querySelectorAll(".reveal, .zoom-in"));
  if (!reduce && "IntersectionObserver" in window) {
    var groups = new Map();
    revealables.forEach(function (el) {
      var parent = el.parentElement;
      var list = groups.get(parent) || [];
      list.push(el);
      groups.set(parent, list);
    });
    groups.forEach(function (list) {
      list.forEach(function (el, i) {
        var step = Math.min(i, 5) * 0.07;
        el.style.setProperty("--d", step.toFixed(2) + "s");
      });
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -6% 0px" });
    revealables.forEach(function (el) { io.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add("is-visible"); });
  }

  // Параллакс: едва заметный сдвиг крупных изображений
  var layers = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
  if (!reduce && layers.length) {
    var ticking = false;

    var update = function () {
      ticking = false;
      var vh = window.innerHeight || 1;
      layers.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.bottom < -200 || rect.top > vh + 200) return;
        var speed = parseFloat(el.getAttribute("data-parallax")) || 14;
        var center = rect.top + rect.height / 2;
        var progress = (center - vh / 2) / vh; // примерно -1…1
        var shift = Math.max(-1, Math.min(1, progress)) * speed;
        el.style.transform = "translate3d(0," + shift.toFixed(2) + "px,0)";
      });
    };
    var request = function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request, { passive: true });
  }

  // Активный пункт навигации
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.site-nav a[href^="#"]'));
  var sections = navLinks
    .map(function (a) { return document.querySelector(a.getAttribute("href")); })
    .filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    var navIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) {
          if (a.getAttribute("href") === "#" + entry.target.id) {
            a.setAttribute("aria-current", "true");
          } else {
            a.removeAttribute("aria-current");
          }
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { navIo.observe(s); });
  }

  // Печать резюме: кнопка в шапке раздела
  var printBtn = document.getElementById("printResumeBtn");
  if (printBtn) {
    printBtn.addEventListener("click", function () { window.print(); });
  }

  // Год в подвале
  var year = document.getElementById("year");
  if (year) { year.textContent = String(new Date().getFullYear()); }
})();
