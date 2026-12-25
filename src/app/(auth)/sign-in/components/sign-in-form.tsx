'use client'

import Link from 'next/link'
import { z } from 'zod'
import { useAppForm } from '@/components/common'
import { BlurFade } from '@/components/ui/blur-fade'
import { useSignIn } from '../api/hook'

const signInSchema = z.object({
  email: z.email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
})

export const SignInForm = () => {
  const signIn = useSignIn()
  const form = useAppForm({
    defaultValues: { email: '', password: '' },
    validators: { onChange: signInSchema },
    // Failures are toasted by the hook; the catch keeps the rejection handled.
    onSubmit: ({ value }) => signIn.mutateAsync(value).catch(() => undefined),
  })

  return (
    <BlurFade>
      <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
      <p className="mt-1.5 text-sm text-muted-foreground">
        Your saved Redis connections are waiting.
      </p>

      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          form.handleSubmit()
        }}
        className="mt-8 space-y-4"
      >
        <form.AppField name="email">
          {(field) => (
            <field.TextField label="Email" type="email" autoComplete="email" />
          )}
        </form.AppField>
        <form.AppField name="password">
          {(field) => (
            <field.PasswordField
              label="Password"
              autoComplete="current-password"
            />
          )}
        </form.AppField>
        <form.AppForm>
          <form.SubmitButton
            label="Sign in"
            pendingLabel="Signing in…"
            className="h-10 w-full"
          />
        </form.AppForm>
      </form>

      <p className="mt-6 text-sm text-muted-foreground">
        New here?{' '}
        <Link
          href="/sign-up"
          className="font-medium text-foreground underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>
    </BlurFade>
  )
}
