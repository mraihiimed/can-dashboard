const speedEl = document.getElementById("speedValue");
const rpmEl   = document.getElementById("rpmValue");
const tempEl  = document.getElementById("tempValue");
const fuelEl  = document.getElementById("fuelValue");

const speedNeedle = document.getElementById("speedNeedle");
const rpmNeedle   = document.getElementById("rpmNeedle");

const injIdEl   = document.getElementById("injId");
const injDataEl = document.getElementById("injData");
const injSendEl = document.getElementById("injSend");

const logArea = document.getElementById("logArea");

function logLine(text) {
    logArea.textContent += text + "\n";
    logArea.scrollTop = logArea.scrollHeight;
}

function updateUI(state) {
    speedEl.textContent = Math.round(state.speed);
    rpmEl.textContent   = Math.round(state.rpm);
    tempEl.textContent  = Math.round(state.temp);
    fuelEl.textContent  = Math.round(state.fuel);

    // speed gauge: map 0–200 km/h to -90° to +90°
    const speed = Math.max(0, Math.min(200, state.speed));
    const speedAngle = -90 + (speed / 200) * 180;
    speedNeedle.style.transform = `rotate(${speedAngle}deg)`;

    // rpm gauge: assume 0–8000 rpm
    const rpm = Math.max(0, Math.min(8000, state.rpm));
    const rpmAngle = -90 + (rpm / 8000) * 180;
    rpmNeedle.style.transform = `rotate(${rpmAngle}deg)`;
}

const ws = new WebSocket("ws://localhost:3000");
// MITM control buttons
document.querySelectorAll("#mitmControls button").forEach(btn => {
    btn.addEventListener("click", async () => {
        const mode = btn.getAttribute("data-mode");

        try {
            const res = await fetch(`http://localhost:4000/mode/${mode}`);
            const text = await res.text();

            logLine(`[MITM] ${text}`);

        } catch (err) {
            logLine("[MITM] Error: " + err.message);
        }
    });
});

ws.onopen = () => {
    console.log("WebSocket connected");
    logLine("[WS] Connected");
};

ws.onerror = err => {
    console.error("WebSocket error:", err);
    logLine("[WS] Error: " + err.message);
};

ws.onmessage = event => {
    const msg = JSON.parse(event.data);

    if (msg.type === "init" || msg.type === "update") {
        updateUI(msg.state);
    } else if (msg.type === "log") {
        logLine(msg.text);
    }
};

// CAN injector: send command to server
injSendEl.addEventListener("click", () => {
    const idHex = injIdEl.value.trim();
    const dataHex = injDataEl.value.trim();

    ws.send(JSON.stringify({
        type: "inject",
        id: idHex,
        data: dataHex
    }));

    logLine(`[INJECT] ID=${idHex} DATA=${dataHex}`);
});

// FUZZING CONTROL
document.getElementById("fuzzStart").addEventListener("click", () => {
    ws.send(JSON.stringify({ type: "fuzz_start" }));
    logLine("[FUZZ] Start command sent");
});

document.getElementById("fuzzStop").addEventListener("click", () => {
    ws.send(JSON.stringify({ type: "fuzz_stop" }));
    logLine("[FUZZ] Stop command sent");
});
