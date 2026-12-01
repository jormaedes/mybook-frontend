# MyBook Frontend

Frontend de uma rede social inspirado no Facebook, construído com Next.js, React e TypeScript.

O MyBook permite criar contas, entrar por autenticação local ou GitHub, publicar texto e imagens, seguir utilizadores, gerir pedidos de seguimento, interagir com posts e editar o próprio perfil.

**Backend:** [mybook-backend](https://github.com/jormaedes/mybook-backend)

## Funcionalidades

- Autenticação por email e palavra-passe
- Login como convidado
- Login com GitHub
- Feed com publicações dos utilizadores seguidos
- Pesquisa de utilizadores em tempo real
- Criação de publicações com texto e até quatro imagens
- Visualização individual de uma publicação
- Likes e remoção de likes
- Comentários, edição e eliminação
- Perfis próprios e públicos
- Pedidos de seguimento, aceitação, recusa e cancelamento
- Edição de username, email, palavra-passe, avatar e imagem de capa
- Interface responsiva para desktop, tablet e mobile
- Estados de carregamento, sucesso e erro

## Tecnologias

- Next.js 16
- React 19
- TypeScript
- Zustand para estado de autenticação
- Lucide React para ícones
- CSS responsivo
- Fetch API com cookies de sessão

## Pré-requisitos

- Node.js 20 ou superior
- npm
- Backend do MyBook em execução
- PostgreSQL configurado no backend
- Conta Cloudinary para o upload de imagens

## Instalação

Clonar o repositório:

```bash
git clone https://github.com/jormaedes/mybook-frontend.git
cd mybook-frontend
```

Instalar dependências:

```bash
npm install
```

Criar o ficheiro de ambiente:

```bash
cp .env.example .env
```

O projeto espera que a API esteja disponível através da variável:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```

Se a API estiver alojada em outro endereço, substitua o valor acima pela URL pública da API.

## Executar localmente

Iniciar o backend:

```bash
cd ../mybook-backend
npm run dev
```

Iniciar o frontend:

```bash
cd ../mybook-frontend
npm run dev
```

Por padrão:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:4000`

## Scripts disponíveis

```bash
npm run dev    # inicia o servidor de desenvolvimento
npm run build  # cria a versão de produção
npm run start  # inicia a versão compilada
npm run lint   # executa o ESLint
```

## Estrutura do projeto

```text
src/
├── app/
│   ├── (auth)/              # Login e registro
│   ├── (authenticated)/     # Páginas protegidas
│   │   ├── feed/            # Feed e criação de posts
│   │   ├── post/[postId]/   # Página individual de um post
│   │   └── profile/
│   │       ├── page.tsx     # Perfil próprio
│   │       └── [username]/  # Perfil público
│   ├── globals.css          # Estilos globais e responsividade
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── auth/                # Inicialização da autenticação
│   ├── layout/              # Shell da aplicação
│   ├── posts/               # Posts e comentários
│   ├── stores/              # Store Zustand
│   └── users/               # Pesquisa de utilizadores
├── lib/
│   └── api.ts               # Funções de comunicação com a API
└── types/
    └── types.ts             # Tipos compartilhados
```

## Principais rotas

| Rota | Descrição |
|---|---|
| `/login` | Autenticação |
| `/register` | Criação de conta |
| `/feed` | Feed e novas publicações |
| `/profile` | Perfil do utilizador autenticado |
| `/profile/[username]` | Perfil público de outro utilizador |
| `/post/[postId]` | Publicação individual |

## Integração com a API

Todas as chamadas autenticadas enviam cookies através da opção:

```typescript
credentials: 'include'
```

Os uploads de imagem são enviados como `multipart/form-data`. Os métodos relacionados à API estão centralizados em `src/lib/api.ts`.

Principais grupos de endpoints utilizados:

- `/auth/*` — autenticação e sessão
- `/users/*` — utilizadores, perfis e seguimentos
- `/posts/*` — feed, publicações, likes e comentários

Consulte o README do backend para a documentação completa das rotas e respostas.

## Build de produção

```bash
npm run build
npm run start
```

Antes do deploy, configure `NEXT_PUBLIC_API_URL` com a URL pública da API e confirme que o backend permite o domínio do frontend no CORS.

## Responsividade

O projeto possui layouts adaptados para:

- Computadores
- Tablets
- Smartphones

Em dispositivos móveis, a barra lateral torna-se uma navegação inferior fixa e os cartões ocupam toda a largura disponível.

## Licença

Projeto de estudo e demonstração.
