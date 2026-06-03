let chartInstance = null;
let hasilSimulasi = [];

const THRESHOLD = 25;
let scanning = false;
let scanDuration = 4000;

function updateEnergy(v){
    document.getElementById("energyDisplay").innerText = v;
}

function updateJumlah(v){
    document.getElementById("jumlahDisplay").innerText = v;
}

/* ==========================
   START SIMULATION
========================== */
function mulaiSimulasi(){
    if(scanning) return;

    scanning = true;
    resetOutput();

    if(typeof startScannerOverlay === "function"){
        startScannerOverlay();
    }

    document.getElementById("scanStatus").innerText = "Scanning...";

    setTimeout(()=>{
        finishSimulation();
        scanning = false;
    }, scanDuration);
}

/* ==========================
   FINISH SIMULATION
========================== */
function finishSimulation(){
    const center = parseInt(document.getElementById("photonEnergy").value);
    const count  = parseInt(document.getElementById("jumlahFoton").value);

    let det = 0;
    let no = 0;
    let charge = 0;
    let pile = 0;

    hasilSimulasi = [];
    let html = "<ul>";

    for(let i=0;i<count;i++){
        let e = center + (Math.random()*16 - 8);
        let status = "ok";

        if(Math.random() < 0.08){
            e *= 0.7;
            charge++;
            status = "charge";
        }

        if(Math.random() < 0.05){
            e = 0;
            pile++;
            status = "pile";
        }

        if(e >= THRESHOLD){
            det++;
        }else{
            no++;
        }

        hasilSimulasi.push(e);
        html += `<li>${formatStatus(i+1,e,status)}</li>`;
    }

    html += "</ul>";

    document.getElementById("totalInfo").innerText = count;
    document.getElementById("terdeteksiInfo").innerText = det;
    document.getElementById("tidakTerdeteksiInfo").innerText = no;
    document.getElementById("chargeInfo").innerText = charge;
    document.getElementById("pileupInfo").innerText = pile;
    document.getElementById("spektrumList").innerHTML = html;

renderChart();
renderCTImage(det / count, pile, center);

if(typeof stopScannerOverlay === "function"){
    stopScannerOverlay();
}

document.getElementById("scanStatus").innerText = "Idle";
}

/* ==========================
   RESET OUTPUT
========================== */
function resetOutput(){
    document.getElementById("spektrumList").innerHTML =
        "<p>Scanning sedang berlangsung...</p>";

    document.getElementById("totalInfo").innerText = "0";
    document.getElementById("terdeteksiInfo").innerText = "0";
    document.getElementById("tidakTerdeteksiInfo").innerText = "0";
    document.getElementById("chargeInfo").innerText = "0";
    document.getElementById("pileupInfo").innerText = "0";
}

/* ==========================
   LOG STATUS
========================== */
function formatStatus(n,e,s){
    if(s==="charge") return `🟠 Foton ${n}: Charge Sharing (${e.toFixed(2)} keV)`;
    if(s==="pile") return `🔴 Foton ${n}: Pulse Pile-Up`;
    if(e < THRESHOLD) return `🟡 Foton ${n}: Tidak terdeteksi (${e.toFixed(2)} keV)`;
    return `🟢 Foton ${n}: Terdeteksi (${e.toFixed(2)} keV)`;
}

/* ==========================
   CHART
========================== */
function renderChart(){
    const ctx = document.getElementById("energyChart").getContext("2d");

    if(chartInstance) chartInstance.destroy();

    chartInstance = new Chart(ctx,{
        type:"bar",
        data:{
            labels: hasilSimulasi.map((_,i)=>i+1),
            datasets:[
                {
                    label:"Energi Foton (keV)",
                    data:hasilSimulasi
                },
                {
                    type:"line",
                    label:"Threshold 25 keV",
                    data:new Array(hasilSimulasi.length).fill(THRESHOLD),
                    borderWidth:2,
                    pointRadius:0
                }
            ]
        },
        options:{
            responsive:true,
            plugins:{
                legend:{
                    labels:{ color:"#fff" }
                }
            },
            scales:{
                x:{ ticks:{ color:"#fff" }},
                y:{ ticks:{ color:"#fff" }}
            }
        }
    });
}

/* ==========================
   CT IMAGE
========================== */
function renderCTImage(ratio, pileCount, energy){
    const canvas = document.getElementById("ctCanvas");
    const ctx = canvas.getContext("2d");
    const img = document.getElementById("ctSource");

    const draw = ()=>{
        ctx.clearRect(0,0,canvas.width,canvas.height);

        const artifactLevel = Math.min(pileCount / 10, 1);

        // normalisasi energi 20-120 keV
        const energyNorm = Math.max(0, Math.min((energy - 20) / 100, 1));

        // efek visual berdasarkan energi
        const brightness = 0.7 + energyNorm * 0.8;
        const contrast   = 1.5 - energyNorm * 0.7;
        const blur       = (1 - energyNorm) * 2.5;

        ctx.filter = `
            brightness(${brightness})
            contrast(${contrast})
            blur(${blur}px)
        `;

        ctx.globalAlpha = 0.5 + ratio * 0.5;
        ctx.drawImage(img,0,0,canvas.width,canvas.height);

        ctx.filter = "none";
        ctx.globalAlpha = 1;

        // warna tint berdasarkan energi
        applyEnergyTint(ctx, canvas, energyNorm);

        if(artifactLevel > 0){
            drawPileupArtifacts(ctx, canvas, artifactLevel);
        }
    };

    if(img.complete){
        draw();
    }else{
        img.onload = draw;
    }
}

function drawPileupArtifacts(ctx, canvas, level){
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    // =========================
    // 1. garis radial
    // =========================
    const streakCount = Math.floor(level * 12);

    for(let i = 0; i < streakCount; i++){
        const angle = Math.random() * Math.PI * 2;
        const length = 80 + Math.random() * 120;

        const x2 = cx + Math.cos(angle) * length;
        const y2 = cy + Math.sin(angle) * length;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x2, y2);

        ctx.strokeStyle = `rgba(255,255,255,${0.08 * level})`;
        ctx.lineWidth = 1 + Math.random() * 2;
        ctx.stroke();
    }

    // =========================
    // 2. noise granular
    // =========================
    const noiseCount = Math.floor(level * 500);

    for(let i = 0; i < noiseCount; i++){
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        const alpha = Math.random() * 0.12 * level;

        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.fillRect(x, y, 1, 1);
    }

    // =========================
    // 3. blooming tengah
    // =========================
    const radius = 20 + level * 40;

    const gradient = ctx.createRadialGradient(
        cx, cy, 0,
        cx, cy, radius
    );

    gradient.addColorStop(0, `rgba(255,255,255,${0.18 * level})`);
    gradient.addColorStop(1, `rgba(255,255,255,0)`);

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
}

function applyEnergyTint(ctx, canvas, energyNorm){
    let color;

    if(energyNorm < 0.33){
        color = `rgba(0,120,255,0.12)`; // biru = energi rendah
    }
    else if(energyNorm < 0.66){
        color = `rgba(0,255,120,0.10)`; // hijau = energi sedang
    }
    else{
        color = `rgba(255,120,0,0.10)`; // oranye = energi tinggi
    }

    ctx.fillStyle = color;
    ctx.fillRect(0,0,canvas.width,canvas.height);
}