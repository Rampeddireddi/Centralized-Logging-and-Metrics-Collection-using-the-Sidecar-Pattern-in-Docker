const express = require("express")

const app = express()

const PORT = process.env.PORT || 8080

app.use(express.json())

// store last 10 logs
let logs = []

// POST /logs
app.post("/logs", (req, res) => {

    const logEntry = req.body

    // add log to array
    logs.push(logEntry)

    // keep only last 10 logs
    if (logs.length > 10) {
        logs.shift()
    }

    console.log("Received log:", logEntry)

    res.status(202).send({
        message: "Log accepted"
    })
})


// GET /logs
app.get("/logs", (req, res) => {

    res.json(logs)
})


// health endpoint
app.get("/health", (req, res) => {

    res.status(200).json({
        status: "ok"
    })
})


app.listen(PORT, () => {

    console.log(`Log Aggregator running on port ${PORT}`)
})