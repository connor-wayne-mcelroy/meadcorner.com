import { useAuthContext } from '@/hooks/useAuthContext';
import { signInSchema, signInDefaults, type SignInData } from '@/schemas/auth';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Alert, Keyboard } from 'react-native';
import { AuthField, AuthForm } from './AuthForm';

export function SignInScreen() {
  const { signIn } = useAuthContext();
  const {
    control,
    handleSubmit,
    setFocus,
    formState: { isSubmitting },
  } = useForm<SignInData>({
    resolver: zodResolver(signInSchema),
    defaultValues: signInDefaults,
  });
  const submit = handleSubmit(async ({ email, password }) => {
    Keyboard.dismiss();
    try {
      await signIn(email, password);
    } catch {
      Alert.alert('Error', 'Failed to sign in. Please check your credentials.');
    }
  });
  return (
    <AuthForm loading={isSubmitting} submit={submit}>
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
            autoComplete="current-password"
            recovery
            returnKeyType="done"
            onSubmitEditing={submit}
          />
        )}
      />
    </AuthForm>
  );
}
