import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const frontendDir = __dirname;
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const logFile = path.join(frontendDir, 'frontend.log');

function log(message, isError = false) {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] ${message}\n`;
  
  // Write to stdout/stderr (Aspire captures this)
  if (isError) {
    console.error(message);
  } else {
    console.log(message);
  }
  
  // Also append to log file
  fs.appendFileSync(logFile, logMessage);
}

log(`Starting frontend at ${frontendDir}, PORT=${process.env.PORT}`);

const child = spawn(npmCmd, ['run', 'dev'], {
  cwd: frontendDir,
  stdio: ['ignore', 'pipe', 'pipe'],
  shell: true,
  env: { ...process.env, FORCE_COLOR: '1', PORT: process.env.PORT || '5102' }
});

child.stdout.on('data', (data) => {
  log(data.toString().trim());
});

child.stderr.on('data', (data) => {
  log(data.toString().trim(), true);
});

child.on('exit', (code) => {
  log(`npm exited with code ${code}`);
  if (code !== 0) {
    log(`ERROR: Frontend failed to start, exit code ${code}`, true);
  }
  process.exit(code ?? 1);
});

child.on('error', (err) => {
  log(`ERROR: Failed to start npm: ${err.message}`, true);
  process.exit(1);
});

process.on('SIGINT', () => {
  child.kill('SIGINT');
  process.exit(0);
});
