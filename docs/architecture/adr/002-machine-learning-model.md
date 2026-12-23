# ADR 002: Machine Learning for Student Performance Prediction

## Status
Accepted

## Context
StudentAI needs a method to estimate student academic performance based on available student information.

## Decision
The project uses a trained Random Forest regression model for student performance prediction.

## Consequences
- The model can generate predictions from input features.
- Model performance depends on training data quality.
- The model can be updated through future training and evaluation.