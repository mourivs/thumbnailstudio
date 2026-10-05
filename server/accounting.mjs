// Rates verified 2026-09-19 against official OpenAI model documentation.
export function estimateUsd(model,usage){
 if(!/^gpt-image-2\.5-(flare|sunburst)(-|$)/.test(model??''))return null;
 const text=usage?.input_tokens_details?.text_tokens,image=usage?.input_tokens_details?.image_tokens,output=usage?.output_tokens;
 if(![text,image,output].every(n=>Number.isFinite(n)&&n>=0))return null;
 return Math.round((text*5+image*8+output*30)/1e6*1e8)/1e8;
}
export function accounting(jobs,budget){
 let reservedUsd=0,estimatedUsd=0,confirmedUsd=0,unconfirmed=0;
 for(const j of Object.values(jobs)){
  if(Number.isFinite(j.confirmedUsd)&&j.confirmedUsd>=0)confirmedUsd+=j.confirmedUsd;
  else {unconfirmed++;const estimate=j.status==='succeeded'?estimateUsd(j.model,j.usage):null;if(estimate!==null)estimatedUsd+=estimate;else reservedUsd+=j.reservedUsd;}
 }
 return {reservedUsd,estimatedUsd,confirmedUsd:unconfirmed?null:confirmedUsd,confirmedSubtotalUsd:confirmedUsd,committedUsd:reservedUsd+estimatedUsd+confirmedUsd,availableUsd:Math.max(0,budget-reservedUsd-estimatedUsd-confirmedUsd)};
}
