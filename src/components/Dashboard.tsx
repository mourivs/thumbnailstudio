import {useEffect,useState} from 'react';
import {Bookmark,Crown,FolderOpen,Gauge,Heart,Image as ImageIcon,Layers,LogIn,Rocket,Sparkles,Ticket,Zap,Check,X} from 'lucide-react';
import {tierLabel,useAccount,type Tier} from '../lib/account';
import {listProjects} from '../lib/storage';
import {config,type GenerationConfig} from '../lib/generation';
import {useCollection} from '../lib/collection';
import {useLibrary} from '../lib/useLibrary';
import {AppIcon,type Tone} from './AppIcon';

const tierTone:Record<Tier,Tone>={advanced:'violet',medium:'blue',free:'green'};
const tierIcon={advanced:Crown,medium:Zap,free:Sparkles} as const;
const feature=(f:Record<string,unknown>|undefined,k:string)=>f?.[k]===true;
type Go='home'|'projects'|'references';

export default function Dashboard({onNavigate}:{onNavigate:(page:Go)=>void}){
 const account=useAccount(),store=useCollection(),library=useLibrary();
 const [projects,setProjects]=useState<number|null>(null),[generation,setGeneration]=useState<GenerationConfig|null|'offline'>(null);
 useEffect(()=>{
  let alive=true;
  void listProjects().then(p=>{if(alive)setProjects(p.filter(x=>x.origin!=='pending').length)}).catch(()=>{if(alive)setProjects(0)});
  void config().then(c=>{if(alive)setGeneration(c)}).catch(()=>{if(alive)setGeneration('offline')});
  return()=>{alive=false};
 },[]);
 const {collection}=store,favorites=collection.items.filter(i=>i.favorite).length;
 const stats:{label:string;value:number|string;icon:typeof Heart;tone:Tone;go:Go}[]=[
  {label:'Projetos',value:projects??'…',icon:FolderOpen,tone:'blue',go:'projects'},
  {label:'Salvas',value:collection.items.length,icon:Bookmark,tone:'coral',go:'home'},
  {label:'Favoritas',value:favorites,icon:Heart,tone:'pink',go:'home'},
  {label:'Pastas',value:collection.folders.length,icon:Layers,tone:'amber',go:'home'},
  {label:'Acervo',value:library.status==='ready'?library.items.length:'…',icon:ImageIcon,tone:'violet',go:'references'},
 ];
 const order:Tier[]=['advanced','medium','free'];
 const byTier=new Map(account.credits.map(c=>[c.tier,c.available]));

 return <main className="page-simple dashboard-page">
  <header className="page-head"><span className="eyebrow">PAINEL</span><h1>Seu painel</h1><p>Créditos, plano e o que você já criou.</p></header>

  <section className="dash-card" aria-labelledby="credits-title">
   <div className="dash-head"><AppIcon icon={Ticket} tone="coral" size={36}/><div><h2 id="credits-title">Créditos de hoje</h2><p>Renovam todo dia à meia-noite (horário de Brasília).</p></div>
    {account.status==='signed-in'&&<strong className="dash-total">{account.total}</strong>}</div>
   {account.status==='signed-in'?<>
    <ul className="tier-row">{order.map(t=>{const Icon=tierIcon[t],n=byTier.get(t)??0;return <li key={t} className={'tier-card'+(n>0?'':' spent')}>
     <AppIcon icon={Icon} tone={tierTone[t]} size={34}/><span>{tierLabel[t]}</span><strong>{n}</strong><small>{n>0?'disponível':'usado hoje'}</small></li>})}</ul>
    <p className="settings-note">O 1º crédito do dia é Avançado, o 2º Intermediário e o 3º Grátis. Ainda não são cobrados: a geração com IA segue o orçamento local.</p>
    {account.error&&<p role="alert" className="account-error">{account.error}</p>}
   </>:account.status==='signed-out'?<div className="dash-empty"><p>Entre com sua conta Google para receber 3 créditos por dia.</p>
    <button type="button" className="outline-button" onClick={()=>void account.signInWithGoogle()}><LogIn size={15}/>Entrar com Google</button>
    {account.error&&<p role="alert" className="account-error">{account.error}</p>}</div>
   :<p className="settings-note">A conta não está configurada nesta cópia do estúdio.</p>}
  </section>

  {account.plans.length>0&&<section className="dash-card" aria-labelledby="plans-title">
   <div className="dash-head"><AppIcon icon={Rocket} tone="violet" size={36}/><div><h2 id="plans-title">Planos</h2><p>Cada plano tem os mesmos 3 créditos diários e mais bônus por dia.</p></div></div>
   <ul className="plan-row">{account.plans.map(p=>{const current=account.plan?.id===p.id||(!account.plan&&p.id==='free');return <li key={p.id} className={'plan-card'+(current?' current':'')}>
    <header><AppIcon icon={tierIcon[p.id]} tone={tierTone[p.id]} size={32}/><strong>{p.name}</strong>{current&&<span className="plan-badge">Seu plano</span>}</header>
    <p className="plan-bonus">+{p.daily_bonus} crédito{p.daily_bonus===1?'':'s'} por dia</p>
    <ul>
     <li><Check size={14}/>3 créditos diários</li>
     <li>{feature(p.features,'upscale')?<Check size={14}/>:<X size={14}/>}Ampliação até 4K</li>
     <li>{feature(p.features,'priority_queue')?<Check size={14}/>:<X size={14}/>}Fila prioritária</li>
     <li><Check size={14}/>{typeof p.features?.max_projects==='number'?'Até '+p.features.max_projects+' projetos':'Projetos ilimitados'}</li>
    </ul></li>})}</ul>
   <p className="settings-note">Limites provisórios. Preços e cobrança ainda não foram definidos.</p>
  </section>}

  <section className="dash-card" aria-labelledby="control-title">
   <div className="dash-head"><AppIcon icon={Gauge} tone="blue" size={36}/><div><h2 id="control-title">Controle</h2><p>O que está guardado neste navegador.</p></div></div>
   <ul className="stat-row">{stats.map(s=><li key={s.label}><button type="button" className="stat-card" onClick={()=>onNavigate(s.go)}><AppIcon icon={s.icon} tone={s.tone} size={34}/><strong>{s.value}</strong><span>{s.label}</span></button></li>)}</ul>
   {generation&&generation!=='offline'&&<dl className="kv">
    <div><dt>Pedidos de IA neste estúdio</dt><dd>{generation.requestsUsed}{generation.maxRequests!==null?' de '+generation.maxRequests:''}</dd></div>
    <div><dt>Orçamento local de IA</dt><dd>{generation.budgetUsd>0?'US$ '+generation.reservedUsd.toFixed(2)+' reservados de US$ '+generation.budgetUsd.toFixed(2):'Geração real desativada'}</dd></div>
   </dl>}
   {generation==='offline'&&<p className="settings-note">O servidor de geração local não está ativo, então o consumo de IA não aparece aqui.</p>}
  </section>
 </main>;
}
