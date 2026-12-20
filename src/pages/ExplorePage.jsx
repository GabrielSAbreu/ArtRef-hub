import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import FeedbackAlert from '../components/FeedbackAlert.jsx'
import ReferenceCard from '../components/ReferenceCard.jsx'
import SearchBar from '../components/SearchBar.jsx'
import { buscarReferencias } from '../services/referenciasService.js'

function extrairTermos(texto) {
  const ignoradas = new Set(['a', 'as', 'o', 'os', 'de', 'da', 'das', 'do', 'dos', 'com', 'para', 'uma', 'um', 'e', 'em', 'na', 'no', 'por', 'aspecto', 'aspectos', 'tipo', 'sobre'])
  const frasesCompostas = [
    'preparando pocao', 'raposa do deserto', 'floresta de vidro',
    'cidade suspensa', 'estacao submersa', 'mercado flutuante',
    'observatorio abandonado', 'deserto eletrico', 'radio antigo',
    'vaso rachado', 'maquina de costura', 'mapeando constelacoes',
  ]
  let consulta = texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
  const encontrados = []
  for (const frase of frasesCompostas) {
    if (consulta.includes(frase)) {
      encontrados.push({ rotulo: frase, termo: frase })
      consulta = consulta.replace(frase, ' ')
    }
  }
  const termos = consulta
    .split(/\s+/)
    .filter((palavra) => palavra.length > 1 && !ignoradas.has(palavra))
  const individuais = [...new Set(termos)].map((palavra) => ({ rotulo: palavra, termo: palavra }))
  return [...encontrados, ...individuais]
}

function ExplorePage() {
  const location = useLocation()
  const requisicaoAtual = useRef(0)
  const trocaReferenciaAtual = useRef(new Map())
  const termoInicial = useRef(location.state?.termoBusca || '')
  const debounceInicializado = useRef(false)
  const [termo, setTermo] = useState(() => location.state?.termoBusca || '')
  const [foco, setFoco] = useState(() => location.state?.foco || 'personagem')
  const [moodsSelecionados, setMoodsSelecionados] = useState(() => location.state?.moods || [])
  const [secoes, setSecoes] = useState([])
  const [itens, setItens] = useState([])
  const [fonte, setFonte] = useState('')
  const [aviso, setAviso] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  const buscarSecoes = useCallback(async (definicoes) => {
    const requisicao = ++requisicaoAtual.current
    setCarregando(true)
    setErro('')
    const resultados = await Promise.all(definicoes.map(async (secao) => {
      try {
        const resultado = await buscarReferencias(secao.termo, 'todas', moodsSelecionados, foco)
        return { ...secao, itens: resultado.itens.slice(0, 5), fonte: resultado.fonte, aviso: resultado.aviso }
      } catch {
        return { ...secao, itens: [], fonte: 'json-backup', aviso: 'Falha ao buscar esta palavra.' }
      }
    }))
    if (requisicao === requisicaoAtual.current) {
      setSecoes(resultados)
      setItens(resultados.flatMap((secao) => secao.itens))
      setFonte(resultados[0]?.fonte || '')
      setAviso(resultados.some((secao) => secao.itens.length === 0) ? 'Algumas palavras não tiveram resultados suficientes.' : '')
      setCarregando(false)
    }
  }, [moodsSelecionados, foco])

  const executarBusca = useCallback(async (busca = termo) => {
    const requisicao = ++requisicaoAtual.current
    setCarregando(true)
    setErro('')
    try {
      if (busca.trim()) {
        await buscarSecoes(extrairTermos(busca), 'todas')
      } else {
        if (requisicao === requisicaoAtual.current) {
          setSecoes([])
          setItens([])
          setFonte('')
          setAviso('')
          setCarregando(false)
        }
      }
    } catch {
      if (requisicao === requisicaoAtual.current) {
        setItens([])
        setErro('Não foi possível carregar as referências. Tente novamente.')
      }
    } finally {
      if (requisicao === requisicaoAtual.current) setCarregando(false)
    }
  }, [termo, buscarSecoes])

  useEffect(() => {
    const termoRecebido = location.state?.termoBusca || ''
    const secoesRecebidas = location.state?.secoes
    Promise.resolve().then(() => {
      if (secoesRecebidas?.length) {
        buscarSecoes(secoesRecebidas, 'todas')
      } else if (termoRecebido) {
        buscarSecoes(extrairTermos(termoRecebido), 'todas')
      } else {
        Promise.resolve().then(() => {
          setCarregando(false)
          setSecoes([])
          setItens([])
          setAviso('')
        })
      }
    })
  }, [location.key, location.state?.termoBusca, location.state?.secoes, buscarSecoes, executarBusca])

  useEffect(() => {
    if (!debounceInicializado.current) {
      debounceInicializado.current = true
      if (termo === termoInicial.current && foco === 'personagem') return undefined
    }

    const timeout = setTimeout(() => {
      if (termo.trim()) {
        buscarSecoes(extrairTermos(termo), 'todas')
      } else {
        setSecoes([])
        setItens([])
        setAviso('')
        setCarregando(false)
      }
    }, 500)

    return () => clearTimeout(timeout)
  }, [termo, foco, buscarSecoes, executarBusca])

  function editarTermoSecao(secao, novoTermo) {
    const termoLimpo = novoTermo.trim()
    if (!termoLimpo) return
    setSecoes((atuais) => atuais.map((item) => item.termo === secao.termo
      ? { ...item, rotulo: termoLimpo, termo: termoLimpo }
      : item))
  }

  async function buscarTermoSecao(secao) {
    try {
      const resultado = await buscarReferencias(secao.termo, 'todas', moodsSelecionados, foco)
      setSecoes((atuais) => atuais.map((item) => item.termo === secao.termo
        ? { ...item, itens: resultado.itens.slice(0, 5), fonte: resultado.fonte, aviso: resultado.aviso }
        : item))
    } catch {
      setErro('Não foi possível buscar o novo termo desta seção.')
    }
  }

  async function alterarReferencia(secao, referencia) {
    const secaoAtual = secoes.find((item) => item.termo === secao.termo) || secao
    const tokenAtual = (trocaReferenciaAtual.current.get(referencia.id) || 0) + 1
    trocaReferenciaAtual.current.set(referencia.id, tokenAtual)
    try {
      const idsExcluidos = secaoAtual.itens
        .map((item) => item.id)
        .filter((id) => id !== referencia.id)
      const resultado = await buscarReferencias(secao.termo, 'todas', moodsSelecionados, foco)
      const alternativa = resultado.itens.find((item) => item.id !== referencia.id && !idsExcluidos.includes(item.id))
      if (!alternativa || trocaReferenciaAtual.current.get(referencia.id) !== tokenAtual) return
      setSecoes((atuais) => atuais.map((item) => item.termo === secao.termo
        ? {
          ...item,
          itens: item.itens.map((atual) => atual.id === referencia.id ? alternativa : atual),
        }
        : item))

      try {
        const recentes = JSON.parse(sessionStorage.getItem('artref-ultimas-referencias') || '[]')
        const atualizados = [alternativa, ...recentes.filter((item) => item.id !== referencia.id)].slice(0, 100)
        sessionStorage.setItem('artref-ultimas-referencias', JSON.stringify(atualizados))
      } catch {
        // Detalhe continua utilizável sem persistir resultados recentes.
      }
    } catch {
      if (trocaReferenciaAtual.current.get(referencia.id) === tokenAtual) {
        setErro('Não foi possível alterar esta referência.')
      }
    }
  }

  useEffect(() => {
    if (secoes.length) {
      sessionStorage.setItem('artref-secoes-exportacao', JSON.stringify(secoes))
    } else {
      sessionStorage.removeItem('artref-secoes-exportacao')
    }
  }, [secoes])

  function mudarFoco(novoFoco) {
    setFoco(novoFoco)
  }

  return (
    <main className="page-shell explore-page">
      <section className="page-intro">
        <div>
          <span className="eyebrow"><span className="eyebrow-dot" /> BIBLIOTECA VISUAL</span>
          <h1>Encontre o próximo <em>começo.</em></h1>
          <p>Referências para observar, estudar e transformar em algo seu.</p>
        </div>
        <span className="intro-index">02 <i /> 03</span>
      </section>

      <SearchBar termo={termo} setTermo={setTermo} foco={foco} setFoco={setFoco} moodsSelecionados={moodsSelecionados} setMoodsSelecionados={setMoodsSelecionados} onBuscar={() => executarBusca()} onFoco={mudarFoco} />

      <section className="results-section" aria-live="polite">
        <div className="results-heading">
          <div>
            <span className="eyebrow">COLEÇÃO ABERTA</span>
            <h2>{termo ? `Resultados para “${termo}”` : 'Referências em destaque'}</h2>
          </div>
          {!carregando && <span className="result-count">{itens.length} {itens.length === 1 ? 'referência' : 'referências'}</span>}
        </div>

        {carregando && <FeedbackAlert tipo="info" titulo="Buscando referências...">Estamos preparando a coleção visual.</FeedbackAlert>}
        {!carregando && erro && <FeedbackAlert tipo="error">{erro}<button className="text-button" onClick={() => executarBusca()}>Tentar novamente</button></FeedbackAlert>}
        {!carregando && aviso && !erro && <FeedbackAlert tipo="warning">{aviso}</FeedbackAlert>}
        {!carregando && !erro && secoes.length === 0 && <FeedbackAlert tipo="empty">Tente outro termo ou escolha outro foco visual.</FeedbackAlert>}
        {!carregando && secoes.map((secao, indice) => (
          <section className="reference-section" key={`${secao.termo}-${indice}`}>
            <header className="reference-section-header">
              <div>
                <span className="section-number">{String(indice + 1).padStart(2, '0')}</span>
                <div>
                  <span className="eyebrow">REFERÊNCIAS POR TERMO</span>
                  <input
                    className="section-term-input"
                    value={secao.rotulo}
                    aria-label="Editar palavra da seção"
                    onChange={(event) => editarTermoSecao(secao, event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        event.currentTarget.blur()
                        buscarTermoSecao({ ...secao, termo: secao.rotulo })
                      }
                    }}
                  />
                </div>
              </div>
              <div className="section-actions">
                <span>{secao.itens.length} resultados</span>
              </div>
            </header>
            {secao.itens.length > 0 ? (
              <div className="reference-grid section-grid">
                {secao.itens.map((referencia) => (
                  <div className="reference-slot" key={referencia.id}>
                    <ReferenceCard referencia={referencia} />
                    <button
                      type="button"
                      className="button button-secondary refill-button card-refill-button"
                      aria-label={`Alterar referência: ${referencia.titulo}`}
                      title="Alterar esta referência"
                      onClick={(event) => {
                        event.preventDefault()
                        alterarReferencia(secao, referencia)
                      }}
                    >
                      <span aria-hidden="true">↻</span>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <FeedbackAlert tipo="empty">Nenhuma referência encontrada para “{secao.termo}”.</FeedbackAlert>
            )}
          </section>
        ))}
        {fonte === 'json-backup' && !carregando && <p className="collection-caption">IMAGENS DE ESTUDO · ACERVO LOCAL</p>}
      </section>
    </main>
  )
}

export default ExplorePage