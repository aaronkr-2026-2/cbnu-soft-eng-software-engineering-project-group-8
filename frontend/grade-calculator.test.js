import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateGradeGoal, calculateFinalGoal, requiredScoreLabel } from './grade-calculator.js';

const assessment = (weight, score = '', name = 'Exam') => ({ name, weight, score });
const example = () => [assessment(20, 8), assessment(30, 7), assessment(50)];
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

test('separate final exam weight calculates the required final score', () => {
  const result = calculateFinalGoal([assessment(20, 8), assessment(30, 7)], 50, 10, 8);
  assert.equal(result.valid, true);
  close(result.required, 8.6);
  assert.equal(result.remainingWeight, 50);
});

test('final plus assessment weights must equal 100 percent', () => {
  for (const finalWeight of [40, 60, '', 0, -5, 101]) {
    assert.equal(calculateFinalGoal([assessment(20, 8), assessment(30, 7)], finalWeight, 10, 8).valid, false);
  }
  assert.equal(calculateFinalGoal([assessment(33.3, 8)], 66.7, 10, 8).valid, true);
});

test('other assessments need scores, while a final-only course is supported', () => {
  assert.equal(calculateFinalGoal([assessment(50)], 50, 10, 8).valid, false);
  close(calculateFinalGoal([], 100, 10, 8).required, 8);
  close(calculateFinalGoal([assessment(50, 0)], 50, 10, 4).required, 8);
});

test('example requires 8.6 on final exam', () => {
  const result = calculateGradeGoal(example(), 10, 8);
  assert.equal(result.status, 'reachable');
  close(result.required, 8.6);
  close(result.earned, 3.7);
  close(result.maximum, 8.7);
});

test('multiple pending assessments use their combined weight', () => {
  const result = calculateGradeGoal([assessment(20, 8), assessment(30), assessment(50)], 10, 8);
  close(result.required, 8);
  assert.equal(result.remainingWeight, 80);
});

test('zero is a known grade, blank is ungraded', () => {
  const result = calculateGradeGoal([assessment(50, '0'), assessment(50)], 10, 4);
  assert.equal(result.remainingWeight, 50);
  close(result.required, 8);
  close(calculateGradeGoal([assessment(100)], 10, 7).required, 7);
});

test('completed course reports achievement without remaining score', () => {
  const result = calculateGradeGoal([assessment(100, 8)], 10, 8);
  assert.equal(result.status, 'complete');
  assert.equal(result.required, null);
  assert.equal(result.achieved, true);
  assert.equal(calculateGradeGoal([assessment(100, 8)], 10, 9).achieved, false);
});

test('secured and unreachable targets', () => {
  const secured = calculateGradeGoal(example(), 10, 3);
  assert.equal(secured.status, 'secured');
  assert.equal(secured.required, 0);
  const impossible = calculateGradeGoal(example(), 10, 9);
  assert.equal(impossible.status, 'unreachable');
  close(impossible.maximum, 8.7);
});

test('equivalent results on all supported scales', () => {
  for (const scale of [10, 20, 100]) {
    const rows = example().map(row => ({ ...row, score: row.score === '' ? '' : row.score * scale / 10 }));
    close(calculateGradeGoal(rows, scale, scale * .8).required, scale * .86);
  }
});

test('rejects invalid inputs instead of showing a result', () => {
  for (const rows of [[], [assessment(0)], [assessment('')], [assessment(-1)], [assessment(101)], [assessment(99)], [assessment(100, -1)], [assessment(100, 11)], [assessment(100, 'bad')], [assessment(100, '', '')]]) {
    assert.equal(calculateGradeGoal(rows, 10, 8).valid, false);
  }
  for (const target of ['', -1, 11, 'bad', Infinity]) assert.equal(calculateGradeGoal(example(), 10, target).valid, false);
  assert.equal(calculateGradeGoal(example(), 5, 4).valid, false);
});

test('accepts decimal weights summing to 100 and rejects incorrect totals', () => {
  assert.equal(calculateGradeGoal([assessment(33.3), assessment(66.7)], 10, 8).valid, true);
  assert.equal(calculateGradeGoal([assessment(33.3), assessment(66.8)], 10, 8).valid, false);
});

test('required scores round up without inflating exact decimals', () => {
  assert.equal(requiredScoreLabel(8.333333333), '8.34');
  assert.equal(requiredScoreLabel(8.6), '8.60');
  assert.equal(requiredScoreLabel(0), '0.00');
});
