import {Coins} from 'lucide-react';
import {useAccount} from '../lib/account';

/** Aviso discreto quando os créditos do dia acabam ou estão no fim. Só aparece com conta conectada. */
export function CreditNotice({onPlans}:{onPlans:()=>void}){
 const a=useAccount();
 if(a.status!=='signed-in'||!a.credits.length||a.total>1)return null;
 return <p className="credit-notice" role="status"><Coins size={15}/>
  {a.total===0?'Seus créditos de hoje acabaram. Eles renovam amanhã; edição manual e downloads continuam liberados.':'Resta 1 crédito hoje.'}
  <button type="button" className="text-button" onClick={onPlans}>Ver planos</button>
 </p>;
}
