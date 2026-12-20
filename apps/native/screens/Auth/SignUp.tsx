import { useAuthContext } from '@/hooks/useAuthContext';
import { signUpSchema, signUpDefaults, type SignUpData } from '@/schemas/auth';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Alert, Keyboard } from 'react-native';
import { AuthField, AuthForm } from './AuthForm';

export function SignUpScreen() {
  const { signUp } = useAuthContext();
  const {
    control,
    handleSubmit,
    setFocus,
    formState: { isSubmitting },
  } = useForm<SignUpData>({
    resolver: zodResolver(signUpSchema),
    defaultValues: signUpDefaults,
  });
  const submit = handleSubmit(async ({ email, password }) => {
    Keyboard.dismiss();
    try {
      await signUp(email, password);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to sign up.');
    }
  });
  return (
    <AuthForm signup loading={isSubmitting} submit={submit}>
      <Controller
        control={control}
        name="email"
        render={({ field, fieldState }) => (
          <AuthField
            label="Email"
            ref={field.ref}
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            value={field.value}
            editable={!isSubmitting}
            error={fieldState.error?.message}
            keyboardType="email-address"
            autoComplete="email"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => setFocus('password')}
          />
        )}
      />
      <Controller
        control={control}
        name="password"
        render={({ field, fieldState }) => (
          <AuthField
            label="Password"
            ref={field.ref}
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            value={field.value}
            editable={!isSubmitting}
            error={fieldState.error?.message}
            secureTextEntry
            autoComplete="new-password"
            placeholder="6+ characters"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => setFocus('confirmPassword')}
          />
        )}
      />
      <Controller
        control={control}
        name="confirmPassword"
        render={({ field, fieldState }) => (
          <AuthField
            label="Confirm password"
            ref={field.ref}
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            value={field.value}
            editable={!isSubmitting}
            error={fieldState.error?.message}
            secureTextEntry
            autoComplete="new-password"
            returnKeyType="done"
            onSubmitEditing={submit}
          />
        )}
      />
    </AuthForm>
  );
}
