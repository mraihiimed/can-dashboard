const ws = new WebSocket('ws://localhost:8080');
ws.onmessage = console.log;
ws.send('Hello server!');
