// server.js
const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const can = require("socketcan");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.static("public"));

// -------------------------
// GLOBAL STATE
// -------------------------
let state = {
    speed: 0,
    rpm: 0,
    temp: 80,
    fuel: 100
};

// -------------------------
// BROADCAST FUNCTIONS
// -------------------------
function broadcast(data) {
    const json = JSON.stringify(data);
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(json);
        }
    });
}

function logToClients(text) {
    broadcast({ type: "log", text });
}

// -------------------------
// CAN RX CHANNEL (from gateway on vcan1)
// -------------------------
let rx;
try {
    rx = can.createRawChannel("vcan1", true);
    rx.start();
    console.log("RX: Listening on vcan1");
} catch (err) {
    console.error("RX ERROR:", err);
}

if (rx) {
    rx.addListener("onMessage", msg => {
        const id = msg.id;
        const d = msg.data;

        if (id === 0x100) state.speed = d[0];
        if (id === 0x101) state.rpm = d[0] + (d[1] << 8);
        if (id === 0x102) state.temp = d[0];
        if (id === 0x103) state.fuel = d[0];

        broadcast({ type: "update", state });

        logToClients(
            `RX id=0x${id.toString(16)} data=${Array.from(d)
                .map(b => b.toString(16).padStart(2, "0"))
                .join(" ")}`
        );
    });
}

// -------------------------
// CAN TX SIMULATOR (to gateway on vcan0)
// -------------------------
let tx;
try {
    tx = can.createRawChannel("vcan0", false);
    tx.start();
    console.log("TX: Simulator active on vcan0");
} catch (err) {
    console.error("TX ERROR:", err);
}

function simulate() {
    if (!tx) return;

    // speed 0 → 180 → 0
    state.speed += 5;
    if (state.speed > 180) state.speed = 0;

    // rpm follows speed
    state.rpm = state.speed * 40;

    // temp oscillates
    if (!simulate.tempDir) simulate.tempDir = 1;
    state.temp += simulate.tempDir;
    if (state.temp > 100) simulate.tempDir = -1;
    if (state.temp < 70) simulate.tempDir = 1;

    // fuel decreases
    state.fuel -= 0.2;
    if (state.fuel < 0) state.fuel = 100;

    // send CAN frames
    tx.send({ id: 0x100, ext: false, data: Buffer.from([state.speed]) });
    tx.send({
        id: 0x101,
        ext: false,
        data: Buffer.from([state.rpm & 0xff, (state.rpm >> 8) & 0xff])
    });
    tx.send({ id: 0x102, ext: false, data: Buffer.from([state.temp]) });
    tx.send({ id: 0x103, ext: false, data: Buffer.from([Math.round(state.fuel)]) });

    broadcast({ type: "update", state });

    logToClients(
        `SIM speed=${state.speed} rpm=${state.rpm} temp=${state.temp} fuel=${state.fuel.toFixed(1)}`
    );
}

setInterval(simulate, 100);

// -------------------------
// WEBSOCKET CONNECTION
// -------------------------
wss.on("connection", ws => {
    console.log("Client connected");
    ws.send(JSON.stringify({ type: "init", state }));

    ws.on("message", msgStr => {
        let msg;
        try {
            msg = JSON.parse(msgStr);
        } catch {
            return;
        }

        if (msg.type === "inject" && tx) {
            const id = parseInt(msg.id, 16);
            if (Number.isNaN(id)) return;

            const bytes = msg.data
                .split(/\s+/)
                .filter(Boolean)
                .map(h => parseInt(h, 16) & 0xff);

            const frame = {
                id,
                ext: false,
                data: Buffer.from(bytes)
            };

            tx.send(frame);
            logToClients(
                `INJECT id=0x${id.toString(16)} data=${bytes
                    .map(b => b.toString(16).padStart(2, "0"))
                    .join(" ")}`
            );
        }
    });
ws.on("message", msgStr => {
    let msg;
    try {
        msg = JSON.parse(msgStr);
    } catch {
        return;
    }

    // existing INJECT logic here…

    // ADD FUZZING COMMANDS HERE
    if (msg.type === "fuzz_start") {
        startFuzzing();
        logToClients("[FUZZ] Started");
    }

    if (msg.type === "fuzz_stop") {
        stopFuzzing();
        logToClients("[FUZZ] Stopped");
    }
});
});

// -------------------------
// START SERVER
// -------------------------
const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Dashboard running at http://localhost:${PORT}`);
});
// ------------------------
// START FUZZING
// ------------------------
let fuzzing = false;
let fuzzInterval = null;

function startFuzzing() {
    if (fuzzing) return;
    fuzzing = true;

    fuzzInterval = setInterval(() => {
        const id = Math.floor(Math.random() * 0x7FF);
        const len = Math.floor(Math.random() * 8) + 1;
        const data = Buffer.alloc(len);

        for (let i = 0; i < len; i++) {
            data[i] = Math.floor(Math.random() * 256);
        }

        tx.send({ id, ext: false, data });

        logToClients(
            `FUZZ id=0x${id.toString(16)} data=${Array.from(data)
                .map(b => b.toString(16).padStart(2, "0"))
                .join(" ")}`
        );
    }, 50);
}

function stopFuzzing() {
    fuzzing = false;
    if (fuzzInterval) clearInterval(fuzzInterval);
    fuzzInterval = null;
}

