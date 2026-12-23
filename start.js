'use strict';
// Uruchamia server.js i włącza go ponownie po restarcie z panelu admina lub po awarii.
const { spawn } = require('child_process');
const path = require('path');

let child = null;
let stopping = false;

function start() {
  child = spawn(process.execPath, [path.join(__dirname, 'server.js')], { stdio: 'inherit' });
  child.on('exit', (code) => {
    if (stopping || code === 0) process.exit(code || 0);
    console.log(`[start] serwer zakończył działanie (kod ${code}), uruchamiam ponownie...`);
    setTimeout(start, 1000);
  });
}

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    stopping = true;
    child.kill(sig);
  });
}

start();
