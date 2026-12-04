import './index.css'
import { PasswordGate } from './components/PasswordGate.tsx'
import App from './App.tsx'
import { mount } from './mount.tsx'

mount(
  <PasswordGate>
    <App />
  </PasswordGate>,
)
