import './index.css'
import { PasswordGate } from './components/PasswordGate.tsx'
import { EquityPage } from './components/equity/EquityPage.tsx'
import { mount } from './mount.tsx'

mount(
  <PasswordGate>
    <EquityPage />
  </PasswordGate>,
)
