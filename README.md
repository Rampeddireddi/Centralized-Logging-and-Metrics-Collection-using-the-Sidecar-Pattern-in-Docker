# Centralized Logging and Metrics Collection using the Sidecar Pattern

This project demonstrates how to implement **centralized logging and metrics collection** using the **Sidecar Pattern** with **Docker Compose**.

The system contains multiple microservices where **each application service runs alongside helper containers (sidecars)** responsible for handling observability tasks such as logging and monitoring.

This architecture keeps the **application code clean and independent of infrastructure concerns**, following cloud-native best practices.

---

# System Architecture

```mermaid
flowchart TB

subgraph User_Service
A[User Service]
B[Logging Sidecar]
C[Metrics Sidecar]

A -->|writes logs| B
C -->|scrapes /metrics| A
end

subgraph Product_Service
D[Product Service]
E[Logging Sidecar]
F[Metrics Sidecar]

D -->|writes logs| E
F -->|scrapes /metrics| D
end

subgraph Order_Service
G[Order Service]
H[Logging Sidecar]
I[Metrics Sidecar]

G -->|writes logs| H
I -->|scrapes /metrics| G
end

B -->|POST /logs| J[Log Aggregator]
E -->|POST /logs| J
H -->|POST /logs| J
```

# Architecture Overview

## The system consists of:
```
Component	Description
user-service	User microservice
product-service	Product microservice
order-service	Order microservice
logging-sidecar	Collects logs and forwards them
metrics-sidecar	Scrapes and enriches metrics
log-aggregator	Central service receiving logs
```

## Total containers:

- 3 application services
- 3 logging sidecars
- 3 metrics sidecars
- 1 log aggregator

- = 10 containers

# Understanding the Sidecar Pattern
## What is the Sidecar Pattern?

- The Sidecar Pattern is a design pattern used in microservices architectures where a helper container runs alongside the main application container.

- Both containers share resources such as:

- network

- storage volumes

- lifecycle

- The sidecar extends the functionality of the application without modifying the application code.
```
Conceptually:

Application Container + Sidecar Container = One Functional Unit
```


## Why the Sidecar Pattern is Needed

- In distributed systems, many services require infrastructure features such as:

logging

monitoring

security

configuration management

## If these concerns were implemented inside each application service, it would cause:

Code Duplication

Every service would implement logging and monitoring logic independently.

Tight Coupling with Infrastructure

Applications would become tightly coupled with tools like:

- Prometheus

- Fluentd

- Datadog

Changing infrastructure would require modifying every service.

Language Dependency

# Different services may use different languages:

- Node.js

- Java

- Go

- Python

# Sidecars allow infrastructure concerns to remain language-agnostic.

Sidecar Pattern in This Project

Each service runs with two sidecars:

Logging Sidecar

Responsibilities:

Read logs from the shared log file

Parse JSON logs

Add metadata
```bash
Send logs to the aggregator
```
## Example enriched log:
```bash
{
  "level": "info",
  "message": "Users endpoint called",
  "timestamp": "2026-03-06T09:04:36Z",
  "service_name": "user-service",
  "environment": "development"
}
```


## Metrics Sidecar

## Responsibilities:

- Scrape application metrics

- Enrich metrics with labels

- Expose enriched metrics

Example transformation:

## Original metric
```
http_requests_total 10
```
## Enriched metric
```
http_requests_total{service_name="user-service",environment="development"} 10
```
## Logging Architecture
```bash
Application Service
      |
      | writes logs
      v
/var/log/app/app.log
      |
      | shared volume
      v
Logging Sidecar
      |
      | enrich logs
      v
Log Aggregator
```
The application does not know where logs are sent.

The sidecar manages the entire logging pipeline.

## Metrics Architecture
```bash
Application Service
      |
      v
/metrics endpoint
      |
      | scraped by
      v
Metrics Sidecar
      |
      | enrich metrics
      v
New /metrics endpoint
```
Monitoring systems can scrape the sidecar metrics endpoint.

## Project Structure
```bash
sidecar-observability-system
│
├── docker-compose.yml
├── .env.example
├── README.md
│
├── user-service
│   ├── app.js
│   ├── package.json
│   └── Dockerfile
│
├── product-service
│   ├── app.js
│   ├── package.json
│   └── Dockerfile
│
├── order-service
│   ├── app.js
│   ├── package.json
│   └── Dockerfile
│
├── logging-sidecar
│   ├── sidecar.js
│   ├── package.json
│   └── Dockerfile
│
├── metrics-sidecar
│   ├── sidecar.js
│   ├── package.json
│   └── Dockerfile
│
└── log-aggregator
    ├── app.js
    ├── package.json
    └── Dockerfile
Environment Variables
```
## Example .env.example
```bash
USER_SERVICE_PORT=3001
PRODUCT_SERVICE_PORT=3002
ORDER_SERVICE_PORT=3003
```
```
LOG_AGGREGATOR_URL=http://localhost:8080/logs
```
## ENVIRONMENT=development
Running the System
##Build and Start
```bash
docker compose up --build
```
## Run in background
```bash
docker compose up -d --build
```
## Verify Running Containers

docker ps
```bash
Expected containers

user-service
product-service
order-service

user-logging-sidecar
product-logging-sidecar
order-logging-sidecar

user-metrics-sidecar
product-metrics-sidecar
order-metrics-sidecar

log-aggregator
```
# Testing the System

## Generate Logs
```bash
curl http://localhost:3001/users
curl http://localhost:3002/products
curl http://localhost:3003/orders
```

## View Aggregated Logs
```
curl http://localhost:8080/logs
```
Example output
```bash
[
  {
    "level": "info",
    "message": "Users endpoint called",
    "timestamp": "2026-03-06T09:04:36Z",
    "service_name": "user-service",
    "environment": "development"
  }
]
```
# Check Metrics

## Application metrics
```bash
curl http://localhost:3001/metrics
```
## Sidecar enriched metrics
```bash
curl http://localhost:9101/metrics
```
Example
```
http_requests_total{service_name="user-service",environment="development"} 10
Health Checks
```
## Each application exposes
```
GET /health
```
Docker Compose uses this endpoint to determine container health.

Design Decisions
Using Sidecars for Observability

Observability concerns such as logging and monitoring are handled by sidecars instead of application code.

## Benefits:

separation of concerns

reusable infrastructure

clean application code

easier infrastructure changes

Writing Logs Locally

Applications write logs to
```
/var/log/app/app.log
```
The sidecar reads the logs from a shared volume and forwards them to the aggregator.

This approach mirrors real systems using tools like Fluent Bit or Fluentd.

Shared Volumes for Log Access

Application and logging sidecar share a volume.
```
Example

user_service_logs:/var/log/app
```
This allows the sidecar to read logs without modifying the application container.

Metrics Scraping Instead of Metrics Push

The metrics sidecar scrapes the application's metrics endpoint rather than the application pushing metrics externally.

This aligns with Prometheus' pull-based monitoring model.