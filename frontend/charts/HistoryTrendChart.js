import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

import { useTheme } from "../utils/theme";

export default function HistoryTrendChart({ data }) {
  const { isDark } = useTheme();

  return (
    <div className="theme-panel p-6">
      <p className="theme-accent text-xs uppercase tracking-[0.35em]">History trends</p>
      <h2 className="mt-2 font-display text-3xl">Average credibility over time</h2>
      <div className="mt-6 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="scoreFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#0f766e" stopOpacity={0.42} />
                <stop offset="100%" stopColor="#0f766e" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={isDark ? "rgba(255,255,255,0.12)" : "#dfe6e8"} strokeDasharray="4 4" />
            <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fill: isDark ? "#cbd5e1" : "#51636d" }} />
            <YAxis tickLine={false} axisLine={false} domain={[0, 100]} tick={{ fill: isDark ? "#cbd5e1" : "#51636d" }} />
            <Tooltip
              contentStyle={{
                backgroundColor: isDark ? "#12203c" : "#ffffff",
                border: "none",
                borderRadius: "18px",
                color: isDark ? "#f8fbff" : "#10222f"
              }}
            />
            <Area type="monotone" dataKey="averageScore" stroke="#0f766e" fill="url(#scoreFill)" strokeWidth={3} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
