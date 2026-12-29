import {lazy,Suspense} from 'react'
import {AccountGate} from './components/Account'
import AppBoundary from './components/AppBoundary'

const Dashboard=lazy(()=>import('./App'))

export default function Root(){
  return <AppBoundary>
    <Suspense fallback={<main className="frame body">Opening FitSaathi…</main>}>
      <AccountGate>{member=><Dashboard key={member?.user.id} member={member}/>}</AccountGate>
    </Suspense>
  </AppBoundary>
}
