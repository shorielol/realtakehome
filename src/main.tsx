// Both families draw the rupee sign, which many fonts leave to a mismatched fallback.
import '@fontsource-variable/reddit-mono/index.css'
import '@fontsource-variable/schibsted-grotesk/index.css'
import './index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app.tsx'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
