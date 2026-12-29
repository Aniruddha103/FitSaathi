import {initialLanguage,translator} from '../i18n'
import {Component,type ReactNode} from 'react'

export default class AppBoundary extends Component<{children:ReactNode},{failed:boolean}>{
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){
  const t=translator(initialLanguage())
    if(!this.state.failed)return this.props.children
    return <main className="studio"><section className="paper wrapup">
      <h1>{t("FitSaathi couldn’t load this screen")}</h1>
      <p>{t("Check your connection and reopen the app.")}</p>
      <button className="primary" onClick={()=>location.reload()}>{t("Reload FitSaathi")}</button>
    </section></main>
  }
}
