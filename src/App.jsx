import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import ExplorePage from './pages/ExplorePage.jsx'
import IdeaGeneratorPage from './pages/IdeaGeneratorPage.jsx'
import ReferenceDetailPage from './pages/ReferenceDetailPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import ExportPage from './pages/ExportPage.jsx'

function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/" element={<IdeaGeneratorPage />} />
        <Route path="/gerador-ideias" element={<IdeaGeneratorPage />} />
        <Route path="/explorar" element={<ExplorePage />} />
        <Route path="/exportar" element={<ExportPage />} />
        <Route path="/referencia/:id" element={<ReferenceDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App