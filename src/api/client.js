// URL base da API — troque pela URL do seu Railway
const API_URL = import.meta.env.VITE_API_URL || "https://SUA-URL.railway.app";

// ── Cliente HTTP base ─────────────────────────────────────────────────────────
async function request(path, options = {}) {
  const token = localStorage.getItem("mavi_token");

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.erro || "Erro desconhecido");
  }

  return data;
}

const get  = (path)         => request(path);
const post = (path, body)   => request(path, { method: "POST",  body: JSON.stringify(body) });
const patch = (path, body)  => request(path, { method: "PATCH", body: JSON.stringify(body) });

// ── Auth ──────────────────────────────────────────────────────────────────────
export const auth = {
  cadastro: (dados) => post("/auth/cadastro", dados),
  login:    (dados) => post("/auth/login",    dados),
};

// ── Feed ──────────────────────────────────────────────────────────────────────
export const feed = {
  listar:    (competicaoId, pagina = 1) => get(`/feed?competicaoId=${competicaoId}&pagina=${pagina}`),
  curtir:    (checkinId)                => post(`/checkins/${checkinId}/curtir`),
  comentar:  (checkinId, texto)         => post(`/checkins/${checkinId}/comentarios`, { texto }),
};

// ── Check-in ──────────────────────────────────────────────────────────────────
export const checkins = {
  criar: (dados) => post("/checkins", dados),
};

// ── Progresso ─────────────────────────────────────────────────────────────────
export const progresso = {
  meu: (competicaoId) => get(`/meu-progresso?competicaoId=${competicaoId}`),
};

// ── Ranking ───────────────────────────────────────────────────────────────────
export const ranking = {
  listar: (competicaoId) => get(`/ranking?competicaoId=${competicaoId}`),
};

// ── Admin ─────────────────────────────────────────────────────────────────────
export const admin = {
  pendentes:  (competicaoId)          => get(`/admin/checkins/pendentes?competicaoId=${competicaoId}`),
  aprovar:    (checkinId)             => patch(`/admin/checkins/${checkinId}`, { status: "aprovado" }),
  reprovar:   (checkinId, motivo)     => patch(`/admin/checkins/${checkinId}`, { status: "reprovado", motivoRejeicao: motivo }),
  relatorio:  (competicaoId)          => get(`/admin/relatorio?competicaoId=${competicaoId}`),
  criarComp:  (dados)                 => post("/admin/competicoes", dados),
};
