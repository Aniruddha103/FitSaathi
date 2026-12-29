import {StrictMode} from 'react'
import {createRoot} from 'react-dom/client'
import Root from './Root'
import './index.css'
import './dashboard.css'
import './polish.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><Root/></StrictMode>,
)
