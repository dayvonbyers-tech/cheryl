import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import ChevroletApp from './ChevroletApp.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ChevroletApp />
  </StrictMode>,
)
