import { useHydrometerSetup, useRotateIngestToken } from '@/hooks/hydrometers/useHydrometers';
import { fromNow } from '@/utils/hydrometers';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { ActionButton, SegmentedControl } from '@/components/ui/Actions';
import { Icon } from '@/components/ui/Icon';
import { Section } from '@/components/ui/Surfaces';
import * as Clipboard from 'expo-clipboard';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Share, StyleSheet, View } from 'react-native';

export function UrlBox({ label, url }: { label: string; url: string }) {
  const theme = useAppTheme();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await Clipboard.setStringAsync(url);
      setCopied(true);
    } catch {
      Alert.alert('Couldn’t copy', 'Long-press the URL to select it, or use Share.');
    }
  };

  return (
    <View style={styles.urlBlock}>
      <AppText style={[styles.urlLabel, { color: theme.colors.muted }]}>{label}</AppText>
      <View style={[styles.urlBox, { borderColor: theme.colors.divider, backgroundColor: theme.colors.background }]}>
        <AppText selectable style={[styles.url, { color: theme.colors.text }]}>{url}</AppText>
      </View>
      <View style={styles.urlActions}>
        <ActionButton
          title={copied ? 'Copied' : 'Copy URL'}
          icon={<Icon name={copied ? 'check' : 'content-copy'} type="material" size={18} color={theme.colors.onPrimary} style={styles.buttonIcon} />}
          onPress={copy}
          accessibilityLabel={`Copy ${label}`}
          buttonStyle={styles.button}
          containerStyle={styles.copyContainer}
        />
        <ActionButton
          title="Share"
          variant="outline"
          icon={<Icon name="ios-share" type="material" size={18} color={theme.colors.primary} style={styles.buttonIcon} />}
          onPress={() => Share.share({ message: url }).catch(() => {})}
          buttonStyle={styles.button}
        />
      </View>
    </View>
  );
}

type Brand = 'rapt' | 'tilt' | 'custom';

// Brewfather's custom stream format, which Batch Journal's custom URL accepts.
const CUSTOM_STREAM_EXAMPLE = `{
  "name": "My iSpindel",
  "gravity": 1.050,
  "gravity_unit": "G",
  "temp": 20.5,
  "temp_unit": "C",
  "battery": 3.95
}`;

// iSpindel's "HTTPS Post" service joins its Server Address and Path / URI
// fields, so setup gives the custom URL in those two parts.
function splitUrl(url: string): { server: string; path: string } | null {
  const match = /^(https?:\/\/[^/]+)(\/.*)$/.exec(url);
  return match ? { server: match[1], path: match[2] } : null;
}

export function SetupCard() {
  const theme = useAppTheme();
  const { data: setup, isPending, error } = useHydrometerSetup();
  const rotate = useRotateIngestToken();
  const [brand, setBrand] = useState<Brand>('rapt');
  // An API from before custom streams has no custom URL (this screen can ship
  // over the air ahead of it); hide that option rather than show a broken one.
  const customUrl: string | undefined = (setup?.urls as { custom?: string } | undefined)?.custom;
  const iSpindelTarget = customUrl ? splitUrl(customUrl) : null;
  const brands: Brand[] = customUrl ? ['rapt', 'tilt', 'custom'] : ['rapt', 'tilt'];
  const brandLabels: Record<Brand, string> = { rapt: 'RAPT Pill', tilt: 'Tilt', custom: 'iSpindel & more' };

  const confirmRotate = () => {
    Alert.alert(
      'Create a new URL?',
      'Your current URL stops working immediately. You’ll need to paste the new one into every RAPT stream, Tilt relay or other device that sends readings to Batch Journal.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Create new URL',
          style: 'destructive',
          onPress: () => rotate.mutate(undefined, {
            onError: (err) => Alert.alert('Couldn’t create a new URL', err.message),
          }),
        },
      ],
    );
  };

  return (
    <Section>
      <View style={styles.header}>
        <Icon name="link" type="material" size={20} color={theme.colors.primary} style={styles.headerIcon} />
        <AppText style={[styles.title, { color: theme.colors.text }]}>Connect a hydrometer</AppText>
      </View>

      {isPending && <ActivityIndicator color={theme.colors.primary} />}
      {error && <AppText style={{ color: theme.colors.error }}>Couldn’t load your hydrometer URL. Pull down to retry.</AppText>}

      {setup && (
        <>
          <SegmentedControl
            buttons={brands.map((b) => brandLabels[b])}
            selectedIndex={Math.max(0, brands.indexOf(brand))}
            onPress={(index) => setBrand(brands[index])}
            style={styles.brandToggle}
          />

          {brand === 'rapt' && (
            <>
              <AppText style={[styles.body, { color: theme.colors.text }]}>
                RAPT sends your Pill’s readings to Batch Journal through a Data Stream, set up in RAPT Brew, RAPT’s new
                app.
              </AppText>
              <UrlBox label="Your RAPT URL" url={setup.urls.rapt} />
              <View style={styles.steps}>
                <AppText style={[styles.step, { color: theme.colors.text }]}>
                  1. Sign in to RAPT Brew on the web at{' '}
                  <AppText style={{ color: theme.colors.primary }} onPress={() => Linking.openURL('https://brew.rapt.io/my-integrations')}>
                    brew.rapt.io
                  </AppText>
                  {' '}and open Manage Account → My Integrations.
                </AppText>
                <AppText style={[styles.step, { color: theme.colors.text }]}>
                  2. Under RAPT Brew Data Stream, choose Create Stream and paste the URL above.
                </AppText>
                <AppText style={[styles.step, { color: theme.colors.text }]}>3. Choose your Pill, save, then use Send a test.</AppText>
                <AppText style={[styles.step, { color: theme.colors.text }]}>4. Your Pill shows up below within a few seconds.</AppText>
              </View>
              <AppText style={[styles.note, { color: theme.colors.muted }]}>
                RAPT decides how often a stream forwards readings. On the free plan that has been every 6 hours.
              </AppText>
              <View style={[styles.info, { borderLeftColor: theme.colors.primary, borderLeftWidth: 2 }]}>
                <AppText style={[styles.infoText, { color: theme.colors.text }]}>
                  <AppText style={styles.bold}>Moving from the old RAPT portal?</AppText> Webhooks set up at app.rapt.io stop
                  when RAPT closes that portal after 31 December 2026. Create a Data Stream in RAPT Brew as above
                  instead. If your Pill then shows up below a second time, attach the new one to your batch and archive
                  the old one.
                </AppText>
              </View>
            </>
          )}

          {brand === 'tilt' && (
            <>
              <AppText style={[styles.body, { color: theme.colors.text }]}>
                Tilts broadcast over Bluetooth, so something nearby forwards their readings. With the Tilt app:
              </AppText>
              <UrlBox label="Your Tilt URL" url={setup.urls.tilt} />
              <View style={styles.steps}>
                <AppText style={[styles.step, { color: theme.colors.text }]}>
                  1. In the Tilt app’s settings, paste the URL above into Change default cloud URL and tap Save.
                </AppText>
                <AppText style={[styles.step, { color: theme.colors.text }]}>
                  2. Turn on Use default cloud URL. The first reading goes out right away.
                </AppText>
                <AppText style={[styles.step, { color: theme.colors.text }]}>
                  3. Your Tilt shows up below within a few seconds, named after its color.
                </AppText>
              </View>
              <AppText style={[styles.note, { color: theme.colors.muted }]}>
                The Tilt app sends a reading every 15 minutes, but only while it’s open near your Tilt, and the Tilt
                keeps nothing it couldn’t send. For a whole fermentation, leave a phone by the fermenter, or use a
                TiltBridge, TiltPi or Tilt Pico with the same URL. The app’s beer name doesn’t matter.
              </AppText>
            </>
          )}

          {brand === 'custom' && customUrl && (
            <>
              <AppText style={[styles.body, { color: theme.colors.text }]}>
                For an iSpindel, GravityMon or anything that can post JSON, such as Node-RED or Home Assistant. Devices
                that send another format, such as the Brewbrain Float, need a relay that converts it.
              </AppText>
              <UrlBox label="Your custom stream URL" url={customUrl} />
              <View style={styles.steps}>
                <AppText style={[styles.step, { color: theme.colors.text }]}>
                  <AppText style={styles.bold}>iSpindel:</AppText> in its configuration portal, choose the HTTPS Post service
                  and split the URL above across two fields. Its posts never say which gravity unit they use, so also
                  set its gravity formula to one that gives SG (the stock formula gives °Plato), then float it in water
                  and check it reads about 1.000 before attaching it to a batch.
                </AppText>
                {iSpindelTarget && (
                  <>
                    <UrlBox label="Server Address" url={iSpindelTarget.server} />
                    <UrlBox label="Path / URI" url={iSpindelTarget.path} />
                  </>
                )}
                <AppText style={[styles.note, { color: theme.colors.muted }]}>
                  The plain HTTP service can’t reach this URL. If your firmware has no HTTPS Post, update it or send
                  through GravityMon or a relay such as Node-RED. Stock iSpindel firmware doesn’t check the server’s
                  certificate, so on a Wi-Fi network you don’t trust, someone could capture the URL; use a relay there,
                  and create a new URL below if you think it leaked.
                </AppText>
                <AppText style={[styles.step, { color: theme.colors.text }]}>
                  <AppText style={styles.bold}>GravityMon:</AppText> add the URL as an HTTP POST target. Its standard
                  (iSpindel) format and its Brewfather format both work.
                </AppText>
                <AppText style={[styles.step, { color: theme.colors.text }]}>
                  <AppText style={styles.bold}>Anything else:</AppText> POST JSON in Brewfather’s custom stream format:
                </AppText>
                <View style={[styles.urlBox, { borderColor: theme.colors.divider, backgroundColor: theme.colors.background }]}>
                  <AppText selectable style={[styles.url, { color: theme.colors.text }]}>{CUSTOM_STREAM_EXAMPLE}</AppText>
                </View>
                <AppText style={[styles.step, { color: theme.colors.text }]}>
                  name identifies the device. gravity_unit is G (SG) or P (°Plato), temp_unit is C or F, and battery is
                  in volts. Other fields are accepted and ignored.
                </AppText>
              </View>
              <AppText style={[styles.note, { color: theme.colors.muted }]}>
                Each device shows up below, under its name, after its first reading. Send a reading every 15 to 60
                minutes (an iSpindel interval of 900 to 3600 seconds): more often only drains the battery. Gravity is
                read as SG unless a post says gravity_unit P. A stock iSpindel’s posts never do, so give it an SG
                formula; GravityMon declares its unit on its own. For a Tilt, use the Tilt tab.
              </AppText>
            </>
          )}

          <AppText style={[styles.note, { color: theme.colors.muted }]}>
            Your URLs are private to your account. Anyone with one can send readings to it.
          </AppText>

          {setup.lastRejectionReason && (
            <View style={[styles.warning, { borderLeftColor: theme.colors.warning, borderLeftWidth: 2 }]}>
              <AppText style={{ color: theme.colors.text }}>
                A reading couldn’t be matched to a device{setup.lastRejectionAt ? ` ${fromNow(setup.lastRejectionAt)}` : ''}:{' '}
                {setup.lastRejectionReason}
              </AppText>
            </View>
          )}

          <ActionButton
            title="Create a new URL"
            variant="clear"
            titleStyle={{ color: theme.colors.warning }}
            onPress={confirmRotate}
            loading={rotate.isPending}
            containerStyle={styles.rotate}
          />
        </>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  headerIcon: { marginRight: 8 },
  title: { fontSize: 20, fontWeight: '700', flex: 1 },
  body: { fontSize: 15, lineHeight: 22, marginBottom: 12 },
  urlBlock: { marginBottom: 12 },
  urlLabel: { fontSize: 13, marginBottom: 4 },
  urlBox: { borderWidth: 1, borderRadius: 8, padding: 10, marginBottom: 8 },
  url: { fontFamily: 'monospace', fontSize: 12 },
  urlActions: { flexDirection: 'row', gap: 8 },
  copyContainer: { flex: 1 },
  button: { borderRadius: 8 },
  buttonIcon: { marginRight: 6 },
  steps: { marginVertical: 4 },
  step: { fontSize: 15, lineHeight: 22, marginBottom: 4 },
  note: { fontSize: 13, lineHeight: 19, marginVertical: 6 },
  warning: {  padding: 10, marginVertical: 8 },
  brandToggle: { marginHorizontal: 0, marginTop: 4, marginBottom: 12, borderRadius: 8 },
  info: {  padding: 10, marginVertical: 8 },
  infoText: { fontSize: 13, lineHeight: 19 },
  bold: { fontWeight: '700' },
  rotate: { alignSelf: 'flex-start', marginTop: 4 },
});
