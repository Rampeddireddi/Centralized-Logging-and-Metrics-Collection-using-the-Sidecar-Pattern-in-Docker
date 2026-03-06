const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();

const PORT = process.env.PORT || 3001;

const LOG_DIR = "/var/log/app";
const LOG_FILE = path.join(LOG_DIR, "app.log");

let requestCount = 0;

// Ensure log directory exists
if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

// Write structured JSON log
function writeLog(level, message) {
  const logEntry = {
    level: level,
    message: message,
    timestamp: new Date().toISOString()
  };

  fs.appendFileSync(LOG_FILE, JSON.stringify(logEntry) + "\n");
}

// Middleware to count requests
app.use((req, res, next) => {
  requestCount++;
  next();
});

// Health endpoint
app.get("/health", (req, res) => {
  writeLog("info", "Health endpoint called");
  res.status(200).json({ status: "ok" });
});

// Example endpoint to generate logs
app.get("/users", (req, res) => {
  writeLog("info", "Users endpoint called");
  res.json({ users: [] });
});

// Metrics endpoint
app.get("/metrics", (req, res) => {
  res.set("Content-Type", "text/plain");

  res.send(`
# HELP http_requests_total Total HTTP requests
# TYPE http_requests_total counter
http_requests_total ${requestCount}
`);
});

app.listen(PORT, () => {
  writeLog("info", `User service started on port ${PORT}`);
  console.log(`User service running on port ${PORT}`);
});