import { createFormHookContexts } from '@tanstack/react-form'

/** Shared contexts: field components read their field, form components read the form. */
export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts()
