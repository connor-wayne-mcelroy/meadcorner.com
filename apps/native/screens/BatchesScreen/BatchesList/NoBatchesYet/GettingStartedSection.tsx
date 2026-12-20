import { useAppTheme } from '@/theme';
import { Section } from '@/components/ui/Surfaces';
import { AppText } from '@/components/ui/Typography';
import { Icon } from '@/components/ui/Icon';
import React from 'react';
import { StyleSheet, View } from 'react-native';

export function GettingStartedSection() {
    const theme = useAppTheme();

    const benefits = [
        {
            icon: 'share',
            title: 'Share & Connect',
            description: 'Share your complete brewing journey. Let others import your recipe with one tap.'
        },
        {
            icon: 'photo-camera',
            title: 'Document Everything',
            description: 'Add photos, notes, and observations to create a complete brewing diary you can reference later.'
        },
        {
            icon: 'lightbulb',
            title: 'Learn & Improve',
            description: 'Discover patterns in your brewing process and get insights that help you make better mead.'
        }
    ];

    return (
        <Section>
            <AppText variant="heading" style={[styles.title, { color: theme.colors.text }]}>
                Why Batch Journal?
            </AppText>
            <View style={styles.benefitsContainer}>
                {benefits.map((benefit, index) => (
                    <View key={index} style={styles.benefitContainer}>
                        <View style={[styles.iconContainer, { backgroundColor: theme.colors.primary }]}>
                            <Icon
                                name={benefit.icon}
                                size={24}
                                color={theme.colors.surface}
                                type="material"
                            />
                        </View>
                        <View style={styles.benefitText}>
                            <AppText style={[styles.benefitTitle, { color: theme.colors.text }]}>
                                {benefit.title}
                            </AppText>
                            <AppText style={[styles.benefitDescription, { color: theme.colors.muted }]}>
                                {benefit.description}
                            </AppText>
                        </View>
                    </View>
                ))}
            </View>
        </Section>
    );
}

const styles = StyleSheet.create({
    title: {
        fontSize: 24,
        fontWeight: '600',
        textAlign: 'center',
        marginBottom: 24,
    },
    benefitsContainer: {
        gap: 20,
    },
    benefitContainer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
        flexShrink: 0,
    },
    benefitText: {
        flex: 1,
    },
    benefitTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
        lineHeight: 20,
    },
    benefitDescription: {
        fontSize: 14,
        lineHeight: 20,
    },
});
