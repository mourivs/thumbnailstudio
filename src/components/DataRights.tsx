import {useState} from 'react';
import {Download,Trash2,UserX,FileText} from 'lucide-react';
import {Modal} from './ui/Modal';
import {exportMyData,downloadBlob,eraseLocalData,deleteAccount} from '../lib/privacy';

type Action='erase'|'account'|null;
const WORD='EXCLUIR';

/** Exportar, apagar dados locais e excluir conta, sempre com confirmação digitada. */
export function DataRights({signedIn}:{signedIn:boolean}){
 const [action,setAction]=useState<Action>(null),[typed,setTyped]=useState(''),[busy,setBusy]=useState(false),[msg,setMsg]=useState(''),[err,setErr]=useState('');
 const close=()=>{if(busy)return;setAction(null);setTyped('')};
 async function doExport(){
  setErr('');setMsg('');setBusy(true);
  try{downloadBlob(await exportMyData(),'thumbnail-studio-meus-dados-'+new Date().toISOString().slice(0,10)+'.json');setMsg('Arquivo com seus dados baixado.')}
  catch{setErr('Não foi possível gerar o arquivo agora.')}finally{setBusy(false)}
 }
 async function confirm(){
  setErr('');setBusy(true);
  try{
   if(action==='account')await deleteAccount();
   const {failures}=await eraseLocalData();
   setAction(null);setTyped('');
   setMsg((action==='account'?'Conta excluída e dados deste navegador apagados.':'Dados deste navegador apagados.')+(failures.length?' Algumas cópias no servidor não puderam ser removidas: '+failures.join(', ')+'.':'')+' A página será recarregada.');
   setTimeout(()=>location.assign('/'),2500);
  }catch(e){setErr((e as Error).message||'Não foi possível concluir.')}finally{setBusy(false)}
 }
 return <div className="data-rights">
  <div className="data-rights-actions">
   <button type="button" className="outline-button" disabled={busy} onClick={()=>void doExport()}><Download size={15}/>Baixar meus dados</button>
   <button type="button" className="outline-button danger" disabled={busy} onClick={()=>setAction('erase')}><Trash2 size={15}/>Apagar dados deste navegador</button>
   {signedIn&&<button type="button" className="outline-button danger" disabled={busy} onClick={()=>setAction('account')}><UserX size={15}/>Excluir minha conta</button>}
  </div>
  <p className="settings-note"><FileText size={14}/><span>Leia a <a href="/?view=privacidade">Política de Privacidade</a> e os <a href="/?view=termos">Termos de Uso</a>.</span></p>
  {msg&&<p role="status" className="settings-note">{msg}</p>}
  {err&&!action&&<p role="alert" className="account-error">{err}</p>}
  {action&&<Modal title={action==='account'?'Excluir conta':'Apagar dados deste navegador'} onClose={close}>
   <div className="data-rights-confirm">
    <p>{action==='account'
     ?'Sua conta, plano, histórico de créditos, projetos, rascunhos, pastas e as cópias das imagens geradas serão excluídos. Créditos não usados são perdidos. Esta ação não pode ser desfeita.'
     :'Projetos, rascunhos, pastas, favoritas, preferências e as cópias das imagens geradas guardadas no servidor serão apagados. Sua conta continua existindo. Esta ação não pode ser desfeita.'}</p>
    <p>Se quiser guardar algo, baixe seus dados antes.</p>
    <label>Digite <strong>{WORD}</strong> para confirmar<input value={typed} onChange={e=>setTyped(e.target.value)} autoComplete="off" spellCheck={false} disabled={busy}/></label>
    {err&&<p role="alert" className="account-error">{err}</p>}
    <div className="modal-actions">
     <button type="button" className="outline-button" onClick={close} disabled={busy}>Cancelar</button>
     <button type="button" className="outline-button danger" disabled={busy||typed.trim().toUpperCase()!==WORD} onClick={()=>void confirm()}>{busy?'Excluindo…':action==='account'?'Excluir conta':'Apagar dados'}</button>
    </div>
   </div>
  </Modal>}
 </div>;
}
