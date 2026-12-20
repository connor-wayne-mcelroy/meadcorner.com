import { Box, Stack, Typography } from '@mui/material';
import { publicColors as c } from '../../theme/publicTheme';

// Drawings of the product built from fixed sample data. Each one is
// decorative (aria-hidden) and has its own component, so a real screenshot can
// replace it later without touching the page around it.

// Daily gravity for a fictional traditional mead, day 0 to day 12.
const DAILY_GRAVITY = [
  1.11, 1.108, 1.101, 1.091, 1.08, 1.069, 1.059, 1.051, 1.045, 1.04, 1.036, 1.034, 1.032,
];

interface Point {
  x: number;
  y: number;
}

function linePath(points: Point[]): string {
  return points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
}

function scale(domain: [number, number], range: [number, number]) {
  return (v: number) =>
    range[0] + ((v - domain[0]) / (domain[1] - domain[0])) * (range[1] - range[0]);
}

function ChartFrame({ children }: { children: React.ReactNode }) {
  return (
    <Box
      aria-hidden
      sx={{
        borderBlock: '1px solid ' + c.line,
        py: 3,
        width: '100%',
      }}
    >
      {children}
    </Box>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Box>
      <Typography
        sx={{
          fontSize: '0.75rem',
          fontWeight: 700,
          color: c.muted,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
        }}
      >
        {label}
      </Typography>
      <Typography
        sx={{
          fontSize: '1.4rem',
          fontWeight: 700,
          color: c.ink,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}

export function BatchCardIllustration() {
  const width = 460;
  const height = 120;
  const x = scale([0, 12], [4, width - 4]);
  const y = scale([1.03, 1.112], [height - 6, 6]);
  const points = DAILY_GRAVITY.map((g, day) => ({ x: x(day), y: y(g) }));
  const area = `${linePath(points)} L${x(12)} ${height} L${x(0)} ${height} Z`;

  const journal = [
    { day: 'Day 12', text: 'Pill reading 1.032 at 67°F' },
    { day: 'Day 7', text: 'Nutrient addition 4 of 4 (TOSNA 3.0)' },
    { day: 'Day 0', text: 'Pitched 71B at 1.110' },
  ];

  return (
    <ChartFrame>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Box>
          <Typography sx={{ fontWeight: 600, fontSize: '1.3rem', color: c.ink }}>
            Orange Blossom Traditional
          </Typography>
          <Typography sx={{ fontSize: '0.85rem', color: c.muted }}>5 gal · Lalvin 71B</Typography>
        </Box>
        <Box
          sx={{
            px: 1.25,
            py: 0.5,
            borderRadius: 999,
            bgcolor: c.amberWash,
            color: c.amberDeep,
            fontSize: '0.8rem',
            fontWeight: 700,
          }}
        >
          Primary · day 12
        </Box>
      </Stack>

      <Stack direction="row" spacing={4} sx={{ mb: 1.5 }}>
        <Stat label="OG" value="1.110" />
        <Stat label="Now" value="1.032" />
        <Stat label="ABV" value="10.2%" />
      </Stack>

      <Box
        component="svg"
        viewBox={`0 0 ${width} ${height}`}
        sx={{ width: '100%', height: 'auto', display: 'block', mb: 2 }}
      >
        <defs>
          <linearGradient id="batch-card-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={c.amberDeep} stopOpacity="0.28" />
            <stop offset="100%" stopColor={c.amberDeep} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#batch-card-fill)" />
        <path
          d={linePath(points)}
          fill="none"
          stroke={c.amberDeep}
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <circle
          cx={points[12].x}
          cy={points[12].y}
          r="5"
          fill={c.white}
          stroke={c.amberDeep}
          strokeWidth="2.5"
        />
      </Box>

      <Stack spacing={1}>
        {journal.map((entry) => (
          <Stack key={entry.day} direction="row" spacing={1.5} alignItems="baseline">
            <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: c.muted, minWidth: 52 }}>
              {entry.day}
            </Typography>
            <Typography sx={{ fontSize: '0.9rem', color: c.body }}>{entry.text}</Typography>
          </Stack>
        ))}
      </Stack>
    </ChartFrame>
  );
}

export function HydrometerChartIllustration() {
  const width = 520;
  const height = 230;
  const pad = { left: 44, right: 40, top: 12, bottom: 28 };
  const x = scale([0, 12], [pad.left, width - pad.right]);
  const yG = scale([1.025, 1.115], [height - pad.bottom, pad.top]);
  const yT = scale([60, 76], [height - pad.bottom, pad.top]);

  // Readings every two hours, interpolated from the daily curve with a little
  // deterministic wobble so it reads like device data.
  const gravity: Point[] = [];
  const temperature: Point[] = [];
  for (let i = 0; i <= 144; i++) {
    const day = i / 12;
    const lo = Math.floor(day);
    const hi = Math.min(12, lo + 1);
    const t = day - lo;
    const g =
      DAILY_GRAVITY[lo] + (DAILY_GRAVITY[hi] - DAILY_GRAVITY[lo]) * t + Math.sin(i * 1.7) * 0.0004;
    gravity.push({ x: x(day), y: yG(g) });
    // Warmer while fermentation is most active, settling as it slows.
    const temp = 66 + 3.2 * Math.exp(-((day - 4) ** 2) / 8) + Math.sin(i * 0.26) * 0.2;
    temperature.push({ x: x(day), y: yT(temp) });
  }
  const manual = [0, 3, 7, 12].map((day) => ({ x: x(day), y: yG(DAILY_GRAVITY[day]) }));
  const gridGravity = [1.03, 1.05, 1.07, 1.09, 1.11];

  return (
    <ChartFrame>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ mb: 2, flexWrap: 'wrap', gap: 1 }}
      >
        <Stack direction="row" spacing={1.25} alignItems="center">
          <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#43A047' }} />
          <Typography sx={{ fontWeight: 700, color: c.ink }}>RAPT Pill</Typography>
          <Typography sx={{ color: c.muted, fontSize: '0.9rem' }}>
            last reading 14 min ago
          </Typography>
        </Stack>
        <Stack direction="row" spacing={2.5}>
          <Stat label="Gravity" value="1.032" />
          <Stat label="Temp" value="67°F" />
          <Stat label="24h" value="−0.002" />
        </Stack>
      </Stack>

      <Box
        component="svg"
        viewBox={`0 0 ${width} ${height}`}
        sx={{ width: '100%', height: 'auto', display: 'block' }}
      >
        {gridGravity.map((g) => (
          <g key={g}>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={yG(g)}
              y2={yG(g)}
              stroke={c.line}
              strokeWidth="1"
            />
            <text x={pad.left - 8} y={yG(g) + 4} textAnchor="end" fontSize="11" fill={c.muted}>
              {g.toFixed(3)}
            </text>
          </g>
        ))}
        {[62, 68, 74].map((t) => (
          <text key={t} x={width - pad.right + 8} y={yT(t) + 4} fontSize="11" fill={c.muted}>
            {t}°
          </text>
        ))}
        {[0, 3, 6, 9, 12].map((day) => (
          <text
            key={day}
            x={x(day)}
            y={height - 8}
            textAnchor="middle"
            fontSize="11"
            fill={c.muted}
          >
            day {day}
          </text>
        ))}
        <path
          d={linePath(temperature)}
          fill="none"
          stroke="#8D6E63"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          opacity="0.7"
        />
        <path
          d={linePath(gravity)}
          fill="none"
          stroke={c.amberDeep}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {manual.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r="4.5"
            fill={c.white}
            stroke={c.amberDeep}
            strokeWidth="2"
          />
        ))}
      </Box>

      <Stack direction="row" spacing={3} sx={{ mt: 1.5, flexWrap: 'wrap' }}>
        <Legend
          swatch={<Box sx={{ width: 18, height: 3, bgcolor: c.amberDeep, borderRadius: 2 }} />}
          label="Gravity (Pill)"
        />
        <Legend
          swatch={<Box sx={{ width: 18, borderTop: '2px dashed #8D6E63' }} />}
          label="Temperature"
        />
        <Legend
          swatch={
            <Box
              sx={{ width: 9, height: 9, borderRadius: '50%', border: `2px solid ${c.amberDeep}` }}
            />
          }
          label="Your hand readings"
        />
      </Stack>
    </ChartFrame>
  );
}

function Legend({ swatch, label }: { swatch: React.ReactNode; label: string }) {
  return (
    <Stack direction="row" spacing={1} alignItems="center">
      {swatch}
      <Typography sx={{ fontSize: '0.8rem', color: c.muted }}>{label}</Typography>
    </Stack>
  );
}
