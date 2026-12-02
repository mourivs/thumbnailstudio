import {Component,type ReactNode} from 'react';

// Uma falha de renderização não apaga dados locais nem deixa a aplicação em branco.
export class AppErrorBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true}}
 render(){
  if(!this.state.failed)return this.props.children;
  return <main className="page-simple empty-state" role="alert">
   <h1>Não foi possível abrir esta tela.</h1>
   <p>Seus dados locais não foram apagados. Alterações que ainda não tinham sido salvas podem precisar ser refeitas.</p>
   <div className="modal-actions">
    <button type="button" className="primary-button" onClick={()=>this.setState({failed:false})}>Tentar novamente</button>
    <a className="outline-button" href="/?view=projects">Abrir projetos salvos</a>
   </div>
  </main>;
 }
}
