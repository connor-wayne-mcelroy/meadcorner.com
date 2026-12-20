import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { ActionButton } from '@/components/ui/Actions';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

interface PublishRecipeModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isSubmitting?: boolean;
}

export function PublishRecipeModal({ visible, onClose, onConfirm, isSubmitting = false }: PublishRecipeModalProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const [canPublish, setCanPublish] = useState(false);
  const [timerComplete, setTimerComplete] = useState(false);
  const progressAnim = useRef(new Animated.Value(0)).current;

  const [checklist, setChecklist] = useState({
    nameAndDescription: false,
    clearStepsAndIngredients: false,
    ingredientAmountsInSection: false,
    hasPhoto: false,
    photosMineAndAppropriate: false,
    ownCreation: false,
    noProfanity: false,
    happyToShare: false,
    keepCommentsKind: false,
  });

  const allChecked = Object.values(checklist).every(Boolean);

  useEffect(() => {
    if (!visible) {
      setCanPublish(false);
      setTimerComplete(false);
      progressAnim.setValue(0);
      setChecklist({
        nameAndDescription: false,
        clearStepsAndIngredients: false,
        ingredientAmountsInSection: false,
        hasPhoto: false,
        photosMineAndAppropriate: false,
        ownCreation: false,
        noProfanity: false,
        happyToShare: false,
        keepCommentsKind: false,
      });
      return;
    }

    setCanPublish(false);
    setTimerComplete(false);
    progressAnim.setValue(0);

    // Animate from 0 to 100% over 5 seconds
    Animated.timing(progressAnim, {
      toValue: 100,
      duration: 5000,
      useNativeDriver: false, // width animation doesn't support native driver
    }).start(() => {
      setTimerComplete(true);
    });
  }, [visible, progressAnim]);

  // Update canPublish when timer is complete AND all items are checked
  useEffect(() => {
    if (timerComplete && allChecked) {
      setCanPublish(true);
    } else {
      setCanPublish(false);
    }
  }, [timerComplete, allChecked]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.surface }]} edges={['top']}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.divider }]}>
          <Icon
            name="close"
            type="material"
            size={24}
            onPress={onClose}
            disabled={isSubmitting}
            color={theme.colors.text}
          />
          <AppText variant="title" style={styles.title}>
            Publish Recipe
          </AppText>
          <View style={{ width: 24 }} />
        </View>

        {/* Content */}
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <AppText style={[styles.description, { color: theme.colors.muted }]}>
            By publishing your recipe to the community, you&apos;re sharing it with other mead makers. Please ensure your recipe follows our community guidelines.
          </AppText>

          {/* Best Practices Section */}
          <View style={styles.section}>
            <View style={styles.sectionContent}>
              <TouchableOpacity
                style={styles.checklistItem}
                onPress={() => setChecklist(prev => ({ ...prev, nameAndDescription: !prev.nameAndDescription }))}
              >
                <Icon
                  name={checklist.nameAndDescription ? 'check-box' : 'check-box-outline-blank'}
                  type="material"
                  color={checklist.nameAndDescription ? theme.colors.success : theme.colors.outline}
                  size={24}
                />
                <AppText style={[styles.cardText, { color: theme.colors.muted, flex: 1 }]}>
                  My recipe name and description capture its spirit or story
                </AppText>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.checklistItem}
                onPress={() => setChecklist(prev => ({ ...prev, clearStepsAndIngredients: !prev.clearStepsAndIngredients }))}
              >
                <Icon
                  name={checklist.clearStepsAndIngredients ? 'check-box' : 'check-box-outline-blank'}
                  type="material"
                  color={checklist.clearStepsAndIngredients ? theme.colors.success : theme.colors.outline}
                  size={24}
                />
                <AppText style={[styles.cardText, { color: theme.colors.muted, flex: 1 }]}>
                  Steps and ingredients are clear enough to follow
                </AppText>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.checklistItem}
                onPress={() => setChecklist(prev => ({ ...prev, ingredientAmountsInSection: !prev.ingredientAmountsInSection }))}
              >
                <Icon
                  name={checklist.ingredientAmountsInSection ? 'check-box' : 'check-box-outline-blank'}
                  type="material"
                  color={checklist.ingredientAmountsInSection ? theme.colors.success : theme.colors.outline}
                  size={24}
                />
                <AppText style={[styles.cardText, { color: theme.colors.muted, flex: 1 }]}>
                  Ingredient amounts are listed in the ingredients section (not directly in the instructions) so others can easily scale the batch
                </AppText>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.checklistItem}
                onPress={() => setChecklist(prev => ({ ...prev, hasPhoto: !prev.hasPhoto }))}
              >
                <Icon
                  name={checklist.hasPhoto ? 'check-box' : 'check-box-outline-blank'}
                  type="material"
                  color={checklist.hasPhoto ? theme.colors.success : theme.colors.outline}
                  size={24}
                />
                <AppText style={[styles.cardText, { color: theme.colors.muted, flex: 1 }]}>
                  I&apos;ve added at least one photo to show it off
                </AppText>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.checklistItem}
                onPress={() => setChecklist(prev => ({ ...prev, photosMineAndAppropriate: !prev.photosMineAndAppropriate }))}
              >
                <Icon
                  name={checklist.photosMineAndAppropriate ? 'check-box' : 'check-box-outline-blank'}
                  type="material"
                  color={checklist.photosMineAndAppropriate ? theme.colors.success : theme.colors.outline}
                  size={24}
                />
                <AppText style={[styles.cardText, { color: theme.colors.muted, flex: 1 }]}>
                  Photos are mine and appropriate
                </AppText>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.checklistItem}
                onPress={() => setChecklist(prev => ({ ...prev, ownCreation: !prev.ownCreation }))}
              >
                <Icon
                  name={checklist.ownCreation ? 'check-box' : 'check-box-outline-blank'}
                  type="material"
                  color={checklist.ownCreation ? theme.colors.success : theme.colors.outline}
                  size={24}
                />
                <AppText style={[styles.cardText, { color: theme.colors.muted, flex: 1 }]}>
                  This recipe is my own creation
                </AppText>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.checklistItem}
                onPress={() => setChecklist(prev => ({ ...prev, noProfanity: !prev.noProfanity }))}
              >
                <Icon
                  name={checklist.noProfanity ? 'check-box' : 'check-box-outline-blank'}
                  type="material"
                  color={checklist.noProfanity ? theme.colors.success : theme.colors.outline}
                  size={24}
                />
                <AppText style={[styles.cardText, { color: theme.colors.muted, flex: 1 }]}>
                  No profanity or offensive content
                </AppText>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.checklistItem}
                onPress={() => setChecklist(prev => ({ ...prev, happyToShare: !prev.happyToShare }))}
              >
                <Icon
                  name={checklist.happyToShare ? 'check-box' : 'check-box-outline-blank'}
                  type="material"
                  color={checklist.happyToShare ? theme.colors.success : theme.colors.outline}
                  size={24}
                />
                <AppText style={[styles.cardText, { color: theme.colors.muted, flex: 1 }]}>
                  I&apos;m happy for others to view and learn from it
                </AppText>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.checklistItem}
                onPress={() => setChecklist(prev => ({ ...prev, keepCommentsKind: !prev.keepCommentsKind }))}
              >
                <Icon
                  name={checklist.keepCommentsKind ? 'check-box' : 'check-box-outline-blank'}
                  type="material"
                  color={checklist.keepCommentsKind ? theme.colors.success : theme.colors.outline}
                  size={24}
                />
                <AppText style={[styles.cardText, { color: theme.colors.muted, flex: 1 }]}>
                  I&apos;ll keep comments and interactions kind
                </AppText>
              </TouchableOpacity>
            </View>
          </View>

          {/* What to Expect Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Icon
                name="info"
                type="material"
                color={theme.colors.primary}
                size={24}
              />
              <AppText style={[styles.sectionTitle, { color: theme.colors.primary }]}>
                What to Expect
              </AppText>
            </View>
            <View style={styles.sectionContent}>
              <View style={styles.infoItem}>
                <AppText style={[styles.bullet, { color: theme.colors.muted }]}>•</AppText>
                <AppText style={[styles.cardText, { color: theme.colors.muted }]}>
                  Your recipe and journal will be visible to all community members
                </AppText>
              </View>
              <View style={styles.infoItem}>
                <AppText style={[styles.bullet, { color: theme.colors.muted }]}>•</AppText>
                <AppText style={[styles.cardText, { color: theme.colors.muted }]}>
                  Others can import your recipe to use as a starting point
                </AppText>
              </View>
              <View style={styles.infoItem}>
                <AppText style={[styles.bullet, { color: theme.colors.muted }]}>•</AppText>
                <AppText style={[styles.cardText, { color: theme.colors.muted }]}>
                  You can unpublish your recipe at any time
                </AppText>
              </View>
            </View>
          </View>
        </ScrollView>

        {/* Footer Button */}
        <View style={[styles.footer, { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.divider, paddingBottom: insets.bottom }]}>
          <View style={styles.buttonWrapper}>
            <ActionButton
              title={isSubmitting ? 'Publishing...' : 'Publish Recipe'}
              onPress={onConfirm}
              disabled={isSubmitting || !canPublish || !allChecked}
              loading={isSubmitting}
            />
            {(!canPublish || !allChecked) && !isSubmitting && (
              <Animated.View
                style={[
                  styles.progressBar,
                  {
                    width: progressAnim.interpolate({
                      inputRange: [0, 100],
                      outputRange: ['0%', '100%'],
                    })
                  }
                ]}
                pointerEvents="none"
              />
            )}
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 20,
  },
  description: {
    marginBottom: 24,
    lineHeight: 22,
    fontSize: 15,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '600',
    marginLeft: 8,
  },
  sectionContent: {
    // No padding - items align with section header icons
  },
  checklistItem: {
    flexDirection: 'row',
    marginBottom: 5,
    alignItems: 'flex-start',
    paddingVertical: 4,
  },
  infoItem: {
    flexDirection: 'row',
    marginBottom: 10,
    alignItems: 'flex-start',
  },
  bullet: {
    fontSize: 16,
    marginRight: 8,
    marginTop: 2,
    lineHeight: 22,
  },
  cardText: {
    fontSize: 14,
    lineHeight: 22,
    marginLeft: 8,
    flex: 1,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    borderTopWidth: 1,
  },
  buttonWrapper: {
    position: 'relative',
    overflow: 'hidden',
  },
  progressBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    zIndex: 1,
  },
});
