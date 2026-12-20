"use client";

import type { ComponentProps, ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";

const AXIS = { stroke: "#8e8e93", fontSize: 12, tickLine: false, axisLine: false } as const;

function TipBox({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-[12px] border-[0.5px] border-white/[0.14] bg-[#2c2c2e]/95 px-3 py-2 text-[13px] shadow-[0_8px_24px_rgba(0,0,0,0.5)] backdrop-blur-xl">
      <div className="text-muted">{title}</div>
      <div className="font-semibold text-text tabular">{value}</div>
    </div>
  );
}

function makeTip(format: (v: number) => string, labelFormat: (l: string) => string) {
  return function Tip({ active, payload, label }: TooltipContentProps<ValueType, NameType>) {
    if (!active || !payload?.length) return null;
    return <TipBox title={labelFormat(String(label))} value={format(Number(payload[0].value))} />;
  };
}

export interface Point {
  x: string;
  y: number;
}

/** Bitta seriyali chiziqli grafik (Apple Health uslubi). */
export function SimpleLine({
  data,
  format,
  labelFormat = (l) => l,
  tickFormat = (l) => l,
  domain,
  yTickFormat,
}: {
  data: Point[];
  format: (v: number) => string;
  labelFormat?: (l: string) => string;
  tickFormat?: (l: string) => string;
  domain?: ComponentProps<typeof YAxis>["domain"];
  yTickFormat?: (v: number) => string;
}) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid vertical={false} stroke="rgba(255, 255, 255, 0.08)" strokeDasharray="0" />
          <XAxis dataKey="x" {...AXIS} tickFormatter={tickFormat} minTickGap={24} />
          <YAxis {...AXIS} width={44} domain={domain ?? ["auto", "auto"]} allowDecimals tickFormatter={yTickFormat} />
          <Tooltip
            content={makeTip(format, labelFormat)}
            cursor={{ stroke: "#8e8e93", strokeDasharray: "3 3", strokeOpacity: 0.6 }}
          />
          <Line
            type="monotone"
            dataKey="y"
            stroke="#30d158"
            strokeWidth={2.5}
            dot={{ r: 4, fill: "#30d158", stroke: "#1c1c1e", strokeWidth: 2 }}
            activeDot={{ r: 6, fill: "#30d158", stroke: "#1c1c1e", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SimpleBars({
  data,
  format,
  labelFormat = (l) => l,
  tickFormat = (l) => l,
}: {
  data: Point[];
  format: (v: number) => string;
  labelFormat?: (l: string) => string;
  tickFormat?: (l: string) => string;
}) {
  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }} barCategoryGap={6}>
          <CartesianGrid vertical={false} stroke="rgba(255, 255, 255, 0.08)" />
          <XAxis dataKey="x" {...AXIS} tickFormatter={tickFormat} interval="preserveStartEnd" />
          <YAxis {...AXIS} width={44} allowDecimals={false} />
          <Tooltip content={makeTip(format, labelFormat)} cursor={{ fill: "rgba(255, 255, 255, 0.05)" }} />
          <Bar dataKey="y" fill="#30d158" radius={[6, 6, 0, 0]} maxBarSize={32} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Grafik ostida jadval ko'rinishi (rangga bog'liq bo'lmagan kirish imkoniyati). */
export function TableView({ rows, head }: { rows: [string, ReactNode][]; head: [string, string] }) {
  if (!rows.length) return null;
  return (
    <details className="group mt-2 text-[14px]">
      <summary className="flex min-h-10 cursor-pointer items-center justify-between py-2 font-medium text-[#0a84ff]">
        <span>Jadval ko&apos;rinishi</span>
        <ChevronRight aria-hidden size={16} className="text-muted transition-transform duration-200 group-open:rotate-90" />
      </summary>
      <table className="w-full">
        <thead>
          <tr className="text-left text-[13px] text-muted">
            <th className="py-1.5 font-medium">{head[0]}</th>
            <th className="py-1.5 text-right font-medium">{head[1]}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([a, b], i) => (
            <tr key={i} className="border-t-[0.5px] border-border">
              <td className="py-2 text-text">{a}</td>
              <td className="py-2 text-right font-medium text-text tabular">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
