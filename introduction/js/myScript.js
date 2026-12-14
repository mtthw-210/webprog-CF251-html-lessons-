function initFF7Profile() {
  // 1. Command Menu Panel Switcher & Single Pointer Tracking
  const allCmdButtons = document.querySelectorAll(".ff7-cmd-btn");
  const panels = document.querySelectorAll(".panel-section");

  function setSinglePointer(targetBtn) {
    allCmdButtons.forEach(function (b) {
      b.classList.remove("active");
    });
    if (targetBtn) {
      targetBtn.classList.add("active");
    }
  }

  function activatePanel(btn) {
    const targetId = btn.getAttribute("data-target");
    if (!targetId) return;

    const targetPanel = document.getElementById(targetId);
    if (!targetPanel) return;

    panels.forEach(function (p) {
      p.classList.remove("active-panel");
    });

    setSinglePointer(btn);
    targetPanel.classList.add("active-panel");

    targetPanel.querySelectorAll("[data-ff7-text]").forEach(function (el) {
      queueSpriteRender(el);
    });
  }

  allCmdButtons.forEach(function (item) {
    item.addEventListener("mouseenter", function () {
      setSinglePointer(item);
    });
  });

  const commandBox = document.querySelector(".command-sidebar-col .ff7-box");
  if (commandBox) {
    commandBox.addEventListener("mouseleave", function () {
      const activePanel = document.querySelector(".panel-section.active-panel");
      if (activePanel) {
        const matchingBtn = document.querySelector('.ff7-cmd-btn[data-target="' + activePanel.id + '"]');
        setSinglePointer(matchingBtn);
      }
    });
  }

  document.addEventListener("click", function (e) {
    const btn = e.target.closest(".ff7-cmd-btn[data-target]");
    if (btn) {
      e.preventDefault();
      activatePanel(btn);
    }
  });

  // 2. Pixel-Accurate 6-Row Proportional FF7 Font Slicer + Multi-Line Wrapping
  const ROW_TOKENS = [
    ["A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"],
    ["a","b","c","d","e","f","g","h","i","j","k","l","m","n","o","p","q","r","s","t","u","v","w","x","y","z","é"],
    ["0","1","2","3","4","5","6","7","8","9","B0","B1","B2","B3","B4","B5","B6","B7","B8","B9"],
    ["LV","HP","MP","/",":"],
    ["!","@","£","$","%","^","&","*","(",")","_","+","-","=","[","]","{","}",";","'","\\",":","\"","|",",",".","/"],
    ["<",">","?","~","°","#"]
  ];

  function buildExactAtlas(img) {
    try {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const octx = off.getContext("2d");
      octx.drawImage(img, 0, 0);

      const pixels = octx.getImageData(0, 0, w, h).data;
      const rowH = Math.floor(h / 6);
      const glyphs = {};

      for (let r = 0; r < 6; r++) {
        const y0 = r * rowH;
        const y1 = r === 5 ? h : (r + 1) * rowH;
        const tokens = ROW_TOKENS[r];

        const runs = [];
        let inRun = false;
        let runStart = 0;

        for (let x = 0; x < w; x++) {
          let opaque = false;
          for (let y = y0; y < y1; y++) {
            const alpha = pixels[(y * w + x) * 4 + 3];
            if (alpha > 10) {
              opaque = true;
              break;
            }
          }
          if (opaque && !inRun) {
            inRun = true;
            runStart = x;
          } else if (!opaque && inRun) {
            inRun = false;
            runs.push({ x: runStart, w: x - runStart });
          }
        }
        if (inRun) {
          runs.push({ x: runStart, w: w - runStart });
        }

        if (r <= 3) {
          while (runs.length > tokens.length) {
            let bestIdx = 0;
            let smallestGap = Infinity;
            for (let i = 0; i < runs.length - 1; i++) {
              const gap = runs[i + 1].x - (runs[i].x + runs[i].w);
              if (gap < smallestGap) {
                smallestGap = gap;
                bestIdx = i;
              }
            }
            runs[bestIdx].w = (runs[bestIdx + 1].x + runs[bestIdx + 1].w) - runs[bestIdx].x;
            runs.splice(bestIdx + 1, 1);
          }
        } else {
          let i = 0;
          while (i < runs.length - 1) {
            const gap = runs[i + 1].x - (runs[i].x + runs[i].w);
            if (gap <= 1 && runs[i].w <= 2 && runs[i + 1].w <= 2) {
              runs[i].w = (runs[i + 1].x + runs[i + 1].w) - runs[i].x;
              runs.splice(i + 1, 1);
            } else {
              i++;
            }
          }
        }

        tokens.forEach(function (tok, idx) {
          if (runs[idx]) {
            glyphs[tok] = {
              x: runs[idx].x,
              y: y0,
              w: runs[idx].w,
              h: y1 - y0
            };
          }
        });
      }

      return { img: img, glyphs: glyphs, rowH: rowH };
    } catch (err) {
      return null;
    }
  }

  function tokenizeText(text, glyphs) {
    const tokens = [];
    let i = 0;
    while (i < text.length) {
      const pair = text.slice(i, i + 2);
      if ((pair === "LV" || pair === "HP" || pair === "MP") && glyphs[pair]) {
        tokens.push(pair);
        i += 2;
      } else {
        tokens.push(text[i]);
        i += 1;
      }
    }
    return tokens;
  }

  function measureTokens(tokens, glyphs, spaceW, gap) {
    let w = 0;
    tokens.forEach(function (tok, idx) {
      if (tok === " ") {
        w += spaceW;
      } else if (glyphs[tok]) {
        w += glyphs[tok].w + 0.5 + (idx < tokens.length - 1 ? gap : 0);
      }
    });
    return w;
  }

  function renderSpriteText(el, atlas) {
    if (!atlas) return;
    const text = el.getAttribute("data-ff7-text");
    const scale = parseFloat(el.getAttribute("data-ff7-scale") || "2");
    const shouldWrap = el.getAttribute("data-ff7-wrap") === "true";
    if (!text) return;

    const spaceW = 5;
    const gap = 1;
    const lineGap = 3;

    let lines = [];

    if (shouldWrap) {
      const container = el.closest("li, p, div") || el.parentElement;
      let availablePx = 460;
      if (container && container.clientWidth > 60) {
        const style = window.getComputedStyle(container);
        const padLeft = parseFloat(style.paddingLeft) || 0;
        const padRight = parseFloat(style.paddingRight) || 0;
        availablePx = container.clientWidth - padLeft - padRight - 24;
      }
      const maxUnscaledW = Math.max(80, Math.floor(availablePx / scale));

      const words = text.split(" ");
      let currentLineTokens = [];
      let currentW = 0;

      words.forEach(function (word) {
        const wordTokens = tokenizeText(word, atlas.glyphs);
        const wordW = measureTokens(wordTokens, atlas.glyphs, spaceW, gap);

        if (currentLineTokens.length === 0) {
          currentLineTokens = wordTokens;
          currentW = wordW;
        } else if (currentW + spaceW + wordW <= maxUnscaledW) {
          currentLineTokens.push(" ");
          currentLineTokens = currentLineTokens.concat(wordTokens);
          currentW += spaceW + wordW;
        } else {
          lines.push({ tokens: currentLineTokens, width: currentW });
          currentLineTokens = wordTokens;
          currentW = wordW;
        }
      });

      if (currentLineTokens.length > 0) {
        lines.push({ tokens: currentLineTokens, width: currentW });
      }
    } else {
      const tokens = tokenizeText(text, atlas.glyphs);
      lines.push({ tokens: tokens, width: measureTokens(tokens, atlas.glyphs, spaceW, gap) });
    }

    let maxLineW = 0;
    lines.forEach(function (l) {
      if (l.width > maxLineW) maxLineW = l.width;
    });

    if (maxLineW <= 0) return;

    maxLineW += 4;

    const totalUnscaledH = lines.length * atlas.rowH + (lines.length - 1) * lineGap;
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(maxLineW * scale);
    canvas.height = Math.ceil(totalUnscaledH * scale);
    canvas.style.maxWidth = "100%";
    canvas.style.height = "auto";
    canvas.style.verticalAlign = shouldWrap ? "top" : "middle";
    canvas.style.imageRendering = "pixelated";

    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    lines.forEach(function (line, lineIdx) {
      let cursorX = 0;
      const cursorY = lineIdx * (atlas.rowH + lineGap);

      line.tokens.forEach(function (tok) {
        if (tok === " ") {
          cursorX += spaceW;
        } else if (atlas.glyphs[tok]) {
          const g = atlas.glyphs[tok];
          ctx.drawImage(
            atlas.img,
            g.x, g.y, g.w, g.h,
            Math.round(cursorX * scale),
            Math.round(cursorY * scale),
            Math.round(g.w * scale),
            Math.round(g.h * scale)
          );
          cursorX += g.w + gap;
        }
      });
    });

    el.textContent = "";
    el.appendChild(canvas);
  }

  const sheetCache = {};
  function queueSpriteRender(el) {
    const file = el.getAttribute("data-ff7-sheet") || "font-spritesheet.png";
    const src = "images/" + file;

    if (!sheetCache[src]) {
      const img = new Image();
      img.src = src;
      sheetCache[src] = { img: img, atlas: null, queue: [] };
      img.onload = function () {
        const atlas = buildExactAtlas(img);
        sheetCache[src].atlas = atlas;
        sheetCache[src].queue.forEach(function (target) {
          renderSpriteText(target, atlas);
        });
        sheetCache[src].queue = [];
      };
    }

    if (sheetCache[src].atlas) {
      renderSpriteText(el, sheetCache[src].atlas);
    } else {
      sheetCache[src].queue.push(el);
    }
  }

  document.querySelectorAll("[data-ff7-text]").forEach(function (el) {
    queueSpriteRender(el);
  });

  let resizeTimer = null;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      document.querySelectorAll('[data-ff7-wrap="true"]').forEach(function (el) {
        queueSpriteRender(el);
      });
    }, 150);
  });

  // 3. Live Playtime Counter (0:00:00 format rendered with sprites)
  let secondsElapsed = 0;
  const timerDisplay = document.getElementById("playtime-clock");

  setInterval(function () {
    secondsElapsed++;
    const hrs = Math.floor(secondsElapsed / 3600);
    const mins = String(Math.floor((secondsElapsed % 3600) / 60)).padStart(2, "0");
    const secs = String(secondsElapsed % 60).padStart(2, "0");
    const formatted = hrs + ":" + mins + ":" + secs;
    if (timerDisplay) {
      timerDisplay.setAttribute("data-ff7-text", formatted);
      queueSpriteRender(timerDisplay);
    }
  }, 1000);

  // 4. Copy Student Email to Clipboard
  const copyBtn = document.getElementById("copy-email-btn");
  const copyStatus = document.getElementById("copy-status");

  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      navigator.clipboard.writeText("jmsangalang@student.apc.edu.ph").then(function () {
        if (copyStatus) {
          copyStatus.setAttribute("data-ff7-text", "Copied!");
          queueSpriteRender(copyStatus);
          setTimeout(function () {
            copyStatus.removeAttribute("data-ff7-text");
            copyStatus.textContent = "";
          }, 2000);
        }
      });
    });
  }

// 5. Photo Gallery Lightbox Modal
  const PLACEHOLDER_IMG = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  const lightbox = document.getElementById("ff7-lightbox");
  const lightboxImg = document.getElementById("ff7-lightbox-img");
  const lightboxCaption = document.getElementById("ff7-lightbox-caption");
  const lightboxClose = document.getElementById("ff7-lightbox-close");

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("open");
    if (lightboxImg) {
      lightboxImg.src = PLACEHOLDER_IMG;
      lightboxImg.alt = "Expanded gallery photo";
    }
  }

  document.querySelectorAll(".ff7-gallery-card").forEach(function (card) {
    card.addEventListener("click", function () {
      if (!lightbox || !lightboxImg) return;
      const src = card.getAttribute("data-full-src");
      const caption = card.getAttribute("data-caption") || "";
      if (!src) return;

      lightboxImg.src = src;
      lightboxImg.alt = caption || "Expanded gallery photo";

      if (lightboxCaption) {
        lightboxCaption.setAttribute("data-ff7-text", caption);
        lightboxCaption.setAttribute("data-ff7-sheet", "font-spritesheet--yellow.png");
        lightboxCaption.setAttribute("data-ff7-scale", "2");
        queueSpriteRender(lightboxCaption);
      }
      lightbox.classList.add("open");
    });
  });

  if (lightboxClose) {
    lightboxClose.addEventListener("click", closeLightbox);
  }

  if (lightbox) {
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) {
        closeLightbox();
      }
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && lightbox && lightbox.classList.contains("open")) {
      closeLightbox();
    }
  });