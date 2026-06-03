let scanning = false;
let hasilSimulasi = [];

const THRESHOLD = 25;

function getEnergyColor(energy){
    if(energy < 40){
        return "0,255,120"; // hijau
    }
    else if(energy < 80){
        return "255,220,0"; // kuning
    }
    else{
        return "255,60,60"; // merah
    }
}

function updateEnergy(v){
    document.getElementById("energyDisplay").innerText = v;
}

function updateJumlah(v){
    document.getElementById("jumlahDisplay").innerText = v;
}

function mulaiSimulasi(){
    if(scanning) return;

    scanning = true;
    hasilSimulasi = [];

    let energyCenter = parseInt(document.getElementById("photonEnergy").value);
    let jumlahFoton  = parseInt(document.getElementById("jumlahFoton").value);

    let detected = 0;
    let below = 0;
    let charge = 0;
    let pileup = 0;

    let current = 0;
    let html = "<ul>";

    resetOutput();

    startScannerOverlay();

    function prosesFoton(){
        if(current >= jumlahFoton){
            finishSimulation();
            return;
        }
        // ======================================
// 🔥 SPEKTRUM ENERGI POLIKROMATIK
// ======================================

    let energi;
    const rand = Math.random();

    // LOW ENERGY
    if(rand < 0.3){

        energi = energyCenter * 0.3 + Math.random()*10;

    }
    // MEDIUM ENERGY
    else if(rand < 0.7){

        energi = energyCenter * 0.7 + Math.random()*15;

    }
    // HIGH ENERGY
    else{

        energi = energyCenter + Math.random()*20;

    }

    // ======================================
    // 🔥 ATTENUASI PASIEN / OBJEK
    // ======================================

    let attenuasi = Math.random()*20;

    energi -= attenuasi;

    if(energi < 0){
        energi = 0;
    }
        let status = "detected";

        if(Math.random() < 0.15){
            status = "charge";
            energi *= 0.7;
            charge++;
        }

        if(Math.random() < 0.08){
            status = "pileup";
            energi *= 1.3;
            pileup++;
        }

        if(energi < THRESHOLD){

            status = "below";
            below++;

        }else{

            detected++;

        }

const photonColor = getEnergyColor(energi);

hasilSimulasi.push({
    energy: energi,
    status: status,
    color: photonColor
});

if(status !== "below"){
    triggerDetectorFlash(status, photonColor);
}

        html += `<li>${formatStatus(current+1, energi, status)}</li>`;
        document.getElementById("spektrumList").innerHTML = html + "</ul>";

        document.getElementById("totalInfo").innerText = current + 1;
        document.getElementById("terdeteksiInfo").innerText = detected;
        document.getElementById("belowInfo").innerText = below;
        document.getElementById("chargeInfo").innerText = charge;
        document.getElementById("pileupInfo").innerText = pileup;

        current++;

        setTimeout(prosesFoton, 180);
    }

    function finishSimulation(){
        stopScannerOverlay();
        scanning = false;
    }

    prosesFoton();
}

function resetOutput(){
    document.getElementById("totalInfo").innerText = "0";
    document.getElementById("terdeteksiInfo").innerText = "0";
    document.getElementById("chargeInfo").innerText = "0";
    document.getElementById("pileupInfo").innerText = "0";

    document.getElementById("spektrumList").innerHTML =
        "<p>Scanning sedang berlangsung...</p>";
}

function formatStatus(no, energy, status){

    if(status === "below"){
        return `⚫ Foton ${no}: Di bawah threshold (${energy.toFixed(2)} keV)`;
    }

    if(status === "charge"){
        return `🟡 Foton ${no}: Charge Sharing (${energy.toFixed(2)} keV)`;
    }

    if(status === "pileup"){
        return `🔴 Foton ${no}: Pulse Pile-Up (${energy.toFixed(2)} keV)`;
    }

    return `🟢 Foton ${no}: Terdeteksi (${energy.toFixed(2)} keV)`;
}

function bukaAnalisis(){
    const energi = document.getElementById("photonEnergy").value;
    window.location.href = "analisis.html?energi=" + energi;
}