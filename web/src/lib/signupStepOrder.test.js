import { navigateSignupStep, signupStepOrder } from "./signupStepOrder";

test("only new standard phone signups swap the course and account steps", () => {
  expect(signupStepOrder({ phone: true })).toEqual([2, 1, 3]);
  expect(signupStepOrder({ phone: false })).toEqual([1, 2, 3]);
  expect(signupStepOrder({ phone: true, specialEntry: true })).toEqual([1, 2, 3]);
  expect(signupStepOrder({ phone: true, returningDraft: true })).toEqual([1, 2, 3]);
});

test("Back follows the visible steps rather than the underlying fieldset IDs", () => {
  const order = signupStepOrder({ phone: true });
  expect(navigateSignupStep(order, 2, 1)).toBe(1);
  expect(navigateSignupStep(order, 1, 1)).toBe(3);
  expect(navigateSignupStep(order, 3, -1)).toBe(1);
  expect(navigateSignupStep(order, 1, -1)).toBe(2);
});
