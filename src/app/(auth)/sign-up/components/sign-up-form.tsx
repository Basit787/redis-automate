'use client'

import Link from 'next/link'
import { z } from 'zod'
import { useAppForm } from '@/components/common'
import { BlurFade } from '@/components/ui/blur-fade'
import { useSignUp } from '../api/hook'

const passwordsSchema = z.object({
  password: z
    .string()
    .min(8, 'Use at least 8 characters.')
    .max(128, 'Use at most 128 characters.'),
  confirmPassword: z.string().min(1, 'Enter your password again.'),
})

const signUpSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Enter your name.')
      .max(80, 'Keep it under 80 characters.'),
    email: z.email('Enter a valid email address.'),
  })
  .extend(passwordsSchema.shape)
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords don't match.",
    path: ['confirmPassword'],
    // Compare as soon as both passwords are filled in, even while other
    // fields still have errors (zod skips refinements on invalid objects).
    when: (payload) => passwordsSchema.safeParse(payload.value).success,
  })

export const SignUpForm = () => {
  const signUp = useSignUp()
  const form = useAppForm({
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
    validators: { onChange: signUpSchema },
    onSubmit: ({ value }) =>
      signUp
        .mutateAsync({
          name: value.name.trim(),
          email: value.email,
          password: value.password,
        })
        .catch(() => undefined),
  })

  return (
    <BlurFade>
      <h2 className="text-2xl font-semibold tracking-tight">
        Create your account
      </h2>
      <p className="mt-1.5 text-sm text-muted-foreground">
        Your connections are saved to your account, encrypted.
      </p>

      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          form.handleSubmit()
        }}
        className="mt-8 space-y-4"
      >
        <form.AppField name="name">
          {(field) => (
            <field.TextField label="Name" autoComplete="name" maxLength={80} />
          )}
        </form.AppField>
        <form.AppField name="email">
          {(field) => (
            <field.TextField label="Email" type="email" autoComplete="email" />
          )}
        </form.AppField>
        <form.AppField name="password">
          {(field) => (
            <field.PasswordField
              label="Password"
              hint="At least 8 characters."
              autoComplete="new-password"
            />
          )}
        </form.AppField>
        <form.AppField name="confirmPassword">
          {(field) => (
            <field.PasswordField
              label="Confirm password"
              autoComplete="new-password"
              revealNoun="confirmed password"
            />
          )}
        </form.AppField>
        <form.AppForm>
          <form.SubmitButton
            label="Create account"
            pendingLabel="Creating account…"
            className="h-10 w-full"
          />
        </form.AppForm>
      </form>

      <p className="mt-6 text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link
          href="/sign-in"
          className="font-medium text-foreground underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </BlurFade>
  )
}
