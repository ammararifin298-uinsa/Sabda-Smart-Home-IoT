"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SensorReading } from "@/types/sabda";
import { formatTimeShort } from "@/lib/time";

interface SensorChartProps {
  readings: SensorReading[];
  mode: "combined" | "temperature" | "humidity";
  height?: number;
}

interface ChartDatum {
  time: string;
  temperature: number | null;
  humidity: number | null;
}

function formatChartAxisLabel(iso: string, multiDay: boolean): string {
  if (!multiDay) return formatTimeShort(iso);
  try {
    return new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
    }).format(new Date(iso));
  } catch {
    return formatTimeShort(iso);
  }
}

export function SensorChart({
  readings,
  mode,
  height = 220,
}: SensorChartProps) {
  const multiDay =
    readings.length >= 2 &&
    Math.abs(
      new Date(readings[readings.length - 1].timestamp).getTime() -
        new Date(readings[0].timestamp).getTime()
    ) >
      26 * 60 * 60 * 1000;

  const data: ChartDatum[] = readings.map((r) => ({
    time: formatChartAxisLabel(r.timestamp, multiDay),
    temperature: r.temperature,
    humidity: r.humidity,
  }));

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
        >
          <defs>
            <linearGradient id="tempAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.01} />
            </linearGradient>
            <linearGradient id="humAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#7C5CFF" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#7C5CFF" stopOpacity={0.01} />
            </linearGradient>
          </defs>

          <CartesianGrid
            strokeDasharray="4 4"
            stroke="#E4E9F2"
            vertical={false}
          />
          <XAxis
            dataKey="time"
            tick={{ fontSize: 11, fill: "#64708A" }}
            axisLine={{ stroke: "#E4E9F2" }}
            tickLine={false}
            minTickGap={24}
          />

          {(mode === "combined" || mode === "temperature") && (
            <YAxis
              yAxisId="temp"
              domain={[24, 33]}
              tick={{ fontSize: 11, fill: "#64708A" }}
              axisLine={false}
              tickLine={false}
              unit="°"
            />
          )}

          {mode === "combined" && (
            <YAxis
              yAxisId="hum"
              orientation="right"
              domain={[40, 85]}
              tick={{ fontSize: 11, fill: "#64708A" }}
              axisLine={false}
              tickLine={false}
              unit="%"
            />
          )}

          {mode === "humidity" && (
            <YAxis
              yAxisId="hum"
              domain={[40, 85]}
              tick={{ fontSize: 11, fill: "#64708A" }}
              axisLine={false}
              tickLine={false}
              unit="%"
            />
          )}

          <Tooltip
            contentStyle={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #E4E9F2",
              borderRadius: "12px",
              boxShadow:
                "0 6px 18px -4px rgba(11, 31, 75, 0.08), 0 2px 6px -2px rgba(11, 31, 75, 0.04)",
              fontSize: "12px",
              color: "#0B1F4B",
            }}
            labelStyle={{ fontWeight: 600, color: "#0B1F4B", marginBottom: 4 }}
            formatter={(value, name) => {
              if (value === null || value === undefined) return ["-", String(name)];
              if (name === "temperature") return [`${value} °C`, "Suhu"];
              return [`${value} %RH`, "Kelembapan"];
            }}
          />

          {(mode === "combined" || mode === "temperature") && (
            <Area
              yAxisId="temp"
              type="monotone"
              dataKey="temperature"
              name="temperature"
              stroke="#06B6D4"
              strokeWidth={2}
              fill="url(#tempAreaGrad)"
              dot={false}
              activeDot={{ r: 4, fill: "#06B6D4", stroke: "#FFFFFF", strokeWidth: 2 }}
              connectNulls
            />
          )}

          {(mode === "combined" || mode === "humidity") && (
            <Area
              yAxisId="hum"
              type="monotone"
              dataKey="humidity"
              name="humidity"
              stroke="#7C5CFF"
              strokeWidth={2}
              fill="url(#humAreaGrad)"
              dot={false}
              activeDot={{ r: 4, fill: "#7C5CFF", stroke: "#FFFFFF", strokeWidth: 2 }}
              connectNulls
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
