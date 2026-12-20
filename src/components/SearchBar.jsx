const focos = [
	['personagem', 'Personagem'], ['prop', 'Prop'], ['cenario', 'Cenário'],
]

const moods = [
	'Sci-fi', 'Fantasia', 'Cyberpunk', 'Futurista', 'Steampunk', 'Sombrio',
]

function SearchBar({ termo, setTermo, foco, setFoco, moodsSelecionados, setMoodsSelecionados, onBuscar, onFoco }) {
	function enviar(event) {
		event.preventDefault()
		onBuscar()
	}

	function alternarMood(mood) {
		setMoodsSelecionados((atuais) => atuais.includes(mood)
			? atuais.filter((item) => item !== mood)
			: atuais.length < 2
				? [...atuais, mood]
				: atuais)
	}

	return (
		<div className="search-panel">
			<form className="search-form" onSubmit={enviar} role="search">
				<label className="search-input-wrap">
					<span className="search-symbol" aria-hidden="true">⌕</span>
					<span className="sr-only">Buscar referências visuais</span>
					<input value={termo} onChange={(event) => setTermo(event.target.value)} placeholder="Busque por tema, forma ou técnica..." />
				</label>
				<button className="button button-primary search-submit" type="submit">Buscar <span aria-hidden="true">↗</span></button>
			</form>
			<div className="mood-row" role="group" aria-label="Selecionar mood visual">
				<span className="filter-label">MOOD · ATÉ 2</span>
				{moods.map((mood) => (
					<button
						key={mood}
						type="button"
						className={`filter-pill mood-pill${moodsSelecionados.includes(mood) ? ' selected' : ''}`}
						aria-pressed={moodsSelecionados.includes(mood)}
						onClick={() => alternarMood(mood)}
					>
						{mood}
					</button>
				))}
			</div>
			<div className="filter-row" role="group" aria-label="Escolher foco visual">
				<span className="filter-label">FOCO VISUAL</span>
				{focos.map(([value, label]) => (
					  <button key={value} type="button" className={`filter-pill${foco === value ? ' selected' : ''}`} aria-pressed={foco === value} onClick={() => { setFoco(value); onFoco(value) }}>
						{label}
					</button>
				))}
			</div>
		</div>
	)
}

export default SearchBar
