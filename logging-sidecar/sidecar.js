const fs = require("fs")
const readline = require("readline")
const axios = require("axios")

const LOG_FILE = "/var/log/app/app.log"

const SERVICE_NAME = process.env.SERVICE_NAME || "unknown-service"
const ENVIRONMENT = process.env.ENVIRONMENT || "development"
const LOG_AGGREGATOR_URL = process.env.LOG_AGGREGATOR_URL || "http://log-aggregator:8080/logs"

console.log("Logging sidecar started")
console.log("Watching file:", LOG_FILE)

function startWatching() {

    if (!fs.existsSync(LOG_FILE)) {
        console.log("Log file not found yet. Waiting...")
        setTimeout(startWatching, 3000)
        return
    }

    const stream = fs.createReadStream(LOG_FILE, {
        encoding: "utf8",
        flags: "r"
    })

    const rl = readline.createInterface({
        input: stream
    })

    rl.on("line", async (line) => {

        try {

            const log = JSON.parse(line)

            const enrichedLog = {
                ...log,
                service_name: SERVICE_NAME,
                environment: ENVIRONMENT
            }

            await axios.post(LOG_AGGREGATOR_URL, enrichedLog)

            console.log("Forwarded log:", enrichedLog)

        } catch (err) {

            console.error("Error processing log:", err.message)
        }
    })
}

startWatching()