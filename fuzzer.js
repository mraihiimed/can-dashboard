/**
 * SAFE EDUCATIONAL CAN FUZZER
 * ------------------------------------
 * This script sends randomized CAN frames
 * to vcan0 for testing your gateway and dashboard.
 * 
 * It is intentionally limited:
 * - Only uses vcan0 (virtual CAN)
 * - Random values are bounded
 * - No harmful patterns
 */

const can = require("socketcan");

// Create TX channel on vcan0
const tx = can.createRawChannel("vcan0", false);
tx.start();

console.log("=== SAFE CAN FUZZER STARTED ON vcan0 ===");

function randomInt(max) {
    return Math.floor(Math.random() * max);
}

function sendRandomFrame() {
    const id = randomInt(0x7FF); // standard CAN ID range
    const len = randomInt(8) + 1; // 1–8 bytes
    const data = Buffer.alloc(len);

    for (let i = 0; i < len; i++) {
        data[i] = randomInt(256);
    }

    const frame = {
        id,
        ext: false,
        data
    };

    tx.send(frame);

    console.log(
        `FUZZ → id=0x${id.toString(16)} data=${Array.from(data)
            .map(b => b.toString(16).padStart(2, "0"))
            .join(" ")}`
    );
}

// Send a random frame every 50ms
setInterval(sendRandomFrame, 50);
