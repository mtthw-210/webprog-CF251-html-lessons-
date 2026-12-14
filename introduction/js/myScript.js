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

  // Move the single hand pointer on hover so two pointers never show at once
  allCmdButtons.forEach(function (item) {
    item.addEventListener("mouseenter", function () {
      setSinglePointer(item);
    });
  });

  // Restore pointer to the currently open panel when mouse leaves the command box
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

  // 4. Proportional 6-Row FF7 Bitmap Font Spritesheet Engine
  const ROW_TOKENS = [
    ["A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"],
    ["a","b","c","d","e","f","g","h","i","j","k","l","m","n","o","p","q","r","s","t","u","v","w","x","y","z","é"],
    ["0","1","2","3","4","5","6","7","8","9","B0","B1","B2","B3","B4","B5","B6","B7","B8","B9"],
    ["LV","HP","MP","/",":"],
    ["!","@","£","$","%","^","&","*","(",")","_","+","-","=","[","]","{","}",";","'","\\",":","\"","|",",",".","/"],
    ["<",">","?","~","°","#"]
  ];

  function buildFontAtlas(img) {
    try {
      const off = document.createElement("canvas");
      off.width = img.width;
      off.height = img.height;
      const octx = off.getContext("2d");
      octx.drawImage(img, 0, 0);

      const data = octx.getImageData(0, 0, off.width, off.height).data;
      const isOpaque = function (x, y) {
        return data[(y * off.width + x) * 4 + 3] > 20;
      };

      const numRows = ROW_TOKENS.length;
      const bandH = Math.floor(off.height / numRows);
      const glyphs = {};

      for (let rIdx = 0; rIdx < numRows; rIdx++) {
        const yStart = rIdx * bandH;
        const yEnd = (rIdx === numRows - 1) ? off.height : (rIdx + 1) * bandH;
        const tokens = ROW_TOKENS[rIdx];

        const colSegments = [];
        let inGlyph = false;
        let gStart = 0;

        for (let x = 0; x < off.width; x++) {
          let hasPixel = false;
          for (let y = yStart; y < yEnd; y++) {
            if (isOpaque(x, y)) {
              hasPixel = true;
              break;
            }
          }
          if (hasPixel && !inGlyph) {
            inGlyph = true;
            gStart = x;
          } else if (!hasPixel && inGlyph) {
            inGlyph = false;
            colSegments.push({ x: gStart, w: x - gStart });
          }
        }
        if (inGlyph) {
          colSegments.push({ x: gStart, w: off.width - gStart });
        }

        while (colSegments.length > tokens.length) {
          let minGap = Infinity;
          let mergeIdx = 0;
          for (let i = 0; i < colSegments.length - 1; i++) {
            const gap = colSegments[i + 1].x - (colSegments[i].x + colSegments[i].w);
            if (gap < minGap) {
              minGap = gap;
              mergeIdx = i;
            }
          }
          const left = colSegments[mergeIdx];
          const right = colSegments[mergeIdx + 1];
          left.w = (right.x + right.w) - left.x;
          colSegments.splice(mergeIdx + 1, 1);
        }

        tokens.forEach(function (tok, tIdx) {
          if (colSegments[tIdx]) {
            glyphs[tok] = {
              x: colSegments[tIdx].x,
              y: yStart,
              w: colSegments[tIdx].w,
              h: yEnd - yStart
            };
          }
        });
      }

      return { img: img, glyphs: glyphs, maxH: bandH };
    } catch (err) {
      console.warn("Font spritesheet atlas error:", err);
      return null;
    }
  }

  function renderSpriteLabel(el, atlas) {
    if (!atlas) return;
    try {
      const text = el.getAttribute("data-ff7-text");
      const scale = parseInt(el.getAttribute("data-ff7-scale") || "2", 10);
      if (!text) return;

      const tokens = [];
      let i = 0;
      while (i < text.length) {
        const twoChar = text.slice(i, i + 2);
        if ((twoChar === "LV" || twoChar === "HP" || twoChar === "MP") && atlas.glyphs[twoChar]) {
          tokens.push(twoChar);
          i += 2;
        } else {
          tokens.push(text[i]);
          i += 1;
        }
      }

      const spaceW = 5;
      const letterGap = 1;
      let totalW = 0;
      tokens.forEach(function (tok, idx) {
        if (tok === " ") {
          totalW += spaceW;
        } else if (atlas.glyphs[tok]) {
          totalW += atlas.glyphs[tok].w + (idx < tokens.length - 1 ? letterGap : 0);
        }
      });

      if (totalW <= 0) return;

      const c = document.createElement("canvas");
      c.width = totalW * scale;
      c.height = atlas.maxH * scale;
      c.style.verticalAlign = "middle";
      c.style.imageRendering = "pixelated";

      const ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = false;

      let cursorX = 0;
      tokens.forEach(function (tok) {
        if (tok === " ") {
          cursorX += spaceW;
        } else if (atlas.glyphs[tok]) {
          const g = atlas.glyphs[tok];
          const offsetY = atlas.maxH - g.h;
          ctx.drawImage(
            atlas.img,
            g.x, g.y, g.w, g.h,
            cursorX * scale, offsetY * scale, g.w * scale, g.h * scale
          );
          cursorX += g.w + letterGap;
        }
      });

      el.textContent = "";
      el.appendChild(c);
    } catch (err) {
      // Keep clean HTML text fallback
    }
  }

  const atlasCache = {};
  document.querySelectorAll("[data-ff7-text]").forEach(function (el) {
    const sheetFile = el.getAttribute("data-ff7-sheet") || "font-spritesheet.png";
    const src = "images/" + sheetFile;

    if (!atlasCache[src]) {
      const img = new Image();
      img.src = src;
      atlasCache[src] = { atlas: null, queue: [] };
      img.onload = function () {
        const atlas = buildFontAtlas(img);
        atlasCache[src].atlas = atlas;
        atlasCache[src].queue.forEach(function (target) {
          renderSpriteLabel(target, atlas);
        });
      };
    }

    if (atlasCache[src].atlas) {
      renderSpriteLabel(el, atlasCache[src].atlas);
    } else {
      atlasCache[src].queue.push(el);
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initFF7Profile);
} else {
  initFF7Profile();
}