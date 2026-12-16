import {useEffect,useId,useLayoutEffect,useMemo,useRef,useState,type CSSProperties,type KeyboardEvent} from 'react';
import {gsap} from 'gsap';
import {ArrowRight,ArrowUpRight,Bookmark,Check,Clapperboard,Coins,Download,FolderOpen,Heart,History,Images,LayoutGrid,Search,Settings2,Sparkles,X} from 'lucide-react';
import {tierLabel,useAccount,type Tier} from '../lib/account';
import {listProjects} from '../lib/storage';
import {config,type GenerationConfig} from '../lib/generation';
import {useCollection} from '../lib/collection';
import {useLibrary} from '../lib/useLibrary';
import {useProfile} from '../lib/profile';
import type {Project} from '../lib/model';
import './dashboard-glass.css';

// Painel em vidro (adaptado do "Adjustable Glass Dashboard" do 21st.dev) com a identidade do estúdio.
// Tudo o que aparece vem deste navegador, da conta ou do servidor local: nada de dados de exemplo.
type Go='home'|'projects'|'references';
type View='overview'|'credits'|'activity'|'collection';
type Glass={blur:number;opacity:number;saturation:number;edge:number;tint:string};
const GLASS_KEY='ts-dash-glass';
const defaults:Glass={blur:22,opacity:.34,saturation:1.2,edge:.55,tint:'#ed9888'};
const presets:{name:string;value:Partial<Glass>}[]=[{name:'Claro',value:{blur:8,opacity:.14,saturation:1.1,edge:.8}},{name:'Fosco',value:defaults},{name:'Sólido',value:{blur:32,opacity:.82,saturation:1,edge:.3}}];
const tabs:{id:View;label:string;icon:typeof LayoutGrid}[]=[{id:'overview',label:'Visão geral',icon:LayoutGrid},{id:'credits',label:'Créditos',icon:Coins},{id:'activity',label:'Atividade',icon:History},{id:'collection',label:'Coleção',icon:Bookmark}];
const order:Tier[]=['advanced','medium','free'];
const clamp=(v:number,lo:number,hi:number,f:number)=>Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):f;
const normalize=(g:Partial<Glass>):Glass=>({blur:clamp(g.blur??defaults.blur,0,40,defaults.blur),opacity:clamp(g.opacity??defaults.opacity,.08,.9,defaults.opacity),saturation:clamp(g.saturation??defaults.saturation,.5,2,defaults.saturation),edge:clamp(g.edge??defaults.edge,0,1,defaults.edge),tint:/^#[0-9a-f]{6}$/i.test(g.tint??'')?g.tint!:defaults.tint});
const loadGlass=()=>{try{return normalize(JSON.parse(localStorage.getItem(GLASS_KEY)??'{}'))}catch{return defaults}};
const pad=(n:number|string)=>typeof n==='number'?String(n).padStart(2,'0'):n;
const dayKey=(d:Date)=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
const validDate=(s:string)=>{const d=new Date(s);return Number.isNaN(d.getTime())?null:d};
const relDate=(iso:string)=>{const d=validDate(iso);if(!d)return '';const days=Math.floor((Date.now()-d.getTime())/864e5);return days<=0?'Hoje':days===1?'Ontem':d.toLocaleDateString('pt-BR',{day:'2-digit',month:'short'})};
function greeting(){const h=new Date().getHours();return h<12?'Bom dia':h<18?'Boa tarde':'Boa noite'}

function Meter({value,max,label}:{value:number;max:number;label:string}){
 const pct=max>0?clamp(value/max*100,0,100,0):0;
 return <div className="dg-track" role="progressbar" aria-label={label} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><i style={{width:pct+'%'}}/></div>;
}

export default function Dashboard({onNavigate}:{onNavigate:(page:Go)=>void}){
 const account=useAccount(),store=useCollection(),library=useLibrary(),{profile}=useProfile();
 const root=useRef<HTMLDivElement>(null),content=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const id=useId().replace(/:/g,'');
 const [projects,setProjects]=useState<Project[]|null>(null),[projectError,setProjectError]=useState(false),[generation,setGeneration]=useState<GenerationConfig|null|'offline'>(null);
 const [view,setView]=useState<View>('overview'),[glass,setGlass]=useState<Glass>(loadGlass),[glassOpen,setGlassOpen]=useState(false),[period,setPeriod]=useState<7|30>(7),[filter,setFilter]=useState(''),[notice,setNotice]=useState('');

 useEffect(()=>{
  let alive=true;
  void listProjects().then(p=>{if(alive)setProjects(p.filter(x=>x.origin!=='pending'))}).catch(()=>{if(alive)setProjectError(true)});
  void config().then(c=>{if(alive)setGeneration(c)}).catch(()=>{if(alive)setGeneration('offline')});
  return()=>{alive=false};
 },[]);
 useEffect(()=>{try{localStorage.setItem(GLASS_KEY,JSON.stringify(glass))}catch{/* só nesta sessão */}},[glass]);
 useEffect(()=>{if(glassOpen)root.current?.querySelector<HTMLButtonElement>('.dg-material button')?.focus()},[glassOpen]);
 useEffect(()=>{if(!notice)return;const t=window.setTimeout(()=>setNotice(''),3200);return()=>window.clearTimeout(t)},[notice]);
 // Entrada suave dos painéis a cada troca de aba; desligada com movimento reduzido.
 useLayoutEffect(()=>{
  const mm=gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)',()=>{const panels=content.current?.querySelectorAll('.dg-reveal');if(panels?.length)gsap.fromTo(panels,{y:12,opacity:.4,filter:'blur(3px)'},{y:0,opacity:1,filter:'blur(0px)',duration:.48,stagger:.05,ease:'power3.out',clearProps:'transform,opacity,filter'})});
  return()=>mm.revert();
 },[view]);

 const {collection}=store,favorites=collection.items.filter(i=>i.favorite).length;
 const byTier=new Map(account.credits.map(c=>[c.tier,c.available]));
 const signedIn=account.status==='signed-in';
 const online=generation!==null&&generation!=='offline',gen=online?generation:null,aiReady=Boolean(gen?.models.some(m=>m.available));
 const plan=account.plan??account.plans.find(p=>p.id==='free')??null;
 const maxProjects=typeof plan?.features?.max_projects==='number'?plan.features.max_projects as number:null;
 const sorted=useMemo(()=>[...(projects??[])].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)),[projects]);
 const visible=sorted.filter(p=>p.title.toLocaleLowerCase().includes(filter.trim().toLocaleLowerCase()));

 // Ritmo: versões criadas e projetos mexidos por dia, a partir das datas guardadas nos projetos.
 const points=useMemo(()=>{
  const days=Array.from({length:period},(_,i)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(period-1-i));return d});
  const versions=new Map<string,number>(),touched=new Map<string,number>();
  for(const p of projects??[]){
   for(const v of p.versions){const d=validDate(v.date);if(d)versions.set(dayKey(d),(versions.get(dayKey(d))??0)+1)}
   const u=validDate(p.updatedAt);if(u)touched.set(dayKey(u),(touched.get(dayKey(u))??0)+1);
  }
  return days.map(d=>({label:period===7?d.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.',''):d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}),versions:versions.get(dayKey(d))??0,touched:touched.get(dayKey(d))??0}));
 },[projects,period]);
 const totalVersions=points.reduce((s,p)=>s+p.versions,0),totalTouched=points.reduce((s,p)=>s+p.touched,0);
 const peak=Math.max(1,...points.flatMap(p=>[p.versions,p.touched]));
 const x=(i:number)=>points.length===1?300:i*600/(points.length-1),y=(v:number)=>180-v/peak*160;
 const line=(k:'versions'|'touched')=>points.map((p,i)=>x(i)+','+y(p[k])).join(' ');
 const labelEvery=Math.ceil(points.length/7);

 function changeView(next:View){setView(next);setGlassOpen(false)}
 function updateGlass(patch:Partial<Glass>){setGlass(g=>normalize({...g,...patch}))}
 function closeGlass(){setGlassOpen(false);trigger.current?.focus()}
 function exportCsv(){
  const clean=(v:string)=>'"'+(/^\s*[=+@-]/.test(v)?"'":'')+v.replace(/"/g,'""')+'"';
  const csv=['Projeto,Origem,Versões,Atualizado em',...visible.map(p=>[clean(p.title),clean(p.origin==='generated'?'IA':'Demonstração'),p.versions.length,clean(p.updatedAt)].join(','))].join('\r\n');
  const url=URL.createObjectURL(new Blob(['﻿'+csv],{type:'text/csv;charset=utf-8;'}));
  const a=document.createElement('a');a.href=url;a.download='projetos-thumbnail-studio.csv';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  setNotice('Lista de projetos exportada.');
 }
 const onTabKey=(e:KeyboardEvent<HTMLButtonElement>,i:number)=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();
  const n=tabs.length,next=e.key==='Home'?0:e.key==='End'?n-1:(i+(e.key==='ArrowRight'||e.key==='ArrowDown'?1:n-1))%n;
  changeView(tabs[next].id);(e.currentTarget.parentElement?.children[next] as HTMLButtonElement|undefined)?.focus();
 };
 const nav=(compact:boolean)=><nav className={compact?'dg-rail dg-glass':'dg-dock dg-glass'} aria-label={compact?'Atalhos do painel':'Seções do painel'}>
  {tabs.map((t,i)=><button key={t.id} type="button" aria-label={compact?t.label:undefined} title={compact?t.label:undefined} aria-current={view===t.id?'page':undefined} onClick={()=>changeView(t.id)} onKeyDown={e=>onTabKey(e,i)}><t.icon size={17} strokeWidth={1.7} aria-hidden="true"/><span>{t.label}</span></button>)}
 </nav>;

 const status=<ul className="dg-status" aria-label="Estado do sistema">
  <li><i className={'dot '+(aiReady?'ok':'off')}/>IA local <b>{generation===null?'…':aiReady?'disponível':online?'indisponível':'desconectada'}</b></li>
  <li><i className={'dot '+(signedIn?'ok':'idle')}/>Conta <b>{signedIn?'conectada':profile?'cadastro de teste':'local'}</b></li>
  <li><i className={'dot '+(library.status==='ready'?'ok':'idle')}/>Acervo <b>{library.status==='ready'?library.items.length+' itens':library.status==='error'?'indisponível':'…'}</b></li>
 </ul>;

 const creditsPanel=(big:boolean)=><section className={'dg-panel dg-balance dg-reveal'+(big?' is-big':'')} aria-labelledby={id+'-credits'}>
  <div className="dg-panel-title"><h2 id={id+'-credits'}>Créditos de hoje</h2><Coins size={17} aria-hidden="true"/></div>
  {signedIn?<>
   <strong className="dg-balance-value">{pad(account.total)}</strong>
   <p className="dg-balance-meta"><span className="dg-chip">renovam à meia-noite</span> horário de Brasília</p>
   <ul className="dg-tiers">{order.map(t=>{const n=byTier.get(t)??0;return <li key={t} className={n>0?'':'spent'}><span>{tierLabel[t]}</span><Meter value={n} max={1} label={tierLabel[t]+': '+n+' disponível'}/><b>{n>0?'disponível':'usado'}</b></li>})}</ul>
   {account.error&&<p role="alert" className="account-error">{account.error}</p>}
  </>:account.status==='signed-out'?<div className="dg-signin"><strong className="dg-balance-value is-ghost" aria-hidden="true">03</strong><p>créditos por dia, todo dia, ao entrar com sua conta Google.</p><button type="button" className="dg-button" onClick={()=>void account.signInWithGoogle()}>Entrar com Google<ArrowRight size={14} aria-hidden="true"/></button>{account.error&&<p role="alert" className="account-error">{account.error}</p>}</div>
  :account.status==='loading'?<p role="status">Carregando conta…</p>:<p className="dg-muted">A conta não está configurada nesta cópia do estúdio. Os créditos aparecem aqui quando o login estiver ligado.</p>}
  {plan&&<div className="dg-account"><span className="dg-account-icon"><Sparkles size={18} aria-hidden="true"/></span><div><strong>Plano {plan.name}</strong><span>+{plan.daily_bonus} crédito{plan.daily_bonus===1?'':'s'} por dia · proposta</span></div>{!big&&<button type="button" aria-label="Ver créditos e planos" onClick={()=>changeView('credits')}><ArrowUpRight size={18} aria-hidden="true"/></button>}</div>}
 </section>;

 const chart=<section className="dg-panel dg-rhythm dg-reveal" aria-labelledby={id+'-rhythm'}>
  <div className="dg-panel-title"><h2 id={id+'-rhythm'}>Seu ritmo</h2><div className="dg-segment" role="group" aria-label="Período">{([7,30] as const).map(n=><button key={n} type="button" aria-pressed={period===n} onClick={()=>setPeriod(n)}>{n} dias</button>)}</div></div>
  <div className="dg-summary"><div><span><i/>Versões criadas</span><strong>{totalVersions}</strong></div><div><span><i/>Projetos mexidos</span><strong>{totalTouched}</strong></div></div>
  {projects===null&&!projectError?<p role="status" className="dg-muted">Lendo projetos…</p>:totalVersions+totalTouched===0?<div className="dg-empty"><Clapperboard size={22} aria-hidden="true"/><h3>Nada neste período ainda</h3><p>Crie ou edite uma thumbnail e o seu ritmo aparece aqui.</p><button type="button" className="dg-text-button" onClick={()=>onNavigate('home')}>Ir para o estúdio<ArrowRight size={13} aria-hidden="true"/></button></div>
  :<div className="dg-chart"><div className="dg-chart-labels" aria-hidden="true"><span>{peak}</span><span>{Math.round(peak/2)}</span><span>0</span></div>
   <svg viewBox="0 0 600 185" preserveAspectRatio="none" role="img" aria-label={'Últimos '+period+' dias: '+totalVersions+' versões criadas e '+totalTouched+' projetos mexidos.'}>
    <defs><linearGradient id={id+'-area'} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--coral)" stopOpacity=".28"/><stop offset="1" stopColor="var(--coral)" stopOpacity="0"/></linearGradient></defs>
    {[20,100,180].map(v=><path key={v} d={'M0 '+v+' H600'} stroke="currentColor" opacity=".1" strokeDasharray="3 5"/>)}
    <path d={'M'+x(0)+' 185 '+points.map((p,i)=>'L'+x(i)+' '+y(p.versions)).join(' ')+' L'+x(points.length-1)+' 185 Z'} fill={'url(#'+id+'-area)'}/>
    <polyline points={line('versions')} fill="none" stroke="var(--coral)" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
    <polyline points={line('touched')} fill="none" stroke="currentColor" strokeOpacity=".45" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
   </svg>
   <div className="dg-chart-days" aria-hidden="true">{points.map((p,i)=>i%labelEvery===0||i===points.length-1?<span key={i} style={{left:x(i)/6+'%',transform:i===0?'none':i===points.length-1?'translateX(-100%)':'translateX(-50%)'}}>{p.label}</span>:null)}</div>
  </div>}
 </section>;

 const projectList=(limit?:number)=><div className="dg-list">{visible.length?visible.slice(0,limit).map(p=><button type="button" className="dg-row" key={p.id} onClick={()=>onNavigate('projects')}>
  <span className={'dg-row-icon'+(p.origin==='generated'?' is-ai':'')}>{p.origin==='generated'?<Sparkles size={16} aria-hidden="true"/>:<Clapperboard size={16} aria-hidden="true"/>}</span>
  <span className="dg-row-name"><strong>{p.title||'Sem título'}</strong><span>{p.origin==='generated'?'Gerado por IA':'Demonstração'} · {relDate(p.updatedAt)}</span></span>
  <span className="dg-row-badge">{p.versions.length} {p.versions.length===1?'versão':'versões'}</span>
 </button>)
 :<div className="dg-empty"><Search size={22} aria-hidden="true"/><h3>{filter?'Nenhum projeto com esse nome':projectError?'Não foi possível ler os projetos':'Nenhum projeto ainda'}</h3><p>{filter?'Tente outro nome.':projectError?'Abra Projetos para tentar novamente.':'Seus projetos aparecem aqui assim que você criar o primeiro.'}</p>{filter&&<button type="button" className="dg-text-button" onClick={()=>setFilter('')}>Limpar busca</button>}</div>}</div>;

 const limits=<section className="dg-panel dg-reveal" aria-labelledby={id+'-limits'}>
  <div className="dg-panel-title"><h2 id={id+'-limits'}>Limites</h2><span className="dg-small">neste estúdio</span></div>
  <div className="dg-goals">
   {gen&&gen.maxRequests!==null&&<div className="dg-goal"><div className="dg-goal-top"><span className="dg-goal-icon"><Sparkles size={16} aria-hidden="true"/></span><strong>Pedidos de IA</strong><span>{gen.requestsUsed} / {gen.maxRequests}</span></div><Meter value={gen.requestsUsed} max={gen.maxRequests} label="Pedidos de IA usados"/></div>}
   {gen&&gen.budgetUsd>0&&<div className="dg-goal"><div className="dg-goal-top"><span className="dg-goal-icon"><Coins size={16} aria-hidden="true"/></span><strong>Orçamento local</strong><span>US$ {gen.reservedUsd.toFixed(2)} / {gen.budgetUsd.toFixed(2)}</span></div><Meter value={gen.reservedUsd} max={gen.budgetUsd} label="Orçamento reservado"/></div>}
   {maxProjects!==null&&<div className="dg-goal"><div className="dg-goal-top"><span className="dg-goal-icon"><FolderOpen size={16} aria-hidden="true"/></span><strong>Projetos do plano</strong><span>{projects?.length??'…'} / {maxProjects}</span></div><Meter value={projects?.length??0} max={maxProjects} label="Projetos usados do plano"/></div>}
   <div className="dg-goal"><div className="dg-goal-top"><span className="dg-goal-icon"><Images size={16} aria-hidden="true"/></span><strong>Acervo de referências</strong><span>{library.status==='ready'?library.items.length+' / 2000':'—'}</span></div><Meter value={library.status==='ready'?library.items.length:0} max={2000} label="Vagas usadas no acervo"/></div>
  </div>
  {generation==='offline'&&<p className="dg-muted dg-note">O servidor de geração local não está ativo, então o consumo de IA não aparece aqui.</p>}
 </section>;

 const title=view==='overview'?(profile?'Painel de '+profile.name.split(' ')[0]:'Seu painel'):tabs.find(t=>t.id===view)!.label;
 return <div ref={root} className="dg-root" style={{'--dg-blur':glass.blur+'px','--dg-opacity':glass.opacity,'--dg-saturation':glass.saturation,'--dg-edge':glass.edge,'--dg-tint':glass.tint} as CSSProperties} onKeyDown={e=>{if(e.key==='Escape'&&glassOpen)closeGlass()}}>
  <div className="dg-room" aria-hidden="true"><img src="/assets/gameplay.png" alt=""/><img src="/assets/adventure.png" alt=""/><img src="/assets/podcast.png" alt=""/><i/></div>
  <main className="dg-workspace page-simple dashboard-page">
   <header className="dg-topbar dg-glass">
    <div className="dg-hello"><span className="eyebrow">PAINEL</span><p>{greeting()}{profile?', '+profile.name.split(' ')[0]:''}.</p></div>
    {status}
    <button type="button" ref={trigger} className="dg-adjust" aria-expanded={glassOpen} aria-controls={id+'-material'} onClick={()=>setGlassOpen(o=>!o)}><Settings2 size={15} aria-hidden="true"/><span>Ajustar vidro</span></button>
   </header>
   <div className="dg-stage">
    {nav(true)}
    <section className="dg-main dg-glass" aria-labelledby={id+'-title'}>
     <div className="dg-heading"><div><p className="dg-muted">{view==='overview'?'Tudo do seu estúdio num lugar só.':view==='credits'?'Saldo do dia e planos propostos.':view==='activity'?'Projetos deste navegador.':'O que você guardou para usar depois.'}</p><h1 id={id+'-title'}>{title}</h1></div>
      {view==='activity'&&visible.length>0&&<button type="button" className="dg-button" onClick={exportCsv}><Download size={14} aria-hidden="true"/>Exportar CSV</button>}
     </div>
     <div className="dg-mobile-nav">{nav(false)}</div>
     <div ref={content} key={view} className="dg-view">
      {view==='overview'&&<>
       <div className="dg-grid-top">{creditsPanel(false)}{chart}</div>
       <div className="dg-grid-low">
        <section className="dg-panel dg-reveal" aria-labelledby={id+'-recent'}><div className="dg-panel-title"><h2 id={id+'-recent'}>Projetos recentes</h2><button type="button" className="dg-text-button" onClick={()=>changeView('activity')}>Ver todos<ArrowRight size={13} aria-hidden="true"/></button></div>{projectList(4)}</section>
        {limits}
       </div>
      </>}
      {view==='credits'&&<>
       <div className="dg-grid-top">{creditsPanel(true)}{limits}</div>
       {account.plans.length>0&&<section className="dg-panel dg-reveal" aria-labelledby={id+'-plans'}>
        <div className="dg-panel-title"><h2 id={id+'-plans'}>Planos</h2><span className="dg-flag">proposta · ainda não vigente</span></div>
        <ul className="dg-plans">{account.plans.map(p=>{const current=account.plan?.id===p.id||(!account.plan&&p.id==='free');return <li key={p.id} className={current?'current':''}>
         <div><strong>{p.name}</strong>{current&&<span className="dg-flag on">seu plano</span>}</div>
         <p>+{p.daily_bonus} crédito{p.daily_bonus===1?'':'s'} por dia</p>
         <small>3 créditos diários · {typeof p.features?.max_projects==='number'?'até '+p.features.max_projects+' projetos':'projetos ilimitados'}</small></li>})}</ul>
        <p className="dg-muted dg-note">Ordem de uso: 1º Avançado, 2º Intermediário, 3º Grátis. Preços e cobrança ainda não foram definidos; os créditos ainda não são cobrados.</p>
       </section>}
      </>}
      {view==='activity'&&<section className="dg-panel dg-reveal" aria-labelledby={id+'-all'}>
       <div className="dg-panel-title"><h2 id={id+'-all'}>Projetos <span className="dg-count">{projects?.length??'…'}</span></h2>
        <label className="dg-search"><Search size={15} aria-hidden="true"/><input aria-label="Buscar projetos" placeholder="Buscar projetos" value={filter} onChange={e=>setFilter(e.target.value)}/>{filter&&<button type="button" aria-label="Limpar busca" onClick={()=>setFilter('')}><X size={14} aria-hidden="true"/></button>}</label></div>
       {projectList()}
      </section>}
      {view==='collection'&&<div className="dg-stats dg-reveal">
       {([['Projetos',projectError?'—':projects?.length??'…',FolderOpen,'projects'],['Salvas',collection.items.length,Bookmark,'home'],['Favoritas',favorites,Heart,'home'],['Pastas',collection.folders.length,FolderOpen,'home'],['Acervo',library.status==='ready'?library.items.length:library.status==='error'?'—':'…',Images,'references']] as const).map(([label,value,Icon,go])=>
        <button type="button" key={label} className="dg-panel dg-stat" onClick={()=>onNavigate(go)}><span className="dg-panel-title"><span>{label}</span><Icon size={16} aria-hidden="true"/></span><strong>{pad(value)}</strong><span className="dg-stat-go">Abrir<ArrowRight size={12} aria-hidden="true"/></span></button>)}
       {library.status==='error'&&<p role="alert" className="account-error">Não foi possível carregar o acervo. <button type="button" className="text-button" onClick={library.retry}>Tentar novamente</button></p>}
      </div>}
     </div>
     <footer className="dg-footer"><span><i/>Dados reais deste navegador, da sua conta e do servidor local. Nada aqui é exemplo.</span></footer>
     <div className="dg-desktop-dock">{nav(false)}</div>
    </section>
   </div>
   {glassOpen&&<aside className="dg-material" id={id+'-material'} aria-label="Aparência do vidro">
    <div className="dg-material-title"><h2><Settings2 size={17} aria-hidden="true"/>Aparência do vidro</h2><button type="button" className="dg-icon-button" aria-label="Fechar ajustes do vidro" onClick={closeGlass}><X size={17} aria-hidden="true"/></button></div>
    <p>Só muda o visual do painel. Fica salvo neste navegador.</p>
    <div className="dg-sample" aria-hidden="true"><LayoutGrid size={24} strokeWidth={1.2}/>Prévia do material</div>
    <div className="dg-presets" role="group" aria-label="Predefinições">{presets.map(p=><button key={p.name} type="button" onClick={()=>updateGlass(p.value)}>{p.name}</button>)}</div>
    {([['blur','Desfoque',0,40,1,Math.round(glass.blur)+' px'],['opacity','Opacidade',.08,.9,.01,Math.round(glass.opacity*100)+'%'],['saturation','Saturação',.5,2,.05,Math.round(glass.saturation*100)+'%'],['edge','Brilho da borda',0,1,.05,Math.round(glass.edge*100)+'%']] as const).map(([k,label,min,max,step,out])=>
     <label className="dg-range" key={k}><span>{label}<output>{out}</output></span><input type="range" min={min} max={max} step={step} value={glass[k]} onChange={e=>updateGlass({[k]:Number(e.target.value)})}/></label>)}
    <label className="dg-tint">Cor do vidro<input type="color" value={glass.tint} onChange={e=>updateGlass({tint:e.target.value})}/></label>
    <button type="button" className="dg-reset" onClick={()=>setGlass(defaults)}>Restaurar padrão</button>
   </aside>}
  </main>
  {notice&&<div className="dg-toast" role="status"><Check size={15} aria-hidden="true"/>{notice}</div>}
 </div>;
}
