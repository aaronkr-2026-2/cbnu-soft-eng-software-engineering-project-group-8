"""Local Random Forest prediction API. Run after npm run train:model."""
import math
import os
from pathlib import Path
import sys

from threading import BoundedSemaphore
from time import sleep

import joblib
import pandas as pd
from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.exceptions import BadRequest, RequestEntityTooLarge

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))
from model.features import FEATURES, TARGETS, validate_student

MODEL_PATH = BACKEND_DIR / 'model' / 'student_model.pkl'


def create_app(model_path=MODEL_PATH):
    app = Flask(__name__)
    app.config['MAX_CONTENT_LENGTH'] = 16 * 1024
    demo_enabled = os.environ.get('PREDICTION_DEMO', 'false').lower() == 'true'
    demo_delay = float(os.environ.get('DEMO_DELAY_SECONDS', '10'))
    demo_capacity = int(os.environ.get('DEMO_MAX_CONCURRENT', '2'))

    if demo_delay < 0 or demo_capacity < 1:
        raise ValueError('Demo delay must be non-negative and capacity must be positive.')

    demo_slots = BoundedSemaphore(demo_capacity)
    CORS(app, origins=[os.environ.get('FRONTEND_ORIGIN', 'http://localhost:5173'), 'http://127.0.0.1:5173'])
    pipeline = None
    try:
        # Load only the locally trained artifact, never a user-uploaded pickle.
        pipeline = joblib.load(model_path)
        if set(pipeline.feature_names_in_) != set(FEATURES):
            raise ValueError('Model feature schema does not match the API.')
        if getattr(pipeline, 'grade_targets_', None) != TARGETS:
            raise ValueError('Retrain the model to predict G1, G2 and G3.')
    except Exception:
        pipeline = None
        app.logger.warning('Prediction model unavailable. Run npm run train:model and restart the API.')

    @app.after_request
    def headers(response):
        response.headers['Cache-Control'] = 'no-store'
        response.headers['X-Content-Type-Options'] = 'nosniff'
        return response

    @app.errorhandler(RequestEntityTooLarge)
    def too_large(_error):
        return jsonify(message='Request exceeds the 16 KB limit.'), 413

    @app.get('/')
    @app.get('/health')
    @app.get('/api/prediction/health')
    def health():
        return jsonify(status='ready' if pipeline is not None else 'unavailable', model='RandomForestRegressor', feature_count=len(FEATURES)), 200 if pipeline is not None else 503

    @app.post('/predict')
    @app.post('/api/prediction/predict')
    def predict():
        if not request.is_json:
            return jsonify(message='Content-Type must be application/json.'), 415
        try:
            data = request.get_json()
        except BadRequest:
            return jsonify(message='Invalid JSON request.'), 400
        errors = validate_student(data)
        if errors:
            return jsonify(message='Please check the student profile.', errors=errors), 400
        if pipeline is None:
            return jsonify(message='The prediction model is not ready. Train the model and restart the prediction service.'), 503
        
        acquired = False

        if demo_enabled:
            acquired = demo_slots.acquire(blocking=False)

            if not acquired:
                response = jsonify(
                    message='Demo capacity reached. Retry later.',
                    code='DEMO_BUSY',
                )
                response.status_code = 429
                response.headers['Retry-After'] = '1'
                return response

        try:
            if demo_enabled:
                sleep(demo_delay)

            values = pipeline.predict(pd.DataFrame([data], columns=FEATURES))[0]
            if len(values) != len(TARGETS) or any(not math.isfinite(float(value)) or not 0 <= value <= 20 for value in values):
                raise ValueError('Invalid prediction')
            grades = {name: round(float(value), 2) for name, value in zip(TARGETS, values)}
            return jsonify(predicted_grades=grades, predicted_grade=grades['G3'], model='RandomForestRegressor', scale=[0, 20])
        except Exception:
            app.logger.exception('Prediction failed')
            return jsonify(message='Could not predict this profile. Please try again.'), 500
        
        finally:
            if acquired:
                demo_slots.release()

    return app


app = create_app()
if __name__ == '__main__':
    app.run(host='127.0.0.1', port=int(os.environ.get('PREDICTION_PORT', '5000')), debug=False)

