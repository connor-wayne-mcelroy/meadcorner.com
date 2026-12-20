import { AppText } from '@/components/ui/Typography';
import { useAppTheme } from '@/theme';
import React, { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { trend, type Point } from './trend';

export function TrendChart({
  points,
  precision,
  suffix = '',
  color,
}: {
  points: Point[];
  precision: number;
  suffix?: string;
  color: string;
}) {
  const { colors } = useAppTheme();
  const [width, setWidth] = useState(0);
  const chart = trend(points, width, precision);
  if (!chart) return <AppText variant="caption">No readings yet.</AppText>;
  const { ordered, last, x, y, left, right, scale, labels, path } = chart;
  const value = (n: number) => n.toFixed(precision) + suffix;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: 6,
        }}
      >
        <AppText variant="metric" style={{ color }}>
          {value(last.v)}
        </AppText>
        <AppText variant="caption">
          {ordered.length === 1
            ? '1 reading'
            : ordered.length + ' readings · ' + value(chart.low) + ' – ' + value(chart.high)}
        </AppText>
      </View>
      {width > 90 && ordered.length > 1 && (
        <Svg
          width={width}
          height={190}
          accessibilityLabel={'First ' + value(chart.first.v) + ', latest ' + value(last.v)}
        >
          {scale.map((v) => (
            <React.Fragment key={v}>
              <Line x1={left} x2={right} y1={y(v)} y2={y(v)} stroke={colors.divider} />
              <SvgText x={left - 8} y={y(v) + 4} textAnchor="end" fontSize={11} fill={colors.muted}>
                {value(v)}
              </SvgText>
            </React.Fragment>
          ))}
          {labels.map(({ t, label }) => (
            <SvgText
              key={t}
              x={x(t)}
              y={179}
              textAnchor={
                labels.length === 1
                  ? 'middle'
                  : t === last.t
                    ? 'end'
                    : t === chart.first.t
                      ? 'start'
                      : 'middle'
              }
              fontSize={11}
              fill={colors.muted}
            >
              {label}
            </SvgText>
          ))}
          <Path d={path} stroke={color} strokeWidth={2.5} strokeLinejoin="round" fill="none" />
          {ordered.length < 24 &&
            ordered.map(({ t, v }, i) => <Circle key={i} cx={x(t)} cy={y(v)} r={3} fill={color} />)}
          <Circle
            cx={x(last.t)}
            cy={y(last.v)}
            r={5}
            fill={color}
            stroke={colors.background}
            strokeWidth={2}
          />
        </Svg>
      )}
    </View>
  );
}
