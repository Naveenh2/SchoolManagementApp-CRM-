export const validateLogin = (username: string, password: string) => {
  const errors: string[] = [];

  if (!username.trim()) {
    errors.push('Username is required');
  }

  if (!password) {
    errors.push('Password is required');
  } else if (password.length < 6) {
    errors.push('Password must be at least 6 characters');
  }

  return errors;
};
