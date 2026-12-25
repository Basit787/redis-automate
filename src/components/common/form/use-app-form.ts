import { createFormHook } from '@tanstack/react-form'
import { RANumberField } from './fields/ra-number-field'
import { RAPasswordField } from './fields/ra-password-field'
import { RASelectField } from './fields/ra-select-field'
import { RATextField } from './fields/ra-text-field'
import { RATextareaField } from './fields/ra-textarea-field'
import { fieldContext, formContext } from './form-context'
import { RASubmitButton } from './ra-submit-button'

/**
 * The app's form hook. Use `form.AppField` with these field components and
 * wrap form-level components in `form.AppForm`:
 *
 *   const form = useAppForm({ defaultValues, validators: { onChange: schema }, onSubmit })
 *   <form.AppField name="email">{(field) => <field.TextField label="Email" />}</form.AppField>
 *   <form.AppForm><form.SubmitButton label="Save" /></form.AppForm>
 */
export const { useAppForm, withForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    TextField: RATextField,
    PasswordField: RAPasswordField,
    NumberField: RANumberField,
    SelectField: RASelectField,
    TextareaField: RATextareaField,
  },
  formComponents: {
    SubmitButton: RASubmitButton,
  },
})
