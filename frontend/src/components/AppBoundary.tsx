import {Component,type ReactNode} from 'react'

export default class AppBoundary extends Component<{children:ReactNode},{failed:boolean}>{
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){
    if(!this.state.failed)return this.props.children
    return <main className="studio"><section className="paper wrapup">
      <h1>FitSaathi couldn’t load this screen</h1>
      <p>Check your connection and reopen the app.</p>
      <button className="primary" onClick={()=>location.reload()}>Reload FitSaathi</button>
    </section></main>
  }
}
