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

  // 4. Exact 6-Row Proportional FF7 Bitmap Font Map (Base 225x72 sprite grid)
  const GLYPH_MAP = {
    // Row 0 (y=0, h=11): A-Z
    "A": [0, 0, 7, 11],  "B": [9, 0, 7, 11],  "C": [18, 0, 7, 11], "D": [27, 0, 7, 11],
    "E": [36, 0, 6, 11], "F": [44, 0, 6, 11], "G": [52, 0, 7, 11], "H": [61, 0, 7, 11],
    "I": [70, 0, 3, 11], "J": [75, 0, 6, 11], "K": [83, 0, 7, 11], "L": [92, 0, 6, 11],
    "M": [100, 0, 8, 11],"N": [110, 0, 7, 11],"O": [119, 0, 7, 11],"P": [128, 0, 7, 11],
    "Q": [137, 0, 7, 12],"R": [146, 0, 7, 11],"S": [155, 0, 7, 11],"T": [164, 0, 7, 11],
    "U": [173, 0, 7, 11],"V": [182, 0, 7, 11],"W": [191, 0, 9, 11],"X": [202, 0, 7, 11],
    "Y": [211, 0, 7, 11],"Z": [220, 0, 7, 11],

    // Row 1 (y=12, h=11): a-z
    "a": [0, 12, 6, 11], "b": [8, 12, 6, 11], "c": [16, 12, 6, 11],"d": [24, 12, 6, 11],
    "e": [32, 12, 6, 11],"f": [40, 12, 5, 11],"g": [47, 12, 6, 12],"h": [55, 12, 6, 11],
    "i": [63, 12, 3, 11],"j": [68, 12, 4, 12],"k": [74, 12, 6, 11],"l": [82, 12, 3, 11],
    "m": [87, 12, 8, 11],"n": [97, 12, 6, 11],"o": [105, 12, 6, 11],"p": [113, 12, 6, 12],
    "q": [121, 12, 6, 12],"r": [129, 12, 5, 11],"s": [136, 12, 6, 11],"t": [144, 12, 5, 11],
    "u": [151, 12, 6, 11],"v": [159, 12, 6, 11],"w": [167, 12, 8, 11],"x": [177, 12, 6, 11],
    "y": [185, 12, 6, 12],"z": [193, 12, 6, 11],

    // Row 2 (y=24, h=11): 0-9
    "0": [0, 24, 6, 11], "1": [8, 24, 5, 11], "2": [15, 24, 6, 11],"3": [23, 24, 6, 11],
    "4": [31, 24, 6, 11],"5": [39, 24, 6, 11],"6": [47, 24, 6, 11],"7": [55, 24, 6, 11],
    "8": [63, 24, 6, 11],"9": [71, 24, 6, 11],

    // Row 3 (y=36, h=11): LV, HP, MP, /, :
    "LV": [0, 36, 13, 11],
    "HP": [15, 36, 14, 11],
    "MP": [31, 36, 15, 11],
    "/":  [48, 36, 5, 11],
    ":":  [55, 36, 3, 11],

    // Row 4 (y=48, h=11): punctuation
    "!": [0, 48, 3, 11],  "@": [5, 48, 8, 11],  "$": [22, 48, 6, 11], "%": [30, 48, 7, 11],
    "&": [45, 48, 7, 11], "(": [61, 48, 4, 11], ")": [67, 48, 4, 11], "_": [73, 48, 6, 11],
    "+": [81, 48, 6, 11], "-": [89, 48, 5, 11], "=": [96, 48, 6, 11], "[": [104, 48, 4, 11],
    "]": [110, 48, 4, 11], ";": [132, 48, 3, 11], "'": [137, 48, 3, 11], ",": [166, 48, 3, 11],
    ".": [171, 48, 3, 11],

    // Row 5 (y=60, h=11): < > ? ~ #
    "<": [0, 60, 5, 11],  ">": [7, 60, 5, 11],  "?": [14, 60, 6, 11], "#": [33, 60, 7, 11]
  };

  function renderSpriteText(el, img) {
    const text = el.getAttribute("data-ff7-text");
    const scale = parseInt(el.getAttribute("data-ff7-scale") || "2", 10);
    if (!text) return;

    const sxRatio = img.width / 227;
    const syRatio = img.height / 72;

    const tokens = [];
    let i = 0;
    while (i < text.length) {
      const pair = text.slice(i, i + 2);
      if (pair === "LV" || pair === "HP" || pair === "MP") {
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
      } else if (GLYPH_MAP[tok]) {
        totalW += GLYPH_MAP[tok][2] + (idx < tokens.length - 1 ? gap : 0);
      }
    });

    if (totalW <= 0) return;

    const canvas = document.createElement("canvas");
    canvas.width = totalW * scale;
    canvas.height = 12 * scale;
    canvas.style.verticalAlign = "middle";
    canvas.style.imageRendering = "pixelated";

    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    let cursorX = 0;
    tokens.forEach(function (tok) {
      if (tok === " ") {
        cursorX += spaceW;
      } else if (GLYPH_MAP[tok]) {
        const g = GLYPH_MAP[tok];
        ctx.drawImage(
          img,
          Math.round(g[0] * sxRatio),
          Math.round(g[1] * syRatio),
          Math.round(g[2] * sxRatio),
          Math.round(g[3] * syRatio),
          cursorX * scale,
          0,
          g[2] * scale,
          g[3] * scale
        );
        cursorX += g[2] + gap;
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
      sheetCache[src] = { img: img, loaded: false, queue: [] };
      img.onload = function () {
        sheetCache[src].loaded = true;
        sheetCache[src].queue.forEach(function (target) {
          renderSpriteText(target, img);
        });
      };
    }

    if (sheetCache[src].loaded) {
      renderSpriteText(el, sheetCache[src].img);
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