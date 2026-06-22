import { createContext, useContext, useState, useEffect } from "react";
import { auth as authApi } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(true);

  // ao abrir o app, verifica se já tem sessão salva
  useEffect(() => {
    const token   = localStorage.getItem("mavi_token");
    const userStr = localStorage.getItem("mavi_usuario");
    if (token && userStr) {
      try { setUsuario(JSON.parse(userStr)); } catch {}
    }
    setCarregando(false);
  }, []);

  async function cadastrar({ nome, email, senha, aceiteLgpd, linkCodigo }) {
    const data = await authApi.cadastro({ nome, email, senha, aceiteLgpd, linkCodigo });
    salvarSessao(data);
    return data;
  }

  async function entrar({ email, senha }) {
    const data = await authApi.login({ email, senha });
    salvarSessao(data);
    return data;
  }

  function salvarSessao({ token, usuario }) {
    localStorage.setItem("mavi_token",   token);
    localStorage.setItem("mavi_usuario", JSON.stringify(usuario));
    setUsuario(usuario);
  }

  function sair() {
    localStorage.removeItem("mavi_token");
    localStorage.removeItem("mavi_usuario");
    setUsuario(null);
  }

  return (
    <AuthContext.Provider value={{ usuario, carregando, cadastrar, entrar, sair }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
