/** The four levels the strength meter shows; registration asks for all of them. */
export const PASSWORD_RULES = {
  length: (password: string) => password.length >= 8,
  mixedCase: (password: string) => /\p{Ll}/u.test(password) && /\p{Lu}/u.test(password),
  digit: (password: string) => /\d/.test(password),
  // Anything that is not a letter, a number or a space, so "_" and "-" count.
  symbol: (password: string) => /[^\p{L}\p{N}\s]/u.test(password),
};

export type PasswordRule = keyof typeof PASSWORD_RULES;

export function missingPasswordRules(password: string): PasswordRule[] {
  return (Object.keys(PASSWORD_RULES) as PasswordRule[]).filter((rule) => !PASSWORD_RULES[rule](password));
}
