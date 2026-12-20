import { checkTestEmail } from '@/runtime';
import { useAuthContext } from '@/hooks/useAuthContext';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { ActionButton } from '@/components/ui/Actions';
import { FormField } from '@/components/ui/Fields';
import {
    EmailAuthProvider,
    reauthenticateWithCredential,
    verifyBeforeUpdateEmail,
} from 'firebase/auth';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

function errorMessage(code: string | undefined): string {
    switch (code) {
        case 'auth/wrong-password':
        case 'auth/invalid-credential':
            return 'Incorrect password. Please try again.';
        case 'auth/invalid-email':
            return 'That email address is not valid.';
        case 'auth/email-already-in-use':
            return 'That email address is already in use by another account.';
        case 'auth/too-many-requests':
            return 'Too many attempts. Please wait a moment and try again.';
        default:
            return 'Something went wrong. Please try again.';
    }
}

export function ChangeEmail() {
    const theme = useAppTheme();
    const { user, signOut } = useAuthContext();

    const [expanded, setExpanded] = useState(false);
    const [newEmail, setNewEmail] = useState('');
    const [password, setPassword] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [sentTo, setSentTo] = useState<string | null>(null);

    if (!user?.email) {
        return null;
    }

    const reset = () => {
        setExpanded(false);
        setNewEmail('');
        setPassword('');
        setError(null);
        setSentTo(null);
    };

    const handleSubmit = async () => {
        const trimmed = newEmail.trim();
        if (!trimmed || !user.email) return;
        if (trimmed.toLowerCase() === user.email.toLowerCase()) {
            setError('That is already your current email address.');
            return;
        }

        setSubmitting(true);
        setError(null);
        try {
            checkTestEmail(trimmed);
            const credential = EmailAuthProvider.credential(user.email, password);
            await reauthenticateWithCredential(user, credential);
            await verifyBeforeUpdateEmail(user, trimmed);
            setSentTo(trimmed);
        } catch (err) {
            const code = (err as { code?: string })?.code;
            setError(errorMessage(code));
        } finally {
            setSubmitting(false);
        }
    };

    if (sentTo) {
        return (
            <View style={styles.container}>
                <AppText style={[styles.successTitle, { color: theme.colors.success }]}>
                    Verification link sent to {sentTo}
                </AppText>
                <AppText style={[styles.helper, { color: theme.colors.muted }]}>
                    Open the link in that email to confirm the change, then sign in with your new
                    email address and your existing password. If you don&apos;t confirm, your
                    current email keeps working.
                </AppText>
                <ActionButton
                    variant="clear"
                    title="Sign out"
                    onPress={() => signOut()}
                    titleStyle={{ fontSize: 14 }}
                />
            </View>
        );
    }

    if (!expanded) {
        return (
            <ActionButton
                variant="outline"
                title="Change email"
                onPress={() => setExpanded(true)}
                buttonStyle={styles.toggleButton}
                titleStyle={{ fontSize: 14 }}
            />
        );
    }

    return (
        <View style={styles.container}>
            <AppText style={[styles.helper, { color: theme.colors.muted }]}>
                We&apos;ll send a verification link to your new address. Your email only changes
                after you open that link.
            </AppText>
            <FormField
                label="New email address"
                value={newEmail}
                onChangeText={setNewEmail}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                placeholder="you@example.com"
                disabled={submitting}
            />
            <FormField
                label="Current password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                disabled={submitting}
                error={error ?? undefined}
                hint="Required to confirm it’s you"
            />
            <View style={styles.actions}>
                <ActionButton
                    variant="clear"
                    title="Cancel"
                    onPress={reset}
                    disabled={submitting}
                    titleStyle={{ fontSize: 14, color: theme.colors.muted }}
                />
                <ActionButton
                    title={submitting ? 'Sending…' : 'Send verification link'}
                    onPress={handleSubmit}
                    disabled={submitting || !newEmail.trim() || !password}
                    buttonStyle={styles.submitButton}
                    titleStyle={{ fontSize: 14, color: theme.colors.onPrimary, fontWeight: '600' }}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 8,
    },
    toggleButton: {
        paddingVertical: 8,
        marginTop: 8,
    },
    helper: {
        fontSize: 13,
        lineHeight: 18,
        marginBottom: 12,
    },
    successTitle: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 8,
    },
    actions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'center',
        gap: 8,
    },
    submitButton: {
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
});
