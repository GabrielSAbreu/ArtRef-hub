import { useState } from 'react'
import { jsPDF } from 'jspdf'
import JSZip from 'jszip'
import FeedbackAlert from '../components/FeedbackAlert.jsx'

function lerExportacao() {
  try {
    return JSON.parse(sessionStorage.getItem('artref-secoes-exportacao') || '[]')
  } catch {
    return []
  }
}

function nomeImagem(indice) {
  return String(indice + 1).padStart(3, '0')
}

async function baixarBlob(url) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)
  const resposta = await fetch(url, { signal: controller.signal }).finally(() => clearTimeout(timeout))
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`)
  return resposta.blob()
}

function blobParaDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

function dispararDownload(blob, nome) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function ExportPage() {
  const [secoes] = useState(lerExportacao)
  const [processando, setProcessando] = useState('')
  const [mensagem, setMensagem] = useState('')
  const referencias = secoes.flatMap((secao) => secao.itens || [])
    .filter((item, indice, itens) => itens.findIndex((outro) => outro.id === item.id) === indice)

  async function exportarPdf() {
    if (!referencias.length) return
    setProcessando('pdf')
    setMensagem('Gerando PDF...')
    try {
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
      const imagensPorPagina = 6
      const margens = 10
      const espacamento = 5
      const larguraCelula = (210 - (margens * 2) - espacamento) / 2
      const alturaCelula = 87
      let imagemNaPagina = 0
      let pagina = 0
      for (let indice = 0; indice < referencias.length; indice += 1) {
        const referencia = referencias[indice]
        try {
          const blob = await baixarBlob(referencia.imagem)
          if (!blob.type.includes('jpeg') && !blob.type.includes('png')) continue
          const dataUrl = await blobParaDataUrl(blob)
          if (imagemNaPagina === 0 && pagina > 0) pdf.addPage()
          const coluna = imagemNaPagina % 2
          const linha = Math.floor(imagemNaPagina / 2)
          const formato = blob.type.includes('png') ? 'PNG' : 'JPEG'
          pdf.addImage(
            dataUrl,
            formato,
            margens + (coluna * (larguraCelula + espacamento)),
            margens + (linha * (alturaCelula + espacamento)),
            larguraCelula,
            alturaCelula,
            undefined,
            'FAST',
          )
          imagemNaPagina += 1
          if (imagemNaPagina >= imagensPorPagina) {
            imagemNaPagina = 0
            pagina += 1
          }
        } catch {
          // Imagens bloqueadas pelo servidor são omitidas sem interromper o PDF.
        }
      }
      if (imagemNaPagina === 0 && pagina === 0) throw new Error('Nenhuma imagem pôde ser adicionada ao PDF.')
      dispararDownload(pdf.output('blob'), 'artref-hub-referencias.pdf')
      setMensagem('PDF criado e enviado para download.')
    } catch (erro) {
      setMensagem(erro.message || 'Não foi possível gerar o PDF.')
    } finally {
      setProcessando('')
    }
  }

  async function exportarZip() {
    if (!referencias.length) return
    setProcessando('zip')
    setMensagem('Montando arquivo ZIP...')
    try {
      const zip = new JSZip()
      let adicionadas = 0
      for (let indice = 0; indice < referencias.length; indice += 1) {
        const referencia = referencias[indice]
        try {
          const blob = await baixarBlob(referencia.imagem)
          const extensao = blob.type.includes('png') ? 'png' : blob.type.includes('jpeg') ? 'jpg' : ''
          if (!extensao) continue
          const buffer = await blob.arrayBuffer()
          zip.file(`${nomeImagem(indice)}.${extensao}`, buffer)
          adicionadas += 1
        } catch {
          // Imagens bloqueadas pelo servidor são omitidas do ZIP.
        }
      }
      if (adicionadas === 0) throw new Error('Nenhuma imagem pôde ser adicionada ao ZIP.')
      const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' })
      dispararDownload(blob, 'artref-hub-pureref.zip')
      setMensagem(`ZIP criado com ${adicionadas} imagens.`)
    } catch (erro) {
      setMensagem(erro.message || 'Não foi possível gerar o ZIP.')
    } finally {
      setProcessando('')
    }
  }

  return (
    <main className="page-shell export-page">
      <section className="page-intro">
        <div>
          <span className="eyebrow"><span className="eyebrow-dot" /> PACOTE DE REFERÊNCIAS</span>
          <h1>Exporte seu <em>painel.</em></h1>
          <p>Baixe as referências exibidas em PDF ou em um ZIP aberto no PureRef.</p>
        </div>
        <span className="intro-index">03 <i /> 03</span>
      </section>

      <div className="export-layout">
        <section className="export-summary">
          <span className="eyebrow">CONTEÚDO ATUAL</span>
          <h2>{referencias.length} {referencias.length === 1 ? 'imagem pronta' : 'imagens prontas'}</h2>
          {secoes.length ? (
            <div className="export-sections">
              {secoes.map((secao, indice) => (
                <div className="export-section-row" key={`${secao.termo}-${indice}`}>
                  <span>{String(indice + 1).padStart(2, '0')}</span>
                  <strong>{secao.rotulo}</strong>
                  <small>{secao.itens?.length || 0} itens</small>
                </div>
              ))}
            </div>
          ) : (
            <FeedbackAlert tipo="empty">Faça uma busca ou gere um briefing antes de exportar.</FeedbackAlert>
          )}
        </section>

        <section className="export-actions">
          <article className="export-option">
            <span className="export-format">PDF</span>
            <div>
              <h2>Documento de estudo</h2>
              <p>Grade compacta com várias referências por página.</p>
            </div>
            <button type="button" className="button button-primary" disabled={!referencias.length || !!processando} onClick={exportarPdf}>
              {processando === 'pdf' ? 'Gerando...' : 'Baixar PDF'}
            </button>
          </article>

          <article className="export-option">
            <span className="export-format">ZIP</span>
            <div>
              <h2>Painel PureRef</h2>
              <p>Apenas imagens numeradas, prontas para importar no PureRef.</p>
            </div>
            <button type="button" className="button button-secondary" disabled={!referencias.length || !!processando} onClick={exportarZip}>
              {processando === 'zip' ? 'Montando...' : 'Baixar ZIP'}
            </button>
          </article>

          {mensagem && <FeedbackAlert tipo="info" titulo="Exportação">{mensagem}</FeedbackAlert>}
        </section>
      </div>
    </main>
  )
}

export default ExportPage
