"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Gift,
  Lock,
  Sparkles,
  Star,
  TreePine,
} from "lucide-react";
import {
  CRITERIA,
  MAX_COMMENT_LENGTH,
  RATING_LABELS,
} from "@/lib/constants";
import type { CriterionKey, Dessert } from "@/lib/types";

interface VotingFormProps {
  initialDesserts: Dessert[];
}

type ScoresState = Record<CriterionKey, number | null>;

const INITIAL_SCORES: ScoresState = {
  sabor: null,
  textura: null,
  presentacion: null,
  originalidad: null,
  repetir: null,
};

const STORAGE_VOTER_KEY = "dulce_novena_voter";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function VotingForm({ initialDesserts }: VotingFormProps) {
  const activeDesserts = initialDesserts.filter((d) => d.active);
  const [desserts, setDesserts] = useState<Dessert[]>(activeDesserts);
  const [voterRaw, setVoterRaw] = useState("");
  const [dessertId, setDessertId] = useState(activeDesserts[0]?.id ?? "");
  const [scores, setScores] = useState<ScoresState>(INITIAL_SCORES);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedInfo, setSubmittedInfo] = useState<{
    dessertName: string;
    voterRaw: string;
    weightedPreview: string;
  } | null>(null);

  useEffect(() => {
    void Promise.resolve().then(() => {
      try {
        const savedVoter = window.localStorage.getItem(STORAGE_VOTER_KEY);
        if (savedVoter) {
          setVoterRaw(savedVoter);
        }
      } catch {
        // Ignorar si localStorage no está disponible
      }
    });
  }, []);

  // Refrescar lista de postres activos por si el admin los editó recientemente
  useEffect(() => {
    let mounted = true;
    fetch("/api/desserts")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { desserts?: Dessert[] } | null) => {
        if (!mounted || !data?.desserts) return;
        const actives = data.desserts.filter((d) => d.active);
        setDesserts(actives);
        if (actives.length > 0 && !actives.some((d) => d.id === dessertId)) {
          setDessertId(actives[0].id);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [dessertId]);

  const completedCount = CRITERIA.filter((c) => scores[c.key] !== null).length;
  const allRated = completedCount === CRITERIA.length;

  const handleSelectScore = (key: CriterionKey, value: number) => {
    setScores((prev) => ({ ...prev, [key]: value }));
    if (errorMsg) setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanVoter = voterRaw.trim();
    if (!EMAIL_REGEX.test(cleanVoter)) {
      setErrorMsg("Por favor ingresa un correo electrónico válido (ej: nombre@gmail.com).");
      return;
    }

    if (!dessertId) {
      setErrorMsg("Selecciona el día / postre que estás evaluando.");
      return;
    }

    if (!allRated) {
      setErrorMsg(
        `Faltan ${CRITERIA.length - completedCount} criterio(s) por calificar.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/votes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dessertId,
          voterRaw: cleanVoter,
          sabor: scores.sabor,
          textura: scores.textura,
          presentacion: scores.presentacion,
          originalidad: scores.originalidad,
          repetir: scores.repetir,
          comment: comment.trim(),
        }),
      });

      const data = (await res.json()) as { error?: string };

      if (!res.ok) {
        setErrorMsg(
          data.error ?? "No pudimos registrar tu voto. Intenta de nuevo."
        );
        return;
      }

      try {
        window.localStorage.setItem(STORAGE_VOTER_KEY, cleanVoter);
      } catch {
        // Ignorar
      }

      const weighted = CRITERIA.reduce(
        (acc, c) => acc + (scores[c.key] ?? 0) * c.weight,
        0
      );
      const selectedDessert = desserts.find((d) => d.id === dessertId);

      setSubmittedInfo({
        dessertName: selectedDessert?.name ?? dessertId,
        voterRaw: cleanVoter,
        weightedPreview: weighted.toFixed(2),
      });
    } catch {
      setErrorMsg("Error de conexión. Verifica tu red e intenta nuevamente.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetForAnother = () => {
    setSubmittedInfo(null);
    setScores(INITIAL_SCORES);
    setComment("");
    setErrorMsg(null);
  };

  if (submittedInfo) {
    return (
      <div className="w-full max-w-md mx-auto bg-white rounded-3xl shadow-xl border border-gold/40 p-6 sm:p-8 text-center relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-wine via-gold to-pine" />
        <div className="mx-auto w-16 h-16 rounded-full bg-pine/10 border border-pine/20 flex items-center justify-center mb-4 animate-float-slow">
          <CheckCircle2 className="w-9 h-9 text-pine" />
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-soft/60 text-gold-dark text-xs font-semibold mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          ¡Voto navideño registrado!
        </div>
        <h2 className="font-serif text-2xl font-bold text-wine mb-2">
          ¡Gracias por participar, {submittedInfo.voterRaw}!
        </h2>
        <p className="text-sm text-[#5C4448] mb-5">
          Tu calificación para{" "}
          <span className="font-semibold text-wine-dark">
            {submittedInfo.dessertName}
          </span>{" "}
          se guardó correctamente.
        </p>

        <div className="bg-cream rounded-2xl p-4 border border-gold/30 mb-6">
          <p className="text-xs uppercase tracking-wider text-pine font-semibold mb-1">
            Tu puntaje ponderado otorgado
          </p>
          <p className="font-serif text-3xl font-bold text-wine">
            {submittedInfo.weightedPreview}{" "}
            <span className="text-base font-sans font-medium text-[#6B5558]">
              / 5.00
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetForAnother}
          className="w-full py-3.5 px-5 rounded-2xl bg-pine hover:bg-pine-light text-white font-semibold text-base shadow-md transition active:scale-[0.98] flex items-center justify-center gap-2"
        >
          <Gift className="w-5 h-5 text-gold-soft" />
          Calificar otro día / postre
        </button>

        <p className="mt-4 text-xs text-[#7A6467]">
          ¡Felices novenas y que gane el mejor postre!
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-lg mx-auto space-y-4 pb-8"
      noValidate
    >
      {/* Tarjeta de identificación y selección de postre */}
      <section className="bg-white rounded-3xl shadow-md border border-gold/30 p-5 space-y-4">
        <div>
          <label
            htmlFor="voter-input"
            className="block text-sm font-semibold text-wine-dark mb-1.5"
          >
            Tu correo electrónico <span className="text-wine">*</span>
          </label>
          <input
            id="voter-input"
            type="email"
            inputMode="email"
            required
            autoComplete="email"
            placeholder="Ej: tu.correo@gmail.com"
            value={voterRaw}
            onChange={(e) => {
              setVoterRaw(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            className="w-full rounded-2xl border border-[#DFD2C0] bg-cream/60 px-4 py-3.5 text-base text-[#2B1B1E] placeholder:text-[#9D8A8D] focus:border-wine focus:bg-white focus:outline-none focus:ring-2 focus:ring-wine/20 transition"
          />
          <p className="mt-1 text-xs text-[#7A6467]">
            Solo se permite 1 voto por correo para cada postre.
          </p>
        </div>

        <div>
          <label
            htmlFor="dessert-select"
            className="block text-sm font-semibold text-wine-dark mb-1.5"
          >
            Día / Postre a evaluar <span className="text-wine">*</span>
          </label>
          <div className="relative">
            <select
              id="dessert-select"
              value={dessertId}
              onChange={(e) => {
                setDessertId(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              className="w-full appearance-none rounded-2xl border border-[#DFD2C0] bg-cream/60 px-4 py-3.5 pr-10 text-base font-medium text-[#2B1B1E] focus:border-wine focus:bg-white focus:outline-none focus:ring-2 focus:ring-wine/20 transition"
            >
              {desserts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-5 h-5 text-wine pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>
      </section>

      {/* Progreso rápido */}
      <div className="flex items-center justify-between px-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-pine flex items-center gap-1.5">
          <TreePine className="w-4 h-4" />
          Califica del 1 al 5
        </span>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-gold-soft/70 text-gold-dark">
          {completedCount} / {CRITERIA.length} completados
        </span>
      </div>

      {/* 5 Criterios con botones táctiles grandes */}
      <div className="space-y-3">
        {CRITERIA.map((criterion, index) => {
          const selected = scores[criterion.key];
          return (
            <section
              key={criterion.key}
              className={`bg-white rounded-3xl shadow-sm border p-4 sm:p-5 transition ${
                selected !== null
                  ? "border-gold/60 ring-1 ring-gold/20"
                  : "border-[#EADFD0]"
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <h3 className="font-semibold text-base text-wine-dark leading-snug">
                    {index + 1}. {criterion.label}
                  </h3>
                  <p className="text-xs text-[#6E595C] mt-0.5">
                    {criterion.description}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-bold px-2.5 py-1 rounded-full bg-pine/10 text-pine">
                  {criterion.weightLabel}
                </span>
              </div>

              <div
                className="grid grid-cols-5 gap-2"
                role="radiogroup"
                aria-label={criterion.label}
              >
                {[1, 2, 3, 4, 5].map((value) => {
                  const isActive = selected === value;
                  const isFilled = selected !== null && value <= selected;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      aria-label={`${value} de 5`}
                      onClick={() => handleSelectScore(criterion.key, value)}
                      className={`h-14 rounded-2xl border font-bold text-base flex flex-col items-center justify-center gap-0.5 transition active:scale-95 select-none ${
                        isActive
                          ? "bg-wine text-white border-wine shadow-md"
                          : isFilled
                            ? "bg-gold-soft/60 text-wine-dark border-gold"
                            : "bg-cream/70 text-[#5D474A] border-[#E4D7C5] hover:border-gold"
                      }`}
                    >
                      <Star
                        className={`w-4 h-4 ${
                          isActive
                            ? "fill-gold text-gold"
                            : isFilled
                              ? "fill-gold text-gold-dark"
                              : "text-[#B5A3A6]"
                        }`}
                      />
                      <span className="leading-none">{value}</span>
                    </button>
                  );
                })}
              </div>

              {selected !== null && (
                <p className="mt-2 text-right text-xs font-medium text-wine">
                  {RATING_LABELS[selected]}
                </p>
              )}
            </section>
          );
        })}
      </div>

      {/* Comentario opcional */}
      <section className="bg-white rounded-3xl shadow-sm border border-[#EADFD0] p-5">
        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor="comment-input"
            className="text-sm font-semibold text-wine-dark"
          >
            Comentario o mención especial{" "}
            <span className="font-normal text-[#7A6467]">(opcional)</span>
          </label>
          <span
            className={`text-xs font-medium ${
              comment.length >= MAX_COMMENT_LENGTH
                ? "text-wine font-bold"
                : "text-[#7A6467]"
            }`}
          >
            {comment.length}/{MAX_COMMENT_LENGTH}
          </span>
        </div>
        <textarea
          id="comment-input"
          rows={2}
          maxLength={MAX_COMMENT_LENGTH}
          placeholder="Ej: ¡El toque de canela estuvo increíble!"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          className="w-full rounded-2xl border border-[#DFD2C0] bg-cream/60 px-4 py-3 text-sm text-[#2B1B1E] placeholder:text-[#9D8A8D] focus:border-wine focus:bg-white focus:outline-none focus:ring-2 focus:ring-wine/20 resize-none transition"
        />
        <p className="mt-1 text-[11px] text-[#7A6467]">
          Se mostrará de forma anónima el día de la premiación.
        </p>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl bg-wine/10 border border-wine/30 p-3.5 text-sm text-wine-dark font-medium"
        >
          <AlertCircle className="w-5 h-5 text-wine shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Botón de envío */}
      <button
        type="submit"
        disabled={submitting}
        className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-wine to-wine-dark hover:from-wine-light hover:to-wine text-white font-bold text-base shadow-lg shadow-wine/25 transition active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
      >
        <Sparkles className="w-5 h-5 text-gold-soft" />
        {submitting ? "Guardando calificación..." : "Enviar mi calificación"}
      </button>

      <div className="pt-2 text-center">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A6467] hover:text-wine transition"
        >
          <Lock className="w-3.5 h-3.5" />
          Panel de resultados y admin
        </Link>
      </div>
    </form>
  );
}
