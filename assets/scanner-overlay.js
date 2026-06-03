const scanCanvas = document.getElementById("scanCanvas");
const ctx = scanCanvas.getContext("2d");

const machine = new Image();
machine.src = "assets/ct-machine.png";

const beamImg = new Image();
beamImg.src = "assets/ct-beam.png";

let scannerRunning = false;
let scannerAngle = 0;

/* ==========================
   RESIZE
========================== */
function resizeScanner(){
    const rect = scanCanvas.getBoundingClientRect();

    scanCanvas.width = rect.width;
    scanCanvas.height = rect.height;

    drawScanner();
}

/* ==========================
   START SCAN
========================== */
function startScannerOverlay(){
    scannerRunning = true;
}

/* ==========================
   STOP SCAN
========================== */
function stopScannerOverlay(){
    scannerRunning = false;
    drawScanner();
}

/* ==========================
   ANIMATION LOOP
========================== */
function animateScanner(){
    requestAnimationFrame(animateScanner);

    if(scannerRunning){
        scannerAngle += 0.03;
    }

    drawScanner();
}

/* ==========================
   DRAW
========================== */
function drawScanner(){
    const w = scanCanvas.width;
    const h = scanCanvas.height;

    ctx.clearRect(0,0,w,h);

    // gambar utama tanpa sinar
    ctx.drawImage(machine,0,0,w,h);

    // sinar muncul hanya saat scanning
    if(scannerRunning){
        ctx.drawImage(beamImg,0,0,w,h);
        drawDetectorGlow(w,h);
    }
}

/* ==========================
   DETECTOR GLOW
========================== */
function drawDetectorGlow(w,h){
    const cx = w/2;
    const cy = h/2;
    const radius = w*0.30;

    const x = cx + Math.cos(scannerAngle + Math.PI) * radius;
    const y = cy + Math.sin(scannerAngle + Math.PI) * radius;

    ctx.beginPath();
    ctx.arc(x,y,12,0,Math.PI*2);
    ctx.fillStyle = "#00aaff";
    ctx.shadowBlur = 18;
    ctx.shadowColor = "#00aaff";
    ctx.fill();
    ctx.shadowBlur = 0;
}

/* ==========================
   INIT
========================== */
machine.onload = function(){
    resizeScanner();
    requestAnimationFrame(animateScanner);
};

window.addEventListener("resize", resizeScanner);