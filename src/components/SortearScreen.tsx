import { useState, useEffect } from 'react';
import {
  db,
  doc,
  onSnapshot,
  updateDoc,
} from '../firebase';
import type { User } from 'firebase/auth';

interface RoomOption {
  id: string;
  text: string;
}

interface RoomData {
  id: string;
  titulo: string;
  opcoes: RoomOption[];
  resultado: string | null;
  criadorId: string;
}

interface SortearScreenProps {
  salaId: string;
  currentUser: User | null;
}

export default function SortearScreen({ salaId, currentUser }: SortearScreenProps) {
  const [room, setRoom] = useState<RoomData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState<number>(-1);
  const [newOpcaoText, setNewOpcaoText] = useState('');

  // Listener em tempo real no documento da sala
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'salas', salaId), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setRoom({
          id: snap.id,
          titulo: data.titulo,
          opcoes: data.opcoes || [],
          resultado: data.resultado ?? null,
          criadorId: data.criadorId || '',
        });
        setNotFound(false);
      } else {
        setNotFound(true);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [salaId]);

  const handleAddOpcao = async () => {
    const text = newOpcaoText.trim();
    if (!text || !room) return;

    if (room.opcoes.some((o) => o.text.toLowerCase() === text.toLowerCase())) {
      alert('Esta opção já existe!');
      return;
    }

    const novaOpcao = { id: crypto.randomUUID(), text };
    try {
      await updateDoc(doc(db, 'salas', salaId), {
        opcoes: [...room.opcoes, novaOpcao],
      });
      setNewOpcaoText('');
    } catch (err) {
      console.error('Erro ao adicionar opção:', err);
    }
  };

  const handleSortear = async () => {
    if (!room || room.opcoes.length === 0 || spinning) return;

    setSpinning(true);

    const totalTicks = 15; // número de ciclos da "roleta"
    const intervalMs = 100; // velocidade da alternância (1.5s / 15 = 100ms)
    let tick = 0;

    const interval = setInterval(async () => {
      setHighlightIndex(tick % room.opcoes.length);
      tick++;

      if (tick >= totalTicks) {
        clearInterval(interval);

        // Escolher aleatoriamente
        const winnerIdx = Math.floor(Math.random() * room.opcoes.length);
        setHighlightIndex(winnerIdx);

        // Salvar no Firestore
        try {
          await updateDoc(doc(db, 'salas', salaId), {
            resultado: room.opcoes[winnerIdx].text,
          });
        } catch (err) {
          console.error('Erro ao salvar resultado:', err);
        }

        setSpinning(false);
      }
    }, intervalMs);
  };

  // ── Loading ──
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-6 h-6 border-2 border-slate-300 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  // ── Sala não encontrada ──
  if (notFound || !room) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="text-center animate-fade-in">
          <p className="text-6xl mb-4">😕</p>
          <h2 className="text-xl font-semibold text-slate-700">Sala não encontrada</h2>
          <p className="mt-2 text-slate-400 text-sm">Verifique se o link está correto.</p>
        </div>
      </div>
    );
  }

  const isCreator = currentUser?.uid === room.criadorId;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center px-4 py-12">
      <div className="w-full max-w-lg animate-fade-in">
        {/* Header */}
        <div className="text-center mb-8">
          {isCreator && (
            <div className="mb-4">
              <button
                onClick={() => window.location.href = window.location.origin + window.location.pathname}
                className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-800 hover:bg-slate-50 transition-all cursor-pointer font-medium shadow-sm"
              >
                ← Voltar para o Painel Inicial
              </button>
            </div>
          )}
          <p className="text-xs font-medium text-slate-400 uppercase tracking-widest mb-1">
            DecideAí!
          </p>
          <h1 className="text-3xl font-bold text-slate-800">{room.titulo}</h1>
        </div>

        {/* Opções */}
        <div className="space-y-3 mb-6">
          {room.opcoes.map((opcao, idx) => {
            const isHighlighted = spinning && highlightIndex === idx;
            const hasResult = room.resultado !== null;
            const isWinner = !spinning && hasResult && room.resultado === opcao.text;
            const isLoser = !spinning && hasResult && room.resultado !== opcao.text;

            return (
              <div
                key={opcao.id}
                className={`
                  px-5 py-4 rounded-xl border-2 transition-all duration-150 text-center font-medium
                  ${
                    isWinner
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-500 animate-winner shadow-md font-bold'
                      : isHighlighted
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-400 scale-[1.02] shadow-sm'
                        : isLoser
                          ? 'bg-slate-100 text-slate-400 border-slate-200 opacity-50'
                          : 'bg-white text-slate-700 border-slate-200 shadow-sm'
                  }
                `}
              >
                {opcao.text} {isWinner && '🏆'}
              </div>
            );
          })}
        </div>

        {/* Adicionar opção colaborativamente (apenas se não houver resultado) */}
        {!room.resultado && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 mb-6 flex gap-2">
            <input
              type="text"
              value={newOpcaoText}
              onChange={(e) => setNewOpcaoText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddOpcao()}
              placeholder="Sugira uma opção para esta sala..."
              className="flex-1 px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 placeholder:text-slate-300 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 transition-all text-sm"
            />
            <button
              onClick={handleAddOpcao}
              className="px-4 py-2.5 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition-colors text-sm font-semibold cursor-pointer shrink-0"
            >
              + Add
            </button>
          </div>
        )}

        {/* Botão SORTEAR ou Banner de Resultado ou Mensagem de Aguardo */}
        {room.resultado && !spinning ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 text-center animate-fade-in shadow-sm">
            <p className="text-xs font-semibold text-emerald-600 uppercase tracking-widest mb-1">
              🎉 Sorteio Finalizado
            </p>
            <p className="text-2xl font-black text-emerald-700 mt-1">{room.resultado}</p>
            <p className="text-xs text-emerald-500 mt-2">
              Este link é público e o resultado foi salvo permanentemente.
            </p>
          </div>
        ) : isCreator ? (
          <button
            onClick={handleSortear}
            disabled={spinning || room.opcoes.length === 0}
            className="w-full py-4 rounded-xl font-bold text-lg tracking-wide transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed bg-emerald-500 text-white hover:bg-emerald-600 active:scale-[0.98] shadow-sm hover:shadow-md"
          >
            {spinning ? '🎲 Sorteando...' : '🎯 SORTEAR'}
          </button>
        ) : (
          <div className="bg-slate-100 border border-slate-200 rounded-xl p-5 text-center animate-fade-in shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              {spinning ? '🎲 O criador está sorteando...' : '⏳ Aguardando o criador iniciar o sorteio...'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
