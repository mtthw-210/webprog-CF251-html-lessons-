document.addEventListener("DOMContentLoaded", function () {
  // 1. Menu Navigation Switcher
  const menuButtons = document.querySelectorAll(".ff7-menu-btn");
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
      const targetId = btn.getAttribute("data-target");
      const targetPanel = document.getElementById(targetId);
      if (targetPanel) {
        targetPanel.classList.add("active-panel");
      }
    });
  });

  // 2. Gallery Image Switcher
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

  // 3. Live Playtime Counter
  let secondsElapsed = 0;
  const timerDisplay = document.getElementById("playtime-clock");

  setInterval(function () {
    secondsElapsed++;
    const hrs = String(Math.floor(secondsElapsed / 3600)).padStart(2, "0");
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
      const email = "jmsangalang@student.apc.edu.ph";
      navigator.clipboard.writeText(email).then(function () {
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