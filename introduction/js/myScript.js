document.addEventListener("DOMContentLoaded", function () {
  // 0. Retro FF7 Menu Audio Synthesizer (Cursor Move & Confirm Chimes)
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
      // Ignore if browser blocks audio before first user gesture
    }
  }

  // 1. Command Menu Panel Switcher + Sound Effects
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

  // 2. Gallery Thumbnail Switcher
  const mainPreview = document.getElementById("main-gallery-img");
  const thumbs = document.querySelectorAll(".gallery-thumb");

  thumbs.forEach(function (thumb) {
    thumb.addEventListener("click", function () {
      playFF7Sound("confirm");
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

  // 5. Interactive Cloud Strife 4x6 Sword-Swing Sprite Avatar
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
      const offscreen