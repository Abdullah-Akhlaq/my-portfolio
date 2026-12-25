(function () {
  var nav = document.getElementById("nav");
  var road = document.getElementById("road");
  var car = document.getElementById("car");
  var brake = document.getElementById("brake");
  var w1 = document.getElementById("w1");
  var w2 = document.getElementById("w2");
  var reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;

  /* mobile menu */
  var burger = document.getElementById("burger");
  if (burger) {
    burger.addEventListener("click", function () {
      var open = document.body.classList.toggle("menu-open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    document.querySelectorAll(".overlay a").forEach(function (a) {
      a.addEventListener("click", function () {
        document.body.classList.remove("menu-open");
        burger.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* scroll reveal */
  var io = new IntersectionObserver(
    function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.14 }
  );
  document.querySelectorAll(".reveal").forEach(function (el) {
    io.observe(el);
  });

  /* scroll-spy */
  var links = [].slice.call(document.querySelectorAll('.nav-r a[href^="#"]:not(.avail)'));
  var sections = links
    .map(function (l) {
      return document.querySelector(l.getAttribute("href"));
    })
    .filter(Boolean);
  var spy = new IntersectionObserver(
    function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          links.forEach(function (l) {
            l.classList.toggle(
              "active",
              l.getAttribute("href") === "#" + e.target.id
            );
          });
        }
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  sections.forEach(function (s) {
    spy.observe(s);
  });

  /* pointer-reactive hero (desktop pointers only) */
  (function () {
    var hero = document.querySelector(".hero"),
      stage = document.querySelector(".stage"),
      pf = document.querySelector(".pframe");
    if (reduce || !hero || !matchMedia("(hover:hover) and (pointer:fine)").matches) return;
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    function apply() {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      if (stage) stage.style.transform = "translate(" + cx * 14 + "px," + cy * 14 + "px)";
      if (pf) pf.style.transform = "perspective(800px) rotateY(" + cx * 4 + "deg) rotateX(" + -cy * 4 + "deg)";
      raf = Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001 ? requestAnimationFrame(apply) : 0;
    }
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(apply);
    });
    hero.addEventListener("pointerleave", function () {
      tx = 0; ty = 0;
      if (!raf) raf = requestAnimationFrame(apply);
    });
  })();

  /* count-up stats */
  (function () {
    var st = document.querySelector(".stats");
    if (!st) return;
    function countUp(el) {
      var tgt = +el.dataset.count,
        suf = el.dataset.suffix || "",
        d = 1100,
        t0 = null;
      function step(ts) {
        if (t0 === null) t0 = ts;
        var p = Math.min(1, (ts - t0) / d),
          e = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(tgt * e) + suf;
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    if (reduce) {
      st.querySelectorAll(".n[data-count]").forEach(function (el) {
        el.textContent = el.dataset.count + (el.dataset.suffix || "");
      });
      return;
    }
    var sb = new IntersectionObserver(
      function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.querySelectorAll(".n[data-count]").forEach(countUp);
            sb.unobserve(e.target);
          }
        });
      },
      { threshold: 0.4 }
    );
    sb.observe(st);
  })();

  /* scroll-driven car */
  var lastY = window.scrollY,
    targetX = 0,
    curX = 0,
    rot = 0,
    vel = 0,
    tilt = 0,
    smokeAcc = 0;

  function docProg() {
    var h = document.documentElement;
    var m = h.scrollHeight - h.clientHeight;
    return m <= 0 ? 0 : Math.min(1, Math.max(0, window.scrollY / m));
  }

  window.addEventListener(
    "scroll",
    function () {
      nav.classList.toggle("scrolled", window.scrollY > 20);
      vel = window.scrollY - lastY;
      lastY = window.scrollY;
    },
    { passive: true }
  );

  function spawnSmoke(x, warm) {
    if (!road) return;
    var s = document.createElement("div");
    s.className = "smoke";
    s.style.left = x + "px";
    s.style.background = warm
      ? "rgba(255,150,90,.45)"
      : "rgba(200,200,210,.5)";
    road.appendChild(s);
    var t = 0,
      drift = Math.random() * 8 - 4;
    (function anim() {
      t += 1;
      var p = t / 42;
      s.style.transform =
        "translate(" + drift * p + "px," + -42 * p + "px) scale(" + (1 + p * 1.7) + ")";
      s.style.opacity = 0.5 * (1 - p);
      if (p < 1) requestAnimationFrame(anim);
      else s.remove();
    })();
  }

  function loop() {
    var vw = window.innerWidth,
      cw = 104,
      pad = 24;
    targetX = docProg() * (vw - cw - pad * 2) + pad;
    curX += (targetX - curX) * 0.12;
    var dx = targetX - curX;

    /* squat: nose-down when accelerating (scroll down), nose-up when braking */
    var wantTilt = Math.max(-2, Math.min(2, vel * 0.14));
    tilt += (wantTilt - tilt) * 0.15;
    if (car) car.style.transform = "translateX(" + curX + "px) rotate(" + tilt + "deg)";

    rot = (rot + Math.abs(vel) * 0.6 + Math.abs(dx) * 0.4) % 360;
    if (w1) {
      w1.style.transformOrigin = "30px 34px";
      w1.style.transform = "rotate(" + rot + "deg)";
    }
    if (w2) {
      w2.style.transformOrigin = "78px 34px";
      w2.style.transform = "rotate(" + rot + "deg)";
    }
    if (brake) {
      var up = vel < -1;
      brake.setAttribute("fill", up ? "#FF3B30" : "#5a1512");
      brake.style.filter = up ? "drop-shadow(0 0 6px #FF3B30)" : "none";
    }
    if (vel > 1.5) {
      smokeAcc += vel;
      if (smokeAcc > 22) {
        spawnSmoke(curX + 6, vel > 6);
        smokeAcc = 0;
      }
    }
    vel *= 0.85;
    requestAnimationFrame(loop);
  }
  if (!reduce) loop();
})();
