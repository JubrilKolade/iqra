import React from 'react';
import { View, Text, Dimensions } from 'react-native';
import Svg, { Rect, G, Line, Text as SvgText } from 'react-native-svg';
import { C, FONTS, LIGHT_COLORS, DARK_COLORS } from '@/utils/theme';
import { useAppTheme } from '@/hooks/useAppTheme';

const { width } = Dimensions.get('window');
const CHART_WIDTH = width - 48; // Padding
const CHART_HEIGHT = 120;
const BAR_WIDTH = 20;
const BAR_GAP = (CHART_WIDTH - (BAR_WIDTH * 7)) / 8;

interface ActivityChartProps {
  activities: { date: string; count: number }[];
}

export const ActivityChart = ({ activities }: ActivityChartProps) => {
  const { colors, isDarkMode } = useAppTheme();
  const maxCount = Math.max(...activities.map(a => a.count), 1);
  const today = new Date();
  
  const last7Days = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(today.getDate() - (6 - i));
    const dateStr = d.toISOString().split('T')[0];
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' })[0];
    const activity = activities.find(a => a.date === dateStr);
    return {
      day: dayName,
      date: dateStr,
      count: activity ? activity.count : 0,
    };
  });

  return (
    <View className="bg-bg-card border border-green-dim rounded-2xl p-5 mb-6">
      <Text className="text-text-muted text-[10px] uppercase tracking-widest mb-4">Last 7 Days Activity</Text>
      
      <View className="items-center">
        <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
          {/* Baseline */}
          <Line 
            x1="0" y1={CHART_HEIGHT - 20} 
            x2={CHART_WIDTH} y2={CHART_HEIGHT - 20} 
            stroke={colors.greenDim} 
            strokeWidth="1" 
          />

          {last7Days.map((d, i) => {
            const barHeight = (d.count / maxCount) * (CHART_HEIGHT - 40);
            const x = BAR_GAP + i * (BAR_WIDTH + BAR_GAP);
            const y = CHART_HEIGHT - 20 - barHeight;
            const isToday = i === 6;

            return (
              <G key={d.date}>
                {/* Bar */}
                <Rect
                  x={x}
                  y={y}
                  width={BAR_WIDTH}
                  height={barHeight}
                  rx="4"
                  fill={isToday ? colors.gold : colors.greenMid}
                  opacity={d.count > 0 ? 1 : 0.1}
                />
                
                {/* Day Label */}
                <SvgText
                  x={x + BAR_WIDTH / 2}
                  y={CHART_HEIGHT - 5}
                  fontSize="10"
                  fill={isToday ? colors.gold : colors.textMuted}
                  textAnchor="middle"
                  fontFamily={FONTS.mono}
                >
                  {d.day}
                </SvgText>
              </G>
            );
          })}
        </Svg>
      </View>
    </View>
  );
};