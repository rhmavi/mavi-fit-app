import { useState, useEffect, useCallback } from "react";
import { feed as feedApi, progresso as progressoApi, ranking as rankingApi, admin as adminApi } from "../api/client";

// ── useFeed ───────────────────────────────────────────────────────────────────
export function useFeed(competicaoId) {
  const [posts,      setPosts]      = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro,       setErro]       = useState(null);

  const carregar = useCallback(async () => {
    if (!competicaoId) return;
    setCarregando(true);
    setErro(null);
    try {
      const data = await feedApi.listar(competicaoId);
      setPosts(data);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, [competicaoId]);

  useEffect(() => { carregar(); }, [carregar]);

  const curtir = async (checkinId) => {
    // optimistic update — atualiza a UI antes da resposta da API
    setPosts(prev => prev.map(p =>
      p.id === checkinId
        ? { ...p, curtidas: p.curtiuEu ? p.curtidas - 1 : p.curtidas + 1, curtiuEu: !p.curtiuEu }
        : p
    ));
    try {
      await feedApi.curtir(checkinId);
    } catch {
      carregar(); // reverte se der erro
    }
  };

  const comentar = async (checkinId, texto) => {
    try {
      const comentario = await feedApi.comentar(checkinId, texto);
      setPosts(prev => prev.map(p =>
        p.id === checkinId
          ? { ...p, comentarios: [...p.comentarios, { id: comentario.id, nome: comentario.nomeUsuario, texto: comentario.texto }] }
          : p
      ));
    } catch (e) {
      throw e;
    }
  };

  const adicionarPost = (post) => setPosts(prev => [post, ...prev]);

  return { posts, carregando, erro, curtir, comentar, adicionarPost, recarregar: carregar };
}

// ── useProgresso ──────────────────────────────────────────────────────────────
export function useProgresso(competicaoId) {
  const [dados,      setDados]      = useState(null);
  const [carregando, setCarregando] = useState(true);

  const carregar = useCallback(async () => {
    if (!competicaoId) return;
    try {
      const data = await progressoApi.meu(competicaoId);
      setDados(data);
    } catch {
      // silencioso — não quebra a UI
    } finally {
      setCarregando(false);
    }
  }, [competicaoId]);

  useEffect(() => { carregar(); }, [carregar]);

  return { dados, carregando, recarregar: carregar };
}

// ── useRanking ────────────────────────────────────────────────────────────────
export function useRanking(competicaoId) {
  const [lista,      setLista]      = useState([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    if (!competicaoId) return;
    rankingApi.listar(competicaoId)
      .then(setLista)
      .catch(() => {})
      .finally(() => setCarregando(false));
  }, [competicaoId]);

  return { lista, carregando };
}

// ── useAdmin ──────────────────────────────────────────────────────────────────
export function useAdmin(competicaoId) {
  const [pendentes,  setPendentes]  = useState([]);
  const [relatorio,  setRelatorio]  = useState(null);
  const [carregando, setCarregando] = useState(true);

  const carregar = useCallback(async () => {
    if (!competicaoId) return;
    setCarregando(true);
    try {
      const [p, r] = await Promise.all([
        adminApi.pendentes(competicaoId),
        adminApi.relatorio(competicaoId),
      ]);
      setPendentes(p);
      setRelatorio(r);
    } catch {}
    finally { setCarregando(false); }
  }, [competicaoId]);

  useEffect(() => { carregar(); }, [carregar]);

  const aprovar = async (checkinId) => {
    const resultado = await adminApi.aprovar(checkinId);
    setPendentes(prev => prev.filter(p => p.id !== checkinId));
    return resultado;
  };

  const reprovar = async (checkinId, motivo) => {
    await adminApi.reprovar(checkinId, motivo);
    setPendentes(prev => prev.filter(p => p.id !== checkinId));
  };

  return { pendentes, relatorio, carregando, aprovar, reprovar, recarregar: carregar };
}
