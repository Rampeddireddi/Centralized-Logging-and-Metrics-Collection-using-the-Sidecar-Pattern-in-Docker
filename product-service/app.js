const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();

const PORT = process.env.PORT || 3002;

const LOG_DIR = "/var/log/app";
const LOG_FILE = path.join(LOG_DIR, "app.log");

let requestCount = 0;

if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

function writeLog(level, message) {
  const logEntry = {
    level: level,
    message: message,
    timestamp: new Date().toISOString()
  };

  fs.appendFileSync(LOG_FILE, JSON.stringify(logEntry) + "\n");
}

app.use((req, res, next) => {
  requestCount++;
  next();
});

app.get("/health", (req, res) => {
  writeLog("info", "Health endpoint called");
  res.status(200).json({ status: "ok" });
});

app.get("/products", (req, res) => {
  writeLog("info", "Products endpoint called");
  res.json({ products: [] });
});

app.get("/metrics", (req, res) => {
  res.set("Content-Type", "text/plain");

  res.send(`
# HELP http_requests_total Total HTTP requests
# TYPE http_requests_total counter
http_requests_total ${requestCount}
`);
});

app.listen(PORT, () => {
  writeLog("info", `Product service started on port ${PORT}`);
  console.log(`Product service running on port ${PORT}`);
});