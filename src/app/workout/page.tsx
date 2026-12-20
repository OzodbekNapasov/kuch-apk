"use client";

import Link from "next/link";
import { useState } from "react";
import { Play } from "lucide-react";
import { Player } from "@/components/workout/Player";
import { Summary } from "@/components/workout/Summary";
import { Button, ConfirmDialog, Skeleton } from "@/components/ui";
import { progressPercent } from "@/engine/player";
import { unlockAudio } from "@/lib/audio";
import { formatDate } from "@/lib/date";
import { stepContext } from "@/lib/format";
import { useActive } from "@/store/activeSession";
import { useHydrated } from "@/store/hydration";

function ResumeGate() {
  const player = useActive((s) => s.player)!;
  const dispatch = useActive((s) => s.dispatch);
  const setLive = useActive((s) => s.setLive);
  const clear = useActive((s) => s.clear);
  const [confirm, setConfirm] = useState(false);
  const step = player.steps[player.currentStepIndex];
  return (
    <div className="safe-top mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-5">
      <h1 className="text-center text-[28px] font-bold leading-tight tracking-[-0.025em] text-text">
        Mashg&apos;ulotni davom ettirasizmi?
      </h1>
      <div className="ios-card rounded-[20px] p-5 text-center">
        <p className="text-[18px] font-semibold text-text">{player.title}</p>
        <p className="mt-1 text-[14px] text-muted tabular">
          {formatDate(player.date)} · {progressPercent(player)}% bajarildi
        </p>
        <p className="mt-2 text-[15px] font-medium text-[#30d158]">{step ? stepContext(step, player.blocks) : ""}</p>
      </div>
      <Button
        variant="primary"
        size="xl"
        pill
        className="w-full"
        onClick={() => {
          unlockAudio(); // iOS: tegishdan keyin audio yoqiladi
          dispatch({ type: "restore", now: Date.now() });
          setLive(true);
        }}
      >
        <Play aria-hidden size={20} fill="currentColor" /> Davom ettirish
      </Button>
      <Button size="lg" pill className="w-full" onClick={() => setConfirm(true)}>
        Bekor qilish
      </Button>
      <ConfirmDialog
        open={confirm}
        title="Mashg'ulot bekor qilinsinmi?"
        message="Kiritilgan natijalar saqlanmaydi."
        confirmLabel="Bekor qilish"
        cancelLabel="Ortga"
        danger
        onCancel={() => setConfirm(false)}
        onConfirm={clear}
      />
    </div>
  );
}

export default function WorkoutPage() {
  const hydrated = useHydrated();
  const player = useActive((s) => s.player);
  const live = useActive((s) => s.live);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-xl space-y-4 p-4">
        <Skeleton className="h-16" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!player) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-5 text-center">
        <h1 className="text-[24px] font-bold tracking-[-0.02em] text-text">Faol mashg&apos;ulot yo&apos;q</h1>
        <p className="text-[15px] text-muted">Bosh sahifadan kunni tanlab &quot;Boshlash&quot;ni bosing.</p>
        <Link
          href="/"
          className="ios-press inline-flex min-h-[50px] items-center rounded-full bg-[#30d158] px-7 text-[16px] font-semibold text-black shadow-[inset_0_0.5px_0_rgba(255,255,255,0.35)] hover:brightness-105"
        >
          Bosh sahifa
        </Link>
      </div>
    );
  }

  if (player.status === "finished") return <Summary player={player} />;
  if (!live) return <ResumeGate />;
  return <Player player={player} />;
}
