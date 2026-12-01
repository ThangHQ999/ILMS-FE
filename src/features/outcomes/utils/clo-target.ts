/** The same range the server accepts for a learning outcome's target score. */
export function isValidTarget(value: string): boolean {
  const score = Number(value);
  return value.trim() !== '' && Number.isFinite(score) && score >= 1 && score <= 100;
}
