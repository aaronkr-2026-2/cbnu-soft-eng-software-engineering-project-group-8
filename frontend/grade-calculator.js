const isNumber = value => (typeof value === 'number' || typeof value === 'string') && String(value).trim() !== '' && Number.isFinite(Number(value));

export function calculateGradeGoal(rows, scale, target) {
  const errors = [];
  if (![10, 20, 100].includes(scale)) errors.push('Choose a grading scale of 10, 20 or 100.');
  if (!isNumber(target) || Number(target) < 0 || Number(target) > scale) errors.push(`Enter a target between 0 and ${scale}.`);
  if (!Array.isArray(rows) || rows.length === 0) return { valid: false, errors: ['Add at least one assessment.'], totalWeight: 0 };
  let totalWeight = 0;
  let earned = 0;
  let remainingWeight = 0;
  rows.forEach((row, index) => {
    const label = row.name?.trim() || `Assessment ${index + 1}`;
    if (!row.name?.trim()) errors.push(`Give assessment ${index + 1} a name.`);
    if (!isNumber(row.weight) || Number(row.weight) <= 0 || Number(row.weight) > 100) {
      errors.push(`${label}: weight must be greater than 0 and at most 100%.`);
      return;
    }
    const weight = Number(row.weight);
    totalWeight += weight;
    if (row.score === '') remainingWeight += weight;
    else if (!isNumber(row.score) || Number(row.score) < 0 || Number(row.score) > scale) errors.push(`${label}: score must be between 0 and ${scale}, or blank if not graded.`);
    else earned += Number(row.score) * weight / 100;
  });
  if (Math.abs(totalWeight - 100) > 1e-8) errors.push(`Weights must total 100% (currently ${Number(totalWeight.toFixed(4))}%).`);
  if (errors.length) return { valid: false, errors, totalWeight };
  const goal = Number(target);
  const maximum = earned + scale * remainingWeight / 100;
  const required = remainingWeight > 0 ? Math.max(0, (goal - earned) / (remainingWeight / 100)) : null;
  const achieved = earned + 1e-9 >= goal;
  const status = remainingWeight === 0 ? 'complete' : achieved ? 'secured' : maximum + 1e-9 < goal ? 'unreachable' : 'reachable';
  return { valid: true, errors: [], totalWeight, earned, remainingWeight, maximum, required, achieved, status, goal };
}

// Round a required score upward, so the displayed goal does not understate it.
export const requiredScoreLabel = value => (Math.ceil((value - 1e-10) * 100) / 100).toFixed(2);

export function calculateFinalGoal(assessments, finalWeight, scale, target) {
  const result = calculateGradeGoal([...assessments, { name: 'Final exam', weight: finalWeight, score: '' }], scale, target);
  const errors = assessments.filter(row => row.score === '').map(row => `${row.name || 'Assessment'}: enter a score before calculating the required final exam score.`);
  if (errors.length) return { ...result, valid: false, errors: [...result.errors, ...errors] };
  return result;
}
