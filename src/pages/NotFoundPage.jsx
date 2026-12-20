import { useNavigate } from 'react-router-dom'

function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <main className="page-shell not-found-page">
      <span className="eyebrow"><span className="eyebrow-dot" /> DESVIO DE PERCURSO</span>
      <p className="error-code">404</p>
      <h1>Esta página saiu <em>do quadro.</em></h1>
      <p>O endereço não corresponde a uma referência ou exercício disponível.</p>
      <button className="button button-primary" onClick={() => navigate('/explorar')}>Voltar para explorar <span aria-hidden="true">↗</span></button>
    </main>
  )
}

export default NotFoundPage