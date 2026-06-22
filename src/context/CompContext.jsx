import { createContext, useContext, useState, useEffect } from "react";

const CompContext = createContext(null);

export function CompProvider({ children }) {
  // ID da competição ativa — vem da URL de convite ou do localStorage
  const [competicaoId, setCompeticaoId] = useState(null);

  useEffect(() => {
    // tenta pegar da URL primeiro: /entrar/CODIGO
    const match = window.location.pathname.match(/\/entrar\/(.+)/);
    if (match) {
      // guarda o código de convite para usar no cadastro
      localStorage.setItem("mavi_link_codigo", match[1]);
    }

    // pega o ID da competição salvo (preenchido após o login)
    const id = localStorage.getItem("mavi_competicao_id");
    if (id) setCompeticaoId(id);
  }, []);

  function definirCompeticao(id) {
    localStorage.setItem("mavi_competicao_id", id);
    setCompeticaoId(id);
  }

  const linkCodigo = localStorage.getItem("mavi_link_codigo") || "";

  return (
    <CompContext.Provider value={{ competicaoId, linkCodigo, definirCompeticao }}>
      {children}
    </CompContext.Provider>
  );
}

export const useComp = () => useContext(CompContext);
