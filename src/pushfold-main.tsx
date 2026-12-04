import './index.css'
import { PasswordGate } from './components/PasswordGate.tsx'
import { PushFoldPage } from './components/pushfold/PushFoldPage.tsx'
import { mount } from './mount.tsx'

mount(
  <PasswordGate>
    <PushFoldPage />
  </PasswordGate>,
)
