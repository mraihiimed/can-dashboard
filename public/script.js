const speedEl = document.getElementById("speedValue");
const rpmEl   = document.getElementById("rpmValue");
const tempEl  = document.getElementById("tempValue");
const fuelEl  = document.getElementById("fuelValue");

function updateUI(state) {
    speedEl.textContent = Math.round(state.speed);
    rpmEl.textContent   = Math.round(state.rpm);
    tempEl.textContent  = Math.round(state.temp);
    fuelEl.textContent  = Math.round(state.fuel);
}

const ws = new WebSocket("ws://localhost:3000");

ws.onopen = () => console.log("WebSocket connected");
ws.onerror = err => console.error("WebSocket error:", err);

ws.onmessage = event => {
    console.log("WS:", event.data);
    const msg = JSON.parse(event.data);

    if (msg.type === "init" || msg.type === "update") {
        updateUI(msg.state);
    }
};
