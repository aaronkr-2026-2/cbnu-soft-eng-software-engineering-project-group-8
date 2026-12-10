import http from 'node:http';

const upstream = process.env.PREDICTION_URL || 'http://127.0.0.1:5002';
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 5003);
const maxPending = 100;
const deadlineMs = 60_000;

let pending = 0;
let waiting = 0;
let forwarding = 0;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function send(res, status, body) {
  if (res.destroyed || res.writableEnded) return;

  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  });

  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;

  // These endpoints do not count as prediction requests.
  if (req.method === 'GET' && path === '/health') {
    return send(res, 200, { status: 'ready' });
  }

  if (req.method === 'GET' && path === '/metrics') {
    return send(res, 200, {
      pending,
      waiting,
      forwarding,
      targetPerPod: 2,
      desiredPods: Math.max(1, Math.ceil(pending / 2)),
    });
  }

  if (
    req.method !== 'POST' ||
    path !== '/api/prediction/predict'
  ) {
    return send(res, 404, { message: 'Endpoint not found.' });
  }

  if (!req.headers['content-type']?.includes('application/json')) {
    return send(res, 415, { message: 'JSON required.' });
  }

  if (pending >= maxPending) {
    return send(res, 503, { message: 'Demo queue is full.' });
  }

  // Count admission immediately, including requests reading their body.
  pending += 1;
  let cancelled = false;
  let reading = true;

  const deadline = Date.now() + deadlineMs;

  const timer = setTimeout(() => {
    cancelled = true;
    send(res, 504, { message: 'Gateway deadline exceeded.' });
    if (reading) req.destroy();
  }, deadlineMs);

  res.on('close', () => {
    cancelled = true;
  });

  try {
    let body = '';
    let bytes = 0;

    for await (const chunk of req) {
      bytes += chunk.length;

      if (bytes > 16 * 1024) {
        return send(res, 413, { message: 'Request too large.' });
      }

      body += chunk;
    }

    reading = false;

    try {
      JSON.parse(body);
    } catch {
      return send(res, 400, { message: 'Invalid JSON.' });
    }

    while (!cancelled && Date.now() < deadline) {
      let status;
      let result;

      forwarding += 1;

      try {
        const response = await fetch(
          `${upstream}/api/prediction/predict`,
          {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Connection': 'close',
            },
            body,
            signal: AbortSignal.timeout(
              Math.max(1, deadline - Date.now()),
            ),
          },
        );

        status = response.status;
        result = await response.json();
      } finally {
        forwarding -= 1;
      }

      if (cancelled) return;

      // Retry only an explicit capacity rejection.
      // Do not retry an ambiguous network failure.
      if (status === 429 && result.code === 'DEMO_BUSY') {
        waiting += 1;

        try {
          await sleep(Math.min(1000, Math.max(0, deadline - Date.now())));
        } finally {
          waiting -= 1;
        }

        continue;
      }

      return send(res, status, result);
    }

    send(res, 504, { message: 'Gateway deadline exceeded.' });
  } catch (error) {
    console.error('Gateway upstream error:', {
      message: error.message,
      cause: error.cause?.message,
      code: error.cause?.code,
    });
    if (!cancelled) {
      send(res, Date.now() >= deadline ? 504 : 502, {
        message: 'Prediction request failed.',
        detail: error.message,
      });
    }
  } finally {
    clearTimeout(timer);
    pending -= 1;
  }
});

server.listen(port, host, () => {
  console.log(`Gateway listening on ${host}:${port}`);
  console.log(`Prediction upstream: ${upstream}`);
});
