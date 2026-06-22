import { useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CompProvider, useComp } from "./context/CompContext";
import { useFeed, useProgresso, useRanking, useAdmin } from "./hooks/useData";
import { checkins as checkinsApi } from "./api/client";

// ── Design tokens ─────────────────────────────────────────────────────────────
const C = {
  brand:"#00C9B1", brandDark:"#00a896", brandGlow:"#00C9B133",
  bg:"#080808", surface:"#111111", surface2:"#191919", surface3:"#222222",
  border:"#2b2b2b", borderHi:"#383838",
  text:"#F2F2F2", textMuted:"#7a7a7a", textFaint:"#444",
  amber:"#F59E0B", red:"#EF4444",
};

const css = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
*{box-sizing:border-box;margin:0;padding:0;}
body{font-family:'Inter',sans-serif;background:${C.bg};color:${C.text};-webkit-tap-highlight-color:transparent;}
button{cursor:pointer;border:none;background:none;font-family:inherit;transition:opacity .15s;}
button:active{opacity:.75;}
input,textarea{font-family:inherit;}
::-webkit-scrollbar{width:3px;}
::-webkit-scrollbar-thumb{background:${C.border};border-radius:2px;}
@keyframes fadeIn{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:none;}}
@keyframes pulse{0%,100%{opacity:1;}50%{opacity:.4;}}
@keyframes ticketIn{0%{transform:scale(.7) rotate(-6deg);opacity:0;}70%{transform:scale(1.08) rotate(1deg);}100%{transform:scale(1) rotate(0deg);opacity:1;}}
.fade{animation:fadeIn .35s ease both;}
`;

// ── Helpers ───────────────────────────────────────────────────────────────────
const Logo = ({ size=22 }) => (
  <span style={{fontWeight:900,fontSize:size,letterSpacing:-.5}}>
    <span style={{color:C.text}}>ma</span><span style={{color:C.brand}}>ví</span>
    <span style={{color:C.textMuted,fontWeight:400,fontSize:size*.58}}> fit</span>
  </span>
);

const Av = ({i,size=38,fz=14,color=C.brand}) => (
  <div style={{width:size,height:size,borderRadius:"50%",flexShrink:0,background:`${color}18`,border:`1.5px solid ${color}35`,display:"flex",alignItems:"center",justifyContent:"center",color,fontSize:fz,fontWeight:700}}>
    {i}
  </div>
);

const Pill = ({children,color=C.brand,bg}) => (
  <span style={{fontSize:10,fontWeight:600,padding:"2px 8px",borderRadius:20,background:bg||`${color}18`,color,border:`1px solid ${color}28`}}>{children}</span>
);

const Field = ({label,type="text",value,onChange,placeholder,error,hint}) => (
  <div style={{marginBottom:16}}>
    <label style={{fontSize:11,color:C.textMuted,fontWeight:600,letterSpacing:.5,display:"block",marginBottom:7}}>{label}</label>
    <input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}
      style={{width:"100%",padding:"13px 15px",background:C.surface2,border:`1px solid ${error?C.red+"66":value?C.brand+"44":C.border}`,borderRadius:12,color:C.text,fontSize:15,outline:"none"}}/>
    {error&&<div style={{fontSize:11,color:C.red,marginTop:5}}>⚠️ {error}</div>}
    {hint&&!error&&<div style={{fontSize:11,color:C.textMuted,marginTop:5}}>{hint}</div>}
  </div>
);

const Btn = ({children,onClick,disabled,loading,variant="primary",style:s={}}) => (
  <button onClick={onClick} disabled={disabled||loading} style={{width:"100%",padding:15,borderRadius:14,fontWeight:700,fontSize:15,background:variant==="primary"?(disabled||loading?C.surface3:C.brand):C.surface2,color:variant==="primary"?(disabled||loading?C.textFaint:C.bg):C.textMuted,border:`1px solid ${variant==="primary"?(disabled||loading?C.border:C.brand):C.border}`,opacity:disabled?.55:1,...s}}>
    {loading ? "Aguarde…" : children}
  </button>
);

const BottomNav = ({active,onNav}) => {
  const items=[{id:"feed",icon:"⊞",label:"Feed"},{id:"checkin",icon:"+",label:"Check-in",special:true},{id:"ranking",icon:"▲",label:"Ranking"},{id:"profile",icon:"○",label:"Perfil"}];
  return (
    <div style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:430,background:C.surface,borderTop:`1px solid ${C.border}`,display:"flex",padding:"10px 0 22px",zIndex:100}}>
      {items.map(n=>(
        <button key={n.id} onClick={()=>onNav(n.id)} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:3,color:active===n.id?C.brand:C.textFaint}}>
          {n.special
            ?<div style={{width:50,height:50,borderRadius:"50%",marginTop:-26,background:active===n.id?C.brand:C.surface2,border:`2px solid ${active===n.id?C.brand:C.borderHi}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,fontWeight:300,color:active===n.id?C.bg:C.textMuted,boxShadow:`0 0 20px ${C.brandGlow}`}}>{n.icon}</div>
            :<span style={{fontSize:18,fontWeight:active===n.id?"700":"400"}}>{n.icon}</span>
          }
          <span style={{fontSize:9,fontWeight:600,letterSpacing:.5,textTransform:"uppercase"}}>{n.label}</span>
        </button>
      ))}
    </div>
  );
};

const Spinner = () => (
  <div style={{display:"flex",alignItems:"center",justifyContent:"center",padding:48}}>
    <div style={{width:28,height:28,borderRadius:"50%",border:`3px solid ${C.border}`,borderTopColor:C.brand,animation:"pulse 1s linear infinite"}}/>
  </div>
);

const ErroMsg = ({msg,onRetry}) => (
  <div style={{padding:32,textAlign:"center"}}>
    <div style={{fontSize:32,marginBottom:12}}>😕</div>
    <div style={{fontSize:14,color:C.textMuted,marginBottom:16}}>{msg}</div>
    {onRetry&&<button onClick={onRetry} style={{padding:"10px 20px",borderRadius:10,background:C.brand,color:C.bg,fontWeight:700,fontSize:13}}>Tentar novamente</button>}
  </div>
);

// ── WELCOME ───────────────────────────────────────────────────────────────────
function WelcomeScreen({onLogin,onSignup}) {
  return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",justifyContent:"space-between",padding:"0 24px 40px"}}>
      <div style={{paddingTop:80,textAlign:"center"}}>
        <div style={{fontSize:56,marginBottom:20}}>🏋️</div>
        <Logo size={36}/>
        <div style={{marginTop:16,fontSize:15,color:C.textMuted,lineHeight:1.7}}>Competição de atividades físicas<br/><span style={{color:C.brand,fontWeight:600}}>2º Semestre · 2026</span></div>
        <div style={{marginTop:32,background:C.surface,border:`1px solid ${C.border}`,borderRadius:16,padding:"16px 18px",textAlign:"left"}}>
          <div style={{fontSize:12,fontWeight:700,color:C.brand,marginBottom:10,letterSpacing:.5}}>COMO FUNCIONA</div>
          {[["✅","3 check-ins por semana","com foto tirada ao vivo pela câmera"],["🎟️","Ganhe exatamente 3 tickets","só se completar os 3 check-ins"],["🎰","Sorteio no fim do semestre","prêmio de R$ 1.200,00"]].map(([ic,t,s])=>(
            <div key={t} style={{display:"flex",gap:12,alignItems:"flex-start",marginBottom:10}}>
              <span style={{fontSize:20,flexShrink:0}}>{ic}</span>
              <div><div style={{fontSize:13,fontWeight:600}}>{t}</div><div style={{fontSize:12,color:C.textMuted}}>{s}</div></div>
            </div>
          ))}
        </div>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:10}}>
        <Btn onClick={onSignup}>Quero participar →</Btn>
        <button onClick={onLogin} style={{padding:14,borderRadius:14,color:C.textMuted,fontSize:14,fontWeight:500,border:`1px solid ${C.border}`,background:"transparent"}}>Já tenho conta — entrar</button>
      </div>
    </div>
  );
}

// ── SIGNUP ────────────────────────────────────────────────────────────────────
function SignupScreen({onBack,onDone}) {
  const { cadastrar } = useAuth();
  const { linkCodigo } = useComp();
  const [step,setStep]=useState(1);
  const [nome,setNome]=useState("");
  const [email,setEmail]=useState("");
  const [senha,setSenha]=useState("");
  const [confirma,setConfirma]=useState("");
  const [lgpd,setLgpd]=useState(false);
  const [showLgpd,setShowLgpd]=useState(false);
  const [loading,setLoading]=useState(false);
  const [erro,setErro]=useState("");

  const validEmail = email.length>3&&email.includes("@")&&email.includes(".");
  const step1ok = nome.trim().length>=2 && validEmail;
  const step2ok = senha.length>=6 && senha===confirma;
  const initials = nome.split(" ").filter(Boolean).map(w=>w[0]).join("").slice(0,2).toUpperCase()||"?";

  const submit = async () => {
    setLoading(true); setErro("");
    try {
      await cadastrar({ nome, email, senha, aceiteLgpd: lgpd, linkCodigo });
      onDone();
    } catch(e) {
      setErro(e.message);
    } finally {
      setLoading(false);
    }
  };

  if(showLgpd) return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column"}}>
      <div style={{padding:"52px 16px 14px",display:"flex",alignItems:"center",gap:12,borderBottom:`1px solid ${C.border}`}}>
        <button onClick={()=>setShowLgpd(false)} style={{color:C.textMuted,fontSize:20}}>←</button>
        <span style={{fontWeight:700,fontSize:16}}>Política de dados (LGPD)</span>
      </div>
      <div style={{padding:"20px 16px",flex:1,lineHeight:1.8,fontSize:13,color:"#ccc",overflowY:"auto"}}>
        <p style={{marginBottom:12,fontWeight:700,color:C.text,fontSize:15}}>Como a Maví usa seus dados nesta competição</p>
        <p style={{marginBottom:16}}>De acordo com a <strong style={{color:C.text}}>Lei 13.709/2018 (LGPD)</strong>, a participação implica tratamento dos seguintes dados pessoais:</p>
        {[
          ["DADOS COLETADOS",["Nome completo","Endereço de e-mail","Fotos das atividades físicas (ao vivo)","Registros de check-in com data e horário"]],
          ["FINALIDADE",["Usados exclusivamente para gerenciar a competição interna do 2º semestre de 2026. Não serão compartilhados com terceiros."]],
          ["SEUS DIREITOS",["Acessar seus dados","Solicitar correção","Pedir exclusão completa","Retirar consentimento a qualquer momento"]],
        ].map(([title,items])=>(
          <div key={title} style={{background:C.surface,borderRadius:12,padding:"12px 14px",marginBottom:12}}>
            <div style={{fontWeight:600,color:C.brand,marginBottom:8,fontSize:12}}>{title}</div>
            {items.map(d=><div key={d} style={{fontSize:12,marginBottom:6,paddingLeft:10,borderLeft:`2px solid ${C.border}`,lineHeight:1.6}}>• {d}</div>)}
          </div>
        ))}
        <p style={{fontSize:12,color:C.textMuted}}>Dados armazenados até 90 dias após a competição.</p>
      </div>
      <div style={{padding:"16px 16px 40px"}}><Btn onClick={()=>setShowLgpd(false)}>Entendi ←</Btn></div>
    </div>
  );

  return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column"}}>
      <div style={{padding:"52px 16px 14px",display:"flex",alignItems:"center",gap:12,borderBottom:`1px solid ${C.border}`}}>
        <button onClick={step>1?()=>setStep(s=>s-1):onBack} style={{color:C.textMuted,fontSize:20}}>←</button>
        <Logo size={20}/>
        <div style={{marginLeft:"auto",display:"flex",gap:5}}>
          {[1,2,3].map(s=><div key={s} style={{width:24,height:4,borderRadius:2,background:s<=step?C.brand:C.surface2}}/>)}
        </div>
      </div>
      <div style={{padding:"20px 16px",flex:1}}>
        {step===1&&(
          <div className="fade">
            <div style={{fontSize:11,color:C.textMuted,fontWeight:600,letterSpacing:.5,marginBottom:4}}>PASSO 1 DE 3</div>
            <div style={{fontSize:20,fontWeight:800,marginBottom:6}}>Seus dados</div>
            <div style={{fontSize:13,color:C.textMuted,marginBottom:24,lineHeight:1.6}}>Use qualquer e-mail — corporativo, do cliente ou pessoal.</div>
            <Field label="NOME COMPLETO" value={nome} onChange={setNome} placeholder="Ex: Ana Souza"/>
            <Field label="E-MAIL" type="email" value={email} onChange={setEmail} placeholder="qualquer@email.com" hint="Pode ser e-mail da Maví, do cliente ou pessoal"/>
          </div>
        )}
        {step===2&&(
          <div className="fade">
            <div style={{fontSize:11,color:C.textMuted,fontWeight:600,letterSpacing:.5,marginBottom:4}}>PASSO 2 DE 3</div>
            <div style={{fontSize:20,fontWeight:800,marginBottom:24}}>Crie sua senha</div>
            <Field label="SENHA" type="password" value={senha} onChange={setSenha} placeholder="Mínimo 6 caracteres" hint={senha.length>0?`${senha.length} caracteres`:undefined}/>
            <Field label="CONFIRMAR SENHA" type="password" value={confirma} onChange={setConfirma} placeholder="Repita a senha" error={confirma&&senha!==confirma?"As senhas não coincidem":undefined}/>
          </div>
        )}
        {step===3&&(
          <div className="fade">
            <div style={{fontSize:11,color:C.textMuted,fontWeight:600,letterSpacing:.5,marginBottom:4}}>PASSO 3 DE 3</div>
            <div style={{fontSize:20,fontWeight:800,marginBottom:6}}>Quase lá!</div>
            <div style={{fontSize:13,color:C.textMuted,marginBottom:20}}>Confirme seus dados e aceite para entrar.</div>
            <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:14,padding:"14px 16px",marginBottom:16}}>
              <div style={{display:"flex",gap:12,alignItems:"center",marginBottom:12}}>
                <Av i={initials} size={44} fz={16}/>
                <div><div style={{fontWeight:700,fontSize:16}}>{nome}</div><div style={{fontSize:12,color:C.textMuted,marginTop:2}}>{email}</div></div>
              </div>
              <Pill>2º Semestre · 2026</Pill>
            </div>
            <button onClick={()=>setShowLgpd(true)} style={{width:"100%",background:C.surface2,border:`1px solid ${C.border}`,borderRadius:12,padding:"12px 14px",textAlign:"left",marginBottom:12,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div><div style={{fontSize:12,fontWeight:600,color:C.text,marginBottom:3}}>📄 Política de dados (LGPD)</div><div style={{fontSize:11,color:C.textFaint}}>Toque para ler como seus dados são usados</div></div>
              <span style={{color:C.textFaint,fontSize:16}}>→</span>
            </button>
            <button onClick={()=>setLgpd(!lgpd)} style={{width:"100%",display:"flex",alignItems:"flex-start",gap:12,background:lgpd?`${C.brand}10`:C.surface,border:`1px solid ${lgpd?C.brand+"44":C.border}`,borderRadius:12,padding:"12px 14px",textAlign:"left",marginBottom:20}}>
              <div style={{width:20,height:20,borderRadius:5,background:lgpd?C.brand:C.surface2,border:`1.5px solid ${lgpd?C.brand:C.border}`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,marginTop:1,fontSize:12,color:C.bg,fontWeight:700}}>{lgpd?"✓":""}</div>
              <div style={{fontSize:12,color:lgpd?C.text:C.textMuted,lineHeight:1.7,textAlign:"left"}}>Li e concordo com a política de dados. Entendo que minhas informações serão usadas exclusivamente para a competição interna da Maví.</div>
            </button>
            {erro&&<div style={{fontSize:12,color:C.red,marginBottom:12,textAlign:"center"}}>⚠️ {erro}</div>}
          </div>
        )}
      </div>
      <div style={{padding:"0 16px 36px"}}>
        {step<3
          ?<Btn onClick={()=>setStep(s=>s+1)} disabled={step===1?!step1ok:!step2ok}>Continuar →</Btn>
          :<Btn onClick={submit} disabled={!lgpd} loading={loading}>Entrar na competição 🎉</Btn>
        }
      </div>
    </div>
  );
}

// ── LOGIN ─────────────────────────────────────────────────────────────────────
function LoginScreen({onBack,onDone}) {
  const { entrar } = useAuth();
  const [email,setEmail]=useState("");
  const [senha,setSenha]=useState("");
  const [loading,setLoading]=useState(false);
  const [erro,setErro]=useState("");

  const submit = async () => {
    setLoading(true); setErro("");
    try { await entrar({ email, senha }); onDone(); }
    catch(e) { setErro(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column"}}>
      <div style={{padding:"52px 16px 14px",display:"flex",alignItems:"center",gap:12,borderBottom:`1px solid ${C.border}`}}>
        <button onClick={onBack} style={{color:C.textMuted,fontSize:20}}>←</button><Logo size={20}/>
      </div>
      <div style={{padding:"24px 16px",flex:1}}>
        <div style={{fontSize:20,fontWeight:800,marginBottom:4}}>Bem-vinda de volta 👋</div>
        <div style={{fontSize:13,color:C.textMuted,marginBottom:24}}>2º Semestre · 2026</div>
        <Field label="E-MAIL" type="email" value={email} onChange={setEmail} placeholder="seu@email.com"/>
        <Field label="SENHA" type="password" value={senha} onChange={setSenha} placeholder="Sua senha"/>
        {erro&&<div style={{fontSize:12,color:C.red,marginTop:-8,marginBottom:12}}>⚠️ {erro}</div>}
      </div>
      <div style={{padding:"0 16px 36px"}}>
        <Btn onClick={submit} disabled={!email||!senha} loading={loading}>Entrar →</Btn>
      </div>
    </div>
  );
}

// ── FEED ──────────────────────────────────────────────────────────────────────
function FeedScreen({onAdmin}) {
  const { competicaoId } = useComp();
  const { usuario } = useAuth();
  const { posts, carregando, erro, curtir, comentar, recarregar } = useFeed(competicaoId);
  const { dados: prog } = useProgresso(competicaoId);
  const [openComments,setOpenComments]=useState(null);
  const [newComment,setNewComment]=useState("");

  const checkinsSemana = prog?.checkinsSemana ?? 0;
  const totalTickets   = prog?.totalTickets   ?? 0;

  const submitComentario = async (id) => {
    if(!newComment.trim()) return;
    try { await comentar(id, newComment); setNewComment(""); }
    catch {}
  };

  return (
    <div style={{paddingBottom:90}}>
      <div style={{padding:"52px 16px 14px",borderBottom:`1px solid ${C.border}`,position:"sticky",top:0,background:C.bg,zIndex:50}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <Logo size={22}/>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <Pill>2º Sem · 2026</Pill>
            {usuario?.admin&&<button onClick={onAdmin} style={{background:C.surface2,border:`1px solid ${C.border}`,borderRadius:8,padding:"5px 10px",fontSize:11,color:C.textMuted,fontWeight:600}}>Admin</button>}
          </div>
        </div>
      </div>
      <div style={{padding:"14px 16px 0"}}>
        {/* Card semanal */}
        <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:16,padding:"14px 16px",marginBottom:16}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <span style={{fontSize:13,fontWeight:700}}>Semana atual</span>
            <span style={{fontSize:11,color:C.textMuted}}>Seg – Dom</span>
          </div>
          <div style={{display:"flex",gap:6,marginBottom:12}}>
            {["S","T","Q","Q","S","S","D"].map((d,i)=>(
              <div key={i} style={{flex:1,borderRadius:8,padding:"8px 0",background:i<checkinsSemana?`${C.brand}18`:C.surface2,border:`1px solid ${i<checkinsSemana?C.brand+"40":C.border}`,display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
                <span style={{fontSize:9,color:i<checkinsSemana?C.brand:C.textFaint,fontWeight:600}}>{d}</span>
                <span style={{fontSize:13}}>{i<checkinsSemana?"✅":"·"}</span>
              </div>
            ))}
          </div>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span style={{fontSize:13,fontWeight:700}}>{checkinsSemana}/3 <span style={{fontWeight:400,color:C.textMuted,fontSize:11}}>{checkinsSemana<3?`faltam ${3-checkinsSemana} para os tickets`:"🎉 tickets liberados!"}</span></span>
            <div style={{display:"flex",alignItems:"center",gap:4}}><span>🎟️</span><span style={{fontWeight:800,fontSize:15,color:C.amber}}>{totalTickets}</span></div>
          </div>
          {checkinsSemana<3&&<div style={{marginTop:10,fontSize:11,color:C.textMuted,background:C.surface2,borderRadius:8,padding:"7px 10px"}}>⚠️ Exatamente <strong style={{color:C.text}}>3 check-ins</strong> na semana = 3 tickets. Qualquer outro número = nenhum ticket.</div>}
        </div>

        <div style={{fontSize:11,fontWeight:600,color:C.textFaint,letterSpacing:1,marginBottom:12}}>ATIVIDADES</div>

        {carregando&&<Spinner/>}
        {erro&&<ErroMsg msg={erro} onRetry={recarregar}/>}

        {!carregando&&!erro&&posts.map(post=>(
          <div key={post.id} style={{background:C.surface,borderRadius:16,overflow:"hidden",border:`1px solid ${C.border}`,marginBottom:12}}>
            <div style={{height:210,background:"#0a1820",display:"flex",alignItems:"flex-end",justifyContent:"flex-end",padding:10,position:"relative"}}>
              {post.fotoUrl&&post.fotoUrl!=="https://placeholder.mavifit.app/foto.jpg"
                ?<img src={post.fotoUrl} alt="" style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover"}}/>
                :<div style={{fontSize:32,opacity:.12}}>📷</div>
              }
              <div style={{position:"absolute",top:10,left:10,background:"rgba(0,0,0,.65)",borderRadius:20,padding:"3px 10px",display:"flex",alignItems:"center",gap:5,zIndex:1}}>
                <span style={{fontSize:10,color:"rgba(255,255,255,.7)",fontWeight:600}}>{post.atividade}</span>
                {post.duracaoMinutos&&<><span style={{color:"rgba(255,255,255,.3)",fontSize:9}}>•</span><span style={{fontSize:10,color:C.brand,fontWeight:600}}>{post.duracaoMinutos}min</span></>}
              </div>
            </div>
            <div style={{padding:"12px 14px"}}>
              <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
                <Av i={post.usuario.nome.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase()} size={34}/>
                <div style={{flex:1}}><div style={{fontWeight:600,fontSize:14}}>{post.usuario.nome}</div><div style={{fontSize:11,color:C.textMuted}}>{new Date(post.criadoEm).toLocaleDateString("pt-BR",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</div></div>
              </div>
              {post.legenda&&<p style={{fontSize:13,color:"#ccc",lineHeight:1.6,marginBottom:10}}>{post.legenda}</p>}
              <div style={{display:"flex",gap:8}}>
                <button onClick={()=>curtir(post.id)} style={{display:"flex",alignItems:"center",gap:5,background:post.curtiuEu?`${C.brand}18`:C.surface2,border:`1px solid ${post.curtiuEu?C.brand+"40":C.border}`,borderRadius:20,padding:"5px 12px",fontSize:12,color:post.curtiuEu?C.brand:C.textMuted,fontWeight:600}}>{post.curtiuEu?"❤️":"🤍"} {post.curtidas}</button>
                <button onClick={()=>setOpenComments(openComments===post.id?null:post.id)} style={{display:"flex",alignItems:"center",gap:5,background:C.surface2,border:`1px solid ${C.border}`,borderRadius:20,padding:"5px 12px",fontSize:12,color:C.textMuted,fontWeight:600}}>💬 {post.comentarios.length}</button>
              </div>
              {openComments===post.id&&(
                <div style={{marginTop:12}}>
                  {post.comentarios.map((c,i)=><div key={i} style={{display:"flex",gap:8,marginBottom:8,fontSize:12,color:"#ccc",lineHeight:1.5}}><span style={{color:C.brand,fontWeight:600,flexShrink:0}}>{c.nome}:</span><span>{c.texto}</span></div>)}
                  <div style={{display:"flex",gap:8,marginTop:6}}>
                    <input value={newComment} onChange={e=>setNewComment(e.target.value)} onKeyDown={e=>e.key==="Enter"&&submitComentario(post.id)} placeholder="Comentar…" style={{flex:1,background:C.surface2,border:`1px solid ${C.border}`,borderRadius:20,padding:"7px 14px",color:C.text,fontSize:12,outline:"none"}}/>
                    <button onClick={()=>submitComentario(post.id)} style={{background:C.brand,borderRadius:20,padding:"7px 14px",color:C.bg,fontSize:12,fontWeight:700}}>→</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
        {!carregando&&!erro&&posts.length===0&&(
          <div style={{textAlign:"center",padding:"48px 0",color:C.textMuted}}>
            <div style={{fontSize:32,marginBottom:10}}>🏃</div>
            <div style={{fontSize:14}}>Nenhuma atividade ainda.</div>
            <div style={{fontSize:12,marginTop:4}}>Seja o primeiro a fazer check-in!</div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── CHECKIN ───────────────────────────────────────────────────────────────────
function CheckinScreen({onSuccess}) {
  const { competicaoId } = useComp();
  const { recarregar } = useProgresso(competicaoId);
  const videoRef=useRef(null), canvasRef=useRef(null), streamRef=useRef(null);

  // importamos useRef aqui diretamente
  const { useRef: _useRef } = { useRef };
  const [step,setStep]=useState("camera");
  const [camReady,setCamReady]=useState(false);
  const [camError,setCamError]=useState(false);
  const [photoData,setPhotoData]=useState(null);
  const [photoTime,setPhotoTime]=useState(null);
  const [activity,setActivity]=useState("");
  const [duration,setDuration]=useState("");
  const [caption,setCaption]=useState("");
  const [facingMode,setFacingMode]=useState("environment");
  const [newTickets,setNewTickets]=useState([]);
  const [loading,setLoading]=useState(false);
  const [erro,setErro]=useState("");

  const ACTIVITIES=["Musculação","Corrida","Ciclismo","Natação","Futebol","Vôlei","Yoga","CrossFit","Caminhada","Funcional","Outra"];
  const CARDIO=["Corrida","Ciclismo","Natação","Caminhada"];
  const isCardio=CARDIO.includes(activity);
  const validDuration=!isCardio||(duration&&+duration>=30);

  const stopStream=()=>{if(streamRef.current){streamRef.current.getTracks().forEach(t=>t.stop());streamRef.current=null;}};

  const startCamera=async()=>{
    stopStream();setCamReady(false);setCamError(false);
    try{const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode,width:{ideal:1280},height:{ideal:720}},audio:false});streamRef.current=stream;if(videoRef.current){videoRef.current.srcObject=stream;videoRef.current.onloadedmetadata=()=>setCamReady(true);}}
    catch{setCamError(true);}
  };

  const capture=()=>{const v=videoRef.current,c=canvasRef.current;if(!v||!c)return;c.width=v.videoWidth;c.height=v.videoHeight;c.getContext("2d").drawImage(v,0,0);setPhotoData(c.toDataURL("image/jpeg",.85));setPhotoTime(new Date());stopStream();setStep("details");};

  const confirm=async()=>{
    setLoading(true);setErro("");
    try{
      const resultado = await checkinsApi.criar({
        competicaoId,
        fotoBase64: photoData,
        atividade: activity,
        duracaoMinutos: isCardio ? +duration : null,
        legenda: caption||null,
      });
      if(resultado.ticketsGerados) setNewTickets(resultado.ticketsGerados);
      await recarregar?.();
      setStep("done");
    }catch(e){
      setErro(e.message);
    }finally{
      setLoading(false);
    }
  };

  const fmtTime=d=>d?`${d.toLocaleDateString("pt-BR",{weekday:"short",day:"numeric",month:"short"})} · ${d.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}`:"";

  if(step==="done") return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:16,padding:32,textAlign:"center"}}>
      <div style={{fontSize:48}}>✅</div><Logo size={24}/>
      <div style={{fontSize:22,fontWeight:800}}>Check-in enviado!</div>
      <div style={{fontSize:13,color:C.textMuted,lineHeight:1.7}}>Sua atividade foi enviada para aprovação do RH.<br/>{newTickets.length>0&&<span style={{color:C.amber,fontWeight:700}}>🎟️ {newTickets.length} tickets gerados!</span>}</div>
      {newTickets.length>0&&(
        <div style={{display:"flex",gap:10,flexWrap:"wrap",justifyContent:"center"}}>
          {newTickets.map((t,i)=>(
            <div key={t} style={{background:`${C.amber}15`,border:`1.5px solid ${C.amber}50`,borderRadius:12,padding:"12px 18px",animation:`ticketIn .4s ease ${i*.1}s both`}}>
              <div style={{fontSize:10,color:C.textMuted,fontWeight:600,letterSpacing:1,marginBottom:2}}>TICKET</div>
              <div style={{fontSize:28,fontWeight:900,color:C.amber}}>#{t}</div>
            </div>
          ))}
        </div>
      )}
      <button onClick={onSuccess} style={{marginTop:8,padding:"12px 28px",borderRadius:14,background:C.brand,color:C.bg,fontWeight:700,fontSize:14}}>Ver feed →</button>
    </div>
  );

  if(step==="camera") return (
    <div style={{height:"100vh",display:"flex",flexDirection:"column",background:C.bg}} ref={el=>{if(el)startCamera();}}>
      <div style={{padding:"52px 16px 14px",display:"flex",alignItems:"center",justifyContent:"space-between"}}><Logo/><Pill>Câmera ao vivo</Pill></div>
      <div style={{flex:1,margin:"0 16px",borderRadius:20,overflow:"hidden",border:`1px solid ${C.border}`,background:"#000",display:"flex",alignItems:"center",justifyContent:"center",position:"relative"}}>
        {!camError?(
          <>
            <video ref={videoRef} autoPlay playsInline muted style={{width:"100%",height:"100%",objectFit:"cover",display:camReady?"block":"none"}} onLoadedMetadata={()=>{videoRef.current?.play();setCamReady(true);}}/>
            {!camReady&&<div style={{color:C.textMuted,fontSize:13,textAlign:"center"}}><div style={{fontSize:32,marginBottom:8,animation:"pulse 1.5s infinite"}}>📷</div>Iniciando câmera…</div>}
            {camReady&&["tl","tr","bl","br"].map(c=>(
              <div key={c} style={{position:"absolute",top:c.startsWith("t")?16:"auto",bottom:c.startsWith("b")?16:"auto",left:c.endsWith("l")?16:"auto",right:c.endsWith("r")?16:"auto",width:22,height:22,borderTop:c.startsWith("t")?`2px solid ${C.brand}`:"none",borderBottom:c.startsWith("b")?`2px solid ${C.brand}`:"none",borderLeft:c.endsWith("l")?`2px solid ${C.brand}`:"none",borderRight:c.endsWith("r")?`2px solid ${C.brand}`:"none"}}/>
            ))}
            {camReady&&<div style={{position:"absolute",bottom:14,left:14,background:"rgba(0,0,0,.6)",borderRadius:6,padding:"3px 8px",fontSize:10,color:C.brand,fontWeight:600,fontFamily:"monospace"}}>{new Date().toLocaleString("pt-BR")}</div>}
            {camReady&&<button onClick={()=>setFacingMode(f=>f==="environment"?"user":"environment")} style={{position:"absolute",top:14,right:14,background:"rgba(0,0,0,.5)",borderRadius:20,padding:"6px 10px",fontSize:16}}>🔄</button>}
          </>
        ):(
          <div style={{textAlign:"center",padding:32}}>
            <div style={{fontSize:36,marginBottom:12}}>🚫</div>
            <div style={{fontSize:14,fontWeight:600,marginBottom:6}}>Câmera não disponível</div>
            <div style={{fontSize:12,color:C.textMuted,lineHeight:1.6}}>O check-in Maví exige foto ao vivo.<br/>Permita o acesso à câmera.</div>
            <button onClick={startCamera} style={{marginTop:16,padding:"10px 20px",borderRadius:10,background:C.brand,color:C.bg,fontWeight:700,fontSize:13}}>Tentar novamente</button>
          </div>
        )}
      </div>
      <div style={{margin:"12px 16px",background:C.surface,border:`1px solid ${C.border}`,borderRadius:12,padding:"10px 14px"}}>
        <div style={{fontSize:11,color:C.textMuted,lineHeight:1.6}}>📷 <strong style={{color:C.text}}>Foto ao vivo obrigatória.</strong> Galeria desativada por integridade da competição.</div>
      </div>
      <div style={{padding:"12px 16px 90px",display:"flex",justifyContent:"center"}}>
        <button onClick={capture} disabled={!camReady} style={{width:70,height:70,borderRadius:"50%",background:camReady?C.brand:C.surface2,border:`3px solid ${camReady?C.brandDark:C.border}`,boxShadow:camReady?`0 0 24px ${C.brandGlow}`:"none",fontSize:26,color:camReady?C.bg:C.textFaint}}>📸</button>
      </div>
      <canvas ref={canvasRef} style={{display:"none"}}/>
    </div>
  );

  if(step==="details") return (
    <div style={{paddingBottom:90,minHeight:"100vh"}}>
      <div style={{padding:"52px 16px 14px",borderBottom:`1px solid ${C.border}`}}><Logo/><div style={{fontSize:11,color:C.textMuted,marginTop:8}}>Atividade · {fmtTime(photoTime)}</div></div>
      <div style={{padding:"16px"}}>
        <div style={{height:150,borderRadius:14,overflow:"hidden",marginBottom:18,border:`1px solid ${C.brand}40`,position:"relative",background:`${C.brand}08`}}>
          {photoData&&<img src={photoData} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/>}
          <div style={{position:"absolute",bottom:8,left:8,background:"rgba(0,0,0,.7)",borderRadius:6,padding:"3px 8px",fontSize:10,color:C.brand,fontWeight:600}}>✅ {fmtTime(photoTime)}</div>
        </div>
        <div style={{marginBottom:18}}>
          <label style={{fontSize:11,color:C.textMuted,fontWeight:600,letterSpacing:.5}}>ATIVIDADE *</label>
          <div style={{display:"flex",flexWrap:"wrap",gap:7,marginTop:10}}>
            {ACTIVITIES.map(a=><button key={a} onClick={()=>setActivity(a)} style={{padding:"7px 13px",borderRadius:20,fontSize:12,fontWeight:500,background:activity===a?`${C.brand}18`:C.surface2,border:`1px solid ${activity===a?C.brand+"55":C.border}`,color:activity===a?C.brand:C.textMuted}}>{a}</button>)}
          </div>
        </div>
        {isCardio&&(
          <div style={{marginBottom:18}}>
            <label style={{fontSize:11,color:C.textMuted,fontWeight:600,letterSpacing:.5}}>DURAÇÃO (min) * — mínimo 30</label>
            <input type="number" value={duration} onChange={e=>setDuration(e.target.value)} placeholder="Ex: 35" style={{width:"100%",marginTop:8,padding:"13px 15px",background:C.surface2,border:`1px solid ${duration&&+duration>=30?C.brand+"55":+duration>0&&+duration<30?C.red+"55":C.border}`,borderRadius:12,color:C.text,fontSize:16,outline:"none"}}/>
            {duration&&+duration<30&&<div style={{fontSize:11,color:C.red,marginTop:5}}>⚠️ Mínimo 30 minutos para cardio</div>}
          </div>
        )}
        <textarea value={caption} onChange={e=>setCaption(e.target.value)} placeholder="Como foi o treino? (opcional)" rows={2} style={{width:"100%",marginBottom:20,padding:"11px 13px",background:C.surface2,border:`1px solid ${C.border}`,borderRadius:12,color:C.text,fontSize:13,resize:"none",outline:"none"}}/>
        <div style={{display:"flex",gap:10}}>
          <button onClick={()=>{stopStream();setStep("camera");setPhotoData(null);}} style={{flex:.4,padding:14,borderRadius:12,background:C.surface2,border:`1px solid ${C.border}`,color:C.textMuted,fontWeight:600}}>← Refazer</button>
          <Btn onClick={()=>setStep("confirm")} disabled={!activity||!validDuration} style={{flex:1}}>Revisar →</Btn>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{paddingBottom:90,minHeight:"100vh"}}>
      <div style={{padding:"52px 16px 14px",borderBottom:`1px solid ${C.border}`}}><Logo/></div>
      <div style={{padding:"16px"}}>
        <div style={{background:C.surface,borderRadius:16,border:`1px solid ${C.border}`,overflow:"hidden",marginBottom:14}}>
          <div style={{height:160,position:"relative",background:"#081820"}}>
            {photoData&&<img src={photoData} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/>}
            <div style={{position:"absolute",bottom:8,left:8,background:"rgba(0,0,0,.7)",borderRadius:6,padding:"3px 8px",fontSize:10,color:C.brand,fontWeight:600}}>📷 {fmtTime(photoTime)}</div>
          </div>
          <div style={{padding:"13px 15px"}}>
            <div style={{fontWeight:700,fontSize:16,marginBottom:5}}>{activity}</div>
            {isCardio&&<div style={{fontSize:13,color:C.brand,marginBottom:4}}>⏱ {duration} minutos</div>}
            {caption&&<p style={{fontSize:13,color:"#ccc"}}>{caption}</p>}
          </div>
        </div>
        <div style={{background:`${C.amber}0d`,border:`1px solid ${C.amber}30`,borderRadius:12,padding:"12px 14px",marginBottom:16}}>
          <div style={{fontSize:12,fontWeight:700,color:C.amber,marginBottom:5}}>🎟️ Regra de tickets</div>
          <div style={{fontSize:12,color:"#ccc",lineHeight:1.6}}>3 tickets únicos são gerados automaticamente quando o admin aprovar seu 3º check-in da semana.</div>
        </div>
        {erro&&<div style={{fontSize:12,color:C.red,marginBottom:12,textAlign:"center",background:`${C.red}10`,padding:"10px",borderRadius:10}}>⚠️ {erro}</div>}
        <div style={{display:"flex",gap:10}}>
          <button onClick={()=>setStep("details")} style={{flex:.4,padding:14,borderRadius:12,background:C.surface2,border:`1px solid ${C.border}`,color:C.textMuted,fontWeight:600}}>← Editar</button>
          <Btn onClick={confirm} loading={loading} style={{flex:1}}>Confirmar ✓</Btn>
        </div>
      </div>
    </div>
  );
}

// ── RANKING ───────────────────────────────────────────────────────────────────
function RankingScreen() {
  const { competicaoId } = useComp();
  const { lista, carregando } = useRanking(competicaoId);
  const [tab,setTab]=useState("tickets");
  const sorted=[...lista].sort((a,b)=>tab==="tickets"?b.totalTickets-a.totalTickets:b.totalCheckins-a.totalCheckins);
  const medals=["🥇","🥈","🥉"];
  const total=lista.reduce((a,u)=>a+u.totalTickets,0);
  const podium=sorted.slice(0,3);
  const podiumOrder=[1,0,2];
  const podiumHeights=[90,120,70];
  const podiumColors=[C.textMuted,C.amber,C.brand];

  return (
    <div style={{paddingBottom:90}}>
      <div style={{padding:"52px 16px 14px",borderBottom:`1px solid ${C.border}`}}>
        <div style={{fontSize:11,color:C.textMuted,fontWeight:600,letterSpacing:1,marginBottom:4}}>2º SEMESTRE · 2026</div>
        <Logo size={22}/><div style={{fontSize:20,fontWeight:800,marginTop:6}}>Ranking 🏆</div>
        <div style={{display:"flex",background:C.surface2,borderRadius:10,padding:3,border:`1px solid ${C.border}`,marginTop:14}}>
          {[["tickets","🎟️ Tickets"],["checkins","✅ Check-ins"]].map(([id,lb])=>(
            <button key={id} onClick={()=>setTab(id)} style={{flex:1,padding:"8px 0",borderRadius:8,background:tab===id?C.surface:"transparent",border:tab===id?`1px solid ${C.border}`:"none",color:tab===id?C.text:C.textMuted,fontWeight:tab===id?600:400,fontSize:12}}>{lb}</button>
          ))}
        </div>
      </div>
      <div style={{padding:"20px 16px 0"}}>
        {carregando&&<Spinner/>}
        {!carregando&&podium.length>=3&&(
          <div style={{display:"flex",justifyContent:"center",alignItems:"flex-end",gap:10,marginBottom:24}}>
            {podiumOrder.map((rank,i)=>{
              const u=podium[rank];
              if(!u) return null;
              return (
                <div key={u.id} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:5}}>
                  <span style={{fontSize:16}}>{medals[rank]}</span>
                  <Av i={u.nome.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase()} size={rank===0?50:38} color={podiumColors[i]}/>
                  <span style={{fontSize:11,fontWeight:600,color:rank===0?C.amber:C.text,textAlign:"center",maxWidth:68}}>{u.nome.split(" ")[0]}</span>
                  <div style={{width:rank===0?68:54,height:podiumHeights[i],background:rank===0?`${C.amber}15`:C.surface,border:`1px solid ${rank===0?C.amber+"33":C.border}`,borderRadius:"8px 8px 0 0",display:"flex",alignItems:"center",justifyContent:"center"}}>
                    <span style={{fontWeight:900,fontSize:rank===0?20:15,color:rank===0?C.amber:C.textMuted}}>{tab==="tickets"?u.totalTickets:u.totalCheckins}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {!carregando&&sorted.map((u,i)=>(
          <div key={u.id} style={{display:"flex",alignItems:"center",gap:10,padding:"11px 13px",borderRadius:12,marginBottom:8,background:i===0?`${C.amber}08`:C.surface,border:`1px solid ${i===0?C.amber+"25":C.border}`}}>
            <span style={{fontSize:14,width:24,textAlign:"center"}}>{medals[i]||`#${i+1}`}</span>
            <Av i={u.nome.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase()} size={34} color={i===0?C.amber:C.brand}/>
            <div style={{flex:1}}><div style={{fontWeight:600,fontSize:14}}>{u.nome}</div><div style={{fontSize:11,color:C.textMuted}}>{u.totalCheckins} check-ins</div></div>
            <div style={{textAlign:"right"}}><div style={{fontWeight:800,fontSize:16,color:i===0?C.amber:C.text}}>{tab==="tickets"?u.totalTickets:u.totalCheckins}</div><div style={{fontSize:9,color:C.textFaint}}>{tab==="tickets"?"tickets":"check-ins"}</div></div>
            {tab==="tickets"&&total>0&&<div style={{width:32,textAlign:"right",fontSize:10,color:C.textFaint}}>{Math.round(u.totalTickets/total*100)}%</div>}
          </div>
        ))}
        {!carregando&&total>0&&(
          <div style={{marginTop:12,background:C.surface,border:`1px solid ${C.border}`,borderRadius:12,padding:"12px 14px",fontSize:12,color:C.textMuted,textAlign:"center"}}>
            Total de tickets: <span style={{color:C.amber,fontWeight:700}}>{total}</span> · Prêmio: <span style={{color:C.brand,fontWeight:700}}>R$ 1.200,00</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ── PROFILE ───────────────────────────────────────────────────────────────────
function ProfileScreen() {
  const { usuario, sair } = useAuth();
  const { competicaoId } = useComp();
  const { dados, carregando } = useProgresso(competicaoId);
  const [showTickets,setShowTickets]=useState(false);
  const initials=(usuario?.nome||"?").split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase();
  const tickets=dados?.tickets||[];
  const total=dados?.totalTickets||0;

  return (
    <div style={{paddingBottom:90}}>
      <div style={{padding:"52px 16px 24px",borderBottom:`1px solid ${C.border}`,textAlign:"center",background:`linear-gradient(180deg,${C.surface} 0%,${C.bg} 100%)`}}>
        <Logo size={18}/>
        <div style={{marginTop:20,marginBottom:14}}><Av i={initials} size={72} fz={24}/></div>
        <div style={{fontSize:20,fontWeight:800}}>{usuario?.nome}</div>
        <div style={{fontSize:12,color:C.textMuted,marginTop:4}}>{usuario?.email}</div>
        <div style={{display:"flex",justifyContent:"center",gap:28,marginTop:20}}>
          <div><div style={{fontSize:28,fontWeight:900,color:C.amber}}>{carregando?"…":total}</div><div style={{fontSize:10,color:C.textMuted,letterSpacing:.5}}>TICKETS</div></div>
          <div style={{width:1,background:C.border}}/>
          <div><div style={{fontSize:28,fontWeight:900,color:C.brand}}>{carregando?"…":dados?.checkinsSemana??0}/3</div><div style={{fontSize:10,color:C.textMuted,letterSpacing:.5}}>ESTA SEMANA</div></div>
        </div>
      </div>
      <div style={{padding:"16px"}}>
        <button onClick={()=>setShowTickets(!showTickets)} style={{width:"100%",background:C.surface,border:`1px solid ${C.border}`,borderRadius:14,padding:"14px 16px",textAlign:"left",marginBottom:16,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div><div style={{fontSize:13,fontWeight:700,marginBottom:2}}>🎟️ Meus tickets ({total})</div><div style={{fontSize:11,color:C.textMuted}}>Cada número é único e exclusivamente seu</div></div>
          <span style={{color:C.textMuted,fontSize:18}}>{showTickets?"↑":"↓"}</span>
        </button>
        {showTickets&&(
          <div style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:16}}>
            {tickets.length===0&&<div style={{fontSize:12,color:C.textMuted,padding:"8px 0"}}>Nenhum ticket ainda. Complete 3 check-ins em uma semana!</div>}
            {tickets.map(t=>(
              <div key={t.numero} style={{background:`${C.amber}12`,border:`1px solid ${C.amber}35`,borderRadius:10,padding:"8px 12px",textAlign:"center"}}>
                <div style={{fontSize:10,color:C.textMuted,fontWeight:600,letterSpacing:1}}>Nº</div>
                <div style={{fontSize:18,fontWeight:800,color:C.amber}}>#{t.numero}</div>
              </div>
            ))}
          </div>
        )}
        <button onClick={sair} style={{width:"100%",padding:14,borderRadius:12,background:C.surface,border:`1px solid ${C.border}`,color:C.textMuted,fontWeight:600,fontSize:14,marginTop:8}}>Sair da conta</button>
      </div>
    </div>
  );
}

// ── ADMIN ─────────────────────────────────────────────────────────────────────
function AdminScreen({onBack}) {
  const { competicaoId } = useComp();
  const { pendentes, relatorio, carregando, aprovar, reprovar, recarregar } = useAdmin(competicaoId);
  const [tab,setTab]=useState("pending");
  const [aprovando,setAprovando]=useState(null);

  const handleAprovar = async (id) => {
    setAprovando(id);
    try {
      const r = await aprovar(id);
      if(r.ticketsGerados) alert(`✅ Aprovado! Tickets gerados: #${r.ticketsGerados.join(", #")}`);
    } catch(e) { alert(e.message); }
    finally { setAprovando(null); }
  };

  const handleReprovar = async (id) => {
    const motivo = prompt("Motivo da reprovação (opcional):");
    try { await reprovar(id, motivo||""); }
    catch(e) { alert(e.message); }
  };

  return (
    <div style={{paddingBottom:90,minHeight:"100vh"}}>
      <div style={{padding:"52px 16px 14px",background:C.surface,borderBottom:`1px solid ${C.border}`}}>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
          <button onClick={onBack} style={{color:C.textMuted,fontSize:20}}>←</button>
          <Logo size={20}/><span style={{fontSize:16,fontWeight:700}}>/ Admin</span>
        </div>
        {relatorio&&(
          <div style={{display:"flex",gap:8,marginBottom:14}}>
            {[{l:"Participantes",v:relatorio.totalParticipantes,ic:"👥"},{l:"Check-ins",v:relatorio.totalCheckins,ic:"✅"},{l:"Tickets",v:relatorio.totalTickets,ic:"🎟️"}].map(s=>(
              <div key={s.l} style={{flex:1,background:C.surface2,border:`1px solid ${C.border}`,borderRadius:12,padding:"10px 8px",textAlign:"center"}}>
                <div>{s.ic}</div><div style={{fontSize:18,fontWeight:800,color:C.brand}}>{s.v}</div><div style={{fontSize:9,color:C.textMuted}}>{s.l}</div>
              </div>
            ))}
          </div>
        )}
        <div style={{display:"flex",background:C.bg,borderRadius:10,padding:3,border:`1px solid ${C.border}`}}>
          {[["pending",`✅ Aprovar (${pendentes.length})`],["reports","📊 Relatório"]].map(([id,lb])=>(
            <button key={id} onClick={()=>setTab(id)} style={{flex:1,padding:"8px 0",borderRadius:8,fontSize:11,fontWeight:600,background:tab===id?C.surface:"transparent",border:tab===id?`1px solid ${C.border}`:"none",color:tab===id?C.text:C.textMuted}}>{lb}</button>
          ))}
        </div>
      </div>
      <div style={{padding:"16px"}}>
        {tab==="pending"&&(
          <div>
            {carregando&&<Spinner/>}
            {!carregando&&pendentes.length===0&&<div style={{textAlign:"center",padding:"48px 0",color:C.textMuted}}><div style={{fontSize:32,marginBottom:10}}>✅</div>Nenhum check-in pendente</div>}
            {pendentes.map(item=>(
              <div key={item.id} style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:14,padding:14,marginBottom:12}}>
                <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
                  <Av i={(item.usuario?.nome||"?").split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase()} size={38}/>
                  <div style={{flex:1}}><div style={{fontWeight:600,fontSize:14}}>{item.usuario?.nome}</div><div style={{fontSize:11,color:C.textMuted}}>{item.atividade}{item.duracaoMinutos?` · ${item.duracaoMinutos}min`:""}</div></div>
                </div>
                {item.fotoUrl&&item.fotoUrl!=="https://placeholder.mavifit.app/foto.jpg"
                  ?<img src={item.fotoUrl} alt="" style={{width:"100%",height:140,objectFit:"cover",borderRadius:10,marginBottom:10}}/>
                  :<div style={{height:110,borderRadius:10,background:C.surface2,border:`1px solid ${C.border}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:24,color:C.textFaint,marginBottom:10}}>📷</div>
                }
                <div style={{display:"flex",gap:8}}>
                  <button onClick={()=>handleReprovar(item.id)} style={{flex:1,padding:10,borderRadius:10,background:`${C.red}12`,border:`1px solid ${C.red}30`,color:C.red,fontWeight:600,fontSize:13}}>✗ Reprovar</button>
                  <button onClick={()=>handleAprovar(item.id)} disabled={aprovando===item.id} style={{flex:1,padding:10,borderRadius:10,background:`${C.brand}18`,border:`1px solid ${C.brand}40`,color:C.brand,fontWeight:600,fontSize:13,opacity:aprovando===item.id?.6:1}}>{aprovando===item.id?"…":"✓ Aprovar"}</button>
                </div>
              </div>
            ))}
          </div>
        )}
        {tab==="reports"&&relatorio&&(
          <div>
            <div style={{fontSize:12,color:C.textMuted,marginBottom:14}}>2º Semestre · Jul – Dez 2026</div>
            {[{l:"Ativos esta semana",v:relatorio.ativosEstaSemana,s:`de ${relatorio.totalParticipantes} participantes`,ic:"📊"},{l:"Total de check-ins",v:relatorio.totalCheckins,s:`~${Math.round(relatorio.totalCheckins/(relatorio.totalParticipantes||1))} por pessoa`,ic:"✅"},{l:"Tickets emitidos",v:relatorio.totalTickets,ic:"🎟️"}].map(r=>(
              <div key={r.l} style={{display:"flex",alignItems:"center",gap:13,padding:13,borderRadius:12,marginBottom:10,background:C.surface,border:`1px solid ${C.border}`}}>
                <span style={{fontSize:22}}>{r.ic}</span>
                <div style={{flex:1}}><div style={{fontSize:11,color:C.textMuted}}>{r.l}</div><div style={{fontWeight:700,fontSize:18,color:C.brand}}>{r.v}</div>{r.s&&<div style={{fontSize:11,color:C.textFaint}}>{r.s}</div>}</div>
              </div>
            ))}
            {relatorio.top10?.slice(0,5).map((u,i)=>(
              <div key={i} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 13px",borderRadius:10,marginBottom:8,background:C.surface,border:`1px solid ${C.border}`}}>
                <span style={{fontSize:13,color:C.textMuted,width:20}}>#{i+1}</span>
                <Av i={u.nome.split(" ").map(w=>w[0]).join("").slice(0,2)} size={30}/>
                <div style={{flex:1,fontSize:13}}>{u.nome}</div>
                <Pill color={C.amber}>{u.tickets} 🎟️</Pill>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── APP SHELL ─────────────────────────────────────────────────────────────────
function AppShell() {
  const { usuario, carregando } = useAuth();
  const { competicaoId } = useComp();
  const [appState, setAppState] = useState("welcome");
  const [screen,   setScreen]   = useState("feed");
  const [showAdmin,setShowAdmin] = useState(false);

  if(carregando) return <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh"}}><Spinner/></div>;

  // se já tem sessão salva, vai direto para o app
  if(usuario && appState==="welcome") setAppState("app");

  const wrap = children => (
    <div style={{maxWidth:430,margin:"0 auto",minHeight:"100vh",background:C.bg}}>
      <style>{css}</style>
      {children}
    </div>
  );

  if(appState==="welcome") return wrap(<WelcomeScreen onLogin={()=>setAppState("login")} onSignup={()=>setAppState("signup")}/>);
  if(appState==="signup")  return wrap(<SignupScreen onBack={()=>setAppState("welcome")} onDone={()=>setAppState("app")}/>);
  if(appState==="login")   return wrap(<LoginScreen  onBack={()=>setAppState("welcome")} onDone={()=>setAppState("app")}/>);

  return wrap(
    <>
      {showAdmin
        ? <AdminScreen onBack={()=>setShowAdmin(false)}/>
        : <>
            {screen==="feed"    && <FeedScreen    onAdmin={()=>setShowAdmin(true)}/>}
            {screen==="checkin" && <CheckinScreen onSuccess={()=>setScreen("feed")}/>}
            {screen==="ranking" && <RankingScreen/>}
            {screen==="profile" && <ProfileScreen/>}
            <BottomNav active={screen} onNav={setScreen}/>
          </>
      }
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CompProvider>
        <AppShell/>
      </CompProvider>
    </AuthProvider>
  );
}
