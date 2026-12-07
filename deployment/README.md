# Deploy StudentAI on Render

Deploy the `thanh` branch of `aaronkr-2026-2/cbnu-soft-eng-software-engineering-project-group-8`.

Two services are defined in `render.yaml`, both requesting the free plan in Singapore:

| Service | Build | Start |
| --- | --- | --- |
| studentai-prediction (Python) | `pip install -r backend/requirements-production.txt && python backend/model/train_model.py` | `gunicorn --chdir backend/app app:app --bind 0.0.0.0:$PORT --workers 1 --threads 2 --timeout 120` |
| studentai-web (Node 24) | `npm ci --include=dev && npm run build` | `node backend/web/server.mjs` |

The Node service serves the Vite production build, handles authentication, and proxies `/api/prediction/*` to Python. All browser API calls use the frontend origin, including secure login cookies. React routes fall back to `dist/index.html`.

1. Push the intended local changes to GitHub. Do not commit `.env` or credentials. The Python model is trained during the build.
2. Create services using the commands above, or import `render.yaml` with Render's New > Blueprint flow. Use repository root as the root directory.
3. Set `PREDICTION_URL` on `studentai-web` to the actual public HTTPS URL assigned to `studentai-prediction`. With a Blueprint, supply this when prompted and correct it after the Python URL is available if necessary.
4. Leave `VITE_API_BASE_URL` unset. `FRONTEND_ORIGIN` defaults to Render's `RENDER_EXTERNAL_URL` in the Node entry point. For a custom domain, set `FRONTEND_ORIGIN` to that exact origin without a trailing slash.
5. Check `/health`, `/api/prediction/health`, login/logout, a prediction, and reload `/detect`, `/grade-goal`, and `/study-sprint` through the frontend URL.

Set `MONGODB_URI` and `MONGODB_DB` in the Node service environment before deploying. Use a database reachable from the hosted server, such as MongoDB Atlas; localhost refers to the hosted server itself. Accounts persist in MongoDB and users register on `/login`. The server connects and creates a unique email index before listening. Authentication sessions remain in memory: restarts clear them, so keep one Node instance.

Free services can sleep and cold starts can outlast client timeouts. Wait for both services to wake and retry. Free instance hours are shared within a workspace; review current Render limits before relying on continuous availability.

Local production check: `npm run build`, then set `PREDICTION_URL=http://127.0.0.1:5000` and `FRONTEND_ORIGIN=http://localhost:3000`, and run `node backend/web/server.mjs`. Start the Python API separately. Set `NODE_ENV=production` only behind HTTPS for secure login cookies.

References: https://render.com/docs/blueprint-spec and https://render.com/docs/free
