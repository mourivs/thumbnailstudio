import {useId,useState} from 'react';
import {Database,Gauge,LogIn,LogOut,Monitor,Moon,Palette,Sun,User,Lock,Keyboard,LayoutGrid,GalleryHorizontal} from 'lucide-react';
import {tierLabel,useAccount} from '../lib/account';
import {useSettings,type Theme} from '../lib/settings';
import {tabKeys,radioKeys} from './ui/Tabs';
import {DataRights} from './DataRights';

const tabs=[
 {id:'look',label:'Aparência',icon:Palette},
 {id:'studio',label:'Estúdio',icon:Gauge},
 {id:'account',label:'Conta',icon:User},
 {id:'data',label:'Dados',icon:Database},
 {id:'keys',label:'Atalhos',icon:Keyboard},
] as const;
type TabId=typeof tabs[number]['id'];

const themes:{id:Theme;label:string;icon:typeof Sun;hint:string}[]=[
 {id:'system',label:'Automático',icon:Monitor,hint:'Segue o seu aparelho'},
 {id:'light',label:'Claro',icon:Sun,hint:'Fundo claro'},
 {id:'dark',label:'Escuro',icon:Moon,hint:'Fundo escuro'},
];
const shortcuts=[
 ['← →','Trocar de referência no carrossel'],['F','Favoritar a referência em foco'],
 ['Esc','Fechar janelas e menus'],['Tab','Navegar por botões e campos'],['Setas nas abas','Trocar de etapa ou aba'],
];

export default function Settings(){
 const [tab,setTab]=useState<TabId>('look'),[settings,update]=useSettings(),account=useAccount(),base=useId();
 return <main className="page-simple settings-page">
  <header className="page-head"><span className="eyebrow">AJUSTES</span><h1>Configurações</h1><p>Tudo aqui vale só para este navegador, exceto a conta.</p></header>
  <div className="settings-layout">
   <div className="settings-tabs" role="tablist" aria-label="Seções das configurações" aria-orientation="vertical" onKeyDown={tabKeys}>
    {tabs.map(t=><button key={t.id} type="button" role="tab" id={base+t.id} aria-selected={tab===t.id} aria-controls={base+'panel'} tabIndex={tab===t.id?0:-1} className={'settings-tab'+(tab===t.id?' active':'')} onClick={()=>setTab(t.id)}><t.icon size={18}/><span>{t.label}</span></button>)}
   </div>
   <section className="settings-panel" role="tabpanel" id={base+'panel'} aria-labelledby={base+tab} tabIndex={0}>
    {tab==='look'&&<>
     <h2>Tema</h2>
     <div className="theme-grid" role="radiogroup" aria-label="Tema" onKeyDown={radioKeys}>
      {themes.map(t=><button key={t.id} type="button" role="radio" aria-checked={settings.theme===t.id} tabIndex={settings.theme===t.id?0:-1} className={'theme-card theme-'+t.id+(settings.theme===t.id?' active':'')} onClick={()=>update({theme:t.id})}>
       <span className="theme-swatch" aria-hidden="true"><t.icon size={22}/></span><strong>{t.label}</strong><small>{t.hint}</small></button>)}
     </div>
     <p className="settings-note">O tema claro é calculado a partir do escuro. Se algo ficar estranho em alguma tela, avise para ajustarmos.</p>
    </>}
    {tab==='studio'&&<>
     <h2>Biblioteca de referências</h2>
     <div className="theme-grid" role="radiogroup" aria-label="Visualização padrão" onKeyDown={radioKeys}>
      {([{id:'fan',label:'Leque',icon:GalleryHorizontal,hint:'Uma referência grande por vez'},{id:'grid',label:'Grade',icon:LayoutGrid,hint:'Várias referências lado a lado'}] as const).map(v=>
       <button key={v.id} type="button" role="radio" aria-checked={settings.view===v.id} tabIndex={settings.view===v.id?0:-1} className={'theme-card'+(settings.view===v.id?' active':'')} onClick={()=>update({view:v.id})}>
        <span className="theme-swatch" aria-hidden="true"><v.icon size={22}/></span><strong>{v.label}</strong><small>{v.hint}</small></button>)}
     </div>
     <p className="settings-note"><Lock size={14}/>Cada geração por IA pede sua confirmação após mostrar o fornecedor e a reserva de orçamento. Navegar, favoritar e editar manualmente não fazem pedidos pagos.</p>
     <p className="settings-note">Navegar, favoritar e salvar nunca geram imagem nem cobram. Gerar com IA é sempre uma ação sua, no botão “Gerar com IA”.</p>
    </>}
    {tab==='account'&&<>
     <h2>Conta e plano</h2>
     {account.status==='loading'&&<p role="status">Carregando conta…</p>}
     {account.status==='disabled'&&<p className="settings-note"><Lock size={14}/>A conta não está configurada nesta cópia do estúdio. Tudo continua local e privado.</p>}
     {account.status==='signed-out'&&<><p className="settings-note">Entre para receber seus 3 créditos diários e acompanhar seu plano.</p>
      <button type="button" className="outline-button" onClick={()=>void account.signInWithGoogle()}><LogIn size={15}/>Entrar com Google</button>
      </>}
     {account.status==='signed-in'&&<><dl className="kv">
       <div><dt>Conta</dt><dd>{account.user?.email}</dd></div>
       <div><dt>Plano</dt><dd>{account.plan?.name??'Grátis'}</dd></div>
       <div><dt>Créditos hoje</dt><dd>{account.credits.map(c=>tierLabel[c.tier]+' '+c.available).join(' · ')||'—'}</dd></div>
      </dl>
      <button type="button" className="outline-button" onClick={()=>void account.signOut()}><LogOut size={15}/>Sair</button></>}
     {account.error&&<p role="alert" className="account-error">{account.error}</p>}
    </>}
    {tab==='data'&&<>
     <h2>Seus dados</h2>
     <ul className="plain-list">
      <li><Lock size={15}/>Projetos, rascunhos, pastas e favoritas ficam privados neste navegador.</li>
      <li><Lock size={15}/>Fotos e materiais só vão para a IA depois que você confirma “Gerar com IA”.</li>
      <li><Lock size={15}/>Limpar os dados do site no navegador apaga o que está salvo localmente. Exporte o que quiser guardar.</li>
     </ul>
     <DataRights signedIn={account.status==='signed-in'}/>
    </>}
    {tab==='keys'&&<>
     <h2>Atalhos de teclado</h2>
     <dl className="shortcut-list">{shortcuts.map(([k,v])=><div key={k}><dt><kbd>{k}</kbd></dt><dd>{v}</dd></div>)}</dl>
    </>}
   </section>
  </div>
 </main>;
}
