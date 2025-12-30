document.addEventListener("DOMContentLoaded", () => {
  const startBtn = document.getElementById("start-btn");
  const startScreen = document.getElementById("start-screen");
  const cameraScreen = document.getElementById("camera-screen");
  const resultScreen = document.getElementById("result-screen");
  const startSessionBtn = document.getElementById("start-session-btn");
  const videoEl = document.getElementById("camera-feed");
  const countdownOverlay = document.getElementById("countdown-overlay");
  const countdownNumber = document.getElementById("countdown-number");
  const flashEl = document.getElementById("capture-flash");
  const cameraFrame = document.querySelector(".camera-frame"); 
  const presetButtons = document.querySelectorAll(".preset-btn");
  const tickSound = document.getElementById("sound-tick");

  let capturedPhotos = [];   // will store 3 images
  let currentShot = 0;       // 0 → 2
  let countdownTimer = null;

  let cameraStream = null;
  let cameraPermission = false;

  let wantsToStartSession = false;

  startSessionBtn.disabled = true;

  const PRESETS = {
  normal: "none",
  warm: "brightness(1.05) contrast(1.1) saturate(1.15)",
  cool: "brightness(1.05) contrast(1.05) hue-rotate(-10deg)",
  bw: "grayscale(1) contrast(1.1)",
  vintage: "sepia(0.4) contrast(1.1) saturate(0.9)",
  soft: "brightness(1.05) contrast(0.95) saturate(0.9)"
};

let activePreset = "normal";


  function showPermissionHelp() {
  alert(
    "Camera access is blocked.\n\n" +
    "To enable it:\n" +
    "1. Click the camera icon in the address bar\n" +
    "2. Allow camera access\n" +
    "3. Refresh the page"
  );
}

  async function startCamera() {
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user" },
      audio: false
    });

    videoEl.srcObject = cameraStream;
    cameraPermission = true;
    startSessionBtn.disabled = false;
    wantsToStartSession = true;

    // 🔑 THIS IS WHAT YOU WERE MISSING
    // if (wantsToStartSession) {
    //   wantsToStartSession = false;
    //   startSessionBtn.disabled = true;
    //   await startPhotoSession();
    //   startSessionBtn.disabled = false;
    // }

  } catch (error) {
    cameraPermission = false;
    startSessionBtn.disabled = true;
    console.error("Camera blocked or unavailable:", error);
    if (err.name === "NotAllowedError") {
      showPermissionHelp();
    } else {
      alert("Camera not available.");
    }
  }
}

  function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }
  }

  function startCountdown(seconds = 10) {
  return new Promise((resolve) => {
    let timeLeft = seconds;
    countdownNumber.textContent = timeLeft;
    countdownOverlay.classList.remove("hidden");

    countdownTimer = setInterval(() => {
      timeLeft--;
      countdownNumber.textContent = timeLeft;

      if (timeLeft === 3) {
    tickSound.currentTime = 9; // start at last 3 seconds
    tickSound.play().catch(() => {});
  }

      if (timeLeft <= 0) {
        clearInterval(countdownTimer);
        countdownOverlay.classList.add("hidden");
        resolve();
      }
    }, 1000);
  });
}

  function capturePhoto() {
  const video = document.getElementById("camera-feed");
  const canvas = document.createElement("canvas");

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  const ctx = canvas.getContext("2d");

  // mirror capture
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);

  ctx.filter = PRESETS[activePreset];

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  return canvas.toDataURL("image/png");
}

  async function startPhotoSession() {
  capturedPhotos = [];
  currentShot = 0;

 
  for (let i = 0; i < 3; i++) {
    currentShot = i + 1;

    // wait for countdown
    await startCountdown(10);

    // capture photo
    const photo = capturePhoto();
    playSound("sound-shutter");
    capturedPhotos.push(photo);

    playCaptureAnimation();

    // small pause before next countdown
    await new Promise(r => setTimeout(r, 1000));
  }

  stopCamera();
  renderPhotosToStrip(capturedPhotos);
  console.log("changin screens");
  showScreen(resultScreen);
  launchConfetti();
  playSound("sound-success");
  
//   console.log("Captured photos:", capturedPhotos);
  
}

  function playCaptureAnimation() {
  // flash
  flashEl.classList.remove("hidden");
  flashEl.classList.add("flash");

  // pop
  cameraFrame.classList.add("pop");

  // cleanup
  setTimeout(() => {
    flashEl.classList.remove("flash");
    cameraFrame.classList.remove("pop");
    flashEl.classList.add("hidden");
  }, 600);
}

function renderPhotosToStrip(photos) {
  const slots = document.querySelectorAll(".photo-strip .photo-slot");

  slots.forEach((slot, index) => {
    slot.innerHTML = ""; // clear previous
    if (photos[index]) {
      const img = document.createElement("img");
      img.src = photos[index];
      img.alt = `Photo ${index + 1}`;
      img.style.width = "100%";
      img.style.height = "100%";
      img.style.objectFit = "cover";
      slot.appendChild(img);
    }
  });

  console.log(photos);
}

function showScreen(screenToShow) {
  document.querySelectorAll(".screen").forEach(screen => {
    screen.classList.remove("active");
  });
  console.log(screenToShow.classList);
  screenToShow.classList.add("active");
  console.log(screenToShow.classList);
}

function downloadPhotoStrip() {
  const strip = document.getElementById("photo-strip");

  html2canvas(strip, {
    backgroundColor: null,
    scale: 2
  }).then(canvas => {
    const link = document.createElement("a");
    link.download = "cute-snaps.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  });
}

function retakePhotos() {
  capturedPhotos = [];
  wantsToStartSession = false;

  activePreset = "normal";
  videoEl.style.filter = PRESETS.normal;

  document.querySelectorAll(".preset-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.preset === "normal");
  });

  showScreen(cameraScreen);
  startCamera(); // permission will NOT be asked again
}

function launchConfetti() {
  const duration = 1200;
  const end = Date.now() + duration;

  (function frame() {
    confetti({
      particleCount: 6,
      spread: 70,
      startVelocity: 30,
      gravity: 0.9,
      ticks: 200,
      origin: {
        x: Math.random(),
        y: 0.6
      },
      colors: ["#704fc4", "#f4723e", "#6f9f8f", "#ffffff"]
    });

    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  })();
}

function playSound(id) {
  const sound = document.getElementById(id);
  if (!sound) return;

  sound.currentTime = 0;
  sound.play().catch(() => {
    // autoplay restriction safe-guard
  });
}



  if (!startBtn || !startScreen || !cameraScreen) {
    console.error("One or more elements not found");
    return;
  }

  startBtn.addEventListener("click", () => {
    playSound("sound-click");
    showScreen(cameraScreen);
    startCamera();
  });

  startSessionBtn.addEventListener("click", async () => {
    playSound("sound-start");
  wantsToStartSession = true;

  if (cameraPermission) {
    wantsToStartSession = false;
    startSessionBtn.disabled = true;
    await startPhotoSession();
    startSessionBtn.disabled = false;
  }
});

presetButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    // UI state
    presetButtons.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");

    // logic
    activePreset = btn.dataset.preset;
    console.log("Preset selected:", activePreset);
    videoEl.style.filter = PRESETS[activePreset];
    console.log("Video element:", videoEl);
    console.log("Applying filter:", PRESETS[activePreset]);

  });
});

document.getElementById("download-btn").addEventListener("click", () => {
    playSound("sound-click");
    downloadPhotoStrip();
});

document.getElementById("retake-btn").addEventListener("click", () => {
    playSound("sound-click");
    retakePhotos();
});



});

