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