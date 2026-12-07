# Run locally with Docker Compose

Start Docker Desktop using Linux containers. From the repository root:

```powershell
docker compose up --build -d --wait
```

Open http://localhost:3000. The first build downloads Node, Python and MongoDB
images, installs dependencies, and trains the prediction model from
`data/student-por.csv`. No local Node/Python setup or `.env` file is required.
The dataset must be present before building. Training happens during image build,
not on every container restart. Rebuild after changing code or training data.

The web container serves the built React application and authentication API,
and proxies prediction requests to the Python/Gunicorn container. MongoDB and
Prediction are accessible only inside the Compose network; only Web is published
on the host loopback interface. Use the exact browser address above so the origin
matches authentication settings. Study Planner and its AI providers were removed.

```powershell
docker compose ps
docker compose logs --tail=100 web prediction mongo
Invoke-RestMethod http://localhost:3000/health
Invoke-RestMethod http://localhost:3000/api/prediction/health
docker compose down
```

`down` stops and removes containers but keeps the `mongo-data` named volume.
Accounts persist when containers are recreated. This is a separate database from
any existing MongoDB configured in your local `.env`; register a new account.
Do not use `docker compose down -v` unless you intend to delete this database.
Sessions remain in Web memory: restarting Web signs users out. Keep one Web instance.

This Compose configuration is for a local HTTP demo. It explicitly overrides
`NODE_ENV=development` to use the existing non-Secure local login cookie; it still
serves the production Vite build and does not run a development/watch server.
The Web image defaults to production when used separately. Public deployment needs
HTTPS, `NODE_ENV=production`, the correct `FRONTEND_ORIGIN`, and secured database access.
Local `.env` values are not passed into these containers, and `.env` files are
excluded from image build contexts.

If port 3000 is occupied, stop the conflicting process or change both the host port
in `ports` and `FRONTEND_ORIGIN` together (leave container `PORT` at 3000).
If a service is unhealthy, inspect its logs; a failed prediction healthcheck means
the model could not load. Rebuild Prediction after fixing training/dependencies.

Useful checks inside the images:

```powershell
docker compose exec web node --test backend/auth/server.test.mjs backend/web/server.test.mjs
docker compose exec prediction python -m unittest discover -s backend/app -p test_api.py
```
