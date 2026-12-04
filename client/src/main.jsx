import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { CreatePostProvider } from './context/CreatePostContext.jsx'
import { CommunityProvider } from './context/CommunityContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <CreatePostProvider>
        <CommunityProvider>
          <App />
        </CommunityProvider>
      </CreatePostProvider>
    </AuthProvider>
  </StrictMode>,
)
