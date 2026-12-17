const ACCOUNT_FIRST = [1, 2, 3];
const COURSE_FIRST = [2, 1, 3];

export function signupStepOrder({ phone, specialEntry, returningDraft } = {}) {
  return phone && !specialEntry && !returningDraft ? COURSE_FIRST : ACCOUNT_FIRST;
}

export function navigateSignupStep(order, step, direction) {
  const current = Math.max(0, order.indexOf(step));
  return order[Math.min(order.length - 1, Math.max(0, current + direction))];
}
