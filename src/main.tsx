import '@fontsource-variable/red-hat-display/index.css'
import '@fontsource-variable/red-hat-mono/index.css'
import '@fontsource-variable/red-hat-text/index.css'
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
