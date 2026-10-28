"use client";

import type { ComponentProps, ReactNode } from "react";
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

const AXIS = { stroke: "var(--muted)", fontSize: 12, tickLine: false, axisLine: false } as const;

function TipBox({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-3 py-2 text-sm shadow-lg">
      <div className="text-muted">{title}</div>
      <div className="font-bold tabular">{value}</div>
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

/** Bitta seriyali chiziqli grafik (sarlavha seriyani nomlaydi — legend kerak emas). */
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
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" opacity={0.6} />
          <XAxis dataKey="x" {...AXIS} tickFormatter={tickFormat} minTickGap={24} />
          <YAxis {...AXIS} width={44} domain={domain ?? ["auto", "auto"]} allowDecimals tickFormatter={yTickFormat} />
          <Tooltip
            content={makeTip(format, labelFormat)}
            cursor={{ stroke: "var(--muted)", strokeDasharray: "4 4" }}
          />
          <Line
            type="monotone"
            dataKey="y"
            stroke="var(--chart)"
            strokeWidth={2}
            dot={{ r: 4, fill: "var(--chart)", stroke: "var(--surface)", strokeWidth: 2 }}
            activeDot={{ r: 6, fill: "var(--chart)", stroke: "var(--surface)", strokeWidth: 2 }}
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
        <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }} barCategoryGap={4}>
          <CartesianGrid vertical={false} stroke="var(--border)" opacity={0.6} />
          <XAxis dataKey="x" {...AXIS} tickFormatter={tickFormat} interval="preserveStartEnd" />
          <YAxis {...AXIS} width={44} allowDecimals={false} />
          <Tooltip content={makeTip(format, labelFormat)} cursor={{ fill: "var(--surface-2)" }} />
          <Bar dataKey="y" fill="var(--chart)" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Grafik ostida jadval ko'rinishi (rangga bog'liq bo'lmagan kirish imkoniyati). */
export function TableView({ rows, head }: { rows: [string, ReactNode][]; head: [string, string] }) {
  if (!rows.length) return null;
  return (
    <details className="mt-2 text-sm">
      <summary className="min-h-11 cursor-pointer py-2 text-muted">Jadval ko&apos;rinishi</summary>
      <table className="w-full">
        <thead>
          <tr className="text-left text-muted">
            <th className="py-1 font-medium">{head[0]}</th>
            <th className="py-1 text-right font-medium">{head[1]}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([a, b], i) => (
            <tr key={i} className="border-t border-border">
              <td className="py-1.5">{a}</td>
              <td className="py-1.5 text-right tabular">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
