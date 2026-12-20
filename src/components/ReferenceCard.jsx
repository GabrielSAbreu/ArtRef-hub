import { Link } from 'react-router-dom'

const nomesFonte = { unsplash: 'UNSPLASH', pixabay: 'PIXABAY', openverse: 'OPENVERSE', met: 'THE MET', 'json-backup': 'JSON BACKUP' }

function ReferenceCard({ referencia }) {
	return (
		<Link className="reference-card" to={`/referencia/${encodeURIComponent(referencia.id)}`}>
			<div className="card-image-wrap">
				<img src={referencia.imagem} alt={referencia.titulo} loading="lazy" onError={(event) => { event.currentTarget.style.visibility = 'hidden' }} />
				<span className={`source-badge source-${referencia.fonte}`}>{nomesFonte[referencia.fonte] || referencia.fonte}</span>
				<span className="card-open" aria-hidden="true">↗</span>
			</div>
			<div className="card-content">
				<span className="card-discipline">{referencia.disciplina}</span>
				<h2>{referencia.titulo}</h2>
				<div className="tag-list">
					{referencia.tags.slice(0, 3).map((tag) => <span className="tag" key={tag}>{tag}</span>)}
				</div>
			</div>
		</Link>
	)
}

export default ReferenceCard
