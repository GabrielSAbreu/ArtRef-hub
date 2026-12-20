import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import briefing from '../data/ideiasBriefing.json'

const nomesCategorias = {
  especie: 'Espécie', profissao: 'Profissão', objeto: 'Objeto',
  acao: 'Ação', emocao: 'Emoção', cenario: 'Cenário',
}

function sortear(lista) {
  return lista[Math.floor(Math.random() * lista.length)]
}

function gerarBriefing(complexidade, selecionadas, foco = 'personagem') {
  const categoriasPorFoco = {
    personagem: ['especie', 'profissao', 'acao', 'emocao'],
    prop: ['objeto', 'acao', 'emocao'],
    cenario: ['cenario', 'emocao'],
  }
  const categorias = categoriasPorFoco[foco]
  const quantidade = briefing.complexidade[complexidade].quantidadeCategorias
  const ativas = (selecionadas.length
    ? selecionadas
    : [...categorias].sort(() => Math.random() - 0.5).slice(0, quantidade)
  ).filter((categoria) => categorias.includes(categoria))
  const partes = Object.fromEntries(ativas.map((categoria) => [categoria, sortear(briefing.categorias[categoria])]))
  const trechoEspecie = partes.especie ? partes.especie.rotulo : 'uma figura inesperada'
  const trechoProfissao = partes.profissao ? ` atuando como ${partes.profissao.rotulo}` : ''
  const trechoAcao = partes.acao ? `, ${partes.acao.rotulo}` : ''
  const trechoObjeto = partes.objeto ? partes.objeto.rotulo : 'um objeto fantástico'
  const trechoEmocao = partes.emocao ? `, com ${partes.emocao.rotulo}` : ''
  const trechoAtmosfera = partes.emocao ? `com atmosfera de ${partes.emocao.rotulo}` : ''
  const trechoCenario = partes.cenario ? partes.cenario.rotulo : 'um ambiente desconhecido'
  let frase
  if (foco === 'prop') {
    frase = `Crie o prop ${trechoObjeto}${trechoAtmosfera ? ` ${trechoAtmosfera}` : ''}.`
  } else if (foco === 'cenario') {
    frase = `Crie ${trechoCenario}${trechoAtmosfera ? ` ${trechoAtmosfera}` : ''}.`
  } else {
    frase = `Crie uma cena de ${trechoEspecie}${trechoProfissao}${trechoAcao}${trechoObjeto !== 'um objeto fantástico' ? ` com ${trechoObjeto}` : ''}${trechoEmocao}${partes.cenario ? ` em ${trechoCenario}` : ''}.`
  }
  const palavras = Object.values(partes).map((parte) => parte.termoBusca)
  const secoes = ativas.map((categoria) => ({
    rotulo: nomesCategorias[categoria],
    termo: partes[categoria].termoBusca,
  }))
  return { frase, palavras, secoes, categorias: ativas }
}

function IdeaGeneratorPage() {
  const navigate = useNavigate()
  const [complexidade, setComplexidade] = useState('medio')
  const [selecionadas, setSelecionadas] = useState([])
  const [foco, setFoco] = useState('personagem')
  const [ideia, setIdeia] = useState(() => gerarBriefing('medio', [], 'personagem'))

  function alternarCategoria(categoria) {
    setSelecionadas((atuais) => atuais.includes(categoria)
      ? atuais.filter((item) => item !== categoria)
      : [...atuais, categoria])
  }

  function escolherFoco(novoFoco) {
    setFoco(novoFoco)
    setSelecionadas([])
    setIdeia(gerarBriefing(complexidade, [], novoFoco))
  }

  function gerarNovamente() {
    setIdeia(gerarBriefing(complexidade, selecionadas, foco))
  }

  function buscarReferencias() {
    navigate('/explorar', {
      state: {
        termoBusca: ideia.palavras.join(' '),
        secoes: ideia.secoes,
        foco,
        origemGerador: true,
      },
    })
  }

  return (
    <main className="page-shell generator-page">
      <section className="page-intro">
        <div>
          <span className="eyebrow"><span className="eyebrow-dot" /> EXERCÍCIO DE CRIAÇÃO</span>
          <h1>Junte pontos <em>distantes.</em></h1>
          <p>Combinações improváveis para tirar suas ideias do piloto automático.</p>
        </div>
        <span className="intro-index">01 <i /> 03</span>
      </section>

      <div className="generator-layout">
        <section className="generator-controls" aria-label="Configurações do briefing">
          <div className="control-block">
            <h2>Foco visual</h2>
            <div className="segmented-control" role="group" aria-label="Tipo de referência">
              {[['personagem', 'Personagem'], ['prop', 'Prop'], ['cenario', 'Cenário']].map(([value, label]) => (
                <button key={value} type="button" className={foco === value ? 'selected' : ''} aria-pressed={foco === value} onClick={() => escolherFoco(value)}>{label}</button>
              ))}
            </div>
          </div>
          <div className="control-block">
            <h2>Complexidade</h2>
            <div className="segmented-control" role="group" aria-label="Nível de complexidade">
              {Object.entries(briefing.complexidade).map(([key, nivel]) => (
                <button key={key} type="button" className={complexidade === key ? 'selected' : ''} aria-pressed={complexidade === key} onClick={() => setComplexidade(key)}>{nivel.rotulo}</button>
              ))}
            </div>
          </div>
          <div className="control-block">
            <div className="control-heading">
              <h2>Ingredientes</h2>
              <span>{selecionadas.length ? `${selecionadas.length} selecionados` : 'Aleatórios'}</span>
            </div>
            <div className="category-options">
              {Object.keys(briefing.categorias).filter((categoria) => {
                if (foco === 'personagem') return ['especie', 'profissao', 'acao', 'emocao'].includes(categoria)
                if (foco === 'prop') return ['objeto', 'acao', 'emocao'].includes(categoria)
                return ['cenario', 'emocao'].includes(categoria)
              }).map((categoria) => (
                <label className="checkbox-row" key={categoria}>
                  <input type="checkbox" checked={selecionadas.includes(categoria)} onChange={() => alternarCategoria(categoria)} />
                  <span className="custom-check" aria-hidden="true">✓</span>
                  <span>{nomesCategorias[categoria]}</span>
                </label>
              ))}
            </div>
            <p className="control-hint">Sem ingredientes marcados, o nível de complexidade define quantos entram no sorteio.</p>
          </div>
        </section>

        <section className="idea-result" aria-live="polite">
          <span className="eyebrow">SEU PONTO DE PARTIDA <span className="idea-number">Nº 0{ideia.categorias.length}</span></span>
          <p className="idea-sentence">{ideia.frase}</p>
          <div className="idea-keywords">
            <span className="eyebrow">PALAVRAS-CHAVE</span>
            <div className="tag-list">{ideia.palavras.map((palavra) => <span className="tag tag-accent" key={palavra}>{palavra}</span>)}</div>
          </div>
          <div className="idea-actions">
            <button type="button" className="button button-secondary" onClick={gerarNovamente}><span aria-hidden="true">↻</span> Gerar novamente</button>
            <button type="button" className="button button-primary" onClick={buscarReferencias}>Buscar referências <span aria-hidden="true">↗</span></button>
          </div>
        </section>
      </div>
      <p className="generator-footnote">IDEIA GERADA · {ideia.categorias.length} INGREDIENTES · ESTUDO ABERTO</p>
    </main>
  )
}

export default IdeaGeneratorPage