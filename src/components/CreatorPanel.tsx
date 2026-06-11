import { useState, useEffect } from 'react';
import {
  auth,
  db,
  signOut,
  collection,
  addDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  doc,
  deleteDoc,
} from '../firebase';
import type { User } from 'firebase/auth';

interface RoomOption {
  id: string;
  text: string;
}

interface RoomRecord {
  id: string;
  titulo: string;
  resultado: string | null;
}

interface CreatorPanelProps {
  user: User;
  onLogout: () => void;
}

export default function CreatorPanel({ user, onLogout }: CreatorPanelProps) {
  // ── Estado do formulário ──
  const [titulo, setTitulo] = useState('');
  const [opcaoInput, setOpcaoInput] = useState('');
  const [opcoes, setOpcoes] = useState<RoomOption[]>([]);
  const [criando, setCriando] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // ── Histórico de salas ──
  const [salas, setSalas] = useState<RoomRecord[]>([]);
  const [copiado, setCopiado] = useState<string | null>(null);

  // Listener em tempo real para salas do usuário
  useEffect(() => {
    const q = query(
      collection(db, 'salas'),
      where('criadorId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const lista: RoomRecord[] = snapshot.docs.map((d) => ({
        id: d.id,
        titulo: d.data().titulo,
        resultado: d.data().resultado ?? null,
      }));
      setSalas(lista);
    });

    return () => unsub();
  }, [user.uid]);

  // ── Adicionar opção ──
  const addOpcao = () => {
    const text = opcaoInput.trim();
    if (!text) return;
    setOpcoes((prev) => [...prev, { id: crypto.randomUUID(), text }]);
    setOpcaoInput('');
  };

  const removeOpcao = (id: string) => {
    setOpcoes((prev) => prev.filter((o) => o.id !== id));
  };

  // ── Criar sala ──
  const handleCriarSala = async () => {
    if (!titulo.trim() || opcoes.length < 2) return;
    setCriando(true);
    setFeedback(null);

    try {
      const docRef = await addDoc(collection(db, 'salas'), {
        criadorId: user.uid,
        titulo: titulo.trim(),
        opcoes,
        resultado: null,
        createdAt: serverTimestamp(),
      });

      setFeedback(`Sala criada! ID: ${docRef.id}`);
      setTitulo('');
      setOpcoes([]);
    } catch (err) {
      console.error('Erro ao criar sala:', err);
      setFeedback('Erro ao criar sala. Tente novamente.');
    } finally {
      setCriando(false);
    }
  };

  // ── Copiar link ──
  const handleCopiar = (salaId: string) => {
    const url = `${window.location.origin}${window.location.pathname}?sala=${salaId}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiado(salaId);
      setTimeout(() => setCopiado(null), 2000);
    });
  };

  // ── Deletar sala ──
  const handleDeletar = async (salaId: string) => {
    if (!window.confirm('Tem certeza de que deseja excluir esta sala?')) return;
    try {
      await deleteDoc(doc(db, 'salas', salaId));
    } catch (err) {
      console.error('Erro ao excluir sala:', err);
    }
  };

  // ── Logout ──
  const handleLogout = async () => {
    await signOut(auth);
    onLogout();
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      {/* Top bar */}
      <div className="max-w-5xl mx-auto flex items-center justify-between mb-10">
        <h1 className="text-2xl font-extrabold text-slate-800">
          DecideAí<span className="text-emerald-500">!</span>
        </h1>
        <div className="flex items-center gap-3">
          {user.photoURL && (
            <img
              src={user.photoURL}
              alt=""
              className="w-8 h-8 rounded-full"
              referrerPolicy="no-referrer"
            />
          )}
          <span className="text-sm text-slate-500 hidden sm:inline">
            {user.displayName}
          </span>
          <button
            onClick={handleLogout}
            className="text-sm text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
          >
            Sair
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* ═══════ LADO ESQUERDO: Criar sala ═══════ */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 animate-fade-in">
          <h2 className="text-lg font-semibold text-slate-800 mb-5">
            Criar nova sala
          </h2>

          {/* Título */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-500 mb-1.5">
              Título da decisão
            </label>
            <input
              type="text"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ex: Onde vamos almoçar?"
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 placeholder:text-slate-300 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 transition-all text-sm"
            />
          </div>

          {/* Input de opção */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-500 mb-1.5">
              Opções
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={opcaoInput}
                onChange={(e) => setOpcaoInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addOpcao()}
                placeholder="Adicione uma opção..."
                className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 placeholder:text-slate-300 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 transition-all text-sm"
              />
              <button
                onClick={addOpcao}
                className="px-4 py-2.5 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-colors text-sm font-medium cursor-pointer"
              >
                + Add
              </button>
            </div>
          </div>

          {/* Lista de opções adicionadas */}
          {opcoes.length > 0 && (
            <div className="space-y-2 mb-5">
              {opcoes.map((op, idx) => (
                <div
                  key={op.id}
                  className="flex items-center justify-between bg-slate-50 rounded-lg px-4 py-2.5 border border-slate-100"
                >
                  <span className="text-sm text-slate-600">
                    <span className="text-slate-300 mr-2">{idx + 1}.</span>
                    {op.text}
                  </span>
                  <button
                    onClick={() => removeOpcao(op.id)}
                    className="text-slate-300 hover:text-red-400 transition-colors text-lg leading-none cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Botão criar */}
          <button
            onClick={handleCriarSala}
            disabled={criando || !titulo.trim() || opcoes.length < 2}
            className="w-full py-3 rounded-xl font-semibold transition-all duration-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed bg-emerald-500 text-white hover:bg-emerald-600 active:scale-[0.98] shadow-sm"
          >
            {criando ? 'Criando...' : 'Criar Sala'}
          </button>

          {opcoes.length > 0 && opcoes.length < 2 && (
            <p className="mt-2 text-xs text-amber-500">Adicione pelo menos 2 opções.</p>
          )}

          {feedback && (
            <p className="mt-3 text-sm text-emerald-600 text-center animate-fade-in">
              {feedback}
            </p>
          )}
        </div>

        {/* ═══════ LADO DIREITO: Histórico ═══════ */}
        <div className="animate-fade-in">
          <h2 className="text-lg font-semibold text-slate-800 mb-5">
            Suas salas
          </h2>

          {salas.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center">
              <p className="text-slate-300 text-sm">Nenhuma sala criada ainda.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {salas.map((sala) => (
                <div
                  key={sala.id}
                  className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-700 text-sm truncate">
                      {sala.titulo}
                    </p>
                    <p className={`text-xs mt-0.5 ${sala.resultado ? 'text-emerald-600 font-medium' : 'text-slate-400'}`}>
                      {sala.resultado
                        ? `✅ ${sala.resultado}`
                        : 'Sem resultado ainda'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => window.location.href = `${window.location.pathname}?sala=${sala.id}`}
                      className="text-xs px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-all cursor-pointer font-medium"
                    >
                      Abrir
                    </button>
                    <button
                      onClick={() => handleCopiar(sala.id)}
                      className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:border-slate-300 transition-all cursor-pointer font-medium"
                    >
                      {copiado === sala.id ? '✓ Copiado!' : '🔗 Link'}
                    </button>
                    <button
                      onClick={() => handleDeletar(sala.id)}
                      className="text-xs p-1.5 rounded-lg border border-red-100 text-red-500 hover:bg-red-50 hover:border-red-200 transition-all cursor-pointer"
                      title="Apagar sala"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
