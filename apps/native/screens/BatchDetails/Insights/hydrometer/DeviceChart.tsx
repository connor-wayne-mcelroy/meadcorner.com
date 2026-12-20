import type { BatchHydrometerAttachment } from '@/api/hydrometers';
import type { TemperatureUnit } from '@/schemas/temperatureReadings';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import dayjs from 'dayjs';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import {
  buildSeries,
  interiorTicks,
  timeLabelFormat,
  manualTemperaturePoints,
  outageGapMs,
  segments,
  timeDomain,
  type ManualTemperature,
} from './chartData';

// Drawn directly with react-native-svg. react-native-chart-kit places points
// by index and can't leave gaps; this chart uses a real time axis and breaks
// lines only at real outages (see OUTAGE_GAP_MS in chartData).

const MANUAL_COLOR = '#5D4037';
const HEIGHT = 200;
const PAD = { left: 46, right: 40, top: 10, bottom: 24 };

function extent(values: number[], minPad: number, fallback: number): [number, number] {
  if (values.length === 0) values = [fallback];
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (max - min < minPad) {
    const mid = (min + max) / 2;
    min = mid - minPad / 2;
    max = mid + minPad / 2;
  }
  const pad = (max - min) * 0.08;
  return [min - pad, max + pad];
}

interface Props {
  attachments: BatchHydrometerAttachment[];
  manualReadings: { date: string; specificGravity: number }[];
  manualTemperatures: ManualTemperature[];
  unit: TemperatureUnit;
  width: number;
  // Bucket width the API used; long batches have buckets wider than 12 hours.
  bucketSeconds: number | null;
}

export function DeviceChart({ attachments, manualReadings, manualTemperatures, unit, width, bucketSeconds }: Props) {
  const theme = useAppTheme();
  const series = useMemo(() => buildSeries(attachments, unit), [attachments, unit]);

  const layout = useMemo(() => {
    const gravityPts = series.flatMap((s) => s.gravity).filter((p) => p.v !== null) as { t: number; v: number }[];
    const tempPts = series.flatMap((s) => s.temperature).filter((p) => p.v !== null) as { t: number; v: number }[];
    const manual = manualReadings
      .map((r) => ({ t: Date.parse(r.date), v: r.specificGravity }))
      .filter((r) => Number.isFinite(r.t));
    const manualTemps = manualTemperaturePoints(manualTemperatures, unit);
    // This chart stands in for the old gravity and temperature cards, so it
    // draws whenever there is anything at all, device readings or not.
    if (gravityPts.length === 0 && manual.length === 0 && manualTemps.length === 0) return null;
    const domain = timeDomain(series, [...manual.map((m) => m.t), ...manualTemps.map((m) => m.t)]);
    if (!domain) return null;
    const [tMin, tMax] = domain;
    const [gMin, gMax] = extent([...gravityPts.map((p) => p.v), ...manual.map((m) => m.v)], 0.004, 1);
    const temps = [...tempPts.map((p) => p.v), ...manualTemps.map((m) => m.v)];
    const [cMin, cMax] = extent(temps, 2, 0);
    const plotW = width - PAD.left - PAD.right;
    const plotH = HEIGHT - PAD.top - PAD.bottom;
    const x = (t: number) => PAD.left + ((t - tMin) / (tMax - tMin)) * plotW;
    const yG = (v: number) => PAD.top + (1 - (v - gMin) / (gMax - gMin)) * plotH;
    const yT = (v: number) => PAD.top + (1 - (v - cMin) / (cMax - cMin)) * plotH;
    return {
      tMin, tMax, gMin, gMax, cMin, cMax,
      hasDevice: gravityPts.length > 0,
      hasTemp: temps.length > 0,
      manual, manualTemps, x, yG, yT, plotW, plotH,
    };
  }, [series, manualReadings, manualTemperatures, unit, width]);

  const noDeviceNote = (
    <AppText style={[styles.empty, { color: theme.colors.muted }]}>
      No readings from your hydrometer on this batch yet. RAPT’s free plan forwards a reading every 6 hours.
    </AppText>
  );
  if (!layout) return noDeviceNote;

  const { x, yG, yT } = layout;
  const maxGap = outageGapMs(bucketSeconds);
  const pathFor = (run: { t: number; v: number }[], y: (v: number) => number) =>
    run.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const gridValues = [layout.gMin, (layout.gMin + layout.gMax) / 2, layout.gMax];
  const labelFormat = timeLabelFormat(layout.tMin, layout.tMax, layout.plotW);
  const timeLabel = (t: number) => dayjs(t).format(labelFormat);

  return (
    <View>
      {!layout.hasDevice && noDeviceNote}
      <Svg width={width} height={HEIGHT} accessibilityLabel="Hydrometer gravity and temperature chart">
        {gridValues.map((v) => (
          <React.Fragment key={v}>
            <Line x1={PAD.left} x2={width - PAD.right} y1={yG(v)} y2={yG(v)} stroke={theme.colors.divider} strokeWidth={1} />
            <SvgText x={PAD.left - 4} y={yG(v) + 4} fontSize={10} fill={theme.colors.muted} textAnchor="end">{v.toFixed(3)}</SvgText>
          </React.Fragment>
        ))}
        {layout.hasTemp && [layout.cMin, layout.cMax].map((v) => (
          <SvgText key={`t${v}`} x={width - PAD.right + 4} y={yT(v) + 4} fontSize={10} fill={theme.colors.muted}>
            {`${v.toFixed(0)}°`}
          </SvgText>
        ))}
        <SvgText x={PAD.left} y={HEIGHT - 6} fontSize={10} fill={theme.colors.muted}>{timeLabel(layout.tMin)}</SvgText>
        {interiorTicks(layout.tMin, layout.tMax, layout.plotW).map((t) => (
          <SvgText key={`x${t}`} x={x(t)} y={HEIGHT - 6} fontSize={10} fill={theme.colors.muted} textAnchor="middle">{timeLabel(t)}</SvgText>
        ))}
        <SvgText x={width - PAD.right} y={HEIGHT - 6} fontSize={10} fill={theme.colors.muted} textAnchor="end">{timeLabel(layout.tMax)}</SvgText>

        {series.map((s) => (
          <React.Fragment key={s.id}>
            {segments(s.temperature, maxGap).map((run, i) =>
              run.length > 1
                ? <Path key={`t${i}`} d={pathFor(run, yT)} stroke={s.color} strokeWidth={1.5} strokeDasharray="5,4" fill="none" opacity={0.7} />
                // Wider than the gravity dot, so a lone temperature reading that lands
                // on the same spot still shows as a ring around it.
                : <Circle key={`t${i}`} cx={x(run[0].t)} cy={yT(run[0].v)} r={5.5} fill="none" stroke={s.color} strokeWidth={1.5} opacity={0.8} />,
            )}
            {segments(s.gravity, maxGap).map((run, i) =>
              run.length > 1
                ? <Path key={`g${i}`} d={pathFor(run, yG)} stroke={s.color} strokeWidth={2.5} fill="none" />
                : <Circle key={`g${i}`} cx={x(run[0].t)} cy={yG(run[0].v)} r={3} fill={s.color} />,
            )}
          </React.Fragment>
        ))}

        {/* Index in the key: a step feed's pre- and post-feeding gravities
            share a timestamp, and both dots must render. */}
        {layout.manual.map((m, i) => (
          <Circle key={`m${i}-${m.t}`} cx={x(m.t)} cy={yG(m.v)} r={5} fill={MANUAL_COLOR} stroke="#fff" strokeWidth={1.5} />
        ))}
        {layout.manualTemps.map((m, i) => (
          <Circle key={`mt${i}-${m.t}`} cx={x(m.t)} cy={yT(m.v)} r={5.5} fill="none" stroke={MANUAL_COLOR} strokeWidth={2} />
        ))}
      </Svg>

      <View style={styles.legend}>
        {series.map((s) => (
          <View key={s.id} style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: s.color }]} />
            <AppText style={[styles.legendText, { color: theme.colors.muted }]}>{s.label} — gravity (solid), temperature °{unit} (dashed)</AppText>
          </View>
        ))}
        {layout.manual.length > 0 && (
          <View style={styles.legendItem}>
            <View style={[styles.swatch, styles.dot, { backgroundColor: MANUAL_COLOR }]} />
            <AppText style={[styles.legendText, { color: theme.colors.muted }]}>Journal gravity readings</AppText>
          </View>
        )}
        {layout.manualTemps.length > 0 && (
          <View style={styles.legendItem}>
            <View style={[styles.swatch, styles.dot, styles.ring, { borderColor: MANUAL_COLOR }]} />
            <AppText style={[styles.legendText, { color: theme.colors.muted }]}>Journal temperatures (°{unit})</AppText>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 14, lineHeight: 20, paddingVertical: 12, textAlign: 'center' },
  legend: { marginTop: 6, gap: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center' },
  swatch: { width: 14, height: 4, borderRadius: 2, marginRight: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  ring: { borderWidth: 2, backgroundColor: 'transparent' },
  legendText: { fontSize: 12, flexShrink: 1 },
});
