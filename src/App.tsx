import { useState, useEffect } from 'react';
import { auth, onAuthStateChanged } from './firebase';
import type { User } from 'firebase/auth';
import LoginScreen from './components/LoginScreen';
import CreatorPanel from './components/CreatorPanel';
import SortearScreen from './components/SortearScreen';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Ler o parâmetro ?sala= da URL
  const salaId = new URLSearchParams(window.location.search).get('sala');

  // Listener de autenticação
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // ── Loading de autenticação ──
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-6 h-6 border-2 border-slate-300 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  // ── ROTA 1: Tela pública de sorteio ──
  if (salaId) {
    return <SortearScreen salaId={salaId} currentUser={user} />;
  }

  // ── ROTA 2: Sem sala na URL ──
  if (!user) {
    return <LoginScreen onLogin={setUser} />;
  }

  return <CreatorPanel user={user} onLogout={() => setUser(null)} />;
}

export default App;
