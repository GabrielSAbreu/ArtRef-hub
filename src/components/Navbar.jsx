import { NavLink } from 'react-router-dom'

function Navbar() {
	return (
		<header className="site-header">
			<NavLink className="brand" to="/" aria-label="ArtRef Hub, página inicial">
				<span className="brand-mark" aria-hidden="true">A</span>
				<span>ArtRef <strong>Hub</strong></span>
			</NavLink>
			<nav className="main-nav" aria-label="Navegação principal">
				<NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Gerador de ideias</NavLink>
				<NavLink to="/explorar" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Explorar referências</NavLink>
				<NavLink to="/exportar" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Exportar</NavLink>
			</nav>
			<span className="header-note">REFERÊNCIAS PARA CRIAR</span>
		</header>
	)
}

export default Navbar
