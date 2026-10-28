"use client";

import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { EXERCISES } from "@/data/library";
import type { Exercise, ExerciseCategory, Measure } from "@/data/types";
import { sortByRating } from "@/engine/ratings";
import { uid } from "@/lib/format";
import { useHistory } from "@/store/history";
import { useProgram } from "@/store/program";
import { RatingBadge } from "../RatingButtons";
import { Button, Modal, Toggle } from "../ui";

const CATS: { key: ExerciseCategory; label: string }[] = [
  { key: "main", label: "Asosiy" },
  { key: "warmup", label: "Qizish" },
  { key: "stretch", label: "Cho'zilish" },
];

function slug(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30);
}

function NewExerciseForm({ onCreated }: { onCreated: (id: string) => void }) {
  const add = useProgram((s) => s.addCustomExercise);
  const [nameUz, setNameUz] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [muscles, setMuscles] = useState("");
  const [measure, setMeasure] = useState<Measure>("reps");
  const [perSide, setPerSide] = useState(false);
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (nameUz.trim().length < 2) {
      setError("Mashq nomini kiriting.");
      return;
    }
    const id = `custom-${slug(nameEn || nameUz) || "mashq"}-${uid().slice(0, 6)}`;
    const ex: Exercise = {
      id,
      nameUz: nameUz.trim(),
      nameEn: nameEn.trim() || nameUz.trim(),
      category: "main",
      measure,
      muscles: muscles
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean),
      equipment: ["tana_vazni"],
      perSide,
      cues: [],
      mistakes: [],
      breathing: "",
      animation: { type: "svg", component: "default" },
    };
    add(ex);
    onCreated(id);
  };

  const input = "min-h-12 w-full rounded-2xl border border-border bg-surface-2 px-3 text-base";
  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block">
        <span className="mb-1 block text-sm text-muted">Nomi (o&apos;zbekcha)</span>
        <input className={input} value={nameUz} onChange={(e) => setNameUz(e.target.value)} />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm text-muted">Inglizcha nomi (video qidiruvi uchun)</span>
        <input className={input} value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm text-muted">Mushaklar (vergul bilan)</span>
        <input className={input} value={muscles} onChange={(e) => setMuscles(e.target.value)} />
      </label>
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-surface-2 p-1" role="radiogroup" aria-label="O'lchov">
        {(
          [
            ["reps", "Qaytarish"],
            ["time", "Vaqt"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={measure === k}
            onClick={() => setMeasure(k)}
            className={`min-h-11 rounded-xl font-medium ${measure === k ? "bg-surface shadow" : "text-muted"}`}
          >
            {l}
          </button>
        ))}
      </div>
      <Toggle label="Har tomonga alohida" checked={perSide} onChange={setPerSide} />
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" variant="primary" className="w-full">
        Yaratish va qo&apos;shish
      </Button>
    </form>
  );
}

export function ExercisePicker({
  open,
  onClose,
  onPick,
  title,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (id: string) => void;
  title: string;
}) {
  const custom = useProgram((s) => s.customExercises);
  const ratings = useHistory((s) => s.ratings);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<ExerciseCategory>("main");
  const [creating, setCreating] = useState(false);
  const all = useMemo(() => [...EXERCISES, ...Object.values(custom)], [custom]);
  // Yoqqan mashqlar tepada, yoqmaganlar pastda
  const list = sortByRating(
    all.filter(
      (e) =>
        e.category === cat &&
        (!q || `${e.nameUz} ${e.nameEn} ${e.muscles.join(" ")}`.toLowerCase().includes(q.toLowerCase())),
    ),
    (e) => e.id,
    ratings,
  );

  const pick = (id: string) => {
    onPick(id);
    setCreating(false);
    setQ("");
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={creating ? "Yangi mashq" : title}>
      {creating ? (
        <NewExerciseForm onCreated={pick} />
      ) : (
        <>
          <label className="relative block">
            <span className="sr-only">Qidirish</span>
            <Search aria-hidden size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Qidirish…"
              className="min-h-12 w-full rounded-2xl border border-white/10 bg-black/40 pl-10 pr-3 text-base text-text placeholder:text-muted/60 backdrop-blur-md focus:border-accent outline-none"
            />
          </label>
          <div className="mt-3 grid grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-white/[0.04] p-1 backdrop-blur-md" role="tablist">
            {CATS.map((c) => (
              <button
                key={c.key}
                type="button"
                role="tab"
                aria-selected={cat === c.key}
                onClick={() => setCat(c.key)}
                className={`min-h-11 rounded-xl text-sm font-semibold transition ${
                  cat === c.key ? "glass-btn-accent shadow-[0_0_12px_rgba(34,197,94,0.3)] text-white" : "text-muted hover:text-text hover:bg-white/[0.04]"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
          <ul className="mt-3 max-h-[50dvh] overflow-y-auto divide-y divide-white/5">
            {list.map((e) => (
              <li key={e.id}>
                <button type="button" onClick={() => pick(e.id)} className="flex min-h-14 w-full flex-col justify-center rounded-xl px-3 py-2 text-left hover:bg-white/[0.06] transition">
                  <span className="flex items-center gap-2 font-medium text-text">
                    {e.nameUz}
                    <RatingBadge exerciseId={e.id} />
                  </span>
                  <span className="text-sm text-muted">{e.muscles.join(" · ") || e.nameEn}</span>
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="py-6 text-center text-muted">Topilmadi</li>}
          </ul>
          <Button className="mt-3 w-full" onClick={() => setCreating(true)}>
            <Plus aria-hidden size={18} /> Yangi mashq yaratish
          </Button>
        </>
      )}
    </Modal>
  );
}
