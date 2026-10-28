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
    <div className="safe-top mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-4">
      <h1 className="text-center text-3xl font-bold">Mashg&apos;ulotni davom ettirasizmi?</h1>
      <div className="glass-card rounded-3xl p-5 text-center">
        <p className="text-lg font-semibold">{player.title}</p>
        <p className="text-muted">
          {formatDate(player.date)} · {progressPercent(player)}% bajarildi
        </p>
        <p className="mt-2 font-medium">{stepContext(step, player.blocks)}</p>
      </div>
      <Button
        variant="primary"
        size="xl"
        className="w-full"
        onClick={() => {
          unlockAudio(); // iOS: tegishdan keyin audio yoqiladi
          dispatch({ type: "restore", now: Date.now() });
          setLive(true);
        }}
      >
        <Play aria-hidden fill="currentColor" /> Davom ettirish
      </Button>
      <Button size="lg" className="w-full" onClick={() => setConfirm(true)}>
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
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-2xl font-bold">Faol mashg&apos;ulot yo&apos;q</h1>
        <p className="text-muted">Bosh sahifadan kunni tanlab &quot;Boshlash&quot;ni bosing.</p>
        <Link href="/" className="inline-flex min-h-14 items-center rounded-2xl bg-accent px-6 text-lg font-semibold text-accent-ink">
          Bosh sahifa
        </Link>
      </div>
    );
  }

  if (player.status === "finished") return <Summary player={player} />;
  if (!live) return <ResumeGate />;
  return <Player player={player} />;
}
