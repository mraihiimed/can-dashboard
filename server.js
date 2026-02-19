// server.js
const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const can = require('socketcan');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.static('public'));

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
// BROADCAST FUNCTION
// -------------------------
function broadcast(data) {
    const json = JSON.stringify(data);
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(json);
        }
    });
}

// -------------------------
// CAN RX CHANNEL
// -------------------------
let rx;
try {
    rx = can.createRawChannel("vcan0", true);
    rx.start();
    console.log("RX: Listening on vcan0");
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
    });
}

// -------------------------
// CAN TX SIMULATOR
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
    tx.send({ id: 0x101, ext: false, data: Buffer.from([state.rpm & 0xff, (state.rpm >> 8) & 0xff]) });
    tx.send({ id: 0x102, ext: false, data: Buffer.from([state.temp]) });
    tx.send({ id: 0x103, ext: false, data: Buffer.from([Math.round(state.fuel)]) });

    broadcast({ type: "update", state });
}

setInterval(simulate, 100);

// -------------------------
// WEBSOCKET CONNECTION
// -------------------------
wss.on("connection", ws => {
    console.log("Client connected");
    ws.send(JSON.stringify({ type: "init", state }));
});

// -------------------------
// START SERVER
// -------------------------
const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Dashboard running at http://localhost:${PORT}`);
});
