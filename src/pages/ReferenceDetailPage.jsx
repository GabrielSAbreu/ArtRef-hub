import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import FeedbackAlert from '../components/FeedbackAlert.jsx'
import Tooltip from '../components/Tooltip.jsx'
import { buscarReferenciaPorId } from '../services/referenciasService.js'

function ReferenceDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [resultado, setResultado] = useState({ id: null, item: null })
  const carregando = resultado.id !== id
  const referencia = carregando ? null : resultado.item
  const [espelhada, setEspelhada] = useState(false)
  const [grade, setGrade] = useState(false)
  const [cinza, setCinza] = useState(false)

  useEffect(() => {
    let ativa = true
    buscarReferenciaPorId(decodeURIComponent(id)).then((resultado) => {
      if (ativa) setResultado({ id, item: resultado })
    })
    return () => { ativa = false }
  }, [id])

  if (carregando) return <main className="page-shell detail-page"><FeedbackAlert titulo="Abrindo referência...">Preparando a imagem para estudo.</FeedbackAlert></main>
  if (!referencia) {
    return (
      <main className="page-shell detail-page">
        <FeedbackAlert tipo="empty" titulo="Referência não encontrada" acao={<button className="button button-secondary" onClick={() => navigate('/explorar')}>Voltar à exploração</button>}>
          Este item não está nas referências recentes nem no acervo local.
        </FeedbackAlert>
      </main>
    )
  }

  return (
    <main className="page-shell detail-page">
      <button className="back-button" onClick={() => navigate(-1)}><span aria-hidden="true">←</span> Voltar</button>
      <div className="detail-layout">
        <section className="study-viewer" aria-label="Visualizador da referência">
          <div className="study-image-frame">
            <img className={`${espelhada ? 'is-mirrored ' : ''}${cinza ? 'is-grayscale' : ''}`} src={referencia.imagem} alt={referencia.titulo} onError={(event) => { event.currentTarget.style.visibility = 'hidden' }} />
            {grade && <div className="study-grid-overlay" aria-hidden="true" />}
          </div>
          <div className="study-toolbar" aria-label="Controles de estudo">
            <Tooltip texto="Espelhar horizontalmente">
              <button type="button" className={`tool-button${espelhada ? ' tool-active' : ''}`} aria-label="Espelhar horizontalmente" aria-pressed={espelhada} onClick={() => setEspelhada(!espelhada)}><span aria-hidden="true">⇋</span><small>Espelhar</small></button>
            </Tooltip>
            <Tooltip texto="Ativar grade de proporção 3x3">
              <button type="button" className={`tool-button${grade ? ' tool-active' : ''}`} aria-label="Grade de proporção 3 por 3" aria-pressed={grade} onClick={() => setGrade(!grade)}><span aria-hidden="true">▦</span><small>Grade 3×3</small></button>
            </Tooltip>
            <Tooltip texto="Converter para escala de cinza e estudar valores">
              <button type="button" className={`tool-button${cinza ? ' tool-active' : ''}`} aria-label="Escala de cinza para estudo de valores" aria-pressed={cinza} onClick={() => setCinza(!cinza)}><span aria-hidden="true">◐</span><small>Valores</small></button>
            </Tooltip>
          </div>
        </section>
        <aside className="detail-info">
          <span className="eyebrow">{referencia.categoria.toUpperCase()} · {referencia.fonte.toUpperCase()}</span>
          <h1>{referencia.titulo}</h1>
          <p className="detail-author">Referência por <strong>{referencia.autor}</strong></p>
          <div className="detail-divider" />
          <div className="detail-block">
            <span className="eyebrow">TAGS</span>
            <div className="tag-list">{referencia.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}</div>
          </div>
          <div className="study-tip">
            <span className="eyebrow">DICA DE ESTUDO</span>
            <p>{referencia.dicaEstudo}</p>
          </div>
          <p className="detail-caption">ESTUDE A REFERÊNCIA. REINTERPRETE A FORMA.</p>
        </aside>
      </div>
    </main>
  )
}

export default ReferenceDetailPage