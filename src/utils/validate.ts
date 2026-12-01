export const isEmail = (v: string): boolean => /^\S+@\S+\.\S+$/.test(v.trim());
export const isPhone = (v: string): boolean => /^0\d{9}$/.test(v.replace(/\s/g, ""));
/** Same rule as the backend PasswordPolicy: 8-72 characters with a letter, a number and a symbol. */
export const isStrong = (v: string): boolean =>
  v.length >= 8 && v.length <= 72 && /[A-Za-z]/.test(v) && /\d/.test(v) && /[^A-Za-z0-9\s]/.test(v);
export const PASSWORD_RULE = "Use 8-72 characters with letters, numbers and a symbol (e.g. @ # $ !).";
