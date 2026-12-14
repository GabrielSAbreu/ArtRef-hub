# ArtRef-hub
Facilitador para geração de ideias e busca inicial de referencias para estudantes de desenho e modelagem

## Estrutura da aplicação

```text
artref-hub/
├── public/
├── src/
│   ├── components/
│   │   ├── Navbar.jsx          # Navegação + destaque da rota ativa (useLocation)
│   │   ├── SearchBar.jsx       # Busca por termo + filtros rápidos (2D / 3D / categoria)
│   │   ├── ReferenceCard.jsx   # Card de referência visual (imagem, título, tags, ação)
│   │   ├── FeedbackAlert.jsx   # Mensagens de status, fallback, vazio ou erro
│   │   └── Tooltip.jsx         # Dicas contextuais em botões/controles de estudo
│   ├── data/
│   │   ├── backupReferencias.json
│   │   └── ideiasBriefing.json
│   ├── pages/
│   │   ├── ExplorePage.jsx     # Rota "/" — Busca e galeria de referências
│   │   ├── IdeaGeneratorPage.jsx # Rota "/gerador-ideias" — Geração de ideias + envio à busca
│   │   ├── ReferenceDetailPage.jsx # Rota "/referencia/:id" (useParams) + ferramentas de estudo
│   │   └── NotFoundPage.jsx    # Rota "*" — Página 404 com retorno (useNavigate)
│   ├── services/
│   │   └── referenciasService.js # Cascata: Unsplash -> Pexels -> backupReferencias.json
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── .env.example
├── README.md
└── package.json
```
