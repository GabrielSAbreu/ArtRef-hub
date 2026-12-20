const rotulos = {
	info: 'Informação',
	warning: 'Fonte alternativa',
	error: 'Algo deu errado',
	empty: 'Nenhum resultado',
}

function FeedbackAlert({ tipo = 'info', titulo, children, acao }) {
	return (
		<div className={`feedback feedback-${tipo}`} role={tipo === 'error' ? 'alert' : 'status'}>
			<span className="feedback-mark" aria-hidden="true">{tipo === 'error' ? '!' : tipo === 'empty' ? '○' : 'i'}</span>
			<div className="feedback-copy">
				<strong>{titulo || rotulos[tipo]}</strong>
				{children && <p>{children}</p>}
			</div>
			{acao}
		</div>
	)
}

export default FeedbackAlert
