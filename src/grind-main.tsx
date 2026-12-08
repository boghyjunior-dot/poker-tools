import './grind.css'
import { GrindHome } from './components/grind/GrindHome.tsx'
import { mount } from './mount.tsx'

// Not behind `SignInRequired`, unlike the three screens it leads to. This is
// the page that explains what they are and what signing in would buy — which
// is exactly the thing somebody arriving from a search result or the menu
// needs to read before being asked for an account, and the one page here that
// has something to say to a visitor who never signs in at all.
mount(<GrindHome />)
