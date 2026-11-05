# Deploy StudentAI on Render

Deploy the `thanh` branch of `aaronkr-2026-2/cbnu-soft-eng-software-engineering-project-group-8`.

Two services are defined in `render.yaml`, both requesting the free plan in Singapore:

| Service | Build | Start |
| --- | --- | --- |
| studentai-prediction (Python) | `pip install -r backend/requirements-production.txt && python backend/model/train_model.py` | `gunicorn --chdir backend/app app:app --bind 0.0.0.0:$PORT --workers 1 --threads 2 --timeout 120` |
| studentai-web (Node 24) | `npm ci --include=dev && npm run build` | `node backend/web/server.mjs` |

The Node service serves the Vite production build, handles authentication and study planning, and proxies `/api/prediction/*` to Python. All browser API calls use the frontend origin, including secure login cookies. React routes fall back to `dist/index.html`.

1. Push the intended local changes to GitHub. Do not commit `.env` or credentials. The Python model is trained during the build.
2. Create services using the commands above, or import `render.yaml` with Render's New > Blueprint flow. Use repository root as the root directory.
3. Set `PREDICTION_URL` on `studentai-web` to the actual public HTTPS URL assigned to `studentai-prediction`. With a Blueprint, supply this when prompted and correct it after the Python URL is available if necessary.
4. Leave `VITE_API_BASE_URL` unset. `FRONTEND_ORIGIN` defaults to Render's `RENDER_EXTERNAL_URL` in the Node entry point. For a custom domain, set `FRONTEND_ORIGIN` to that exact origin without a trailing slash.
5. Optionally set `OPENAI_API_KEY` directly in the Node service's Render Environment settings. Without it, the planner returns an explicit configuration message. Never put the key in frontend variables. API quota is separate from Render hosting.
6. Check `/health`, `/api/prediction/health`, login/logout, a prediction, and reload `/detect`, `/grade-goal`, and `/study-planner` through the frontend URL.

Demo login: `student@demo.com` / `Student123!`. Authentication uses in-memory sessions: restarts clear them. Keep one Node instance; this is a demonstration app, not a persistent registration system.

Free services can sleep and cold starts can outlast client timeouts. Wait for both services to wake and retry. Free instance hours are shared within a workspace; review current Render limits before relying on continuous availability.

Local production check: `npm run build`, then set `PREDICTION_URL=http://127.0.0.1:5000` and `FRONTEND_ORIGIN=http://localhost:3000`, and run `node backend/web/server.mjs`. Start the Python API separately. Set `NODE_ENV=production` only behind HTTPS for secure login cookies.

References: https://render.com/docs/blueprint-spec and https://render.com/docs/free
