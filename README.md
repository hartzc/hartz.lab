# hartz.lab — Sites Sob Medida & Alta Conversão

Landing page oficial da **hartz.lab**, estúdio digital focado na criação de sites sob medida, rápidos e orientados para conversão, com modelo de assinatura acessível que inclui hospedagem, SSL, suporte e atualizações contínuas.

🔗 **Demo online:** [hartzlab.vercel.app](https://hartzlab.vercel.app)

---

## ✨ Funcionalidades e Secções

- **Internacionalização (PT / EN):** Alternância dinâmica de idioma entre Português e Inglês (`i18n.js`).
- **Comparativo de Custos:** Simulação visual comparando o investimento no primeiro ano entre Agência Tradicional, Freelancer e os planos da **hartz.lab**.
- **Segmentos Atendidos:** Secção dedicada a diferentes nichos (clínicas, advocacia, restaurantes, comércio local, estética, academias, prestadores de serviço, imobiliárias, igrejas/ONGs e profissionais liberais).
- **Portfólio de Trabalhos:** Vitrine de projetos desenvolvidos pela agência.
- **Processo, Planos & FAQ:** Explicação do fluxo de trabalho, detalhes de planos e dúvidas frequentes.
- **SEO Técnico:** Configurado com `robots.txt`, `sitemap.xml` e ícones otimizados (`favicon` e `apple-touch-icon`).

---

## 🛠️ Tecnologias Utilizadas

- **HTML5** — Estrutura semântica e SEO (`index.html`)
- **CSS3** — Estilização responsiva e animações (`style.css`)
- **JavaScript (Vanilla)** — Interatividade, alternância de tema/idioma e lógica da página (`script.js`, `i18n.js`)
- **Vercel** — Hospedagem e configurações de deploy (`vercel.json`)

---

## 📁 Estrutura do Projeto

```text
hartz.lab/
├── assets/
│   └── img/              # Imagens em WebP, logótipos e favicons
├── .gitignore            # Ficheiros ignorados pelo Git
├── .vercelignore         # Ficheiros ignorados no deploy da Vercel
├── i18n.js               # Dicionário e lógica de tradução (PT/EN)
├── index.html            # Página principal
├── robots.txt            # Diretivas para motores de busca
├── script.js             # Scripts de interação e comportamento
├── sitemap.xml           # Mapa do site para indexação
├── style.css             # Folha de estilos principal
└── vercel.json           # Configurações de rotas/headers na Vercel
