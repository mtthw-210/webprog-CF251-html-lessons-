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

  // 2. Live Playtime Counter (0:00:00 format)
  let secondsElapsed = 0;
  const timerDisplay = document.getElementById("playtime-clock");

  setInterval(function () {
    secondsElapsed++;
    const hrs = Math.floor(secondsElapsed / 3600);
    const mins = String(Math.floor((secondsElapsed % 3600) / 60)).padStart(2, "0");
    const secs = String(secondsElapsed % 60).padStart(2, "0");
    if (timerDisplay) {
      timerDisplay.textContent = hrs + ":" + mins + ":" + secs;
    }
  }, 1000);

  // 3. Copy Student Email to Clipboard
  const copyBtn = document.getElementById("copy-email-btn");
  const copyStatus = document.getElementById("copy-status");

  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      navigator.clipboard.writeText("jmsangalang@student.apc.edu.ph").then(function () {
        if (copyStatus) {
          copyStatus.textContent = "Copied!";
          setTimeout(function () {
            copyStatus.textContent = "";
          }, 2000);
        }
      });
    });
  }

  // 4. Pixel-Accurate 6-Row Proportional FF7 Font Slicer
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

  function renderSpriteText(el, atlas) {
    if (!atlas) return;
    const text = el.getAttribute("data-ff7-text");
    const scale = parseInt(el.getAttribute("data-ff7-scale") || "2", 10);
    if (!text) return;

    const tokens = [];
    let i = 0;
    while (i < text.length) {
      const pair = text.slice(i, i + 2);
      if ((pair === "LV" || pair === "HP" || pair === "MP") && atlas.glyphs[pair]) {
        tokens.push(pair);
        i += 2;
      } else {
        tokens.push(text[i]);
        i += 1;
      }
    }

    const spaceW = 5;
    const gap = 1;
    let totalW = 0;
    tokens.forEach(function (tok, idx) {
      if (tok === " ") {
        totalW += spaceW;
      } else if (atlas.glyphs[tok]) {
        totalW += atlas.glyphs[tok].w + (idx < tokens.length - 1 ? gap : 0);
      }
    });

    if (totalW <= 0) return;

    const canvas = document.createElement("canvas");
    canvas.width = totalW * scale;
    canvas.height = atlas.rowH * scale;
    canvas.style.verticalAlign = "middle";
    canvas.style.imageRendering = "pixelated";

    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    let cursorX = 0;
    tokens.forEach(function (tok) {
      if (tok === " ") {
        cursorX += spaceW;
      } else if (atlas.glyphs[tok]) {
        const g = atlas.glyphs[tok];
        ctx.drawImage(
          atlas.img,
          g.x, g.y, g.w, g.h,
          cursorX * scale, 0, g.w * scale, g.h * scale
        );
        cursorX += g.w + gap;
      }
    });

    el.textContent = "";
    el.appendChild(canvas);
  }

  const sheetCache = {};
  document.querySelectorAll("[data-ff7-text]").forEach(function (el) {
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
      };
    }

    if (sheetCache[src].atlas) {
      renderSpriteText(el, sheetCache[src].atlas);
    } else {
      sheetCache[src].queue.push(el);
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initFF7Profile);
} else {
  initFF7Profile();
}