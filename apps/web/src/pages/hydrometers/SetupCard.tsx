import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  Link,
  Paper,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import { ContentCopy, Link as LinkIcon } from '@mui/icons-material';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useHydrometerSetup, useRotateIngestToken } from './useHydrometers';

dayjs.extend(relativeTime);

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

function CopyableUrl({ label, url }: { label: string; url: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked (e.g. insecure context); the field is still selectable.
    }
  };

  return (
    <TextField
      label={label}
      value={url}
      fullWidth
      size="small"
      onFocus={(event) => event.target.select()}
      slotProps={{
        input: {
          readOnly: true,
          sx: { fontFamily: 'monospace', fontSize: '0.85rem' },
          endAdornment: (
            <InputAdornment position="end">
              <Tooltip title={copied ? 'Copied' : 'Copy'}>
                <IconButton aria-label={`Copy ${label}`} onClick={copy} edge="end">
                  <ContentCopy fontSize="small" />
                </IconButton>
              </Tooltip>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}

export function SetupCard() {
  const { data: setup, isPending, error } = useHydrometerSetup();
  const rotate = useRotateIngestToken();
  const [confirmRotate, setConfirmRotate] = useState(false);
  const [brand, setBrand] = useState<Brand>('rapt');
  // An API from before custom streams has no custom URL; hide that option
  // rather than show a broken one.
  const customUrl: string | undefined = (setup?.urls as { custom?: string } | undefined)?.custom;
  const iSpindelTarget = customUrl ? splitUrl(customUrl) : null;

  return (
    <Paper
      component="section"
      square
      sx={{ py: 3, borderBottom: 1, borderColor: 'divider', bgcolor: 'transparent' }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <LinkIcon sx={{ mr: 2, fontSize: 28, color: 'primary.main' }} />
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Connect a hydrometer
        </Typography>
      </Box>

      {isPending && (
        <Box sx={{ display: 'flex', alignItems: 'center', py: 2 }}>
          <CircularProgress size={24} sx={{ mr: 2 }} />
          <Typography>Loading your private URL…</Typography>
        </Box>
      )}

      {error && (
        <Alert severity="error">
          Couldn&apos;t load your hydrometer URL. Try refreshing the page.
        </Alert>
      )}

      {setup && (
        <>
          <ToggleButtonGroup
            value={brand}
            exclusive
            onChange={(_, value: Brand | null) => value && setBrand(value)}
            aria-label="Hydrometer brand"
            size="small"
            sx={{ mb: 3 }}
          >
            <ToggleButton value="rapt">RAPT Pill</ToggleButton>
            <ToggleButton value="tilt">Tilt</ToggleButton>
            {customUrl && <ToggleButton value="custom">iSpindel &amp; more</ToggleButton>}
          </ToggleButtonGroup>

          {brand === 'rapt' && (
            <>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                RAPT sends your Pill&apos;s readings to Batch Journal through a Data Stream, set up in
                RAPT Brew, RAPT&apos;s new app.
              </Typography>
              <CopyableUrl label="Your RAPT URL" url={setup.urls.rapt} />
              <Box component="ol" sx={{ pl: 3, mt: 2, mb: 2, '& li': { mb: 1 } }}>
                <li>
                  Sign in to RAPT Brew on the web at{' '}
                  <Link
                    href="https://brew.rapt.io/my-integrations"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    brew.rapt.io
                  </Link>{' '}
                  and open <strong>Manage Account → My Integrations</strong>.
                </li>
                <li>
                  Under <strong>RAPT Brew Data Stream</strong>, choose{' '}
                  <strong>Create Stream</strong>, name it &ldquo;Batch Journal&rdquo; and paste the
                  URL above.
                </li>
                <li>
                  Choose your Pill, save, then use <strong>Send a test</strong>.
                </li>
                <li>Your Pill shows up below within a few seconds.</li>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                RAPT decides how often a stream forwards readings. On RAPT&apos;s free plan that has been
                every 6 hours.
              </Typography>
              <Alert severity="info" sx={{ mb: 2 }}>
                <strong>Moving from the old RAPT portal?</strong> Webhooks set up at app.rapt.io
                stop when RAPT closes that portal after 31 December 2026. Create a Data Stream in
                RAPT Brew as above instead. If your Pill then shows up below a second time, attach
                the new one to your batch and archive the old one.
              </Alert>
            </>
          )}

          {brand === 'tilt' && (
            <>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                Tilts broadcast over Bluetooth, so something nearby forwards their readings. With
                the Tilt app:
              </Typography>
              <CopyableUrl label="Your Tilt URL" url={setup.urls.tilt} />
              <Box component="ol" sx={{ pl: 3, mt: 2, mb: 2, '& li': { mb: 1 } }}>
                <li>
                  In the Tilt app&apos;s settings, paste the URL above into{' '}
                  <strong>Change default cloud URL</strong> and tap <strong>Save</strong>.
                </li>
                <li>
                  Turn on <strong>Use default cloud URL</strong>. The first reading goes out right
                  away.
                </li>
                <li>Your Tilt shows up below within a few seconds, named after its color.</li>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                The Tilt app sends a reading every 15 minutes, but only while it&apos;s open near
                your Tilt, and the Tilt keeps nothing it couldn&apos;t send. For a whole
                fermentation, leave a phone by the fermenter, or use a TiltBridge, TiltPi or Tilt
                Pico with the same URL. The app&apos;s beer name doesn&apos;t matter.
              </Typography>
            </>
          )}

          {brand === 'custom' && customUrl && (
            <>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                For an iSpindel, GravityMon or anything that can post JSON, such as Node-RED or Home
                Assistant. Devices that send another format, such as the Brewbrain Float, need a
                relay that converts it.
              </Typography>
              <CopyableUrl label="Your custom stream URL" url={customUrl} />
              <Box component="ul" sx={{ pl: 3, mt: 2, mb: 2, '& li': { mb: 1 } }}>
                <li>
                  <strong>iSpindel:</strong> in its configuration portal, choose the{' '}
                  <strong>HTTPS Post</strong> service and split the URL above across two fields. Its
                  posts never say which gravity unit they use, so also set its gravity formula to
                  one that gives SG (the stock formula gives °Plato), then float it in water and
                  check it reads about 1.000 before attaching it to a batch.
                  {iSpindelTarget && (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mt: 1.5 }}>
                      <CopyableUrl label="Server Address" url={iSpindelTarget.server} />
                      <CopyableUrl label="Path / URI" url={iSpindelTarget.path} />
                    </Box>
                  )}
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    The plain HTTP service can&apos;t reach this URL. If your firmware has no HTTPS
                    Post, update it or send through GravityMon or a relay such as Node-RED. Stock
                    iSpindel firmware doesn&apos;t check the server&apos;s certificate, so on a
                    Wi-Fi network you don&apos;t trust, someone could capture the URL; use a relay
                    there, and create a new URL below if you think it leaked.
                  </Typography>
                </li>
                <li>
                  <strong>GravityMon:</strong> add the URL as an HTTP POST target. Its standard
                  (iSpindel) format and its Brewfather format both work.
                </li>
                <li>
                  <strong>Anything else:</strong> POST JSON in Brewfather&apos;s custom stream
                  format:
                  <Box
                    component="pre"
                    sx={{
                      mt: 1,
                      p: 1.5,
                      bgcolor: 'action.hover',
                      borderRadius: 1,
                      fontSize: '0.8rem',
                      overflowX: 'auto',
                    }}
                  >
                    {CUSTOM_STREAM_EXAMPLE}
                  </Box>
                  <code>name</code> identifies the device. <code>gravity_unit</code> is G (SG) or P
                  (°Plato), <code>temp_unit</code> is C or F, and <code>battery</code> is in volts.
                  Other fields are accepted and ignored.
                </li>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Each device shows up below, under its name, after its first reading. Send a reading
                every 15 to 60 minutes (an iSpindel interval of 900 to 3600 seconds): more often
                only drains the battery. Gravity is read as SG unless a post says{' '}
                <code>gravity_unit</code> P. A stock iSpindel&apos;s posts never do, so give it an
                SG formula; GravityMon declares its unit on its own. For a Tilt, use the Tilt tab.
              </Typography>
            </>
          )}

          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Your URLs are private to your account. Anyone with one can send readings to it.
          </Typography>

          {setup.lastRejectionReason && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              A reading couldn&apos;t be matched to a device
              {setup.lastRejectionAt ? ` ${dayjs(setup.lastRejectionAt).fromNow()}` : ''}:{' '}
              {setup.lastRejectionReason}
            </Alert>
          )}

          <Button
            color="warning"
            size="small"
            onClick={() => setConfirmRotate(true)}
            disabled={rotate.isPending}
          >
            Create a new URL
          </Button>
          {rotate.isError && (
            <Alert severity="error" sx={{ mt: 1 }}>
              {rotate.error.message}
            </Alert>
          )}
        </>
      )}

      <ConfirmDialog
        open={confirmRotate}
        title="Create a new URL?"
        description="Your current URL stops working immediately. You'll need to paste the new one into every RAPT stream, Tilt relay or other device that sends readings to Batch Journal."
        confirmText="Create new URL"
        isSubmitting={rotate.isPending}
        onClose={() => setConfirmRotate(false)}
        onConfirm={() => rotate.mutate(undefined, { onSettled: () => setConfirmRotate(false) })}
      />
    </Paper>
  );
}
