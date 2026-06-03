const scanCanvas = document.getElementById("pcdCanvas");
const ctx = scanCanvas.getContext("2d");

const machineImg = new Image();
machineImg.src = "assets/pcd-machine.png";

let scannerRunning = false;
let detectorPixels = [];
let photons = [];

/* ==========================
   RESIZE
========================== */
function resizeScanner(){
    const rect = scanCanvas.getBoundingClientRect();

    scanCanvas.width = rect.width;
    scanCanvas.height = 500;

    generateDetectorPixels();
    drawScanner();
}

/* ==========================
   DETECTOR GRID
========================== */
function generateDetectorPixels(){
    detectorPixels = [];

    const cols = 16;
    const rows = 6;

    // 4 titik sudut area detector pada gambar
const corners = {
    topLeft: {
        x: scanCanvas.width * 0.325,
        y: scanCanvas.height * 0.595
    },
    topRight: {
        x: scanCanvas.width * 0.675,
        y: scanCanvas.height * 0.595
    },
    bottomLeft: {
        x: scanCanvas.width * 0.215,
        y: scanCanvas.height * 0.705
    },
    bottomRight: {
        x: scanCanvas.width * 0.785,
        y: scanCanvas.height * 0.705
    }
};
    for(let row = 0; row < rows; row++){
        const tRow = row / (rows - 1);

        // sisi kiri per baris
        const leftX =
            corners.topLeft.x +
            (corners.bottomLeft.x - corners.topLeft.x) * tRow;

        const leftY =
            corners.topLeft.y +
            (corners.bottomLeft.y - corners.topLeft.y) * tRow;

        // sisi kanan per baris
        const rightX =
            corners.topRight.x +
            (corners.bottomRight.x - corners.topRight.x) * tRow;

        const rightY =
            corners.topRight.y +
            (corners.bottomRight.y - corners.topRight.y) * tRow;

        for(let col = 0; col < cols; col++){
            const tCol = col / (cols - 1);

            detectorPixels.push({
                x: leftX + (rightX - leftX) * tCol,
                y: leftY + (rightY - leftY) * tCol,
                brightness: 0,
                color: "0,255,120"
            });
        }
    }
}

/* ==========================
   START
========================== */
function startScannerOverlay(){
    scannerRunning = true;
    document.getElementById("scanStatus").innerText = "Scanning...";
}

/* ==========================
   STOP
========================== */
function stopScannerOverlay(){
    scannerRunning = false;
    photons = [];

    detectorPixels.forEach(p=>{
        p.brightness = 0;
    });

    document.getElementById("scanStatus").innerText = "Idle";
}
function getEnergyColor(energy){
    if(energy < 40){
        return "0,255,120";   // hijau
    }

    if(energy < 70){
        return "255,220,0";   // kuning
    }

    return "255,60,60";       // merah
}

/* ==========================
   CREATE PHOTON
========================== */
function spawnPhoton(type="detected", color="255,220,80"){
    const targetIndex = Math.floor(Math.random() * detectorPixels.length);
    const target = detectorPixels[targetIndex];

photons.push({
    startX: scanCanvas.width * 0.46,
    startY: scanCanvas.height * 0.245,

    x: scanCanvas.width * 0.46,
    y: scanCanvas.height * 0.245,

    targetX: target.x,
    targetY: target.y,

    speed: 0.010,
    progress: 0,

    type,
    color,
    target,
    targetIndex
});
}
/* ==========================
   FLASH PIXEL
========================== */
function flashPixel(pixel, type){
    if(type === "charge"){
        pixel.color = "255,200,0";
    }else if(type === "pileup"){
        pixel.color = "255,60,60";
    }else{
        pixel.color = "0,255,120";
    }

    pixel.brightness = 1;
}

/* ==========================
   CHARGE SHARING
========================== */
function triggerChargeSharing(index){
    const cols = 16;

    const neighborCandidates = [
        index - 1,
        index + 1,
        index - cols,
        index + cols
    ].filter(i => detectorPixels[i]);

    if(neighborCandidates.length === 0) return;

    const neighborIndex = neighborCandidates[
        Math.floor(Math.random() * neighborCandidates.length)
    ];

    const neighbor = detectorPixels[neighborIndex];

    neighbor.color = "255,200,0";
    neighbor.brightness = 0.9;
}
/* ==========================
   UPDATE PHOTON
========================== */
function updatePhotons(){
    for(let i = photons.length - 1; i >= 0; i--){
        const p = photons[i];

        p.progress += p.speed;

        if(p.progress > 1) p.progress = 1;

        // interpolasi linear presisi
        p.x = p.startX + (p.targetX - p.startX) * p.progress;
        p.y = p.startY + (p.targetY - p.startY) * p.progress;

        if(p.progress >= 1){
            // pastikan tepat di tengah pixel
            p.x = p.targetX;
            p.y = p.targetY;

            flashPixel(p.target, p.type);

            if(p.type === "charge"){
                triggerChargeSharing(p.targetIndex);
            }

            photons.splice(i,1);
        }
    }
}
/* ==========================
   UPDATE PIXELS
========================== */
function updatePixels(){
    detectorPixels.forEach(p=>{
        p.brightness *= 0.92;
    });
}

/* ==========================
   DRAW PIXELS
========================== */
function drawPixels(){
    detectorPixels.forEach(p=>{
        if(p.brightness < 0.05) return;

        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI*2);
        ctx.fillStyle = `rgba(${p.color},${p.brightness})`;
        ctx.shadowBlur = 20;
        ctx.shadowColor = `rgb(${p.color})`;
        ctx.fill();
        ctx.shadowBlur = 0;
    });
}

/* ==========================
   DRAW PHOTONS
========================== */
function drawPhotons(){
    photons.forEach(p=>{
        const color = p.color;

        ctx.beginPath();
        ctx.arc(p.x, p.y, 5.5, 0, Math.PI*2);
        ctx.fillStyle = `rgba(${color},1)`;
        ctx.shadowBlur = 20;
        ctx.shadowColor = `rgb(${color})`;
        ctx.fill();
        ctx.shadowBlur = 0;
    });
}

/* ==========================
   DRAW
========================== */
function drawScanner(){
    const w = scanCanvas.width;
    const h = scanCanvas.height;

    ctx.clearRect(0,0,w,h);

    if(machineImg.complete){
        ctx.drawImage(machineImg,0,0,w,h);
    }

    drawPhotons();
    drawPixels();
}

/* ==========================
   LOOP
========================== */
function animate(){
    if(scannerRunning){
        updatePhotons();
    }

    updatePixels();
    drawScanner();

    requestAnimationFrame(animate);
}

/* ==========================
   EXTERNAL TRIGGER
========================== */
function triggerDetectorFlash(type="detected", color="255,220,80"){
    if(scannerRunning){
        spawnPhoton(type, color);
    }
}

/* ==========================
   INIT
========================== */
window.addEventListener("load", ()=>{
    resizeScanner();
    animate();
});

window.addEventListener("resize", resizeScanner);