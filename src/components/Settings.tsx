import {useEffect,useId,useMemo,useRef,useState} from 'react';
import {Camera,Check,Cloud,CloudOff,Database,Gauge,GalleryHorizontal,Keyboard as KeyboardIcon,LayoutGrid,Lock,LogIn,LogOut,Monitor,Moon,Palette,RotateCcw,Sun,Trash2,User,UserRound} from 'lucide-react';
import {tierLabel,useAccount} from '../lib/account';
import {useSettings,type Theme} from '../lib/settings';
import {actionLabels,cleanHandle,comboFrom,defaultShortcuts,faviconUrl,favicons,prettyCombo,pullUserPrefs,shrinkAvatar,socialLabels,useUserPrefs,type ActionId,type FaviconId,type Social} from '../lib/userPrefs';
import {tabKeys,radioKeys} from './ui/Tabs';
import {DataRights} from './DataRights';
import {Keyboard,keysOf} from './settings/Keyboard';
import {LockIntro} from './settings/LockIntro';
import {SocialIcon} from './settings/SocialIcon';
import './settings/settings.css';

const tabs=[
 {id:'profile',label:'Perfil',icon:UserRound},
 {id:'look',label:'Aparência',icon:Palette},
 {id:'studio',label:'Estúdio',icon:Gauge},
 {id:'keys',label:'Atalhos',icon:KeyboardIcon},
 {id:'data',label:'Dados',icon:Database},
 {id:'account',label:'Conta',icon:User},
] as const;
type TabId=typeof tabs[number]['id'];

const themes:{id:Theme;label:string;hint:string;icon?:typeof Sun}[]=[
 {id:'system',label:'Automático',hint:'Segue o aparelho',icon:Monitor},
 {id:'dark',label:'Grafite',hint:'O original do estúdio',icon:Moon},
 {id:'light',label:'Claro',hint:'Fundo claro',icon:Sun},
 {id:'grain',label:'Granulado',hint:'Grão de filme 35 mm'},
 {id:'kraft',label:'Kraft',hint:'Papelão e luz quente'},
 {id:'velvet',label:'Veludo',hint:'Vinho com brilho macio'},
 {id:'slate',label:'Ardósia',hint:'Pedra azul com grade'},
];

function Section({title,hint,children}:{title:string;hint?:string;children:React.ReactNode}){
 return <section className="st-section"><header><h2>{title}</h2>{hint&&<p>{hint}</p>}</header>{children}</section>;
}

function SyncNote({sync,signedIn}:{sync:string;signedIn:boolean}){
 if(!signedIn)return <p className="st-sync"><CloudOff size={14}/>Salvo neste navegador. Entre com Google para guardar na sua conta.</p>;
 if(sync==='error')return <p className="st-sync warn"><CloudOff size={14}/>Salvo neste navegador. A cópia na conta ainda não está disponível; tentamos de novo na próxima alteração.</p>;
 return <p className="st-sync ok">{sync==='saving'?<Cloud size={14}/>:<Check size={14}/>}{sync==='saving'?'Salvando na sua conta…':'Salvo na sua conta. Só você vê.'}</p>;
}

function ProfilePanel({signedIn}:{signedIn:boolean}){
 const {prefs,sync,save}=useUserPrefs(),[err,setErr]=useState(''),file=useRef<HTMLInputElement>(null);
 const [name,setName]=useState(prefs.name);
 useEffect(()=>setName(prefs.name),[prefs.name]);
 const handles=(Object.keys(socialLabels) as Social[]).filter(s=>prefs.socials[s]);
 return <>
  <div className="st-profile">
   <div className="st-card-preview" aria-label="Prévia do seu perfil">
    <div className="st-avatar">{prefs.avatar?<img src={prefs.avatar} alt=""/>:<span>{(prefs.name||'?').trim().charAt(0).toUpperCase()||'?'}</span>}
     <button type="button" className="st-avatar-edit" onClick={()=>file.current?.click()} aria-label="Trocar foto de perfil"><Camera size={15}/></button></div>
    <strong>{prefs.name||'Seu nome de criador'}</strong>
    <small>{handles.length?handles.map(s=>'@'+prefs.socials[s]).slice(0,2).join(' · '):'Adicione suas redes abaixo'}</small>
    <ul className="st-badges">{handles.map(s=><li key={s} className={'s-'+s} title={socialLabels[s]}><SocialIcon social={s} size={15}/><span className="sr-only">{socialLabels[s]}</span></li>)}</ul>
   </div>
   <div className="st-fields">
    <label className="st-field"><span>Nome de criador</span><input value={name} maxLength={60} onChange={e=>setName(e.target.value)} onBlur={()=>{if(name.trim()!==prefs.name)save({name:name.trim()})}} placeholder="Como você assina seus vídeos"/></label>
    <div className="st-photo-actions">
     <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;setErr('');shrinkAvatar(f).then(avatar=>save({avatar})).catch(x=>setErr((x as Error).message))}}/>
     <button type="button" className="outline-button" onClick={()=>file.current?.click()}><Camera size={15}/>{prefs.avatar?'Trocar foto':'Enviar foto'}</button>
     {prefs.avatar&&<button type="button" className="text-button" onClick={()=>save({avatar:''})}><Trash2 size={14}/>Remover</button>}
     <small>A foto é reduzida para 256 px neste aparelho antes de salvar.</small>
    </div>
    {err&&<p role="alert" className="account-error">{err}</p>}
   </div>
  </div>
  <Section title="Suas redes" hint="Os @ que você usa. Ficam no seu perfil para preencher projetos e prévias; nada é publicado.">
   <div className="st-socials">{(Object.keys(socialLabels) as Social[]).map(s=><SocialField key={s} social={s} value={prefs.socials[s]??''} onSave={v=>save({socials:{...prefs.socials,[s]:v}})}/>)}</div>
  </Section>
  <SyncNote sync={sync} signedIn={signedIn}/>
 </>;
}
function SocialField({social,value,onSave}:{social:Social;value:string;onSave:(v:string)=>void}){
 const [v,setV]=useState(value);useEffect(()=>setV(value),[value]);
 return <label className={'st-social s-'+social} title={socialLabels[social]}><span className="st-social-icon"><SocialIcon social={social}/></span><span className="sr-only">{socialLabels[social]}</span>
  <span className="st-social-input"><b aria-hidden="true">@</b><input value={v} maxLength={60} onChange={e=>setV(e.target.value)} onBlur={()=>{const c=cleanHandle(v);setV(c);if(c!==value)onSave(c)}} placeholder="seucanal" autoComplete="off" spellCheck={false}/></span>{v&&<Check size={15} className="st-social-ok" aria-hidden="true"/>}</label>;
}

function LookPanel(){
 const [settings,update]=useSettings(),{prefs,save}=useUserPrefs();
 return <>
  <Section title="Tema" hint="Os temas com textura mudam o fundo e o grão. Fotos e o canvas do editor nunca recebem textura.">
   <div className="st-themes" role="radiogroup" aria-label="Tema" onKeyDown={radioKeys}>
    {themes.map(t=><button key={t.id} type="button" role="radio" aria-checked={settings.theme===t.id} tabIndex={settings.theme===t.id?0:-1} className={'st-theme th-'+t.id+(settings.theme===t.id?' on':'')} onClick={()=>update({theme:t.id})}>
     <span className="st-theme-art" aria-hidden="true"><i/><i/><i/>{t.icon&&<t.icon size={16}/>}</span><strong>{t.label}</strong><small>{t.hint}</small>{settings.theme===t.id&&<Check className="st-check" size={14} aria-hidden="true"/>}</button>)}
   </div>
  </Section>
  <Section title="Ícone do site" hint="O ícone que aparece na aba e nos favoritos do navegador.">
   <div className="st-icons" role="radiogroup" aria-label="Ícone do site" onKeyDown={radioKeys}>
    {(Object.keys(favicons) as FaviconId[]).map(id=><button key={id} type="button" role="radio" aria-checked={prefs.favicon===id} tabIndex={prefs.favicon===id?0:-1} className={'st-icon'+(prefs.favicon===id?' on':'')} onClick={()=>save({favicon:id})}>
     <img src={faviconUrl(id)} alt="" width={44} height={44}/><small>{favicons[id].label}</small></button>)}
   </div>
  </Section>
 </>;
}

function StudioPanel(){
 const [settings,update]=useSettings();
 return <>
  <Section title="Biblioteca de referências" hint="Como as referências aparecem por padrão.">
   <div className="st-views" role="radiogroup" aria-label="Visualização padrão" onKeyDown={radioKeys}>
    {([{id:'fan',label:'Leque',icon:GalleryHorizontal,hint:'Uma referência grande por vez'},{id:'grid',label:'Grade',icon:LayoutGrid,hint:'Várias lado a lado'}] as const).map(v=>
     <button key={v.id} type="button" role="radio" aria-checked={settings.view===v.id} tabIndex={settings.view===v.id?0:-1} className={'st-view v-'+v.id+(settings.view===v.id?' on':'')} onClick={()=>update({view:v.id})}>
      <span className="st-view-art" aria-hidden="true"><i/><i/><i/><i/><i/></span><span><strong><v.icon size={15}/>{v.label}</strong><small>{v.hint}</small></span></button>)}
   </div>
  </Section>
  <ul className="st-promises">
   <li><Lock size={15}/>Gerar com IA sempre pede confirmação, mostrando fornecedor e reserva antes.</li>
   <li><Check size={15}/>Navegar, favoritar, editar e salvar nunca geram imagem nem cobram.</li>
  </ul>
 </>;
}

function KeysPanel({signedIn}:{signedIn:boolean}){
 const {prefs,sync,save}=useUserPrefs();
 const [hover,setHover]=useState<ActionId|null>(null),[rec,setRec]=useState<ActionId|null>(null),[note,setNote]=useState('');
 const ids=Object.keys(actionLabels) as ActionId[];
 useEffect(()=>{if(!rec)return;
  const on=(e:KeyboardEvent)=>{e.preventDefault();e.stopPropagation();
   if(e.key==='Escape'){setRec(null);return}
   const c=comboFrom(e);if(!c)return;
   const clash=ids.find(a=>a!==rec&&prefs.shortcuts[a]===c);
   const next={...prefs.shortcuts,[rec]:c};if(clash)next[clash]=prefs.shortcuts[rec];
   save({shortcuts:next});setNote(clash?`${prettyCombo(c)} estava em “${actionLabels[clash].label}”; as duas trocaram de tecla.`:`“${actionLabels[rec].label}” agora é ${prettyCombo(c)}.`);setRec(null)};
  window.addEventListener('keydown',on,true);return()=>window.removeEventListener('keydown',on,true)},[rec,prefs.shortcuts]);// eslint-disable-line react-hooks/exhaustive-deps
 const used=useMemo(()=>new Set(ids.flatMap(a=>keysOf(prefs.shortcuts[a]))),[prefs.shortcuts]);// eslint-disable-line react-hooks/exhaustive-deps
 const focus=rec??hover,lit=new Set(focus?keysOf(prefs.shortcuts[focus]):[]);
 const changed=ids.some(a=>prefs.shortcuts[a]!==defaultShortcuts[a]);
 return <>
  <Keyboard used={used} lit={lit}/>
  <p className="st-kb-legend"><i className="kb-dot used"/>Tecla com atalho <i className="kb-dot lit"/>Atalho em foco</p>
  <ul className="st-shortcuts">{ids.map(a=><li key={a} className={rec===a?'rec':''} onMouseEnter={()=>setHover(a)} onMouseLeave={()=>setHover(null)} onFocus={()=>setHover(a)} onBlur={()=>setHover(null)}>
   <span><strong>{actionLabels[a].label}</strong><small>{actionLabels[a].where}</small></span>
   <button type="button" className="st-combo" onClick={()=>{setNote('');setRec(rec===a?null:a)}} aria-label={rec===a?'Pressione a nova combinação, ou Esc para cancelar':`${actionLabels[a].label}: ${prettyCombo(prefs.shortcuts[a])}. Alterar`}>
    {rec===a?<em>Pressione as teclas…</em>:prettyCombo(prefs.shortcuts[a]).split(' + ').map(p=><kbd key={p}>{p}</kbd>)}</button></li>)}</ul>
  <div className="st-keys-foot"><p role="status" className="st-note">{note||'Clique numa combinação e pressione as teclas novas. Esc cancela.'}</p>
   <button type="button" className="text-button" disabled={!changed} onClick={()=>{save({shortcuts:{...defaultShortcuts}});setNote('Atalhos padrão restaurados.')}}><RotateCcw size={14}/>Restaurar padrão</button></div>
  <p className="st-note">Sempre valem: Esc fecha janelas, Tab navega, setas movem a camada no editor e Ctrl+Y também refaz.</p>
  <SyncNote sync={sync} signedIn={signedIn}/>
 </>;
}

export default function Settings(){
 const [tab,setTab]=useState<TabId>('profile'),account=useAccount(),base=useId();
 const signedIn=account.status==='signed-in';
 useEffect(()=>{if(signedIn)void pullUserPrefs()},[signedIn]);
 const current=tabs.find(t=>t.id===tab)!;
 return <main className="st-page">
  <header className="st-head"><p className="eyebrow">Ajustes</p><h1>Do seu jeito.</h1></header>
  <div className="st-layout">
   <nav className="st-rail" role="tablist" aria-label="Seções dos ajustes" aria-orientation="vertical" onKeyDown={tabKeys}>
    {tabs.map(t=><button key={t.id} type="button" role="tab" id={base+t.id} aria-selected={tab===t.id} aria-controls={base+'panel'} tabIndex={tab===t.id?0:-1} className={'st-tab'+(tab===t.id?' on':'')} onClick={()=>setTab(t.id)}><t.icon size={18}/><span>{t.label}</span></button>)}
   </nav>
   <section key={tab} className="st-panel" role="tabpanel" id={base+'panel'} aria-labelledby={base+tab} tabIndex={-1}>
    <h2 className="st-panel-title"><current.icon size={20} aria-hidden="true"/>{current.label}</h2>
    {tab==='profile'&&<ProfilePanel signedIn={signedIn}/>}
    {tab==='look'&&<LookPanel/>}
    {tab==='studio'&&<StudioPanel/>}
    {tab==='keys'&&<KeysPanel signedIn={signedIn}/>}
    {tab==='data'&&<LockIntro>
     <ul className="st-promises">
      <li><Lock size={15}/>Projetos, rascunhos, pastas e favoritas ficam privados neste navegador.</li>
      <li><Lock size={15}/>Fotos e materiais só vão para a IA depois que você confirma “Gerar com IA”.</li>
      <li><Lock size={15}/>Perfil e atalhos ficam neste navegador. Guardar na conta chega em breve, sempre só para você.</li>
     </ul>
     <DataRights signedIn={signedIn}/>
    </LockIntro>}
    {tab==='account'&&<>
     {account.status==='loading'&&<p role="status">Carregando conta…</p>}
     {account.status==='disabled'&&<p className="st-note"><Lock size={14}/>A conta não está configurada nesta cópia do estúdio. Tudo continua local e privado.</p>}
     {account.status==='signed-out'&&<><p className="st-note">Entre para receber seus 3 créditos diários, acompanhar o plano.</p>
      <button type="button" className="outline-button" onClick={()=>void account.signInWithGoogle()}><LogIn size={15}/>Entrar com Google</button></>}
     {signedIn&&<><dl className="kv">
       <div><dt>Conta</dt><dd>{account.user?.email}</dd></div>
       <div><dt>Plano</dt><dd>{account.plan?.name??'Grátis'}</dd></div>
       <div><dt>Créditos hoje</dt><dd>{account.credits.map(c=>tierLabel[c.tier]+' '+c.available).join(' · ')||'—'}</dd></div>
      </dl>
      <button type="button" className="outline-button" onClick={()=>void account.signOut()}><LogOut size={15}/>Sair</button></>}
     {account.error&&<p role="alert" className="account-error">{account.error}</p>}
    </>}
   </section>
  </div>
 </main>;
}
