import { BrowserRouter } from 'react-router-dom'
import AppRoutes from './navigation/AppRoutes.jsx'

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

export default App
