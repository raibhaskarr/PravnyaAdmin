import { z } from "zod";

export const sendVerificationCodeSchema = z.object({
  email: z.string().email().transform((v) => v.toLowerCase())
});

export const registerSchema = z.object({
  email: z.string().email().transform((v) => v.toLowerCase()),
  password: z.string().min(8).max(200),
  name: z.string().min(1),
  verificationCode: z.string().length(6),
  // Explicit affirmative consent, matching the consent screen -- not implied by submitting the
  // form. Same pattern as PravnyaAdmin's own staff registerSchema precedent.
  consent: z.literal(true, { errorMap: () => ({ message: "Consent is required to create an account." }) })
});

export const loginSchema = z.object({
  email: z.string().email().transform((v) => v.toLowerCase()),
  password: z.string().min(1)
});

export const resetPasswordSchema = z.object({
  email: z.string().email().transform((v) => v.toLowerCase()),
  verificationCode: z.string().length(6),
  newPassword: z.string().min(8).max(200)
});

// Signed-in profile edits from the Account screen. Email change stays a follow-up (needs a
// verification-code round-trip on the new address). languagePref: UI language + Pravnya's reply
// language -- "en" or "hi" today; "pref" on the field name because the AAC board / visual
// schedule already use a plain "language" column for per-document language.
export const updateParentMeSchema = z
  .object({
    name: z.string().trim().min(1).max(200).optional(),
    languagePref: z.enum(["en", "hi"]).optional()
  })
  .refine((v) => v.name !== undefined || v.languagePref !== undefined, {
    message: "At least one field must change"
  });

// Signed-in password change: the user types their current password as a second factor against
// a hijacked session, then the new one. Mirrors resetPassword()'s min length so the rules the
// parent sees in the UI stay the same.
export const changeParentPasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(200)
});

export type SendVerificationCodeInput = z.infer<typeof sendVerificationCodeSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type UpdateParentMeInput = z.infer<typeof updateParentMeSchema>;
export type ChangeParentPasswordInput = z.infer<typeof changeParentPasswordSchema>;
