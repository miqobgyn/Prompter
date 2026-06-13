import { Toaster } from 'sonner'
import Home from './pages/Home'

export default function App() {
  return (
    <div className="dark">
      <Home />
      <Toaster theme="dark" richColors position="top-right" />
    </div>
  )
}
