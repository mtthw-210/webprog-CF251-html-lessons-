document.addEventListener("DOMContentLoaded", function () {
  // 1. Command Menu Panel Switcher
  const menuButtons = document.querySelectorAll(".ff7-cmd-btn[data-target]");
  const panels = document.querySelectorAll(".panel-section");

  menuButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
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

  // 2. Gallery Thumbnail Switcher
  const mainPreview = document.getElementById("main-gallery-img");
  const thumbs = document.querySelectorAll(".gallery-thumb");

  thumbs.forEach(function (thumb) {
    thumb.addEventListener("click", function () {
      if (mainPreview) {
        mainPreview.src = thumb.src;
        mainPreview.alt = thumb.alt;
      }
    });
  });

  // 3. Live Playtime Counter (0:00:00 format)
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

  // 4. Copy Student Email to Clipboard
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
});
// 5. Interactive Cloud Strife 4x6 Sword-Swing Sprite Avatar
  const avatarCanvas = document.getElementById("cloud-avatar");
  if (avatarCanvas) {
    const ctx = avatarCanvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    const spriteImg = new Image();
    // Make sure this filename matches the exact file you placed in introduction/
    spriteImg.src = "cloud-sprite.png";

    const COLS = 6;
    const ROWS = 4;
    let cleanSheet = null;
    let currentRow = 0; // 0: Down-Right, 1: Down-Left, 2: Up-Left, 3: Up-Right
    let currentCol = 0; // 0..5 animation frames
    let lastMoveTime = 0;
    let isSlashing = false;

    // Automatically remove the gray background from the sprite sheet
    spriteImg.onload = function () {
      const offscreen = document.createElement("canvas");
      offscreen.width = spriteImg.width;
      offscreen.height = spriteImg.height;
      const offCtx = offscreen.getContext("2d");
      offCtx.drawImage(spriteImg, 0, 0);

      const imgData = offCtx.getImageData(0, 0, offscreen.width, offscreen.height);
      const data = imgData.data;
      const bgR = data[0], bgG = data[1], bgB = data[2];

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
      drawCloud();
    };

    function drawCloud() {
      if (!cleanSheet) return;
      ctx.clearRect(0, 0, avatarCanvas.width, avatarCanvas.height);

      const cellW = cleanSheet.width / COLS;
      const cellH = cleanSheet.height / ROWS;
      const sx = currentCol * cellW;
      const sy = currentRow * cellH;

      // Draw centered inside the 88x88 portrait box
      ctx.drawImage(cleanSheet, sx, sy, cellW, cellH, 4, 4, 80, 80);
    }

    // Turn Cloud toward the mouse cursor & step through the 6-frame animation
    document.addEventListener("mousemove", function (e) {
      const rect = avatarCanvas.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = e.clientX - centerX;
      const dy = e.clientY - centerY;

      if (dx >= 0 && dy >= 0) currentRow = 0;      // Down-Right (Row 1)
      else if (dx < 0 && dy >= 0) currentRow = 1;  // Down-Left  (Row 2)
      else if (dx < 0 && dy < 0) currentRow = 2;   // Up-Left    (Row 3)
      else currentRow = 3;                         // Up-Right   (Row 4)

      if (!isSlashing) {
        const now = Date.now();
        if (now - lastMoveTime > 75) {
          currentCol = (currentCol + 1) % COLS;
          lastMoveTime = now;
        }
      }
      drawCloud();
    });

    // Bonus: clicking anywhere triggers a full 6-frame Buster Sword slash
    document.addEventListener("click", function () {
      if (isSlashing) return;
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