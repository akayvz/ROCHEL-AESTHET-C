(function () {
  var header = document.getElementById("siteHeader");
  var menuToggle = document.querySelector(".menu-toggle");
  var mobileMenu = document.getElementById("mobileMenu");
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function closeMenu() {
    if (!header || !menuToggle) {
      return;
    }

    header.classList.remove("menu-active");
    document.body.classList.remove("menu-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Menüyü aç");
  }

  if (menuToggle && header && mobileMenu) {
    menuToggle.addEventListener("click", function () {
      var isOpen = header.classList.toggle("menu-active");
      document.body.classList.toggle("menu-open", isOpen);
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "Menüyü kapat" : "Menüyü aç");
    });

    mobileMenu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeMenu);
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (event) {
      var targetId = link.getAttribute("href");

      if (!targetId || targetId === "#") {
        return;
      }

      var target = document.querySelector(targetId);

      if (!target) {
        return;
      }

      event.preventDefault();
      closeMenu();
      target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    });
  });

  function updateHeaderState() {
    if (!header) {
      return;
    }

    header.classList.toggle("is-scrolled", window.scrollY > 20);
  }

  updateHeaderState();
  window.addEventListener("scroll", updateHeaderState, { passive: true });

  function initGalleryFilmStrip() {
    var track = document.querySelector(".gallery-grid");

    if (!track || track.dataset.filmStripReady === "true") {
      return;
    }

    var originals = Array.prototype.slice.call(track.children);

    if (!originals.length) {
      return;
    }

    track.dataset.filmStripReady = "true";

    function makeClone(item) {
      var clone = item.cloneNode(true);
      clone.classList.add("gallery-clone", "is-visible");
      clone.setAttribute("aria-hidden", "true");
      return clone;
    }

    var before = document.createDocumentFragment();
    var after = document.createDocumentFragment();

    originals.forEach(function (item) {
      before.appendChild(makeClone(item));
      after.appendChild(makeClone(item));
    });

    track.insertBefore(before, track.firstChild);
    track.appendChild(after);

    var segment = 0;
    var dragging = false;
    var startX = 0;
    var startScroll = 0;
    var resizeTimer = null;
    var currentPosition = 0;
    var lastFrame = 0;
    var speed = 42;

    function measure(resetPosition) {
      segment = track.scrollWidth / 3;

      if (resetPosition && segment) {
        currentPosition = segment;
        track.scrollLeft = currentPosition;
      }
    }

    function normalize() {
      if (!segment) {
        return;
      }

      currentPosition = track.scrollLeft;

      if (currentPosition >= segment * 2) {
        currentPosition -= segment;
      } else if (currentPosition <= segment * 0.08) {
        currentPosition += segment;
      }

      track.scrollLeft = currentPosition;
    }

    function endDrag() {
      dragging = false;
      track.classList.remove("is-dragging");
      normalize();
    }

    track.addEventListener("pointerdown", function (event) {
      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }

      dragging = true;
      startX = event.clientX;
      startScroll = track.scrollLeft;
      currentPosition = startScroll;
      track.classList.add("is-dragging");

      if (track.setPointerCapture) {
        track.setPointerCapture(event.pointerId);
      }
    });

    track.addEventListener("pointermove", function (event) {
      if (!dragging) {
        return;
      }

      event.preventDefault();
      currentPosition = startScroll - (event.clientX - startX);
      track.scrollLeft = currentPosition;
      normalize();
    });

    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);
    track.addEventListener("mouseleave", function () {
      if (dragging) {
        endDrag();
      }
    });

    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        measure(true);
      }, 140);
    });

    window.addEventListener("load", function () {
      measure(true);
    });

    function tick(timestamp) {
      if (!lastFrame) {
        lastFrame = timestamp;
      }

      var delta = Math.min(timestamp - lastFrame, 48);
      lastFrame = timestamp;

      if (!dragging && !reducedMotion && segment) {
        currentPosition = track.scrollLeft + (delta * speed) / 1000;
        track.scrollLeft = currentPosition;
        normalize();
      }

      window.requestAnimationFrame(tick);
    }

    window.requestAnimationFrame(function () {
      measure(true);
      window.setTimeout(function () {
        measure(true);
      }, 250);
      window.requestAnimationFrame(tick);
    });
  }

  initGalleryFilmStrip();

  var staggerGroups = document.querySelectorAll("[data-stagger]");

  staggerGroups.forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (child, index) {
      child.classList.add("reveal");
      child.dataset.reveal = "up";
      child.dataset.delay = String(index * 140);
    });
  });

  var animatedItems = document.querySelectorAll(".reveal, .image-frame, .service-item");

  if (reducedMotion || !("IntersectionObserver" in window)) {
    animatedItems.forEach(function (item) {
      item.classList.add("is-visible");
    });
    return;
  }

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) {
          return;
        }

        var item = entry.target;
        var delay = Number(item.dataset.delay || 0);

        if (delay) {
          item.style.transitionDelay = delay + "ms";
        }

        item.classList.add("is-visible");
        observer.unobserve(item);
      });
    },
    {
      threshold: 0.14,
      rootMargin: "0px 0px -8% 0px"
    }
  );

  animatedItems.forEach(function (item) {
    observer.observe(item);
  });
})();
