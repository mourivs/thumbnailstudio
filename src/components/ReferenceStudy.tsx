export type VisualStudy={version:string;status:string;composition:string;color:string;light:string;finish:string;typography:string;adjustments:string};
export function ReferenceStudy({study}:{study?:VisualStudy}){
 if(!study)return null;
 return <details className="reference-study"><summary>Estudo de acabamento</summary><p>{study.status}</p><dl>{([
  ['Composição',study.composition],['Cor',study.color],['Luz',study.light],['Recorte e textura',study.finish],['Texto editável',study.typography],['Particularidades',study.adjustments],
 ]).map(([label,value])=><div key={label}><dt><strong>{label}</strong></dt><dd>{value}</dd></div>)}</dl><small>Leitura visual e receita proposta. Filtros e ferramentas originais não são conhecidos. Versão {study.version}.</small></details>;
}
