# StudentAI – Running the Project

## 1. Requirements

Make sure the following tools are installed:

- Git
- Node.js
- npm
- Python (for the machine learning component)

## 2. Open the Project

Open the project repository in Visual Studio Code.

The main application is located inside the `my-app` directory.

## 3. Install Frontend Dependencies

Open a terminal in the `my-app` directory and run:

```bash
npm install
```

## 4. Start the Frontend

Run the development command configured in `my-app/package.json`.

For a standard Vite project, this is usually:

```bash
npm run dev
```

Open the local URL displayed in the terminal.

## 5. Backend Services

The backend and machine learning components must be configured and started according to their respective requirements.

Check the backend configuration and dependency files before starting them.

## 6. Troubleshooting

- If dependencies are missing, run `npm install`.
- If a port is already in use, check which application is using it.
- If predictions fail, check whether the required backend and machine learning services are running.