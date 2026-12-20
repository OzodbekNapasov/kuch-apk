"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, Plus, Search } from "lucide-react";
import { EXERCISES } from "@/data/library";
import type { Exercise, ExerciseCategory, Measure } from "@/data/types";
import { sortByRating } from "@/engine/ratings";
import { uid } from "@/lib/format";
import { useHistory } from "@/store/history";
import { useProgram } from "@/store/program";
import { RatingBadge } from "../RatingButtons";
import { Button, Modal, SegmentedControl, Toggle } from "../ui";

const CATS: readonly { value: ExerciseCategory; label: string }[] = [
  { value: "main", label: "Asosiy" },
  { value: "warmup", label: "Qizish" },
  { value: "stretch", label: "Cho'zilish" },
];

const MEASURES: readonly { value: Measure; label: string }[] = [
  { value: "reps", label: "Qaytarish" },
  { value: "time", label: "Vaqt" },
];

function slug(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30);
}

function NewExerciseForm({
  defaultCategory,
  onCreated,
  onBack,
}: {
  defaultCategory: ExerciseCategory;
  onCreated: (id: string) => void;
  onBack: () => void;
}) {
  const add = useProgram((s) => s.addCustomExercise);
  const [nameUz, setNameUz] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [muscles, setMuscles] = useState("");
  const [category, setCategory] = useState<ExerciseCategory>(defaultCategory);
  const [measure, setMeasure] = useState<Measure>(defaultCategory === "main" ? "reps" : "time");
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
      category,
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

  const input =
    "min-h-11 w-full rounded-[12px] bg-[#2c2c2e] px-3.5 text-[15px] text-text placeholder:text-muted outline-none focus:ring-2 focus:ring-[#30d158]";
  return (
    <form onSubmit={submit} className="space-y-3.5">
      <button
        type="button"
        onClick={onBack}
        className="-ml-1.5 inline-flex min-h-9 items-center gap-0.5 rounded-[10px] px-1.5 text-[15px] font-medium text-[#0a84ff] hover:opacity-80"
      >
        <ChevronLeft aria-hidden size={19} /> Ro&apos;yxatga qaytish
      </button>
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-medium text-muted">Nomi (o&apos;zbekcha)</span>
        <input className={input} value={nameUz} onChange={(e) => setNameUz(e.target.value)} />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-medium text-muted">Inglizcha nomi (video qidiruvi uchun)</span>
        <input className={input} value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-medium text-muted">Mushaklar (vergul bilan)</span>
        <input className={input} value={muscles} onChange={(e) => setMuscles(e.target.value)} />
      </label>
      <SegmentedControl options={CATS} value={category} onChange={setCategory} ariaLabel="Kategoriya" />
      <SegmentedControl options={MEASURES} value={measure} onChange={setMeasure} ariaLabel="O'lchov" />
      <div className="rounded-[14px] bg-[#2c2c2e]/65 px-3.5 py-1">
        <Toggle label="Har tomonga alohida" checked={perSide} onChange={setPerSide} />
      </div>
      {error && (
        <p className="text-[13px] text-[#ff453a]" role="alert">
          {error}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <Button onClick={onBack}>Bekor qilish</Button>
        <Button type="submit" variant="primary">
          Yaratish
        </Button>
      </div>
    </form>
  );
}

export function ExercisePicker({
  open,
  onClose,
  onPick,
  title,
  defaultCategory = "main",
}: {
  open: boolean;
  onClose: () => void;
  onPick: (id: string) => void;
  title: string;
  defaultCategory?: ExerciseCategory;
}) {
  const custom = useProgram((s) => s.customExercises);
  const ratings = useHistory((s) => s.ratings);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<ExerciseCategory>(defaultCategory);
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

  const handleClose = () => {
    setCreating(false);
    setQ("");
    setCat(defaultCategory);
    onClose();
  };

  const pick = (id: string) => {
    onPick(id);
    handleClose();
  };

  return (
    <Modal open={open} onClose={handleClose} title={creating ? "Yangi mashq" : title}>
      {creating ? (
        <NewExerciseForm defaultCategory={cat} onCreated={pick} onBack={() => setCreating(false)} />
      ) : (
        <>
          <label className="relative block">
            <span className="sr-only">Qidirish</span>
            <Search aria-hidden size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Qidirish…"
              className="min-h-[42px] w-full rounded-[12px] bg-[#2c2c2e] pl-10 pr-3.5 text-[15px] text-text placeholder:text-muted outline-none focus:ring-2 focus:ring-[#30d158]"
            />
          </label>
          <div className="mt-3">
            <SegmentedControl options={CATS} value={cat} onChange={setCat} ariaLabel="Kategoriya" />
          </div>
          <ul className="mt-3 max-h-[50dvh] overflow-y-auto rounded-[16px] bg-[#2c2c2e]/55 divide-y-[0.5px] divide-border">
            {list.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => pick(e.id)}
                  className="flex min-h-[54px] w-full flex-col justify-center px-3.5 py-2 text-left transition-colors hover:bg-white/[0.06] active:bg-white/[0.1]"
                >
                  <span className="flex items-center gap-2 text-[15px] font-medium text-text">
                    {e.nameUz}
                    <RatingBadge exerciseId={e.id} />
                  </span>
                  <span className="text-[13px] text-muted">{e.muscles.join(" · ") || e.nameEn}</span>
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="py-6 text-center text-[14px] text-muted">Topilmadi</li>}
          </ul>
          <Button className="mt-3 w-full" onClick={() => setCreating(true)}>
            <Plus aria-hidden size={18} /> Yangi mashq yaratish
          </Button>
        </>
      )}
    </Modal>
  );
}
