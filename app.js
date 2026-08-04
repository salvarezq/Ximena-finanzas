const { useState, useMemo } = React;


// ── FONT & BASE STYLES ────────────────────────────────────────
const styleEl = document.createElement("style");
styleEl.textContent = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=DM+Serif+Display:ital@0;1&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #faf8f5; }
  input[type=date]::-webkit-calendar-picker-indicator { filter: opacity(0.4); }
  input::placeholder { color: #bbb; font-family: 'DM Sans', sans-serif; }
  select option { background: #fff; color: #1a1a1a; }
  ::-webkit-scrollbar { width: 0; height: 0; }
  @keyframes fadeUp { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
  @keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.03)} }
`;
document.head.appendChild(styleEl);

// ── DESIGN TOKENS ─────────────────────────────────────────────
const T = {
  // Palette: warm cream base, deep plum accent, soft sage
  bg:       "#faf8f5",
  surface:  "#ffffff",
  surface2: "#f5f2ee",
  surface3: "#ede9e3",
  border:   "rgba(0,0,0,0.07)",
  borderM:  "rgba(0,0,0,0.13)",
  plum:     "#3d2645",   // deep plum — primary
  plumSoft: "#6b4478",   // mid plum
  plumDim:  "rgba(61,38,69,0.08)",
  sage:     "#7a9e7e",   // soft sage — savings
  sageDim:  "rgba(122,158,126,0.12)",
  peach:    "#e8836a",   // peach — spending alert
  peachDim: "rgba(232,131,106,0.10)",
  ink:      "#1a1a1a",
  inkMid:   "#555555",
  inkLight: "#999999",
  inkFaint: "#cccccc",
  font:     "'DM Sans', sans-serif",
  serif:    "'DM Serif Display', Georgia, serif",
};

// ── CONSTANTS ─────────────────────────────────────────────────
const ACCOUNTS    = ["Nequi", "Bancolombia", "Efectivo"];
const INCOME_SRC  = ["Mesada", "Trabajo", "Apoyo familiar", "Otro"];
const EXPENSE_CATS = [
  "Comida & café",
  "Transporte",
  "Salidas & entretenimiento",
  "Ropa & belleza",
  "Universidad",
  "Inglés",
  "Ahorro",
  "Otro",
];
const MO_L = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
const MO_S = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];

const fmt      = n  => "$" + Math.round(Math.abs(n)).toLocaleString("es-CO");
const todayStr = () => new Date().toISOString().slice(0,10);
const mKey     = d  => d.slice(0,7);
const curMK    = () => new Date().toISOString().slice(0,7);
const mLabel   = k  => { const[y,m]=k.split("-"); return MO_L[+m-1]+" "+y; };

const CAT_EMOJI = {
  "Comida & café":"☕","Transporte":"🚌","Salidas & entretenimiento":"✨",
  "Ropa & belleza":"🌸","Universidad":"📚","Inglés":"🌍","Ahorro":"🎯","Otro":"·",
};
const ACC_EMOJI = { "Nequi":"💜","Bancolombia":"🏦","Efectivo":"💵" };

// ── LOCALSTORAGE ──────────────────────────────────────────────
function lsGet(key,def){ try{ const r=localStorage.getItem(key); return r?JSON.parse(r):def; }catch{return def;} }
function lsSet(key,val){ try{localStorage.setItem(key,JSON.stringify(val));}catch{} }
function usePersisted(key,def){
  const [val,setVal]=useState(()=>lsGet(key,def));
  const set=v=>{ setVal(prev=>{ const next=typeof v==="function"?v(prev):v; lsSet(key,next); return next; }); };
  return [val,set];
}

// ── INITIAL DATA ──────────────────────────────────────────────
const INIT_GOAL = { nombre:"Curso de Inglés", meta:0, ahorrado:0, emoji:"🌍" };
const INIT_BAL  = { Nequi:0, Bancolombia:0, Efectivo:0 };

// ── ATOMS ─────────────────────────────────────────────────────
const inputSt = {
  width:"100%", padding:"11px 14px", border:`1.5px solid ${T.border}`,
  borderRadius:12, background:T.surface, color:T.ink, fontSize:14,
  fontFamily:T.font, outline:"none",
};

function Card({children, style={}, accent=false}){
  return(
    <div style={{
      background:T.surface, borderRadius:18,
      border:`1.5px solid ${accent?T.plum:T.border}`,
      padding:"18px 20px", marginBottom:12,
      boxShadow:"0 2px 16px rgba(0,0,0,0.05)",
      animation:"fadeUp .3s ease",
      ...style,
    }}>{children}</div>
  );
}

function Label({children, style={}}){
  return <div style={{fontSize:10,color:T.inkLight,textTransform:"uppercase",letterSpacing:"0.12em",fontWeight:600,marginBottom:5,fontFamily:T.font,...style}}>{children}</div>;
}

function Field({label,children}){
  return <div style={{marginBottom:14}}><Label>{label}</Label>{children}</div>;
}

function Chip({children,active,onClick,color}){
  return(
    <button onClick={onClick} style={{
      padding:"6px 14px", borderRadius:99,
      border:`1.5px solid ${active?(color||T.plum):T.border}`,
      background:active?(color?color+"18":T.plumDim):"transparent",
      color:active?(color||T.plum):T.inkLight,
      fontSize:10, fontWeight:700, cursor:"pointer",
      letterSpacing:"0.08em", textTransform:"uppercase",
      fontFamily:T.font, whiteSpace:"nowrap", transition:"all .15s",
    }}>{children}</button>
  );
}

function Btn({children,onClick,variant="primary",full=false,small=false}){
  const base={
    display:"inline-flex",alignItems:"center",justifyContent:"center",gap:6,
    padding:small?"8px 14px":"12px 20px",borderRadius:12,
    fontSize:small?11:13,fontWeight:700,cursor:"pointer",
    fontFamily:T.font,letterSpacing:"0.03em",
    transition:"all .15s",width:full?"100%":"auto",border:"none",
  };
  const v={
    primary:{background:T.plum,color:"#fff"},
    ghost:  {background:"transparent",color:T.inkMid,border:`1.5px solid ${T.border}`},
    sage:   {background:T.sage,color:"#fff"},
    soft:   {background:T.plumDim,color:T.plum},
  };
  return <button onClick={onClick} style={{...base,...v[variant]}}>{children}</button>;
}

function Divider(){ return <div style={{height:1,background:T.border,margin:"12px 0"}}/>; }

function SecTitle({children,style={}}){
  return <div style={{fontSize:11,color:T.inkLight,textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:700,marginBottom:10,fontFamily:T.font,...style}}>{children}</div>;
}

function EmptyCard({emoji,msg,cta,onCta}){
  return(
    <Card style={{textAlign:"center",padding:"36px 20px"}}>
      <div style={{fontSize:32,marginBottom:10}}>{emoji}</div>
      <div style={{fontSize:13,color:T.inkFaint,marginBottom:14,fontWeight:500}}>{msg}</div>
      <Btn onClick={onCta} variant="soft" small>{cta}</Btn>
    </Card>
  );
}

function Toast({msg}){
  if(!msg) return null;
  return(
    <div style={{position:"fixed",top:18,left:"50%",transform:"translateX(-50%)",
      background:T.plum,color:"#fff",padding:"10px 24px",borderRadius:99,
      fontSize:12,fontWeight:700,zIndex:999,letterSpacing:"0.04em",
      boxShadow:"0 4px 24px rgba(61,38,69,0.3)",fontFamily:T.font,
      animation:"fadeUp .2s ease"}}>
      {msg}
    </div>
  );
}

// ── SAVINGS GOAL RING ─────────────────────────────────────────
function SavingsRing({ goal, size=120 }){
  const pct = goal.meta > 0 ? Math.min((goal.ahorrado/goal.meta)*100,100) : 0;
  const r=46, circ=2*Math.PI*r;
  const dash=circ*(pct/100);
  return(
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:8}}>
      <svg width={size} height={size} viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={r} fill="none" stroke={T.surface3} strokeWidth="7"/>
        <circle cx="50" cy="50" r={r} fill="none" stroke={T.sage} strokeWidth="7"
          strokeDasharray={`${dash} ${circ}`} strokeDashoffset={circ/4}
          strokeLinecap="round" style={{transition:"stroke-dasharray .6s ease"}}/>
        <text x="50" y="44" textAnchor="middle" fontSize="11" fill={T.inkLight} fontFamily={T.font} fontWeight="600">{goal.emoji}</text>
        <text x="50" y="58" textAnchor="middle" fontSize="14" fill={T.plum} fontFamily={T.font} fontWeight="700">{Math.round(pct)}%</text>
      </svg>
      <div style={{textAlign:"center"}}>
        <div style={{fontSize:11,fontWeight:700,color:T.plum}}>{goal.nombre}</div>
        <div style={{fontSize:10,color:T.inkLight,marginTop:2}}>{fmt(goal.ahorrado)} de {fmt(goal.meta)}</div>
      </div>
    </div>
  );
}

// ── MAIN APP ──────────────────────────────────────────────────
function App(){
  const [movs,     setMovs]    = usePersisted("xim_movs",    []);
  const [balances, setBalances]= usePersisted("xim_bal",     INIT_BAL);
  const [goal,     setGoal]    = usePersisted("xim_goal",    INIT_GOAL);
  const [budget,   setBudget]  = usePersisted("xim_budget",  0);
  const [nextId,   setNextId]  = usePersisted("xim_nextId",  1);
  const [tab,      setTab]     = useState("inicio");
  const [movForm,  setMovForm] = useState(null);
  const [editId,   setEditId]  = useState(null);
  const [filtroMes,setFiltroMes]=useState(curMK());
  const [filtroT,  setFiltroT] = useState("todos");
  const [toast,    setToast]   = useState(null);
  const [editGoal, setEditGoal]= useState(false);
  const [goalForm, setGoalForm]= useState({nombre:"",meta:"",emoji:"🌍"});
  const [editBudget,setEditBudget]=useState(false);
  const [budgetInput,setBudgetInput]=useState("");

  const showToast = m => { setToast(m); setTimeout(()=>setToast(null),2200); };
  const nid = () => { const i=nextId; setNextId(n=>n+1); return i; };

  const months = useMemo(()=>{
    const ks=[...new Set(movs.map(m=>mKey(m.fecha)))].sort().reverse();
    if(!ks.includes(curMK())) ks.unshift(curMK());
    return ks;
  },[movs]);

  const movsM   = useMemo(()=>movs.filter(m=>mKey(m.fecha)===filtroMes),[movs,filtroMes]);
  const ingM    = useMemo(()=>movsM.filter(m=>m.tipo==="ingreso").reduce((s,m)=>s+m.monto,0),[movsM]);
  const gasM    = useMemo(()=>movsM.filter(m=>m.tipo==="gasto").reduce((s,m)=>s+m.monto,0),[movsM]);
  const balM    = ingM - gasM;
  const totalB  = Object.values(balances).reduce((s,v)=>s+v,0);
  const budgetLeft = budget > 0 ? budget - gasM : 0;
  const budgetPct  = budget > 0 ? Math.min((gasM/budget)*100,100) : 0;

  const movsF = useMemo(()=>{
    let ms=movsM;
    if(filtroT!=="todos") ms=ms.filter(m=>m.tipo===filtroT);
    return [...ms].sort((a,b)=>b.fecha.localeCompare(a.fecha));
  },[movsM,filtroT]);

  const porCat = useMemo(()=>{
    const map={};
    movsM.filter(m=>m.tipo==="gasto").forEach(m=>{map[m.cat]=(map[m.cat]||0)+m.monto;});
    return Object.entries(map).sort((a,b)=>b[1]-a[1]);
  },[movsM]);

  // ── CRUD ──
  function openNew(tipo="gasto"){
    setMovForm({tipo,fuente:INCOME_SRC[0],cat:EXPENSE_CATS[0],desc:"",monto:"",cuenta:"Nequi",fecha:todayStr()});
    setEditId(null); setTab("nuevo");
  }
  function openEdit(m){
    setMovForm({tipo:m.tipo,fuente:m.fuente||INCOME_SRC[0],cat:m.cat||EXPENSE_CATS[0],desc:m.desc,monto:String(m.monto),cuenta:m.cuenta,fecha:m.fecha});
    setEditId(m.id); setTab("nuevo");
  }
  function saveMov(){
    if(!movForm.desc.trim()||!movForm.monto||isNaN(+movForm.monto)||+movForm.monto<=0) return;
    const amt=+movForm.monto;
    if(editId!==null){
      const old=movs.find(m=>m.id===editId);
      setBalances(b=>{const nb={...b};nb[old.cuenta]+=old.tipo==="ingreso"?-old.monto:old.monto;nb[movForm.cuenta]+=movForm.tipo==="ingreso"?amt:-amt;return nb;});
      setMovs(ms=>ms.map(m=>m.id===editId?{...m,...movForm,monto:amt}:m));
      showToast("Actualizado ✓");
    } else {
      setMovs(ms=>[...ms,{...movForm,monto:amt,id:nid()}]);
      setBalances(b=>({...b,[movForm.cuenta]:b[movForm.cuenta]+(movForm.tipo==="ingreso"?amt:-amt)}));
      // Si la categoría es Inglés o Ahorro, sumar al goal
      if(movForm.tipo==="gasto"&&(movForm.cat==="Inglés"||movForm.cat==="Ahorro")){
        setGoal(g=>({...g,ahorrado:g.ahorrado+amt}));
      }
      showToast("Registrado ✓");
    }
    setMovForm(null); setEditId(null); setTab("movimientos");
  }
  function delMov(id){
    const m=movs.find(x=>x.id===id);
    setBalances(b=>({...b,[m.cuenta]:b[m.cuenta]+(m.tipo==="ingreso"?-m.monto:m.monto)}));
    setMovs(ms=>ms.filter(x=>x.id!==id)); showToast("Eliminado");
  }

  function exportBackup(){
    const data={movs,balances,goal,budget,nextId,fecha:new Date().toISOString()};
    const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");
    a.href=url;a.download=`ximena-finanzas-${todayStr()}.json`;a.click();
    URL.revokeObjectURL(url); showToast("Backup descargado ✓");
  }
  function importBackup(e){
    const file=e.target.files[0];if(!file)return;
    const reader=new FileReader();
    reader.onload=ev=>{
      try{
        const d=JSON.parse(ev.target.result);
        if(d.movs)setMovs(d.movs);if(d.balances)setBalances(d.balances);
        if(d.goal)setGoal(d.goal);if(d.budget)setBudget(d.budget);
        if(d.nextId)setNextId(d.nextId);showToast("Datos restaurados ✓");
      }catch{showToast("Error al leer el archivo");}
    };
    reader.readAsText(file); e.target.value="";
  }

  const TABS=[
    {key:"inicio",      label:"Inicio",    emoji:"🏠"},
    {key:"movimientos", label:"Gastos",    emoji:"📋"},
    {key:"cuentas",     label:"Cuentas",   emoji:"💳"},
    {key:"meta",        label:"Mi Meta",   emoji:"🎯"},
    {key:"ajustes",     label:"Ajustes",   emoji:"⚙"},
  ];

  return(
    <div style={{fontFamily:T.font,background:T.bg,minHeight:"100vh",maxWidth:420,margin:"0 auto",color:T.ink}}>
      <Toast msg={toast}/>

      {/* ── HEADER ── */}
      <div style={{background:T.plum,padding:"28px 20px 0",position:"relative",overflow:"hidden"}}>
        {/* Decorative circle */}
        <div style={{position:"absolute",top:-40,right:-40,width:160,height:160,borderRadius:"50%",background:"rgba(255,255,255,0.05)"}}/>
        <div style={{position:"absolute",top:20,right:20,width:80,height:80,borderRadius:"50%",background:"rgba(255,255,255,0.04)"}}/>

        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:20,position:"relative"}}>
          <div>
            <div style={{fontSize:11,color:"rgba(255,255,255,0.5)",letterSpacing:"0.1em",fontWeight:600,marginBottom:4}}>Hola, Ximena 👋</div>
            <div style={{fontFamily:T.serif,fontSize:30,color:"#fff",lineHeight:1,letterSpacing:"-0.5px"}}>{fmt(totalB)}</div>
            <div style={{fontSize:10,color:"rgba(255,255,255,0.4)",marginTop:4,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em"}}>disponible en total</div>
          </div>
          <div style={{display:"flex",gap:8}}>
            <button onClick={()=>openNew("ingreso")} style={{background:"rgba(255,255,255,0.15)",border:"none",borderRadius:10,padding:"9px 14px",color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:T.font}}>+ Ingreso</button>
            <button onClick={()=>openNew("gasto")}   style={{background:"#fff",border:"none",borderRadius:10,padding:"9px 14px",color:T.plum,fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:T.font}}>+ Gasto</button>
          </div>
        </div>

        {/* Budget bar */}
        {budget>0&&(
          <div style={{background:"rgba(255,255,255,0.1)",borderRadius:12,padding:"12px 16px",marginBottom:16,position:"relative"}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
              <span style={{fontSize:11,color:"rgba(255,255,255,0.6)",fontWeight:600}}>Presupuesto del mes</span>
              <span style={{fontSize:11,color:budgetLeft>=0?"rgba(255,255,255,0.9)":"#ffb3a7",fontWeight:700}}>
                {budgetLeft>=0?`${fmt(budgetLeft)} libre`:"¡Límite superado!"}
              </span>
            </div>
            <div style={{background:"rgba(255,255,255,0.15)",borderRadius:99,height:5}}>
              <div style={{background:budgetPct>=90?"#ffb3a7":"#fff",height:"100%",borderRadius:99,width:`${budgetPct}%`,transition:"width .5s"}}/>
            </div>
            <div style={{fontSize:10,color:"rgba(255,255,255,0.4)",marginTop:4}}>{fmt(gasM)} gastado de {fmt(budget)}</div>
          </div>
        )}

        {/* Tabs */}
        <div style={{display:"flex",overflowX:"auto",gap:0}}>
          {TABS.map(t=>(
            <button key={t.key} onClick={()=>{setTab(t.key);setMovForm(null);setEditId(null);}}
              style={{flex:1,background:"none",border:"none",
                borderBottom:`2px solid ${tab===t.key?"rgba(255,255,255,0.9)":"transparent"}`,
                color:tab===t.key?"#fff":"rgba(255,255,255,0.4)",
                padding:"10px 2px",fontSize:9,fontWeight:700,cursor:"pointer",
                letterSpacing:"0.06em",textTransform:"uppercase",fontFamily:T.font,
                display:"flex",flexDirection:"column",alignItems:"center",gap:3,whiteSpace:"nowrap"}}>
              <span style={{fontSize:14}}>{t.emoji}</span>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{padding:"18px 16px 100px"}}>

        {/* ── INICIO ── */}
        {tab==="inicio"&&<>
          {/* Mes selector */}
          <div style={{display:"flex",gap:6,overflowX:"auto",marginBottom:14,paddingBottom:4}}>
            {months.map(mk=><Chip key={mk} active={filtroMes===mk} onClick={()=>setFiltroMes(mk)}>{MO_S[+mk.split("-")[1]-1]} {mk.slice(2,4)}</Chip>)}
          </div>

          {/* Balance cards */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
            <Card style={{margin:0,background:T.plumDim,border:`1.5px solid rgba(61,38,69,0.15)`}}>
              <div style={{fontSize:9,color:T.plumSoft,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:4}}>↑ Ingresos</div>
              <div style={{fontFamily:T.serif,fontSize:20,color:T.plum}}>{fmt(ingM)}</div>
            </Card>
            <Card style={{margin:0,background:budgetPct>=90?T.peachDim:T.surface2,border:`1.5px solid ${budgetPct>=90?"rgba(232,131,106,0.3)":T.border}`}}>
              <div style={{fontSize:9,color:budgetPct>=90?T.peach:T.inkLight,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:4}}>↓ Gastos</div>
              <div style={{fontFamily:T.serif,fontSize:20,color:budgetPct>=90?T.peach:T.ink}}>{fmt(gasM)}</div>
            </Card>
          </div>

          {/* Savings goal mini */}
          <Card style={{display:"flex",alignItems:"center",gap:16,cursor:"pointer"}} onClick={()=>setTab("meta")}>
            <SavingsRing goal={goal} size={80}/>
            <div style={{flex:1}}>
              <Label>Mi meta de ahorro</Label>
              <div style={{fontSize:15,fontWeight:700,color:T.plum,marginBottom:2}}>{goal.nombre}</div>
              <div style={{fontSize:12,color:T.inkLight}}>Llevas {fmt(goal.ahorrado)} ahorrados</div>
              {goal.meta>0&&goal.ahorrado>=goal.meta&&(
                <div style={{fontSize:11,color:T.sage,fontWeight:700,marginTop:4}}>🎉 ¡Meta alcanzada!</div>
              )}
            </div>
          </Card>

          {/* Gastos por categoría */}
          {porCat.length>0&&<>
            <SecTitle>En qué va el dinero</SecTitle>
            <Card>
              {porCat.map(([cat,monto],i)=>(
                <div key={cat} style={{marginBottom:i<porCat.length-1?14:0}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:5}}>
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <span style={{fontSize:16}}>{CAT_EMOJI[cat]||"·"}</span>
                      <span style={{fontSize:13,color:T.inkMid,fontWeight:500}}>{cat}</span>
                    </div>
                    <span style={{fontSize:13,fontWeight:700,color:T.ink}}>{fmt(monto)}</span>
                  </div>
                  <div style={{background:T.surface3,borderRadius:99,height:3}}>
                    <div style={{background:cat==="Ahorro"||cat==="Inglés"?T.sage:T.plumSoft,height:"100%",borderRadius:99,width:`${(monto/gasM)*100}%`,transition:"width .5s"}}/>
                  </div>
                </div>
              ))}
            </Card>
          </>}

          {/* Últimos movimientos */}
          <SecTitle style={{marginTop:4}}>Últimos movimientos</SecTitle>
          {[...movsM].sort((a,b)=>b.fecha.localeCompare(a.fecha)).slice(0,5).map(m=>(
            <MovRow key={m.id} m={m} onEdit={()=>openEdit(m)} onDelete={()=>delMov(m.id)}/>
          ))}
          {movsM.length===0&&<EmptyCard emoji="✨" msg="Aún no has registrado nada este mes" cta="Registrar primer movimiento" onCta={()=>openNew()}/>}

          {/* Presupuesto setup */}
          {budget===0&&(
            <Card style={{textAlign:"center",padding:"20px",background:T.plumDim,border:`1.5px solid rgba(61,38,69,0.15)`}}>
              <div style={{fontSize:14,marginBottom:4}}>💡</div>
              <div style={{fontSize:13,fontWeight:700,color:T.plum,marginBottom:4}}>Define tu presupuesto del mes</div>
              <div style={{fontSize:11,color:T.plumSoft,marginBottom:12}}>Así sabes cuándo estás gastando de más</div>
              <Btn onClick={()=>setEditBudget(true)} variant="soft" small>Definir presupuesto</Btn>
            </Card>
          )}

          {editBudget&&(
            <Card accent>
              <Label>Presupuesto mensual</Label>
              <div style={{display:"flex",gap:8,marginTop:6}}>
                <input value={budgetInput} onChange={e=>setBudgetInput(e.target.value)} type="number" placeholder="Ej: 800000" style={inputSt}/>
                <Btn onClick={()=>{if(+budgetInput>0){setBudget(+budgetInput);setEditBudget(false);setBudgetInput("");showToast("Presupuesto guardado ✓");}}} variant="primary" small>OK</Btn>
                <Btn onClick={()=>setEditBudget(false)} variant="ghost" small>✕</Btn>
              </div>
            </Card>
          )}
        </>}

        {/* ── MOVIMIENTOS ── */}
        {tab==="movimientos"&&<>
          <div style={{display:"flex",gap:6,overflowX:"auto",marginBottom:12,paddingBottom:4}}>
            {months.map(mk=><Chip key={mk} active={filtroMes===mk} onClick={()=>setFiltroMes(mk)}>{MO_S[+mk.split("-")[1]-1]} {mk.slice(2,4)}</Chip>)}
          </div>
          <div style={{display:"flex",gap:6,marginBottom:16}}>
            {["todos","ingreso","gasto"].map(t=>(
              <Chip key={t} active={filtroT===t} onClick={()=>setFiltroT(t)} color={t==="ingreso"?T.sage:t==="gasto"?T.peach:undefined}>
                {t==="todos"?"Todo":t==="ingreso"?"Ingresos":"Gastos"}
              </Chip>
            ))}
          </div>
          {movsF.length===0&&<EmptyCard emoji="📋" msg="Nada por aquí todavía" cta="Agregar" onCta={()=>openNew()}/>}
          {movsF.map(m=><MovRow key={m.id} m={m} onEdit={()=>openEdit(m)} onDelete={()=>delMov(m.id)}/>)}
        </>}

        {/* ── CUENTAS ── */}
        {tab==="cuentas"&&<>
          <SecTitle>Mis cuentas</SecTitle>
          {ACCOUNTS.map(acc=>{
            const inA =movs.filter(m=>m.cuenta===acc&&m.tipo==="ingreso").reduce((s,m)=>s+m.monto,0);
            const outA=movs.filter(m=>m.cuenta===acc&&m.tipo==="gasto").reduce((s,m)=>s+m.monto,0);
            return <CuentaCard key={acc} acc={acc} balance={balances[acc]} inA={inA} outA={outA}
              onAjustar={v=>{setBalances(b=>({...b,[acc]:v}));showToast("Saldo actualizado ✓");}}/>;
          })}
        </>}

        {/* ── META ── */}
        {tab==="meta"&&<>
          <SecTitle>Mi meta de ahorro</SecTitle>

          <Card style={{textAlign:"center",padding:"28px 20px"}}>
            <SavingsRing goal={goal} size={140}/>
            <div style={{marginTop:16}}>
              <div style={{fontFamily:T.serif,fontSize:22,color:T.plum,marginBottom:4}}>{goal.nombre}</div>
              <div style={{fontSize:13,color:T.inkLight}}>
                {fmt(goal.ahorrado)} ahorrados de {fmt(goal.meta)}
              </div>
              {goal.meta>0&&goal.ahorrado<goal.meta&&(
                <div style={{fontSize:12,color:T.sage,fontWeight:600,marginTop:6}}>
                  Te faltan {fmt(goal.meta-goal.ahorrado)} para lograrlo 💪
                </div>
              )}
              {goal.meta>0&&goal.ahorrado>=goal.meta&&(
                <div style={{fontSize:14,color:T.sage,fontWeight:700,marginTop:8,animation:"pulse 1s infinite"}}>🎉 ¡Lo lograste!</div>
              )}
            </div>
          </Card>

          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
            <Btn onClick={()=>{ setGoalForm({nombre:goal.nombre,meta:String(goal.meta),emoji:goal.emoji}); setEditGoal(true); }} variant="soft" full>Editar meta</Btn>
            <Btn onClick={()=>{ setGoal(g=>({...g,ahorrado:0})); showToast("Reiniciado"); }} variant="ghost" full>Reiniciar</Btn>
          </div>

          {editGoal&&(
            <Card accent>
              <Label>Configurar meta</Label>
              <div style={{marginTop:8}}>
                <Field label="Nombre de tu meta">
                  <input value={goalForm.nombre} onChange={e=>setGoalForm(f=>({...f,nombre:e.target.value}))} placeholder="Ej: Curso de Inglés" style={inputSt}/>
                </Field>
                <Field label="¿Cuánto necesitas ahorrar?">
                  <input value={goalForm.meta} onChange={e=>setGoalForm(f=>({...f,meta:e.target.value}))} type="number" placeholder="0" style={inputSt}/>
                </Field>
                <Field label="Emoji">
                  <input value={goalForm.emoji} onChange={e=>setGoalForm(f=>({...f,emoji:e.target.value}))} maxLength={2} style={{...inputSt,width:60}}/>
                </Field>
                <div style={{display:"flex",gap:8,marginTop:4}}>
                  <Btn onClick={()=>setEditGoal(false)} variant="ghost" full>Cancelar</Btn>
                  <Btn onClick={()=>{
                    if(!goalForm.nombre||!goalForm.meta) return;
                    setGoal(g=>({...g,nombre:goalForm.nombre,meta:+goalForm.meta,emoji:goalForm.emoji}));
                    setEditGoal(false); showToast("Meta actualizada ✓");
                  }} variant="primary" full>Guardar</Btn>
                </div>
              </div>
            </Card>
          )}

          <SecTitle style={{marginTop:8}}>💡 Tips para lograrlo</SecTitle>
          <Card>
            {[
              ["Usa la categoría 'Inglés'","Cada vez que gastes en el curso, registralo ahí y se suma automáticamente a tu meta"],
              ["Presupuesto semanal","Divide tu mesada entre 4 semanas para no gastar todo en los primeros días"],
              ["Revisa cada semana","5 minutos los domingos para ver en qué gastaste más"],
            ].map(([t,d],i)=>(
              <div key={i} style={{padding:"10px 0",borderBottom:i<2?`1px solid ${T.border}`:"none"}}>
                <div style={{fontSize:12,fontWeight:700,color:T.plum,marginBottom:3}}>{t}</div>
                <div style={{fontSize:11,color:T.inkLight,lineHeight:1.5}}>{d}</div>
              </div>
            ))}
          </Card>
        </>}

        {/* ── AJUSTES ── */}
        {tab==="ajustes"&&<>
          <SecTitle>Ajustes y backup</SecTitle>
          <Card>
            <div style={{fontSize:13,fontWeight:700,color:T.ink,marginBottom:4}}>Presupuesto mensual</div>
            <div style={{fontSize:12,color:T.inkLight,marginBottom:10}}>{budget>0?`Definido en ${fmt(budget)}`:"No definido aún"}</div>
            <Btn onClick={()=>setEditBudget(true)} variant="soft" small>{budget>0?"Cambiar":"Definir"}</Btn>
            {editBudget&&(
              <div style={{display:"flex",gap:8,marginTop:10}}>
                <input value={budgetInput} onChange={e=>setBudgetInput(e.target.value)} type="number" placeholder="Monto" style={inputSt}/>
                <Btn onClick={()=>{if(+budgetInput>0){setBudget(+budgetInput);setEditBudget(false);setBudgetInput("");showToast("Guardado ✓");}}} variant="primary" small>OK</Btn>
              </div>
            )}
          </Card>
          <Card>
            <div style={{fontSize:13,fontWeight:700,color:T.ink,marginBottom:4}}>Guardar copia de seguridad</div>
            <div style={{fontSize:11,color:T.inkLight,marginBottom:12,lineHeight:1.6}}>Descarga tus datos para no perder nada si cambias de celular.</div>
            <Btn onClick={exportBackup} variant="primary" full>Descargar backup</Btn>
          </Card>
          <Card>
            <div style={{fontSize:13,fontWeight:700,color:T.ink,marginBottom:4}}>Restaurar desde backup</div>
            <div style={{fontSize:11,color:T.inkLight,marginBottom:12,lineHeight:1.6}}>Sube un archivo de backup para recuperar tus datos.</div>
            <label style={{display:"block",width:"100%",padding:"11px 0",borderRadius:12,border:`1.5px solid ${T.border}`,background:"transparent",color:T.inkMid,fontSize:12,fontWeight:700,cursor:"pointer",textAlign:"center",fontFamily:T.font}}>
              Subir archivo .json
              <input type="file" accept=".json" onChange={importBackup} style={{display:"none"}}/>
            </label>
          </Card>
          <Card>
            <div style={{fontSize:11,color:T.inkFaint,lineHeight:1.7}}>
              Todos tus datos se guardan automáticamente en este navegador. Haz backup periódico para mayor seguridad.
            </div>
          </Card>
        </>}

        {/* ── NUEVO / EDITAR ── */}
        {tab==="nuevo"&&movForm&&<>
          <div style={{fontFamily:T.serif,fontSize:24,color:T.plum,marginBottom:22}}>
            {editId!==null?"Editar movimiento":movForm.tipo==="gasto"?"¿En qué gastaste?":"¿Cuánto recibiste?"}
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:20}}>
            {["gasto","ingreso"].map(t=>(
              <button key={t} onClick={()=>setMovForm(f=>({...f,tipo:t}))} style={{
                padding:"13px 0",borderRadius:14,display:"flex",alignItems:"center",justifyContent:"center",gap:8,
                border:`1.5px solid ${movForm.tipo===t?T.plum:T.border}`,
                background:movForm.tipo===t?T.plumDim:"transparent",
                color:movForm.tipo===t?T.plum:T.inkLight,
                fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:T.font,transition:"all .15s",
              }}>
                {t==="gasto"?"↓ Gasto":"↑ Ingreso"}
              </button>
            ))}
          </div>
          {movForm.tipo==="ingreso"&&(
            <Field label="Fuente">
              <select value={movForm.fuente} onChange={e=>setMovForm(f=>({...f,fuente:e.target.value}))} style={inputSt}>
                {INCOME_SRC.map(s=><option key={s}>{s}</option>)}
              </select>
            </Field>
          )}
          {movForm.tipo==="gasto"&&(
            <Field label="Categoría">
              <select value={movForm.cat} onChange={e=>setMovForm(f=>({...f,cat:e.target.value}))} style={inputSt}>
                {EXPENSE_CATS.map(s=><option key={s}>{CAT_EMOJI[s]} {s}</option>)}
              </select>
            </Field>
          )}
          <Field label="Descripción">
            <input value={movForm.desc} onChange={e=>setMovForm(f=>({...f,desc:e.target.value}))}
              placeholder={movForm.tipo==="ingreso"?"Ej: Mesada de octubre":"Ej: Almuerzo en la U"} style={inputSt}/>
          </Field>
          <Field label="¿Cuánto? ($COP)">
            <input value={movForm.monto} onChange={e=>setMovForm(f=>({...f,monto:e.target.value}))} type="number" min="0" placeholder="0" style={inputSt}/>
          </Field>
          <Field label="Cuenta">
            <select value={movForm.cuenta} onChange={e=>setMovForm(f=>({...f,cuenta:e.target.value}))} style={inputSt}>
              {ACCOUNTS.map(a=><option key={a}>{ACC_EMOJI[a]} {a}</option>)}
            </select>
          </Field>
          <Field label="Fecha">
            <input value={movForm.fecha} onChange={e=>setMovForm(f=>({...f,fecha:e.target.value}))} type="date" style={inputSt}/>
          </Field>
          <div style={{display:"flex",gap:10,marginTop:24}}>
            <Btn onClick={()=>{setMovForm(null);setEditId(null);setTab(editId!==null?"movimientos":"inicio");}} variant="ghost" full>Cancelar</Btn>
            <Btn onClick={saveMov} variant="primary" full>{editId!==null?"Guardar":"Registrar"}</Btn>
          </div>
        </>}
      </div>
    </div>
  );
}

// ── MOV ROW ───────────────────────────────────────────────────
function MovRow({m,onEdit,onDelete}){
  const d=new Date(m.fecha+"T12:00:00");
  const emoji = m.tipo==="ingreso" ? "💰" : (CAT_EMOJI[m.cat]||"·");
  return(
    <div style={{background:T.surface,border:`1.5px solid ${T.border}`,borderRadius:14,padding:"12px 14px",marginBottom:8,display:"flex",alignItems:"center",gap:12,animation:"fadeUp .2s ease"}}>
      <div style={{width:38,height:38,borderRadius:10,background:m.tipo==="ingreso"?T.sageDim:T.surface2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0}}>
        {emoji}
      </div>
      <div style={{flex:1,minWidth:0}}>
        <div style={{fontSize:13,fontWeight:600,color:T.ink,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{m.desc}</div>
        <div style={{display:"flex",gap:6,marginTop:3,alignItems:"center"}}>
          <span style={{fontSize:9,fontWeight:700,background:T.surface3,color:T.inkLight,padding:"2px 7px",borderRadius:99,textTransform:"uppercase",letterSpacing:"0.06em"}}>{m.cuenta}</span>
          <span style={{fontSize:9,color:T.inkFaint,fontWeight:600}}>{d.getDate()} {MO_S[d.getMonth()]}</span>
        </div>
      </div>
      <div style={{textAlign:"right",flexShrink:0}}>
        <div style={{fontSize:14,fontWeight:700,color:m.tipo==="ingreso"?T.sage:T.ink}}>
          {m.tipo==="ingreso"?"+":"-"}{fmt(m.monto)}
        </div>
        <div style={{display:"flex",gap:4,marginTop:4,justifyContent:"flex-end"}}>
          <button onClick={onEdit}   style={{background:"none",border:"none",cursor:"pointer",padding:"2px 4px",fontSize:12,color:T.inkFaint}}>✏</button>
          <button onClick={onDelete} style={{background:"none",border:"none",cursor:"pointer",padding:"2px 4px",fontSize:12,color:T.inkFaint}}>✕</button>
        </div>
      </div>
    </div>
  );
}

// ── CUENTA CARD ───────────────────────────────────────────────
function CuentaCard({acc,balance,inA,outA,onAjustar}){
  const [editing,setEditing]=useState(false);
  const [val,setVal]=useState("");
  return(
    <Card>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:40,height:40,borderRadius:10,background:T.surface2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20}}>{ACC_EMOJI[acc]}</div>
          <div>
            <div style={{fontSize:14,fontWeight:700,color:T.ink}}>{acc}</div>
          </div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <div style={{fontFamily:T.serif,fontSize:20,color:T.plum}}>{fmt(balance)}</div>
          <button onClick={()=>{setVal(String(balance));setEditing(e=>!e);}} style={{background:"none",border:"none",cursor:"pointer",fontSize:13,color:T.inkFaint,padding:2}}>✏</button>
        </div>
      </div>
      {editing&&(
        <div style={{background:T.surface2,borderRadius:10,padding:12,marginBottom:12}}>
          <Label>Ajustar saldo real</Label>
          <div style={{display:"flex",gap:8,marginTop:6}}>
            <input value={val} onChange={e=>setVal(e.target.value)} type="number" placeholder="Saldo actual" style={{...inputSt,background:T.surface}} autoFocus/>
            <Btn onClick={()=>{if(!isNaN(+val)){onAjustar(+val);setEditing(false);setVal("");}}} variant="primary" small>OK</Btn>
            <Btn onClick={()=>setEditing(false)} variant="ghost" small>✕</Btn>
          </div>
          <div style={{fontSize:9,color:T.inkFaint,marginTop:6}}>Este ajuste no crea un movimiento.</div>
        </div>
      )}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
        {[["↑ Entradas",inA,T.sage],["↓ Salidas",outA,T.peach]].map(([lbl,val,col])=>(
          <div key={lbl} style={{background:T.surface2,borderRadius:8,padding:"8px 12px"}}>
            <div style={{fontSize:9,color:T.inkLight,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:3}}>{lbl}</div>
            <div style={{fontSize:14,fontWeight:700,color:col}}>{fmt(val)}</div>
          </div>
        ))}
      </div>
    </Card>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  React.createElement(App)
);
