import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/noto-sans-sc'
import { App } from './app/App'
import './shared/styles/base.css'
import './shared/styles/shell.css'
import './shared/styles/home.css'
import './shared/styles/pages.css'
import './shared/styles/tasks.css'
import './shared/styles/results.css'
import './shared/styles/workspace.css'
import './shared/styles/models.css'
import './shared/styles/chat.css'
import './shared/styles/settings.css'
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
