const express = require("express")
const axios = require("axios")

const app = express()

const PORT = process.env.PORT || 9100

const TARGET_METRICS_URL =
  process.env.TARGET_METRICS_URL || "http://user-service:3001/metrics"

const SERVICE_NAME = process.env.SERVICE_NAME || "unknown-service"
const ENVIRONMENT = process.env.ENVIRONMENT || "development"

let enrichedMetrics = ""

console.log("Metrics sidecar started")
console.log("Scraping:", TARGET_METRICS_URL)

async function scrapeMetrics() {
  try {
    const response = await axios.get(TARGET_METRICS_URL)

    const lines = response.data.split("\n")

    const processed = lines
      .map((line) => {
        if (
          line.startsWith("#") ||
          line.trim() === ""
        ) {
          return line
        }

        const metricMatch = line.match(/^([^{\s]+)(\{.*?\})?\s+(.*)$/)

        if (!metricMatch) return line

        const name = metricMatch[1]
        const labels = metricMatch[2]
        const value = metricMatch[3]

        let newLabels = `service_name="${SERVICE_NAME}",environment="${ENVIRONMENT}"`

        if (labels) {
          newLabels = labels.slice(1, -1) + "," + newLabels
        }

        return `${name}{${newLabels}} ${value}`
      })
      .join("\n")

    enrichedMetrics = processed
  } catch (err) {
    console.error("Error scraping metrics:", err.message)
  }
}

setInterval(scrapeMetrics, 15000)

app.get("/metrics", (req, res) => {
  res.set("Content-Type", "text/plain")
  res.send(enrichedMetrics)
})

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" })
})

app.listen(PORT, () => {
  console.log(`Metrics sidecar running on port ${PORT}`)
})