import { BeginnerBatchWizardModal } from '@/screens/BatchesScreen/BeginnerBatchWizard';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { Section } from '@/components/ui/Surfaces';
import { Icon } from '@/components/ui/Icon';
import { ActionButton } from '@/components/ui/Actions';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

export function HeroSection() {
    const theme = useAppTheme();
    const [wizardVisible, setWizardVisible] = useState(false);

    return (
        <>
            <BeginnerBatchWizardModal visible={wizardVisible} onClose={() => setWizardVisible(false)} />
            <View style={styles.container}>
                <AppText style={[styles.title, { color: theme.colors.text }]}>
                    Welcome to Batch Journal
                </AppText>

                <AppText style={[styles.subtitle, { color: theme.colors.muted }]}>
                    Your complete mead-making companion for tracking, learning, and sharing
                </AppText>

                <Section>
                    <View style={styles.infoHeader}>
                        <Icon
                            name="local-florist"
                            size={20}
                            color={theme.colors.primary}
                            type="material"
                        />
                        <AppText style={[styles.infoHeaderText, { color: theme.colors.text }]}>Start Your Journey</AppText>
                    </View>
                    <AppText style={[styles.infoText, { color: theme.colors.muted }]}>
                        Create your first batch to get started. Track your process, learn from your data, and share your recipes with the community.
                    </AppText>
                    <ActionButton
                        title="Start a beginner batch"
                        onPress={() => setWizardVisible(true)}
                        containerStyle={{ marginTop: 16 }}
                        buttonStyle={styles.button}
                        icon={<Icon name="auto-awesome" type="material" color={theme.colors.onPrimary} style={{ marginRight: 8 }} />}
                    />
                </Section>
            </View>
        </>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        marginBottom: 8,
        paddingTop: 4,
    },
    iconContainer: {
        width: 60,
        height: 60,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
        borderWidth: 2,
    },
    title: {
        fontSize: 23,
        fontWeight: '700',
        textAlign: 'center',
        marginBottom: 12,
        lineHeight: 32,
    },
    subtitle: {
        fontSize: 16,
        textAlign: 'center',
        marginBottom: 8,
        lineHeight: 22,
        maxWidth: 320,
    },
    infoHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    infoHeaderText: {
        fontSize: 16,
        fontWeight: '600',
        marginLeft: 8,
    },
    infoText: {
        fontSize: 14,
        lineHeight: 20,
        textAlign: 'center',
    },
    button: {
        borderRadius: 12,
        paddingVertical: 12,
    },
});
