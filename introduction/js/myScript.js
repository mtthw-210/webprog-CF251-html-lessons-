document.addEventListener("DOMContentLoaded", function () {
  // 0. Retro FF7 Menu Audio Synthesizer
  let audioCtx = null;
  function playFF7Sound(type) {
    try {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";

      const now = audioCtx.currentTime;
      if (type === "cursor") {
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(660, now + 0.045);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.055);
      } else if (type === "confirm") {
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.setValueAtTime(990, now + 0.055);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
      }
    } catch (e) {
      // Ignore if audio context is blocked before user interaction
    }
  }

  // 1. Command Menu Panel Switcher
  const allCmdItems = document.querySelectorAll(".ff7-cmd-btn");
  const menuButtons = document.querySelectorAll(".ff7-cmd-btn[data-target]");
  const panels = document.querySelectorAll(".panel-section");

  allCmdItems.forEach(function (item) {
    item.addEventListener("mouseenter", function () {
      playFF7Sound("cursor");
    });
  });

  menuButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      playFF7Sound("confirm");
      menuButtons.forEach(function (b) {
        b.classList.remove("active");
      });
      panels.forEach(function (p) {
        p.classList.remove("active-panel");
      });

      btn.classList.add("active");
      const targetPanel = document.getElementById(btn.getAttribute("data-target"));
      if (targetPanel) {
        targetPanel.classList.add("active-panel");
      }
    });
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
      playFF7Sound("confirm");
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

  // 4. Interactive Cloud Strife 4x6 Sword-Swing Sprite Avatar
  const avatarCanvas = document.getElementById("cloud-avatar");
  if (avatarCanvas) {
    const ctx = avatarCanvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    const spriteImg = new Image();
    spriteImg.src = "images/cloud-sprite.png";

    const COLS = 6;
    const ROWS = 4;
    let cleanSheet = null;
    let currentRow = 0;
    let currentCol = 0;
    let lastMoveTime = 0;
    let isSlashing = false;

    spriteImg.onload = function () {
      try {
        const offscreen = document.createElement("canvas");
        offscreen.width = spriteImg.width;
        offscreen.height = spriteImg.height;
        const offCtx = offscreen.getContext("2d");
        offCtx.drawImage(spriteImg, 0, 0);

        const imgData = offCtx.getImageData(0, 0, offscreen.width, offscreen.height);
        const data = imgData.data;
        const bgR = data[0];
        const bgG = data[1];
        const bgB = data[2];

        for (let i = 0; i < data.length; i += 4) {
          if (
            Math.abs(data[i] - bgR) < 18 &&
            Math.abs(data[i + 1] - bgG) < 18 &&
            Math.abs(data[i + 2] - bgB) < 18
          ) {
            data[i + 3] = 0;
          }
        }
        offCtx.putImageData(imgData, 0, 0);
        cleanSheet = offscreen;
      } catch (err) {
        cleanSheet = spriteImg;
      }
      drawCloud();
    };

    function drawCloud() {
      if (!cleanSheet) return;
      ctx.clearRect(0, 0, avatarCanvas.width, avatarCanvas.height);

      const cellW = cleanSheet.width / COLS;
      const cellH = cleanSheet.height / ROWS;
      const sx = currentCol * cellW;
      const sy = currentRow * cellH;

      ctx.drawImage(cleanSheet, sx, sy, cellW, cellH, 4, 4, 80, 80);
    }

    document.addEventListener("mousemove", function (e) {
      const rect = avatarCanvas.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = e.clientX - centerX;
      const dy = e.clientY - centerY;

      if (dx >= 0 && dy >= 0) currentRow = 0;
      else if (dx < 0 && dy >= 0) currentRow = 1;
      else if (dx < 0 && dy < 0) currentRow = 2;
      else currentRow = 3;

      if (!isSlashing) {
        const now = Date.now();
        if (now - lastMoveTime > 75) {
          currentCol = (currentCol + 1) % COLS;
          lastMoveTime = now;
        }
      }
      drawCloud();
    });

    avatarCanvas.addEventListener("click", function () {
      if (isSlashing) return;
      playFF7Sound("confirm");
      isSlashing = true;
      let frame = 0;
      const slashTimer = setInterval(function () {
        currentCol = frame;
        drawCloud();
        frame++;
        if (frame >= COLS) {
          clearInterval(slashTimer);
          currentCol = 0;
          isSlashing = false;
          drawCloud();
        }
      }, 65);
    });
  }

  // 5. Local FF7 Bitmap Font Spritesheet Renderer
  const sheetCache = {};

  function renderBitmapText(el, sheetImg) {
    try {
      const text = el.getAttribute("data-ff7-text");
      if (!text) return;

      const charMap = " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~";
      const cols = 16;
      const glyphW = Math.floor(sheetImg.width / cols);
      const glyphH = Math.floor(sheetImg.height / 6);
      if (glyphW <= 0 || glyphH <= 0) return;

      const c = document.createElement("canvas");
      c.width = text.length * glyphW;
      c.height = glyphH;
      c.className = "ff7-sprite-text";
      const cCtx = c.getContext("2d");
      cCtx.imageSmoothingEnabled = false;

      for (let i = 0; i < text.length; i++) {
        const idx = charMap.indexOf(text[i]);
        if (idx >= 0) {
          const sx = (idx % cols) * glyphW;
          const sy = Math.floor(idx / cols) * glyphH;
          cCtx.drawImage(sheetImg, sx, sy, glyphW, glyphH, i * glyphW, 0, glyphW, glyphH);
        }
      }

      el.textContent = "";
      el.appendChild(c);
    } catch (err) {
      // Keep crisp fallback HTML text
    }
  }

  document.querySelectorAll("[data-ff7-text]").forEach(function (el) {
    const sheetSrc = "images/" + (el.getAttribute("data-ff7-sheet") || "font-spritesheet.png");
    if (!sheetCache[sheetSrc]) {
      const img = new Image();
      img.src = sheetSrc;
      sheetCache[sheetSrc] = { img: img, loaded: false, queue: [] };
      img.onload = function () {
        sheetCache[sheetSrc].loaded = true;
        sheetCache[sheetSrc].queue.forEach(function (targetEl) {
          renderBitmapText(targetEl, img);
        });
      };
    }

    if (sheetCache[sheetSrc].loaded) {
      renderBitmapText(el, sheetCache[sheetSrc].img);
    } else {
      sheetCache[sheetSrc].queue.push(el);
    }
  });
});