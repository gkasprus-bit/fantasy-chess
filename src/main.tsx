import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
// Fantasy fonts (free, SIL Open Font License), bundled with the game so they work offline
import '@fontsource/cinzel/600.css'
import '@fontsource/cinzel/700.css'
import '@fontsource/cinzel-decorative/700.css'
import '@fontsource/cinzel-decorative/900.css'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
