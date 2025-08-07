// server.js
const express = require('express');
const client = require('prom-client');

const app = express();
const register = new client.Registry();

// Thu thập các thông số mặc định: CPU, RAM,...
client.collectDefaultMetrics({ register });

// Custom metric (tuỳ chọn)
const httpRequestDurationMicroseconds = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Thời gian phản hồi HTTP tính bằng giây',
  labelNames: ['method', 'route', 'code'],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5] // các mốc thời gian
});
register.registerMetric(httpRequestDurationMicroseconds);

// Middleware đo thời gian response
app.use((req, res, next) => {
  const end = httpRequestDurationMicroseconds.startTimer();
  res.on('finish', () => {
    end({ method: req.method, route: req.originalUrl, code: res.statusCode });
  });
  next();
});

// Endpoint test
app.get('/', (req, res) => {
  res.send('Hello from Web Restaurant backend!');
});

// Endpoint /metrics cho Prometheus
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
