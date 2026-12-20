import backupReferencias from '../data/backupReferencias.json'

const STORAGE_KEY = 'artref-ultimas-referencias'
const UNSPLASH_COOLDOWN_KEY = 'artref-unsplash-cooldown'
const REQUEST_TIMEOUT = 8000
const paginaPorTermo = new Map()

const categoriasPorFiltro = {
	'2d': 'illustration 2d drawing painting concept art',
	'3d': '3d model sculpture digital art',
	anatomia: 'human anatomy figure portrait',
	arquitetura: 'architecture building interior perspective',
	props: 'object prop hard surface product',
	iluminacao: 'lighting shadows values cinematic',
}

function normalizarBusca(texto = '') {
	return texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

function classificarCategoria(texto = '') {
	const normalizado = normalizarBusca(texto)
	if (/anatom|figure|portrait|human/.test(normalizado)) return 'anatomia'
	if (/architect|building|interior|perspective/.test(normalizado)) return 'arquitetura'
	if (/hard surface|prop|object|machine|product/.test(normalizado)) return 'props'
	if (/light|shadow|value|cinematic/.test(normalizado)) return 'iluminacao'
	if (/3d|model|sculpt|statue/.test(normalizado)) return '3d'
	return '2d'
}

function dicaParaCategoria(categoria) {
	const dicas = {
		anatomia: 'Reduza a figura a gestos e formas principais; compare proporções e planos de luz antes dos detalhes.',
		arquitetura: 'Localize a linha do horizonte e os pontos de fuga. Construa os volumes antes dos detalhes.',
		props: 'Separe o objeto em formas primitivas e observe chanfros, espessuras e pontos de apoio.',
		iluminacao: 'Converta a imagem a valores e agrupe luz, meio-tom e sombra em três massas legíveis.',
		'3d': 'Comece pela silhueta em duas vistas e alterne formas grandes, médias e pequenas.',
		'2d': 'Faça miniaturas de composição e defina a hierarquia antes de renderizar detalhes.',
	}
	return dicas[categoria] || dicas['2d']
}

function salvarReferencias(itens) {
	try {
		sessionStorage.setItem(STORAGE_KEY, JSON.stringify(itens))
	} catch {
		// Continua utilizável quando sessionStorage está indisponível.
	}
}

async function requisitar(url, timeoutMs = REQUEST_TIMEOUT) {
	const controller = new AbortController()
	const timeout = setTimeout(() => controller.abort(), timeoutMs)
	try {
		const response = await fetch(url, { signal: controller.signal })
		if (response.status === 403 || response.status === 429) {
			throw new Error(`Limite de requisições: ${response.status}`)
		}
		if (!response.ok) throw new Error(`Resposta HTTP ${response.status}`)
		return await response.json()
	} finally {
		clearTimeout(timeout)
	}
}

function normalizarBackup(item) {
	const categoria = item.categoria || item.disciplina || '2d'
	return {
		id: String(item.id),
		titulo: item.titulo,
		imagem: item.imagem,
		autor: item.autor,
		disciplina: item.disciplina || categoria,
		categoria,
		tags: item.tags,
		dicaEstudo: item.dicaEstudo,
		fonte: 'json-backup',
	}
}

const traducoesTermos = {
	rato: 'rat mouse', feiticeiro: 'wizard sorcerer mage', mago: 'wizard sorcerer mage',
	explorador: 'explorer adventurer action pose', explorando: 'explorer adventurer exploring action pose',
	medo: 'fear scared frightened expression', assustado: 'scared frightened afraid expression',
	expressao: 'facial expression face pose', emocao: 'emotion facial expression face',
	pose: 'body pose posture action pose', olhar: 'gaze eye expression face',
	euforia: 'euphoric joyful celebration happy', restaurador: 'restorer conservator restoration craftsperson',
	restauracao: 'restorer conservator restoration', pocao: 'potion magic potion alchemy laboratory',
	preparando: 'preparing crafting working', raposa: 'fox desert fox', deserto: 'desert dunes sand',
	tat: 'tattoo', espada: 'sword', dragao: 'dragon', floresta: 'forest',
	cidade: 'city', pirata: 'pirate', guerreiro: 'warrior', princesa: 'princess',
}

function traduzirTermo(texto = '') {
	const normalizado = normalizarBusca(texto)
	if (normalizado.includes('preparando pocao') || normalizado.includes('preparando pocao')) {
		return 'potion alchemy laboratory cauldron magic witch'
	}
	if (normalizado.includes('raposa do deserto')) {
		return 'fennec fox desert sand wildlife'
	}
	return normalizado.split(/\s+/).filter(Boolean)
		.flatMap((palavra) => traducoesTermos[palavra] || [palavra])
		.join(' ')
}

function relevanciaItem(item, termo = '', foco = 'personagem') {
	const texto = normalizarBusca(`${item.titulo} ${item.autor} ${(item.tags || []).join(' ')} ${item.disciplina || ''} ${item.categoria || ''}`)
	if (foco === 'prop' && /\b(person|people|man|woman|boy|girl|character|human|portrait)\b/.test(texto)) return 0
	if (foco === 'cenario' && /\b(person|people|man|woman|boy|girl|character|human|portrait)\b/.test(texto)) return 0
	const termoPrincipal = normalizarBusca(termo).trim().split(/\s+/)[0]

	if (/^(rat|rato|mouse)$/.test(termoPrincipal)) {
		if (/computer|corded|keyboard|desktop|gaming mouse|illustration/.test(texto)) return 0
		return /\brat\b|\brats\b|\bmouse\b|\bmice\b/.test(texto) ? 3 : 0
	}
	if (/^(wizard|wizard|mago|feiticeiro|sorcerer|mage)$/.test(termoPrincipal)) {
		return /wizard|sorcerer|mage|feiticeiro|mago/.test(texto) ? 3 : 0
	}
	if (/^(fear|medo|frightened|scared|afraid|assustado|euforia|euphoric|joyful|happy)$/.test(termoPrincipal)) {
		return /euphoric|joyful|celebration|happy|smiling|joy|excitement|fear|frightened|scared|afraid|medo|assustado|terror/.test(texto) ? 3 : 0
	}
	if (/^(restaurador|restorer|conservator|restoration)$/.test(termoPrincipal)) {
		return /restorer|conservator|restoration|craftsperson|artisan|workshop|antique|repair/.test(texto) ? 3 : 0
	}
	if (normalizarBusca(termo).includes('preparando pocao') || /^(pocao|potion|alchemy|laboratory)$/.test(termoPrincipal)) {
		return /potion|alchemy|laboratory|cauldron|bottle|herb|wizard|magic|witch|elixir/.test(texto) ? 3 : 0
	}
	if (normalizarBusca(termo).includes('raposa do deserto') || /^(raposa|fox|desert fox|deserto|desert|dunes)$/.test(termoPrincipal)) {
		return /fox|vulpes|desert|dunes|sand|raposa/.test(texto) ? 3 : 0
	}
	if (/^(explorer|explorador|exploring|explorando|adventurer|adventure)$/.test(termoPrincipal)) {
		return /explorer|explorador|adventurer|adventure|traveler|hiking|action pose|pose/.test(texto) ? 3 : 0
	}

	const palavras = [...new Set(normalizarBusca(traduzirTermo(termo)).split(/\s+/).filter((palavra) => palavra.length > 2))]
	if (!palavras.length) return 1
	const correspondencias = palavras.filter((palavra) => texto.includes(palavra)).length
	return correspondencias
}

function completarComBackup(itens, termo = '', filtro = 'todas', limite = 5, foco = 'personagem') {
	const ids = new Set()
	const relevantes = itens
		.map((item) => ({ item, pontuacao: relevanciaItem(item, termo, foco) }))
		.filter(({ pontuacao }) => pontuacao > 0)
		.sort((a, b) => b.pontuacao - a.pontuacao)
		.map(({ item }) => item)
		.filter((item) => {
			if (ids.has(item.id)) return false
			ids.add(item.id)
			return true
		})
	const locais = buscarNoBackup(termo, filtro)
		.filter((item) => relevanciaItem(item, termo, foco) > 0)
		.filter((item) => {
			if (ids.has(item.id)) return false
			ids.add(item.id)
			return true
		})
	return [...relevantes, ...locais].slice(0, limite)
}

function buscarNoBackup(termo, filtro) {
	const aliases = {
		architecture: ['arquitetura', 'architecture'],
		architectural: ['arquitetura', 'architecture'],
		anatomy: ['anatomia', 'anatomy'],
		anatomical: ['anatomia', 'anatomy'],
		portrait: ['retrato', 'portrait'],
		rat: ['rato', 'rat', 'mouse'],
		mouse: ['rato', 'mouse', 'rat'],
		wizard: ['feiticeiro', 'mago', 'wizard', 'sorcerer'],
		sorcerer: ['feiticeiro', 'mago', 'sorcerer', 'wizard'],
		explorer: ['explorador', 'exploring', 'adventurer'],
		adventurer: ['explorador', 'exploring', 'adventurer'],
		fear: ['medo', 'fear', 'frightened'],
		frightened: ['medo', 'fear', 'frightened'],
		euforia: ['euforia', 'euphoric', 'joyful', 'celebration'],
		restaurador: ['restaurador', 'restorer', 'conservator', 'restoration'],
		pocao: ['pocao', 'potion', 'alchemy', 'laboratory'],
		exploring: ['explorando', 'explorer', 'adventurer'],
		fox: ['raposa', 'fox', 'desert fox'],
		desert: ['deserto', 'desert', 'dunes', 'sand'],
		lighting: ['iluminacao', 'lighting', 'luz'],
		light: ['iluminacao', 'lighting', 'luz'],
		props: ['props', 'hard surface', 'objeto'],
		object: ['props', 'objeto', 'object'],
		modeling: ['modelagem', '3d'],
		sculpture: ['escultura', '3d'],
		drawing: ['2d', 'desenho'],
		illustration: ['2d', 'illustration'],
	}
	const palavras = normalizarBusca(termo.trim()).split(/\s+/).filter(Boolean)
	const queryExpandida = palavras.flatMap((palavra) => aliases[palavra] || [palavra]).join(' ')
	const query = normalizarBusca(queryExpandida)
	return backupReferencias
		.map(normalizarBackup)
		.filter((item) => {
			const texto = normalizarBusca(`${item.titulo} ${item.autor} ${item.disciplina} ${item.categoria} ${item.tags.join(' ')}`)
			const correspondeTermo = !query || query.split(/\s+/).some((palavra) => texto.includes(palavra))
			const correspondeFiltro = !filtro || filtro === 'todas' || item.categoria === filtro || item.disciplina === filtro
			return correspondeTermo && correspondeFiltro
		})
}

async function buscarOpenverse(query, filtro, paginaAtual = 1) {
	const data = await requisitar(`/api/openverse/v1/images/?q=${encodeURIComponent(query)}&page=${paginaAtual}&page_size=24&mature=false`)
	const itens = (data.results || [])
		.filter((item) => item.thumbnail || item.url)
		.map((item, index) => {
			const titulo = item.title?.replace(/<[^>]*>/g, '').trim() || 'Referência visual'
			const tags = (item.tags || []).map((tag) => tag.name).filter(Boolean).slice(0, 5)
			const categoria = filtro !== 'todas' ? filtro : classificarCategoria(`${titulo} ${tags.join(' ')}`)
			return {
				id: `openverse-${item.id || index}-${item.url?.slice(-12) || index}`,
				titulo,
				imagem: item.thumbnail || item.url,
				autor: item.creator || item.source || 'Openverse',
				disciplina: categoria,
				categoria,
				tags: tags.length ? tags : [categoria, 'referência'],
				dicaEstudo: dicaParaCategoria(categoria),
				fonte: 'openverse',
			}
		})
	return itens
}

async function buscarUnsplash(query, filtro, paginaAtual = 1) {
	let cooldown
	try {
		cooldown = Number(sessionStorage.getItem(UNSPLASH_COOLDOWN_KEY) || 0)
	} catch {
		cooldown = 0
	}
	if (cooldown > Date.now()) throw new Error('Unsplash em período de espera')
	try {
		const data = await requisitar(`/api/unsplash/search/photos?query=${encodeURIComponent(query)}&page=${paginaAtual}&per_page=24&content_filter=high&order_by=relevant`)
		const itens = (data.results || []).map((item, index) => {
		const titulo = item.alt_description || item.description || 'Referência visual'
		const tags = (item.tags || item.user?.tags || [])
			.map((tag) => typeof tag === 'string' ? tag : tag.title)
			.filter(Boolean)
			.slice(0, 5)
		const categoria = filtro !== 'todas' ? filtro : classificarCategoria(`${titulo} ${tags.join(' ')}`)
		return {
			id: `unsplash-${item.id || index}`,
			titulo,
			imagem: item.urls?.regular || item.urls?.full || item.urls?.small,
			autor: item.user?.name || 'Unsplash',
			disciplina: categoria,
			categoria,
			tags: tags.length ? tags : [categoria, 'referência visual'],
			dicaEstudo: dicaParaCategoria(categoria),
			fonte: 'unsplash',
		}
		}).filter((item) => item.imagem)
		return itens
	} catch (erro) {
		if (/403|429|Limite/.test(erro.message)) {
			const cooldown = Date.now() + 60 * 60 * 1000
			try { sessionStorage.setItem(UNSPLASH_COOLDOWN_KEY, String(cooldown)) } catch {
				// O fallback continua sem persistir o cooldown.
			}
		}
		throw erro
	}
}

const tagsPixabay = {
	rato: 'rat', feiticeiro: 'wizard', mago: 'wizard',
	euforia: 'joyful', restaurador: 'restoration', restauracao: 'restoration',
	preparando: 'potion', pocao: 'potion', 'preparando pocao': 'potion',
	raposa: 'fox', 'raposa do deserto': 'fennec+fox', deserto: 'desert',
	explorador: 'explorer', explorando: 'adventurer', medo: 'fearful',
}

async function buscarPixabay(termoTag, filtro, paginaAtual = 1) {
	const termoNormalizado = normalizarBusca(termoTag).trim()
	const tag = tagsPixabay[termoNormalizado] || termoNormalizado.replace(/\s+/g, '+')
	const data = await requisitar(`/api/pixabay/?q=${encodeURIComponent(tag)}&image_type=photo&page=${paginaAtual}&per_page=24&safesearch=true&orientation=all&category=all&lang=pt`)
	const itens = (data.hits || []).map((item, index) => {
		const titulo = item.tags?.trim() || 'Referência visual Pixabay'
		const tags = titulo.split(',').map((tag) => tag.trim().replace(/^\s+|\s+$/g, '')).filter(Boolean).slice(0, 5)
		const categoria = filtro !== 'todas' ? filtro : classificarCategoria(`${titulo} ${tags.join(' ')}`)
		return {
			id: `pixabay-${item.id || index}`,
			titulo,
			imagem: item.largeImageURL || item.webformatURL || item.previewURL,
			autor: item.user || 'Pixabay',
			disciplina: categoria,
			categoria,
			tags: tags.length ? tags : [categoria, 'referência visual'],
			dicaEstudo: dicaParaCategoria(categoria),
			fonte: 'pixabay',
		}
	}).filter((item) => item.imagem)
	return itens
}

async function buscarMet(query, filtro) {
	const data = await requisitar(`/api/met/public/collection/v1.1/search?hasImages=true&q=${encodeURIComponent(query)}&isHighlight=true`, 4000)
	const ids = (data.objectIDs || []).slice(0, 6)
	if (!ids.length) return []

	const objetos = await Promise.all(ids.map(async (id) => {
		try { return await requisitar(`/api/met/public/collection/v1/objects/${id}`, 4000) } catch { return null }
	}))

	return objetos.filter((item) => item?.primaryImageSmall).map((item, index) => {
		const texto = `${item.title || ''} ${item.department || ''} ${item.medium || ''}`
		const categoria = filtro !== 'todas' ? filtro : classificarCategoria(texto)
		const tags = [item.department, item.medium, item.objectName].filter(Boolean).slice(0, 5)
		return {
			id: `met-${item.objectID || index}`,
			titulo: item.title || 'Objeto do acervo The Met',
			imagem: item.primaryImageSmall,
			autor: item.artistDisplayName || item.creditLine || 'The Metropolitan Museum of Art',
			disciplina: categoria,
			categoria,
			tags: tags.length ? tags : [categoria, 'acervo histórico'],
			dicaEstudo: dicaParaCategoria(categoria),
			fonte: 'met',
		}
	})
}

export async function buscarReferencias(termo = '', filtro = 'todas', moods = [], foco = 'personagem') {
	let unsplashAviso = ''
	const chavePagina = `${normalizarBusca(termo)}:${moods.join('|')}:${foco}`
	const paginaAtual = paginaPorTermo.get(chavePagina) || 1
	paginaPorTermo.set(chavePagina, paginaAtual >= 5 ? 1 : paginaAtual + 1)
	const complemento = categoriasPorFiltro[filtro] || ''
	const termoTraduzido = traduzirTermo(termo)
	const busca = termoTraduzido || 'art drawing sculpture architecture lighting'
	const moodAliases = {
		'Sci-fi': 'science fiction', fantasia: 'fantasy', cyberpunk: 'cyberpunk', futurista: 'futuristic',
		steampunk: 'steampunk', sombrio: 'dark atmospheric', realista: 'realistic', minimalista: 'minimalist',
		'anatomia estilizada': 'stylized anatomy', cinematico: 'cinematic',
	}
	const moodQuery = moods
		.map((mood) => moodAliases[mood] || mood.toLowerCase())
		.join(' ')
	const queryComMood = moodQuery ? `${busca} ${moodQuery}` : busca
	const focoQuery = foco === 'prop'
		? 'single isolated object prop no person no character'
		: foco === 'cenario'
			? 'environment background scene landscape no person no character'
			: 'character full body portrait pose person'
	const query = `${queryComMood} ${focoQuery}${complemento ? ` ${complemento}` : ''}`

	const acumulados = []
	const idsAcumulados = new Set()
	const fontesEncontradas = new Set()

	function acumular(itens, fonte) {
		for (const item of itens) {
			if (acumulados.length >= 5) break
			if (!idsAcumulados.has(item.id)) {
				idsAcumulados.add(item.id)
				acumulados.push({ ...item, fonte })
				fontesEncontradas.add(fonte)
			}
		}
	}

	try {
		const itens = await buscarUnsplash(query, filtro, paginaAtual)
		acumular(itens, 'unsplash')
	} catch {
		try {
			const cooldown = Number(sessionStorage.getItem(UNSPLASH_COOLDOWN_KEY) || 0)
			if (cooldown > Date.now()) unsplashAviso = 'Unsplash está em cooldown de uma hora após 403/429.'
		} catch {
			unsplashAviso = 'Unsplash está temporariamente indisponível.'
		}
	}

	if (acumulados.length < 5) {
		try {
			const itens = await buscarPixabay(termo, filtro, paginaAtual)
			acumular(itens, 'pixabay')
		} catch {
			// Continua para Openverse quando Pixabay não está configurado ou falha.
		}
	}

	if (acumulados.length < 5) {
		try {
			const itens = await buscarOpenverse(query, filtro, paginaAtual)
			acumular(itens, 'openverse')
		} catch {
			
		}
	}

	if (acumulados.length < 5) {
		try {
			const itens = await buscarMet(query, filtro)
			acumular(itens, 'met')
		} catch {
			// Continua para o acervo local.
		}
	}

	let itens = buscarNoBackup(termo, filtro)
	if (!itens.length && (!filtro || filtro === 'todas')) {
		itens = backupReferencias.map(normalizarBackup)
	}
	if (!itens.length) {
		itens = backupReferencias
			.map(normalizarBackup)
			.filter((item) => item.categoria === filtro || item.disciplina === filtro)
	}
	itens = completarComBackup(itens, termo, filtro, 5, foco)
	for (const item of itens) {
		if (acumulados.length >= 5) break
		if (!idsAcumulados.has(item.id)) {
			idsAcumulados.add(item.id)
			acumulados.push(item)
			fontesEncontradas.add('json-backup')
		}
	}
	salvarReferencias(acumulados)
	return {
		itens: acumulados,
		fonte: fontesEncontradas.size === 1 ? [...fontesEncontradas][0] : 'misto',
		aviso: unsplashAviso
			? `${unsplashAviso} Os demais provedores não encontraram correspondências suficientes; exibindo referências locais.`
			: 'Os provedores online estão indisponíveis ou não encontraram correspondências. Exibindo referências locais para continuar o estudo.',
	}
}

export async function buscarReferenciaPorId(id) {
	try {
		const recentes = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]')
		const encontrada = recentes.find((item) => String(item.id) === String(id))
		if (encontrada) return encontrada
	} catch {
		// Continua para o backup se o armazenamento estiver indisponível ou inválido.
	}
	const item = backupReferencias.find((referencia) => String(referencia.id) === String(id))
	return item ? normalizarBackup(item) : null
}

