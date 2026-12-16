"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  Check,
  Download,
  Edit3,
  KeyRound,
  LogOut,
  MessageSquareQuote,
  RefreshCw,
  Scale,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { CRITERIA } from "@/lib/constants";
import {
  computeRankings,
  extractAnonymousComments,
  generateResultsCsv,
} from "@/lib/scoring";
import { getSupabaseClient } from "@/lib/supabase";
import type { Dessert, VoteRecord } from "@/lib/types";

const SESSION_PIN_KEY = "dulce_novena_admin_pin";

export function AdminDashboard() {
  const [pinInput, setPinInput] = useState("");
  const [verifiedPin, setVerifiedPin] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(false);

  const [desserts, setDesserts] = useState<Dessert[]>([]);
  const [votes, setVotes] = useState<VoteRecord[]>([]);
  const [mode, setMode] = useState<"neon" | "supabase" | "local">("local");
  const [loadingData, setLoadingData] = useState(false);
  const [commentFilter, setCommentFilter] = useState<string>("all");

  // Edición rápida de postres
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editAuthor, setEditAuthor] = useState("");
  const [savingDessert, setSavingDessert] = useState(false);

  const loadData = useCallback(async (pin: string) => {
    setLoadingData(true);
    try {
      const [dessertsRes, votesRes] = await Promise.all([
        fetch("/api/desserts"),
        fetch("/api/votes", { headers: { "x-admin-pin": pin } }),
      ]);

      if (votesRes.status === 401) {
        setVerifiedPin(null);
        window.sessionStorage.removeItem(SESSION_PIN_KEY);
        return;
      }

      if (dessertsRes.ok) {
        const dData = (await dessertsRes.json()) as {
          desserts: Dessert[];
          mode: "neon" | "supabase" | "local";
        };
        setDesserts(dData.desserts);
        setMode(dData.mode);
      }

      if (votesRes.ok) {
        const vData = (await votesRes.json()) as { votes: VoteRecord[] };
        setVotes(vData.votes);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => {
      try {
        const saved = window.sessionStorage.getItem(SESSION_PIN_KEY);
        if (saved) {
          setVerifiedPin(saved);
          void loadData(saved);
        }
      } catch {
        // Ignorar
      }
    });
  }, [loadData]);

  // Suscripción en tiempo real (Supabase) o refresco automático cada 15s (Neon)
  useEffect(() => {
    if (!verifiedPin) return;
    const supabase = getSupabaseClient();
    if (supabase) {
      const channel = supabase
        .channel("admin-realtime-concurso")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "votes" },
          () => {
            void loadData(verifiedPin);
          }
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "desserts" },
          () => {
            void loadData(verifiedPin);
          }
        )
        .subscribe();

      return () => {
        void supabase.removeChannel(channel);
      };
    }

    if (mode === "neon") {
      const interval = window.setInterval(() => {
        void loadData(verifiedPin);
      }, 15000);
      return () => window.clearInterval(interval);
    }
  }, [verifiedPin, mode, loadData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setCheckingAuth(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinInput }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setAuthError(data.error ?? "PIN incorrecto");
        return;
      }
      const cleanPin = pinInput.trim();
      setVerifiedPin(cleanPin);
      try {
        window.sessionStorage.setItem(SESSION_PIN_KEY, cleanPin);
      } catch {
        // Ignorar
      }
      await loadData(cleanPin);
    } catch {
      setAuthError("Error de conexión al validar el PIN.");
    } finally {
      setCheckingAuth(false);
    }
  };

  const handleLogout = () => {
    setVerifiedPin(null);
    setPinInput("");
    try {
      window.sessionStorage.removeItem(SESSION_PIN_KEY);
    } catch {
      // Ignorar
    }
  };

  const rankings = useMemo(
    () => computeRankings(desserts, votes),
    [desserts, votes]
  );

  const anonymousComments = useMemo(
    () => extractAnonymousComments(desserts, votes),
    [desserts, votes]
  );

  const filteredComments = useMemo(() => {
    if (commentFilter === "all") return anonymousComments;
    return anonymousComments.filter((c) => c.dessertId === commentFilter);
  }, [anonymousComments, commentFilter]);

  const handleExportCsv = () => {
    const csv = generateResultsCsv(rankings, anonymousComments);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `resultados-dulce-novena-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const startEditing = (d: Dessert) => {
    setEditingId(d.id);
    setEditName(d.name);
    setEditAuthor(d.author);
  };

  const saveDessertEdit = async (id: string) => {
    if (!verifiedPin || !editName.trim()) return;
    setSavingDessert(true);
    try {
      const res = await fetch("/api/desserts", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-pin": verifiedPin,
        },
        body: JSON.stringify({
          id,
          name: editName.trim(),
          author: editAuthor.trim(),
        }),
      });
      if (res.ok) {
        setEditingId(null);
        await loadData(verifiedPin);
      }
    } finally {
      setSavingDessert(false);
    }
  };

  if (!verifiedPin) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl border border-gold/40 p-6 sm:p-8">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-wine/10 border border-wine/20 flex items-center justify-center mb-4">
            <KeyRound className="w-7 h-7 text-wine" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-wine text-center">
            Panel de Resultados
          </h1>
          <p className="text-sm text-[#6B5558] text-center mt-1 mb-6">
            Ingresa el PIN de administrador para ver el ranking y exportar los
            resultados.
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-pin"
                className="block text-xs font-semibold uppercase tracking-wider text-wine-dark mb-1.5"
              >
                PIN de acceso
              </label>
              <input
                id="admin-pin"
                type="password"
                inputMode="numeric"
                autoFocus
                placeholder="••••"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                className="w-full text-center tracking-[0.4em] text-xl font-bold rounded-2xl border border-[#DFD2C0] bg-cream/60 px-4 py-3.5 text-wine-dark focus:border-wine focus:bg-white focus:outline-none focus:ring-2 focus:ring-wine/20"
              />
            </div>

            {authError && (
              <p className="text-xs font-medium text-wine text-center bg-wine/10 rounded-xl py-2 px-3">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={checkingAuth || !pinInput.trim()}
              className="w-full py-3.5 rounded-2xl bg-wine hover:bg-wine-light text-white font-semibold shadow-md transition active:scale-[0.98] disabled:opacity-60"
            >
              {checkingAuth ? "Verificando..." : "Entrar al panel"}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A6467] hover:text-wine"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Volver a la votación
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const totalVotes = votes.length;
  const leader = rankings.find((r) => r.voteCount > 0);

  return (
    <div className="min-h-screen bg-cream pb-14">
      {/* Header Admin */}
      <header className="bg-gradient-to-r from-wine-dark via-wine to-wine-light text-white px-4 py-5 shadow-md">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-gold" />
              <h1 className="font-serif text-xl sm:text-2xl font-bold">
                Resultados · Dulce Novena
              </h1>
            </div>
            <p className="text-xs text-cream-soft/85 mt-0.5 flex items-center gap-2">
              <span>
                Modo:{" "}
                {mode === "neon"
                  ? "Neon Postgres (En vivo)"
                  : mode === "supabase"
                    ? "Supabase (Tiempo real)"
                    : "Local (JSON)"}
              </span>
              <span>•</span>
              <span>Desempate automático: Mayor promedio en Sabor</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Votación
            </Link>
            <button
              type="button"
              onClick={() => void loadData(verifiedPin)}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold transition"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingData ? "animate-spin" : ""}`}
              />
              Actualizar
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gold text-wine-dark hover:bg-gold-soft text-xs font-bold shadow transition"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar CSV
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title="Cerrar sesión admin"
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-black/20 hover:bg-black/30 text-xs font-medium transition"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 mt-6 space-y-6">
        {/* Resumen rápido */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl border border-[#EADFD0] p-4 flex items-center gap-3.5 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-wine/10 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-wine" />
            </div>
            <div>
              <p className="text-xs text-[#7A6467] font-medium">
                Total de votos recibidos
              </p>
              <p className="font-serif text-2xl font-bold text-wine-dark">
                {totalVotes}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EADFD0] p-4 flex items-center gap-3.5 shadow-sm sm:col-span-2">
            <div className="w-11 h-11 rounded-xl bg-gold-soft/70 flex items-center justify-center shrink-0">
              <Award className="w-6 h-6 text-gold-dark" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[#7A6467] font-medium">
                Líder actual (Promedio ponderado)
              </p>
              {leader ? (
                <p className="font-serif text-lg sm:text-xl font-bold text-pine truncate">
                  {leader.dessert.name}{" "}
                  <span className="font-sans text-sm font-bold text-wine">
                    ({leader.weightedScore.toFixed(2)} / 5.00)
                  </span>
                </p>
              ) : (
                <p className="text-sm text-[#7A6467]">
                  Aún no hay votos registrados
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Tabla de Ranking */}
        <section className="bg-white rounded-3xl border border-gold/30 shadow-md overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EFE5D7] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-lg sm:text-xl font-bold text-wine-dark flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-gold-dark" />
                Tabla de Ranking Oficial
              </h2>
              <p className="text-xs text-[#6E595C]">
                Ordenado por promedio ponderado (Sabor 40%, Textura 20%,
                Presentación 15%, Originalidad 15%, Repetir 10%).
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cream-soft/70 text-[11px] uppercase tracking-wider text-wine-dark border-b border-[#EADFD0]">
                  <th className="py-3 px-4 font-bold">#</th>
                  <th className="py-3 px-4 font-bold">Postre / Día</th>
                  <th className="py-3 px-3 font-bold text-center">Votos</th>
                  <th className="py-3 px-4 font-bold text-center">
                    Promedio Final
                  </th>
                  {CRITERIA.map((c) => (
                    <th
                      key={c.key}
                      className="py-3 px-3 font-semibold text-center hidden md:table-cell"
                    >
                      {c.label.split(" ")[0]}{" "}
                      <span className="text-[#7A6467]">({c.weightLabel})</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2E9DC] text-sm">
                {rankings.map((item) => {
                  const isFirst = item.rank === 1 && item.voteCount > 0;
                  return (
                    <tr
                      key={item.dessert.id}
                      className={isFirst ? "bg-gold-soft/20" : "hover:bg-cream/50"}
                    >
                      <td className="py-3.5 px-4 font-bold text-base">
                        {item.voteCount === 0 ? (
                          <span className="text-[#9D8A8D]">—</span>
                        ) : item.rank === 1 ? (
                          <span title="1er puesto">🥇</span>
                        ) : item.rank === 2 ? (
                          <span title="2do puesto">🥈</span>
                        ) : item.rank === 3 ? (
                          <span title="3er puesto">🥉</span>
                        ) : (
                          <span className="text-wine-dark">{item.rank}</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-wine-dark">
                          {item.dessert.name}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-0.5">
                          {item.dessert.author && (
                            <span className="text-xs text-[#7A6467]">
                              {item.dessert.author}
                            </span>
                          )}
                          {item.tieBrokenBySabor && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-pine/10 text-pine text-[11px] font-semibold">
                              <Scale className="w-3 h-3" />
                              Desempate por Sabor (
                              {item.averages.sabor.toFixed(2)})
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-center font-semibold text-[#4E3A3D]">
                        {item.voteCount}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-block px-3 py-1 rounded-full bg-wine text-white font-bold text-sm">
                          {item.voteCount > 0
                            ? item.weightedScore.toFixed(2)
                            : "0.00"}
                        </span>
                      </td>
                      {CRITERIA.map((c) => (
                        <td
                          key={c.key}
                          className="py-3.5 px-3 text-center text-[#5C4448] hidden md:table-cell"
                        >
                          {item.voteCount > 0
                            ? item.averages[c.key].toFixed(2)
                            : "—"}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Comentarios Anónimos para Premiación */}
        <section className="bg-white rounded-3xl border border-[#EADFD0] shadow-sm p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-lg sm:text-xl font-bold text-pine flex items-center gap-2">
                <MessageSquareQuote className="w-5 h-5 text-gold-dark" />
                Menciones Especiales (Anónimas)
              </h2>
              <p className="text-xs text-[#6E595C]">
                Comentarios listos para leer en voz alta el día de la
                premiación, sin revelar quién los escribió.
              </p>
            </div>

            <select
              aria-label="Filtrar comentarios por postre"
              value={commentFilter}
              onChange={(e) => setCommentFilter(e.target.value)}
              className="rounded-xl border border-[#DFD2C0] bg-cream/60 px-3 py-2 text-xs font-semibold text-wine-dark focus:border-wine focus:outline-none"
            >
              <option value="all">
                Todos los días ({anonymousComments.length})
              </option>
              {desserts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.dayLabel}
                </option>
              ))}
            </select>
          </div>

          {filteredComments.length === 0 ? (
            <p className="text-sm text-[#7A6467] py-6 text-center bg-cream/50 rounded-2xl">
              Todavía no hay comentarios registrados para este filtro.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredComments.map((c) => (
                <blockquote
                  key={c.id}
                  className="rounded-2xl bg-cream/70 border border-gold/30 p-4 flex flex-col justify-between gap-2"
                >
                  <p className="text-sm text-[#2B1B1E] italic">
                    “{c.comment}”
                  </p>
                  <footer className="text-[11px] font-semibold text-wine flex items-center justify-between">
                    <span>{c.dessertName}</span>
                    <span className="text-[#7A6467] font-normal">Anónimo</span>
                  </footer>
                </blockquote>
              ))}
            </div>
          )}
        </section>

        {/* Configuración rápida de Postres / Días */}
        <section className="bg-white rounded-3xl border border-[#EADFD0] shadow-sm p-5 space-y-3">
          <div>
            <h2 className="font-serif text-lg font-bold text-wine-dark flex items-center gap-2">
              <Edit3 className="w-4 h-4 text-wine" />
              Editar nombres de los 4 días / postres
            </h2>
            <p className="text-xs text-[#6E595C]">
              Personaliza el nombre de cada postre antes o durante las novenas.
            </p>
          </div>

          <div className="divide-y divide-[#F2E9DC]">
            {desserts.map((d) => {
              const isEditing = editingId === d.id;
              return (
                <div
                  key={d.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  {isEditing ? (
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Nombre del día / postre"
                        className="rounded-xl border border-wine/40 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-wine/20"
                      />
                      <input
                        type="text"
                        value={editAuthor}
                        onChange={(e) => setEditAuthor(e.target.value)}
                        placeholder="Equipo o responsable"
                        className="rounded-xl border border-[#DFD2C0] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-wine/20"
                      />
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-semibold text-wine-dark">
                        {d.name}
                      </p>
                      <p className="text-xs text-[#7A6467]">
                        {d.author || "Sin equipo asignado"}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center gap-2 shrink-0">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          disabled={savingDessert}
                          onClick={() => void saveDessertEdit(d.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-pine text-white text-xs font-semibold hover:bg-pine-light"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Guardar
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3 py-1.5 rounded-xl bg-cream-soft text-xs font-semibold text-[#5C4448]"
                        >
                          Cancelar
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEditing(d)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#DFD2C0] text-xs font-semibold text-wine-dark hover:bg-cream"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Editar
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
