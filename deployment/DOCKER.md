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
on host port 3000 across network interfaces. Use the configured browser address so the origin
matches authentication settings. Study Planner and its AI providers were removed.

To share with another computer on the same network, run `ipconfig` and find the
IPv4 address of the active Ethernet or Wi-Fi adapter with a default gateway.
Set `DOCKER_FRONTEND_ORIGIN=http://<host-ipv4>:3000` in the root `.env`, then run
`docker compose up -d --wait`. Both users should open that exact address, including
on the Docker host, so login and registration pass the origin check.
If Windows Firewall blocks the connection, allow inbound TCP port 3000 for the
trusted local network. Network isolation can also prevent access between devices.
Docker does not automatically provide an Internet-accessible URL.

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
Only `DOCKER_FRONTEND_ORIGIN` from the local `.env` is used by this Compose file
to configure the browser origin; other local `.env` values are not passed into
these containers. `.env` files are excluded from image build contexts.

If port 3000 is occupied, stop the conflicting process or change both the host port
in `ports` and `FRONTEND_ORIGIN` together (leave container `PORT` at 3000).
If a service is unhealthy, inspect its logs; a failed prediction healthcheck means
the model could not load. Rebuild Prediction after fixing training/dependencies.

Useful checks inside the images:

```powershell
docker compose exec web node --test backend/auth/server.test.mjs backend/web/server.test.mjs
docker compose exec prediction python -m unittest discover -s backend/app -p test_api.py
```
