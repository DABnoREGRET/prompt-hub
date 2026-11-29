import { describe, expect, it } from 'vitest';
import { loginFormSchema, registerFormSchema } from '../src/validation/auth.schema';

describe('Auth Form Validation Schemas', () => {
  it('accepts valid login credentials using email or username and normalizes casing', () => {
    const emailParsed = loginFormSchema.safeParse({
      email: '  Dab@PromptHub.dev ',
      password: 'PromptHub123!',
    });

    expect(emailParsed.success).toBe(true);
    if (emailParsed.success) {
      expect(emailParsed.data.email).toBe('dab@prompthub.dev');
    }

    const usernameParsed = loginFormSchema.safeParse({
      email: '  Dabber ',
      password: 'PromptHub123!',
    });

    expect(usernameParsed.success).toBe(true);
    if (usernameParsed.success) {
      expect(usernameParsed.data.email).toBe('dabber');
    }

    expect(
      loginFormSchema.safeParse({ email: 'a', password: 'PromptHub123!' }).success,
    ).toBe(false);
    expect(
      loginFormSchema.safeParse({ email: 'invalid@', password: 'PromptHub123!' }).success,
    ).toBe(false);
  });

  it('rejects weak passwords and mismatched confirmation on registration', () => {
    const weak = registerFormSchema.safeParse({
      username: 'phan_dev',
      email: 'phan@prompthub.dev',
      password: 'onlyletters',
      confirmPassword: 'onlyletters',
    });
    expect(weak.success).toBe(false);

    const mismatch = registerFormSchema.safeParse({
      username: 'phan_dev',
      email: 'phan@prompthub.dev',
      password: 'Password123!',
      confirmPassword: 'Different123!',
    });
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) {
      expect(mismatch.error.flatten().fieldErrors.confirmPassword).toBeDefined();
    }
  });
});
