# AI-Based System for Student Performance Prediction

Run all setup, development and test commands from the repository root.

## Run with Docker Compose

Start Docker Desktop, then run `docker compose up --build -d --wait` and open
http://localhost:3000. Compose runs Web, Prediction and MongoDB; no local `.env`,
Node.js or Python installation is required. See [Docker instructions](deployment/DOCKER.md)
for persistence, troubleshooting and the distinction between this local HTTP demo
and a public deployment. Study Planner and its AI provider integration have been removed.

## Overview

A web-based AI system that predicts student final grades using machine learning. The project will later extend the centralized model into a Federated Learning system to explore privacy-preserving distributed training.

## Vision

To build a practical student performance prediction system that can use distributed student data without requiring all raw data to be stored in one central location.

## Research Question

**Can Federated Learning achieve comparable prediction performance to centralized learning while keeping student data distributed?**

## Existing Features

- **Responsive Vietnamese interface:** Homepage, student analysis page (`/detect`), and login page (`/login`) with navigation and layouts for desktop and mobile screens.
- **Project overview:** Dataset statistics, prediction workflow, planned Federated Learning architecture, development roadmap, expandable FAQ, and team information.
- **Student information form:** 30 input features covering personal background, family, study habits, and lifestyle. G1 and G2 are excluded; G3 is the prediction target.
- **Input validation and sample data:** Required fields, numeric range constraints, descriptive dropdowns, prefilled sample values, and a button to restore the sample profile.
- **What-if scenario comparison:** Adjust study time and absences while keeping other profile fields unchanged, then request predictions for both the current and alternative scenarios.
- **Grid chart and result summary:** Compare two predicted grades on a fixed 0–20 bar chart, with numeric scores and their difference. Results are labeled as model simulations, not guaranteed improvements.
- **Prediction API integration:** Frontend calls the Flask `POST /predict` endpoint and reads `predicted_grade`. Existing Python scripts train and save a Random Forest pipeline with preprocessing.
- **Prediction request feedback:** Loading, empty, and error states; response validation; a 20-second comparison timeout; cancellation and clearing of stale results when inputs change.
- **Registration, login and logout:** Account creation, email/password form, password visibility toggle, user greeting, and logout.
- **Node.js authentication API:** Registration, login, session lookup, and logout endpoints backed by MongoDB accounts, salted scrypt password hashes, expiring HttpOnly cookies, and rate limiting. Sessions survive page reloads and clear on backend restart.
- **Automated API checks:** Tests for prediction response handling and authentication flows, plus ESLint and a Vite production build command.

**Runtime requirements:** Real grade predictions require the Flask service, its Python dependencies, and `backend/model/student_model.pkl`. The trained model and dataset are not included in this checkout. Authentication requires MongoDB, the Node.js auth server and the frontend development proxy. Setup instructions appear below.

**Planned features:** Database persistence, registration and role-based access, Federated Learning experiments, centralized-versus-federated evaluation, and cloud deployment are not implemented. See the roadmap for research milestones.

**User needs:** [Personas and user stories](personas.md) describe the student, academic adviser, and ML researcher personas that inform the interface.

## Technology Stack

* **Frontend:** React, Vite, React Router, JavaScript, HTML, CSS
* **Prediction backend:** Python, Flask
* **Authentication backend:** Node.js built-in HTTP server with MongoDB accounts and in-memory sessions
* **ML:** Scikit-learn, Pandas, NumPy
* **Model:** Random Forest Regressor
* **Tools:** VS Code, Git, GitHub

## Dataset

**UCI Student Performance Dataset**

* 649 student records
* Target: `G3` (final grade)
* `G1` and `G2` are excluded to avoid using previous grades for prediction.

## Architecture

```text
Student Information
        ↓
Frontend
        ↓
Flask API
        ↓
ML Model
        ↓
Predicted Grade
```

Planned Federated Learning architecture:

```text
Client 1 ─┐
Client 2 ─┼→ Aggregation Server → Global Model
Client 3 ─┘
```

## Roadmap

* [x] Prediction pipeline and frontend integration (trained model required at runtime)
* [x] Flask API
* [x] Responsive React frontend and project overview
* [x] What-if scenario comparison and grid chart
* [x] MongoDB registration, authentication and session handling
* [x] Authentication API and prediction-client tests
* [ ] Database
* [ ] Federated Learning
* [ ] Centralized vs. Federated comparison
* [ ] Non-IID data experiments
* [ ] Broader end-to-end testing and production security hardening
* [ ] Cloud deployment
* [ ] Research paper

## AI-Assisted Development

AI tools are used for planning, coding assistance, debugging, and documentation. All generated code is reviewed, tested, and understood by the project team. An `AI_LOG.md` file will document AI collaboration throughout the project.

## Team

**Course:** Advanced Software Engineering
**University:** Chungbuk National University
**Group:** E

* Hilal Mohammad
* Mai van Than 

## Scenario comparison UI

Open `/detect`, complete the student profile, then compare a scenario with different study time and absences. Two predictions are displayed on a grid chart with a fixed 0–20 scale. Editing input clears previous results. These are model simulations, not guarantees of improved grades.

The Random Forest API uses `data/student-por.csv` and a locally generated model artifact. See the setup below; training paths are resolved relative to the script rather than the current working directory.

The frontend defaults to `/api/prediction`, which Vite proxies to `http://127.0.0.1:5000`. An optional `VITE_API_BASE_URL` overrides this base URL; restart Vite after changing it. Static production deployments need a same-origin `/api/prediction` reverse proxy or an explicit API base URL and allowed CORS origin.

## Random Forest prediction backend

The Analysis page (`/detect`) now predicts a single profile with **Predict my grades**, and continues to support two-scenario comparison. Both use the same trained Random Forest API. Editing the profile cancels an outstanding single prediction and clears its previous result. This feature runs locally.

Initial setup from the repository root (Python 3.10+):

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
npm run train:model
```

On macOS/Linux, use `python3 -m venv .venv` and `.venv/bin/python -m pip install -r backend/requirements.txt`. The npm launcher selects the project virtual environment when present.

Start in separate terminals:

```sh
npm run dev:prediction
npm run dev
```

Restart Vite if it was already running before the proxy was added. The API binds to `127.0.0.1:5000` without debug mode. Training is explicit; the server does not silently retrain or substitute fake predictions. If the model is absent or incompatible, health and prediction return HTTP 503. Retrain and restart the service to recover. For production, use a WSGI server and reverse proxy rather than Flask's development server.

Endpoints:

- `GET /api/prediction/health`: model readiness and expected feature count.
- `POST /api/prediction/predict`: the 30 fields from the Analysis form as a JSON object. Numeric fields must be whole numbers within the displayed ranges; categorical values must match their options. G1, G2, G3 and unknown fields are rejected.
- Legacy `/health` and `/predict` routes are also supported.

A successful response has this shape (illustrative value):

```json
{"predicted_grades": {"G1": 10.5, "G2": 11.2, "G3": 11.43}, "predicted_grade": 11.43, "model": "RandomForestRegressor", "scale": [0, 20]}
```

Validation errors return HTTP 400 with `message` and field-specific `errors`; wrong content type returns 415 and requests over 16 KB return 413. CORS allows localhost frontend origins by default; set the process environment variable `FRONTEND_ORIGIN` for another origin.

The pipeline one-hot encodes categorical features, retains numeric features, and fits a 200-tree Random Forest (`min_samples_leaf=2`, seed 42). G1, G2 and G3 are predicted jointly using native multi-output regression and are all excluded from inputs. The output order is stored with the model and checked by the API. A fixed 80/20 split keeps the 130 test records out of training; the saved model is the same model evaluated on that holdout. Model files are ignored by Git and must be generated locally using the pinned requirements.

Latest run on 649 records: 519 training / 130 test. All grades use the 0–20 scale.

| Target | MAE | RMSE | R² |
| --- | --- | --- | --- |
| G1 (first period) | 2.084 | 2.686 | 0.159 |
| G2 (second period) | 2.018 | 2.742 | 0.165 |
| G3 (final grade) | 2.023 | 2.778 | 0.209 |

These holdout results show limited predictive power. They are not guarantees of future accuracy or causal effects of study habits. The profile describes students in this dataset, not necessarily information available before each grading period. Full results and feature names are in `backend/model/student_model.metrics.json`.

The Analysis page shows all three estimates. Scenario comparison lets you select G1, G2 or G3. The legacy `predicted_grade` response remains an alias for G3. After retraining, restart `npm run dev:prediction` to load the new artifact. The comparison and cross-validation scripts now evaluate all three outputs; their printed metrics are uniform averages across targets.


Validation commands (train first):

```sh
npm run test:prediction
npm run test:prediction-client
npm run build
npm run lint
```

## MongoDB accounts

To start the frontend, authentication API, and Python prediction API together, run `npm run dev:all` from the repository root (or `npm.cmd run dev:all` if PowerShell blocks `npm.ps1`). Logs are labeled `web`, `auth` and `prediction`. Press `Ctrl+C` to stop the group; if a process exits, the others are stopped too. Stop any separately running development servers first to avoid port conflicts. MongoDB must already be running. Python dependencies and the trained prediction model still require the setup described above. Individual `dev:*` commands remain available.

Set `MONGODB_URI` and `MONGODB_DB` in the root `.env` (see `.env.example`). Never prefix these settings with `VITE_` or commit credentials. Start MongoDB, then run `npm run dev:auth` and `npm run dev` in separate terminals. On `/login`, select **Create account**. Successful registration signs you in automatically; demo credentials are no longer built in.

The auth server connects before listening and creates a unique index on `users.email`. Registration requires a name (1?100 characters), a valid email (up to 254 characters), and a password (8?128 characters). Emails are trimmed and lowercased; passwords use asynchronous scrypt with a random per-user salt. Responses expose only user ID, name and email.

- `POST /api/auth/register`: JSON `{ "name": "Student", "email": "you@example.com", "password": "your-password" }`; returns 201, or 409 for duplicate email.
- `POST /api/auth/login`: email and password; returns 200, or 401 for incorrect credentials.
- `GET /api/auth/me`: current session, or 401.
- `POST /api/auth/logout`: invalidates the current session.

Accounts persist in MongoDB. Sessions remain in memory for eight hours and are cleared when the backend restarts; use one Node instance. Study Sprint history still uses browser localStorage.

Run `npm run test:auth` for isolated HTTP tests and `node --test backend/web/server.test.mjs` for the combined web server. To verify the configured MongoDB, run `node --env-file=.env --test backend/auth/mongo.test.mjs`; it creates and removes only a uniquely named test collection.
