import { useState } from 'react';
import notices from '@/assets/notices.json';
import { Alert, Linking } from 'react-native';
import { ActionButton } from '@/components/ui/Actions';
import { Section } from '@/components/ui/Surfaces';
import { AppText } from '@/components/ui/Typography';

import {
  APPLE_SUBSCRIPTIONS_URL,
  PLAY_SUBSCRIPTIONS_URL,
  SUPPORT_EMAIL as email,
} from '@meadcorner/brewing/support';

export function Support() {
  const [expanded, setExpanded] = useState(false);
  return (
    <Section>
      <AppText variant="title">Help & feedback</AppText>
      <ActionButton
        variant="clear"
        title={email}
        containerStyle={{ alignSelf: 'flex-start' }}
        buttonStyle={{ paddingHorizontal: 0 }}
        onPress={() =>
          Linking.openURL('mailto:' + email).catch(() =>
            Alert.alert('No email app available', 'Write to ' + email + ' for help.')
          )
        }
      />
      <AppText variant="caption">Past charges? Check the store you used or email us for help.</AppText>
      {[
        { title: 'App Store subscriptions', url: APPLE_SUBSCRIPTIONS_URL },
        { title: 'Google Play subscriptions', url: PLAY_SUBSCRIPTIONS_URL },
      ].map(({ title, url }) => (
        <ActionButton
          key={title}
          variant="clear"
          title={title}
          containerStyle={{ alignSelf: 'flex-start' }}
          buttonStyle={{ paddingHorizontal: 0 }}
          onPress={() => Linking.openURL(url).catch(() => Alert.alert(title, url))}
        />
      ))}
      <ActionButton
        variant="clear"
        title={expanded ? 'Hide third-party notices' : 'Third-party notices'}
        containerStyle={{ alignSelf: 'flex-start' }}
        buttonStyle={{ paddingHorizontal: 0 }}
        onPress={() => setExpanded(value => !value)}
      />
      {expanded && Object.entries(notices).map(([title, text]) => (
        <AppText key={title} variant="caption" selectable>
          {title + '\n\n' + text}
        </AppText>
      ))}
    </Section>
  );
}
