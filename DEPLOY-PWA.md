# 📱 Guia PWA — Maví Fit

Como publicar o Maví Fit como PWA (app instalável sem loja) em ~20 minutos.

---

## O que é um PWA e como vai funcionar para a equipe

O funcionário recebe o link (ex: `mavift.vercel.app`) no WhatsApp.
Abre no celular → o navegador pergunta se quer instalar → toca em sim →
aparece o ícone do Maví Fit na tela inicial, igual a um app normal.

**Android (Chrome):** aparece um banner automático "Adicionar à tela inicial".
**iPhone (Safari):** aparece uma instrução na tela: toque em ⎋ Compartilhar → Adicionar à Tela de Início.

---

## Pré-requisitos

| Serviço | Para quê | Custo |
|---------|----------|-------|
| [Vercel](https://vercel.com) | Hospedar o PWA | Grátis |
| [GitHub](https://github.com) | Hospedar o código | Grátis |
| Backend já no ar | API do Maví Fit | (já feito) |

---

## Passo 1 — Ajustar a URL da API no código

Abra o arquivo `src/main.jsx` e localize a linha:

```js
const API_URL = "https://COLE-AQUI-SUA-URL.railway.app";
```

Substitua pela URL real do seu backend no Railway.

---

## Passo 2 — Subir o código no GitHub

1. Crie um repositório novo: `mavi-fit-pwa`
2. Faça upload de todos os arquivos desta pasta
3. Não inclua a pasta `node_modules`

---

## Passo 3 — Deploy no Vercel (2 minutos)

1. Acesse [vercel.com](https://vercel.com) e crie uma conta com o GitHub
2. Clique em **Add New Project**
3. Selecione o repositório `mavi-fit-pwa`
4. Configurações (Vercel detecta automaticamente):
   - Framework: **Vite**
   - Build command: `npm run build`
   - Output directory: `dist`
5. Clique em **Deploy**

Em ~1 minuto o Vercel gera uma URL como `mavi-fit.vercel.app`.

---

## Passo 4 — Domínio personalizado (opcional)

Se quiser uma URL mais bonita como `fit.mavi.com.br`:

1. No painel do Vercel → seu projeto → **Settings → Domains**
2. Adicione `fit.mavi.com.br`
3. O Vercel mostra um registro DNS para configurar no seu provedor de domínio
4. Em ~24h o domínio estará ativo com HTTPS automático

> HTTPS é **obrigatório** para PWA funcionar. O Vercel configura isso automaticamente.

---

## Passo 5 — Criar os ícones do app

O Maví Fit precisa de dois ícones PNG:
- `public/icons/icon-192.png` — 192×192 px
- `public/icons/icon-512.png` — 512×512 px

Opções para criar:
- [favicon.io](https://favicon.io) → gera todos os tamanhos automaticamente
- Canva → exporte em PNG nos tamanhos certos
- Peça para um designer da equipe

O fundo deve ser `#080808` (preto) com o logo da Maví centralizado.

---

## Como enviar o link para os funcionários

```
📱 Maví Fit — 2º Semestre 2026

Acesse o link abaixo para participar da competição:
👉 https://mavift.vercel.app/entrar/2sem2026-CODIGO

Android: toque em "Adicionar à tela inicial" quando aparecer o banner.

iPhone: toque em ⎋ (compartilhar) → "Adicionar à Tela de Início"

Qualquer dúvida, fale com o RH!
```

---

## Checklist final antes de lançar

- [ ] Backend no ar no Railway
- [ ] URL da API atualizada no código
- [ ] Ícones criados (192px e 512px)
- [ ] Deploy feito no Vercel
- [ ] Testou no seu próprio celular (Android e iPhone)
- [ ] Câmera funcionando ao vivo no check-in
- [ ] Cadastro com link funcionando
- [ ] Admin consegue aprovar check-ins

---

## Vantagens do PWA vs app nas lojas (para o seu caso)

| | PWA | App Store + Play |
|-|-----|-----------------|
| Publicar | Imediato | 1–3 dias de revisão |
| Custo | R$ 0 | R$ 650/ano (Apple) |
| Atualizar | Automático | Usuário precisa atualizar |
| Câmera | ✅ funciona | ✅ funciona |
| Notificações push | ✅ Android / ⚠️ iOS 16.4+ | ✅ ambos |
| Funciona offline | ✅ tela inicial | ✅ |
| Parece um app | ✅ sem barra do nav | ✅ |

Para 27–35 funcionários com iPhones modernos, o PWA entrega a mesma experiência sem nenhuma burocracia.
