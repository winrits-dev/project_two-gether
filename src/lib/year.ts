/** The year being reviewed and the year being planned. They roll over on Nov 1, so the app is reusable every year. */
export const yearsFor = (d: Date) => {
  const review = d.getMonth() >= 10 ? d.getFullYear() : d.getFullYear() - 1;
  return { review, plan: review + 1 };
};
const y = yearsFor(new Date());
export const REVIEW_YEAR = y.review;
export const PLAN_YEAR = y.plan;
/** Firestore collection holding the plan (goals, check-ins, fun budget) for PLAN_YEAR. */
export const GOALS = `goals${PLAN_YEAR}`;
