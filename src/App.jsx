import { Routes, Route } from 'react-router-dom'
import Survey from './pages/Survey'
import Results from './pages/Results'
import './App.css'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Survey />} />
      <Route path="/results" element={<Results />} />
    </Routes>
  )
}

export default App
