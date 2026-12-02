import {useEffect,useState} from 'react';
import {tierLabel,useAccount,type Tier} from '../lib/account';
import {listProjects} from '../lib/storage';
import {config,type GenerationConfig} from '../lib/generation';
import {useCollection} from '../lib/collection';
import {useLibrary} from '../lib/useLibrary';
import {useProfile} from '../lib/profile';

type Go='home'|'projects'|'references';
const order:Tier[]=['advanced','medium','free'];
const pad=(n:number|string)=>typeof n==='number'?String(n).padStart(2,'0'):n;

// Painel sem ícones decorativos: números, barras e linhas de estado, como um instrumento.
function Bar({value,max,label}:{value:number;max:number;label:string}){
 const pct=max>0?Math.max(0,Math.min(100,(value/max)*100)):0;
 return <div className="tdash-bar" role="img" aria-label={label}><i style={{width:pct+'%'}}/></div>;
}

export default function Dashboard({onNavigate}:{onNavigate:(page:Go)=>void}){
 const account=useAccount(),store=useCollection(),library=useLibrary(),{profile}=useProfile();
 const [projects,setProjects]=useState<number|null>(null),[projectError,setProjectError]=useState(false),[generation,setGeneration]=useState<GenerationConfig|null|'offline'>(null);
 useEffect(()=>{
  let alive=true;
  void listProjects().then(p=>{if(alive)setProjects(p.filter(x=>x.origin!=='pending').length)}).catch(()=>{if(alive)setProjectError(true)});
  void config().then(c=>{if(alive)setGeneration(c)}).catch(()=>{if(alive)setGeneration('offline')});
  return()=>{alive=false};
 },[]);
 const {collection}=store,favorites=collection.items.filter(i=>i.favorite).length;
 const stats:{label:string;value:number|string;go:Go}[]=[
  {label:'Projetos',value:projectError?'—':projects??'…',go:'projects'},
  {label:'Salvas',value:collection.items.length,go:'home'},
  {label:'Favoritas',value:favorites,go:'home'},
  {label:'Pastas',value:collection.folders.length,go:'home'},
  {label:'Acervo',value:library.status==='ready'?library.items.length:library.status==='error'?'—':'…',go:'references'},
 ];
 const byTier=new Map(account.credits.map(c=>[c.tier,c.available]));
 const online=generation!==null&&generation!=='offline';
 const gen=online?generation:null;
 const available=Boolean(gen?.models.some(m=>m.available));

 return <main className="page-simple dashboard-page tdash">
  <header className="tdash-head">
   <div><span className="eyebrow">PAINEL</span><h1>{profile?'Painel de '+profile.name.split(' ')[0]:'Seu painel'}</h1></div>
   <ul className="tdash-status" aria-label="Estado do sistema">
    <li><i className={'dot '+(available?'ok':'off')}/>IA local <b>{generation===null?'…':available?'disponível':online?'indisponível':'desconectada'}</b></li>
    <li><i className={'dot '+(account.status==='signed-in'?'ok':'idle')}/>Conta <b>{account.status==='signed-in'?'conectada':profile?'cadastro de teste':'local'}</b></li>
    <li><i className={'dot '+(library.status==='ready'?'ok':'idle')}/>Acervo <b>{library.status==='ready'?library.items.length+' itens':library.status==='error'?'indisponível':'…'}</b></li>
   </ul>
  </header>

  <section className="tdash-panel" aria-labelledby="credits-title">
   <div className="tdash-title"><h2 id="credits-title">Créditos de hoje</h2><span>renovam à meia-noite · Brasília</span>{account.status==='signed-in'&&<strong className="tdash-total">{pad(account.total)}</strong>}</div>
   {account.status==='signed-in'?<>
    <ul className="tdash-tiers">{order.map(t=>{const n=byTier.get(t)??0;return <li key={t} className={n>0?'':'spent'}>
     <span className="k">{tierLabel[t]}</span><strong>{pad(n)}</strong><Bar value={n} max={1} label={tierLabel[t]+': '+n+' disponível'}/><small>{n>0?'disponível':'usado hoje'}</small></li>})}</ul>
    <p className="tdash-note">Ordem de uso: 1º Avançado, 2º Intermediário, 3º Grátis. Os créditos ainda não são cobrados e o nível não muda o modelo.</p>
    {account.error&&<p role="alert" className="account-error">{account.error}</p>}
   </>:account.status==='signed-out'?<div className="tdash-empty"><p>Entre com sua conta Google para receber 3 créditos por dia.</p>
    <button type="button" className="outline-button" onClick={()=>void account.signInWithGoogle()}>Entrar com Google</button>
    {account.error&&<p role="alert" className="account-error">{account.error}</p>}</div>
   :account.status==='loading'?<p role="status">Carregando conta…</p>:<p className="tdash-note">A conta não está configurada nesta cópia do estúdio. Os créditos aparecem aqui quando o login estiver ligado.</p>}
  </section>

  <section className="tdash-panel" aria-labelledby="control-title">
   <div className="tdash-title"><h2 id="control-title">Controle</h2><span>guardado neste navegador</span></div>
   <ul className="tdash-stats">{stats.map(s=><li key={s.label}><button type="button" onClick={()=>onNavigate(s.go)}><span className="k">{s.label}</span><strong>{pad(s.value)}</strong></button></li>)}</ul>
   {projectError&&<p role="alert" className="account-error">Não foi possível ler os projetos. Abra Projetos para tentar novamente.</p>}
   {library.status==='error'&&<p role="alert" className="account-error">Não foi possível carregar o acervo. <button type="button" className="text-button" onClick={library.retry}>Tentar novamente</button></p>}
   {gen&&<div className="tdash-usage">
    <div><span className="k">Pedidos de IA</span><strong>{gen.requestsUsed}{gen.maxRequests!==null?<small> / {gen.maxRequests}</small>:null}</strong>{gen.maxRequests!==null&&<Bar value={gen.requestsUsed} max={gen.maxRequests} label={'Pedidos usados: '+gen.requestsUsed+' de '+gen.maxRequests}/>}</div>
    <div><span className="k">Orçamento local</span><strong>{gen.budgetUsd>0?'US$ '+gen.reservedUsd.toFixed(2):'—'}{gen.budgetUsd>0&&<small> / {gen.budgetUsd.toFixed(2)}</small>}</strong>{gen.budgetUsd>0?<Bar value={gen.reservedUsd} max={gen.budgetUsd} label="Orçamento reservado"/>:<small>geração real desativada</small>}</div>
   </div>}
   {generation==='offline'&&<p className="tdash-note">O servidor de geração local não está ativo, então o consumo de IA não aparece aqui.</p>}
  </section>

  {account.plans.length>0&&<section className="tdash-panel" aria-labelledby="plans-title">
   <div className="tdash-title"><h2 id="plans-title">Planos</h2><span className="tdash-flag">proposta · ainda não vigente</span></div>
   <ul className="tdash-plans">{account.plans.map(p=>{const current=account.plan?.id===p.id||(!account.plan&&p.id==='free');return <li key={p.id} className={current?'current':''}>
    <div><strong>{p.name}</strong>{current&&<span className="tdash-flag on">seu plano</span>}</div>
    <p>+{p.daily_bonus} crédito{p.daily_bonus===1?'':'s'} por dia</p>
    <small>3 créditos diários · {typeof p.features?.max_projects==='number'?'até '+p.features.max_projects+' projetos':'projetos ilimitados'}</small></li>})}</ul>
   <p className="tdash-note">Preços e cobrança ainda não foram definidos; a ampliação local vale para todos.</p>
  </section>}
 </main>;
}
