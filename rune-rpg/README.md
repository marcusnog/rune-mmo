# Rune RPG

MMO RPG clássico em estilo pixel art, com servidor Node.js, cliente Phaser 3, mapa tile-based e HUD inspirado em WoW/Tibia.

## Executando

**Importante:** Registro e login só funcionam se o servidor backend estiver rodando. É obrigatório iniciar **ambos** o servidor e o cliente.

```bash
# Instalar dependências (na raiz do projeto)
npm install
cd server && npm install
cd ../client && npm install
cd ..

# Executar servidor E cliente juntos (obrigatório para auth funcionar)
npm run dev
```

- **Servidor:** `http://localhost:3000` (API auth, personagens, socket.io)
- **Cliente:** `http://localhost:5173` (Vite faz proxy de `/api` e `/socket.io` para o servidor)

Não rode apenas `cd client && npm run dev` — sem o servidor na porta 3000, registro e login retornarão 404.

## Troubleshooting

### Erro `EADDRINUSE: address already in use :::3000`

A porta 3000 (ou 5173) está em uso por outra instância. Feche terminais com o servidor rodando ou libere as portas:

```bash
# Liberar portas manualmente antes de iniciar
npx kill-port 3000 5173

# Ou usar o script que libera e inicia
npm run dev:clean
```

O script `npm run dev` já executa `predev`, que tenta liberar as portas automaticamente.

### Login/Registro retorna 404

Verifique se o servidor está rodando em `http://localhost:3000`. Execute `npm run check` para testar a API, ou acesse `/health` no navegador — deve retornar `{"status":"ok"}`.

## Fluxo

```
Login/Registro (POST /api/auth/*) → Token JWT
         ↓
Seleção de personagem (GET /api/characters) → Lista ou criar novo
         ↓
Criação (POST /api/characters) → Raça + Classe
         ↓
Jogo (Socket.IO) → player:join → move, attack, chat, items
```

1. **Login/Registro** – Tela inicial para criar conta ou entrar
2. **Seleção de personagem** – Lista de personagens ou criar novo
3. **Criação de personagem** – Escolha raça (Humano, Elfo, Anão, Orc) e classe (Guerreiro, Mago, Ladino, Clérigo)
4. **Jogo** – Mapa, combate, inventário, chat

## Controles

- **WASD** – Mover
- **Espaço** – Atacar (com alvo selecionado)
- **Enter** – Abrir/fechar chat
- **Clique** – Selecionar alvo (mob/jogador) ou mover
- **Clique no inventário** – Usar item

## Estrutura

- `server/` – Express + Socket.io, SQLite (contas/personagens), JWT
- `client/` – Phaser 3, Vite
- `client/public/maps/` – Mapas JSON (compatível com Tiled)
- `server/maps/` – Dados de mapa para o servidor

## Assets

Consulte `ASSETS.md` para sugestões de assets gratuitos (sprites, tiles, UI).

## Notas de Segurança

Execute `npm audit` em `server/` e `client/` para verificar vulnerabilidades. Algumas podem vir de dependências transitivas (ex: bcrypt, vite) e exigir upgrades com breaking changes. O servidor usa `--no-deprecation` para reduzir warnings de APIs deprecadas.
