(function () {
  "use strict";

  const EMAIL_ADDRESS = "hey@tilenkavcic.com";
  let copyTimeout = null;

  async function copyTextToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (e) {
        // Fall through to legacy textarea fallback
      }
    }

    try {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.top = "-9999px";
      textArea.style.left = "-9999px";
      textArea.style.opacity = "0";
      textArea.setAttribute("readonly", "");
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      textArea.setSelectionRange(0, textArea.value.length);
      const success = document.execCommand("copy");
      document.body.removeChild(textArea);
      return success;
    } catch (err) {
      console.error("Fallback clipboard copy failed:", err);
      return false;
    }
  }

  async function copyEmailToClipboard(event, mainText) {
    if (event && typeof event.stopPropagation === "function") {
      event.stopPropagation();
    }

    const emailCopiedAlert = document.querySelector(".emailCopiedAlert");
    const emailCopiedText = document.querySelector(".emailCopiedText");

    try {
      const copied = await copyTextToClipboard(EMAIL_ADDRESS);

      if (!emailCopiedAlert || !mainText) return;

      if (emailCopiedText) {
        emailCopiedText.textContent = copied
          ? "Email successfully copied!"
          : `Copy failed — ${EMAIL_ADDRESS}`;
      }

      const windowWidth = window.innerWidth;
      const isMobile = windowWidth <= 767;
      const divWidth = emailCopiedAlert.offsetWidth || 230;
      const divHeight = emailCopiedAlert.offsetHeight || 50;

      let divLeft;
      if (isMobile || !event || typeof event.clientX !== "number" || event.clientX === 0) {
        divLeft = Math.max(Math.round((windowWidth - divWidth) / 2), 12);
      } else {
        divLeft = event.clientX - divWidth / 2;
        divLeft = Math.max(divLeft, 12);
        divLeft = Math.min(divLeft, windowWidth - divWidth - 12);
      }

      const textRect = mainText.getBoundingClientRect();
      const divTop = Math.max(textRect.top - divHeight - 14, 12);

      emailCopiedAlert.style.left = `${divLeft}px`;
      emailCopiedAlert.style.top = `${divTop}px`;
      emailCopiedAlert.classList.add("visible");

      if (copyTimeout) {
        clearTimeout(copyTimeout);
      }

      copyTimeout = setTimeout(() => {
        emailCopiedAlert.classList.remove("visible");
      }, 2500);
    } catch (err) {
      console.error("Failed to copy to clipboard:", err);
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    const skyLayer = document.querySelector(".parallaxLayer--sky");
    const farLayer = document.querySelector(".parallaxLayer--far");
    const midLayer = document.querySelector(".parallaxLayer--mid");
    const fgLayer = document.querySelector(".parallaxLayer--fg");
    const vignette = document.querySelector(".parallaxVignette");

    const mainTextContainer = document.querySelector(".mainTextContainer");
    const mainText = document.querySelector(".mainText");
    const mainTextEnding = document.querySelector(".mainTextEnding");
    const header = document.querySelector(".header");
    const linksContainer = document.querySelector(".linksContainer");
    const scrollAnim = document.querySelector(".scrollContainer");
    const scrollButton = document.querySelector(".scrollButton");
    const inactiveWrapper = document.querySelector(".inactiveWrapper");
    const inactiveTrigger = document.querySelector(".inactiveTrigger");

    if (inactiveTrigger && inactiveWrapper) {
      inactiveTrigger.addEventListener("click", function (e) {
        e.stopPropagation();
        const isOpen = inactiveWrapper.classList.toggle("is-open");
        inactiveTrigger.setAttribute("aria-expanded", isOpen ? "true" : "false");
      });

      document.addEventListener("click", function (e) {
        if (!inactiveWrapper.contains(e.target)) {
          inactiveWrapper.classList.remove("is-open");
          inactiveTrigger.setAttribute("aria-expanded", "false");
        }
      });

      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
          inactiveWrapper.classList.remove("is-open");
          inactiveTrigger.setAttribute("aria-expanded", "false");
        }
      });
    }

    if (!mainTextContainer) return;

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

    function getMinTranslateX() {
      return viewportWidth <= 767 ? 100 : 90;
    }

    function getMaxScroll() {
      return Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    }

    // Smooth symmetrical S-curve: zero velocity at boundaries, uniform feel in both directions
    function smoothstep(t) {
      const clamped = Math.max(0, Math.min(1, t));
      return clamped * clamped * (3 - 2 * clamped);
    }

    function lerp(a, b, t) {
      return a + (b - a) * t;
    }

    function applyLayerTransform(el, xPx, yPx) {
      if (!el) return;
      el.style.transform = `translate3d(${xPx.toFixed(2)}px, ${yPx.toFixed(2)}px, 0)`;
    }

    let viewportWidth = window.innerWidth;
    let viewportHeight = window.innerHeight;
    let maxScroll = getMaxScroll();

    function getScrollProgress() {
      const scrollY = window.scrollY || window.pageYOffset || 0;
      return Math.min(Math.max(scrollY / maxScroll, 0), 1);
    }

    let targetProgress = getScrollProgress();
    let currentProgress = targetProgress;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;
    let isEmailRevealed = false;
    let animId = null;
    let resizeRafId = null;
    let lastTime = performance.now();

    function syncViewportAndRender() {
      viewportWidth = window.innerWidth;
      viewportHeight = window.innerHeight;
      maxScroll = getMaxScroll();
      targetProgress = getScrollProgress();
      currentProgress = targetProgress;
      render(currentProgress, currentMouseX, currentMouseY);
    }

    if (scrollButton) {
      scrollButton.addEventListener("click", function () {
        maxScroll = getMaxScroll();
        window.scrollTo({
          top: maxScroll,
          behavior: reducedMotionQuery.matches ? "auto" : "smooth",
        });
      });
    }

    window.addEventListener(
      "resize",
      function () {
        if (resizeRafId) return;
        resizeRafId = requestAnimationFrame(function () {
          resizeRafId = null;
          syncViewportAndRender();
        });
      },
      { passive: true }
    );

    window.addEventListener("pageshow", function () {
      syncViewportAndRender();
    });

    if (typeof reducedMotionQuery.addEventListener === "function") {
      reducedMotionQuery.addEventListener("change", function () {
        if (reducedMotionQuery.matches) {
          targetMouseX = 0;
          targetMouseY = 0;
          currentMouseX = 0;
          currentMouseY = 0;
          currentProgress = targetProgress;
        }
        render(currentProgress, currentMouseX, currentMouseY);
      });
    }

    function render(progress, mx, my) {
      const mouseX = reducedMotionQuery.matches ? 0 : mx;
      const mouseY = reducedMotionQuery.matches ? 0 : my;

      // Pure pixel translate3d parallax (no scale/calc to avoid GPU tile re-rasterization)
      applyLayerTransform(
        skyLayer,
        mouseX * -4,
        lerp(0, -0.025, progress) * viewportHeight + mouseY * -2
      );
      applyLayerTransform(
        farLayer,
        lerp(0.012, -0.012, progress) * viewportWidth + mouseX * -8,
        lerp(0.045, 0.005, progress) * viewportHeight + mouseY * -4
      );
      applyLayerTransform(
        midLayer,
        lerp(0.028, -0.028, progress) * viewportWidth + mouseX * -16,
        lerp(-0.01, 0.05, progress) * viewportHeight + mouseY * -8
      );
      applyLayerTransform(
        fgLayer,
        lerp(0.045, -0.045, progress) * viewportWidth + mouseX * -24,
        lerp(0.05, -0.015, progress) * viewportHeight + mouseY * -10
      );

      // Slide main text: progress 0 to 0.55 maps to translateX 0 to -minTranslateX
      // Symmetrical smoothstep ensures running left and running right have identical smooth physics
      const minTranslateX = getMinTranslateX();
      const rawSlide = Math.min(progress / 0.55, 1);
      const easedSlide = smoothstep(rawSlide);
      const translateX = -(easedSlide * minTranslateX);
      mainTextContainer.style.transform = `translate3d(${translateX}%, 0, 0)`;

      // Scroll indicator fades out quickly once scrolling starts
      if (scrollAnim) {
        scrollAnim.classList.toggle("hidden", progress > 0.04);
      }

      // Reveal email ending smoothly as text settles into place
      const emailRevealed = progress >= 0.48;
      isEmailRevealed = emailRevealed;
      if (mainTextEnding) {
        mainTextEnding.classList.toggle("visible", emailRevealed);
      }
      if (mainText) {
        mainText.classList.toggle("is-revealed", emailRevealed);
        mainText.tabIndex = emailRevealed ? 0 : -1;
        mainText.setAttribute("aria-hidden", emailRevealed ? "false" : "true");
      }

      // Reveal header, bottom depth scrim, and links towards bottom
      const showLinks = progress >= 0.75;
      if (vignette) {
        vignette.classList.toggle("cards-visible", showLinks);
      }
      if (header) {
        header.classList.toggle("visible", showLinks);
      }
      if (linksContainer) {
        linksContainer.classList.toggle("visible", showLinks);
        if (!showLinks && inactiveWrapper) {
          inactiveWrapper.classList.remove("is-open");
          if (inactiveTrigger) {
            inactiveTrigger.setAttribute("aria-expanded", "false");
          }
        }
      }
    }

    function tick(now) {
      if (reducedMotionQuery.matches) {
        currentProgress = targetProgress;
        currentMouseX = 0;
        currentMouseY = 0;
        render(currentProgress, 0, 0);
        animId = null;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const progressDiff = targetProgress - currentProgress;
      const mouseXDiff = targetMouseX - currentMouseX;
      const mouseYDiff = targetMouseY - currentMouseY;

      const progressSettled = Math.abs(progressDiff) < 0.0001;
      const mouseSettled = Math.abs(mouseXDiff) < 0.0005 && Math.abs(mouseYDiff) < 0.0005;

      if (progressSettled && mouseSettled) {
        currentProgress = targetProgress;
        currentMouseX = targetMouseX;
        currentMouseY = targetMouseY;
        render(currentProgress, currentMouseX, currentMouseY);
        animId = null;
      } else {
        const scrollFactor = 1 - Math.exp(-8.5 * dt);
        const mouseFactor = 1 - Math.exp(-6.5 * dt);
        currentProgress = progressSettled ? targetProgress : currentProgress + progressDiff * scrollFactor;
        currentMouseX = mouseSettled ? targetMouseX : currentMouseX + mouseXDiff * mouseFactor;
        currentMouseY = mouseSettled ? targetMouseY : currentMouseY + mouseYDiff * mouseFactor;
        render(currentProgress, currentMouseX, currentMouseY);
        animId = requestAnimationFrame(tick);
      }
    }

    function scheduleTick() {
      if (!animId) {
        lastTime = performance.now();
        animId = requestAnimationFrame(tick);
      }
    }

    function onScroll() {
      targetProgress = getScrollProgress();
      scheduleTick();
    }

    window.addEventListener(
      "pointermove",
      function (e) {
        if (!finePointerQuery.matches || reducedMotionQuery.matches) return;
        const w = viewportWidth || 1;
        const h = viewportHeight || 1;
        targetMouseX = Math.max(-1, Math.min(1, (e.clientX / w) * 2 - 1));
        targetMouseY = Math.max(-1, Math.min(1, (e.clientY / h) * 2 - 1));
        scheduleTick();
      },
      { passive: true }
    );

    document.addEventListener("mouseleave", function () {
      if (!finePointerQuery.matches) return;
      targetMouseX = 0;
      targetMouseY = 0;
      scheduleTick();
    });

    if (mainText) {
      mainText.addEventListener("click", function (e) {
        if (!isEmailRevealed) return;
        copyEmailToClipboard(e, mainText);
      });

      mainText.addEventListener("keydown", function (e) {
        if (!isEmailRevealed) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          copyEmailToClipboard(e, mainText);
        }
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });

    render(currentProgress, currentMouseX, currentMouseY);
  });
})();
