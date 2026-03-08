# Estrutura do Projeto Rune RPG

Documento que descreve a estrutura atual completa do projeto **Rune RPG** – um MMO RPG clássico em estilo pixel art.

---

## Visão Geral

- **Cliente:** Phaser 3 + Vite (frontend do jogo)
- **Servidor:** Node.js + Express + Socket.io
- **Persistência:** JSON file (emulação SQLite-style)
- **Autenticação:** JWT
- **Portas:** Servidor 3000, Cliente 5173

---

## Árvore de Diretórios

```
rune-rpg/
├── package.json                 # Scripts raiz (dev, server, client, download-assets)
├── package-lock.json
├── README.md
├── ASSETS.md                    # Sugestões de assets gratuitos
├── ESTRUTURA-DO-PROJETO.md      # Este documento
│
├── scripts/
│   ├── check-server.js          # Verifica se a API está respondendo
│   ├── download-assets.js       # Download de assets
│   ├── generate-placeholders.js # Gera placeholders de assets
│   └── asset-audit.js           # Auditoria de assets
│
├── server/                      # Backend Node.js
│   ├── index.js                 # Entry point, Express, Socket.io
│   ├── db.js                    # Camada de dados (JSON file)
│   ├── package.json
│   ├── package-lock.json
│   ├── rune-rpg-data.json       # Dados persistidos (users, characters)
│   │
│   ├── config/
│   │   ├── constants.js         # Constantes do jogo
│   │   └── gameBalance.js       # Balanceamento (stats, XP, loot)
│   │
│   ├── core/
│   │   ├── EventBus.js          # Sistema de eventos pub/sub
│   │   └── TickManager.js       # Loop de tick do servidor
│   │
│   ├── game/
│   │   ├── World.js             # Mundo principal: jogadores, mobs, itens
│   │   │
│   │   ├── managers/
│   │   │   ├── CombatManager.js # Orquestração de combate
│   │   │   ├── ItemManager.js   # Gerenciamento de itens
│   │   │   ├── MapManager.js    # Mapas e transições
│   │   │   ├── MobManager.js    # Spawn e estado dos mobs
│   │   │   └── PlayerManager.js # Jogadores conectados
│   │   │
│   │   ├── systems/
│   │   │   ├── AISystem.js      # IA dos inimigos
│   │   │   ├── CombatSystem.js  # Lógica de combate
│   │   │   ├── LootSystem.js    # Drop de itens
│   │   │   ├── QuestSystem.js   # Sistema de missões
│   │   │   └── SpawnSystem.js   # Respawn de mobs
│   │   │
│   │   ├── data/
│   │   │   ├── mobs.js          # Dados dos inimigos
│   │   │   ├── quests.js        # Dados das missões
│   │   │   └── skills.js        # Dados das habilidades
│   │   │
│   │   └── world/
│   │       └── ChunkManager.js  # Gerenciamento de chunks/mapas
│   │
│   ├── network/
│   │   ├── DeltaEncoder.js      # Otimização de updates (delta encoding)
│   │   ├── GameEvents.js        # Definição de eventos de rede
│   │   └── PacketValidator.js   # Validação de pacotes recebidos
│   │
│   ├── utils/
│   │   ├── IdGenerator.js       # Geração de IDs únicos
│   │   ├── Logger.js            # Sistema de log
│   │   ├── SpatialGrid.js       # Grid espacial para colisões
│   │   └── Vector2.js           # Utilitários de vetor 2D
│   │
│   ├── maps/
│   │   └── start.json           # Dados de mapa (servidor)
│   │
│   └── routes/
│       ├── auth.js              # POST /api/auth/register, /login
│       └── characters.js        # CRUD de personagens
│
└── client/                      # Frontend Phaser + Vite
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── vite.config.js
    │
    ├── public/
    │   ├── assets/
    │   │   ├── sprites/
    │   │   │   ├── characters/   # Sprites de personagens
    │   │   │   ├── mobs/         # Sprites de inimigos
    │   │   │   └── items/        # Sprites de itens
    │   │   ├── tiles/            # Tilesets dos mapas
    │   │   └── ui/               # Interface gráfica
    │   │
    │   └── maps/
    │       ├── start.json
    │       ├── forest.json
    │       └── dungeon.json
    │
    └── src/
        ├── main.js              # Configuração Phaser e cenas
        │
        ├── config/
        │   └── gameConfig.js    # Configurações do jogo (resolução, etc.)
        │
        ├── store/
        │   └── GameStore.js     # Estado global (Pinia-style)
        │
        ├── scenes/
        │   ├── BootScene.js     # Inicialização
        │   ├── LoginScene.js
        │   ├── RegisterScene.js
        │   ├── CharacterSelectScene.js
        │   ├── CharacterCreateScene.js
        │   ├── GameScene.js     # Mundo do jogo
        │   └── HUDScene.js      # Interface (vida, mana, inventário, chat)
        │
        ├── entities/
        │   ├── Player.js        # Entidade do jogador
        │   ├── NPCEntity.js     # Entidade de NPCs
        │   ├── MobEntity.js     # Entidade de inimigos
        │   └── AnimationController.js  # Controle de animações
        │
        ├── systems/
        │   ├── InputSystem.js       # Tratamento de input
        │   └── InterpolationSystem.js  # Interpolação de movimento
        │
        ├── ui/
        │   ├── PlayerFrame.js   # Frame do jogador (vida, mana)
        │   ├── TargetFrame.js   # Frame do alvo
        │   ├── BuffBar.js       # Barra de buffs/debuffs
        │   ├── Hotbar.js        # Barra de habilidades/itens
        │   ├── ChatBox.js       # Caixa de chat
        │   ├── DialogueBox.js   # Caixa de diálogo com NPCs
        │   ├── QuestTracker.js  # Rastreador de missões
        │   ├── InventoryPanel.js    # Painel de inventário
        │   ├── EquipmentPanel.js    # Painel de equipamentos
        │   ├── SkillsPanel.js       # Painel de habilidades
        │   └── MinimapPanel.js      # Mini-mapa
        │
        ├── network/
        │   ├── SocketClient.js  # Cliente Socket.io
        │   └── GameEvents.js    # Definição de eventos de rede
        │
        └── utils/
            ├── MapLoader.js     # Carregador de mapas JSON (Tiled)
            ├── Debug.js         # Utilitários de debug
            └── ObjectPool.js    # Pool de objetos (performance)
```

---

## Descrição dos Componentes

### Raiz (`/`)

| Arquivo | Descrição |
|---------|-----------|
| `package.json` | Scripts: `npm run dev`, `npm run server`, `npm run client`, `npm run download-assets` |
| `scripts/check-server.js` | Verifica se a API está respondendo |
| `scripts/download-assets.js` | Download de assets |
| `scripts/generate-placeholders.js` | Gera placeholders de assets |
| `scripts/asset-audit.js` | Auditoria de assets do projeto |

### Servidor (`server/`)

| Arquivo/Dir | Descrição |
|-------------|-----------|
| `index.js` | Express, Socket.io, rotas `/api/auth`, `/api/characters`, middleware JWT, `GameWorld` |
| `db.js` | Persistência em JSON; interface tipo SQLite (`prepare`, `get`, `run`) |
| `rune-rpg-data.json` | Arquivo de dados (users, characters, IDs) |
| **config/** | Constantes e balanceamento do jogo |
| **core/** | EventBus (pub/sub), TickManager (loop principal) |
| `game/World.js` | Mundo do jogo: orquestra managers e systems |
| **game/managers/** | CombatManager, ItemManager, MapManager, MobManager, PlayerManager |
| **game/systems/** | AISystem, CombatSystem, LootSystem, QuestSystem, SpawnSystem |
| **game/data/** | Dados estáticos: mobs, quests, skills |
| **game/world/** | ChunkManager para mapas grandes |
| **network/** | DeltaEncoder, PacketValidator, GameEvents |
| **utils/** | Vector2, SpatialGrid, IdGenerator, Logger |
| `routes/auth.js` | Registro e login com bcrypt e JWT |
| `routes/characters.js` | Criação, listagem e atualização de personagens |
| `maps/start.json` | Metadados de mapa para o servidor |

### Cliente (`client/`)

| Arquivo/Dir | Descrição |
|-------------|-----------|
| `main.js` | Config Phaser (1280x720, pixelArt, physics arcade), lista de cenas |
| **config/** | gameConfig.js – configurações gerais |
| **store/** | GameStore.js – estado global do jogo |
| **scenes/** | Boot, Login, Register, CharacterSelect, CharacterCreate, Game, HUD |
| **entities/** | Player, NPCEntity, MobEntity, AnimationController |
| **systems/** | InputSystem, InterpolationSystem |
| **ui/** | PlayerFrame, TargetFrame, BuffBar, Hotbar, ChatBox, DialogueBox, QuestTracker, InventoryPanel, EquipmentPanel, SkillsPanel, MinimapPanel |
| **network/** | SocketClient, GameEvents |
| **utils/** | MapLoader, Debug, ObjectPool |
| `public/maps/*` | Mapas JSON (start, forest, dungeon) |
| `public/assets/` | Sprites (characters, mobs, items), tiles, UI |

---

## Fluxo de Dados

```
[Cliente]                    [Servidor]
    |                             |
    |--- POST /api/auth/login --->|
    |<------ JWT token -----------|
    |                             |
    |--- GET /api/characters ---->|
    |<------ lista ---------------|
    |                             |
    |--- Socket.io (player:join)->|
    |<------ mobs, estado --------|
    |                             |
    |--- player:move, attack ---->|  GameWorld
    |<------ broadcast (delta) ---|  (Managers + Systems)
```

---

## Arquitetura do Servidor

```
                    ┌─────────────────┐
                    │   EventBus      │
                    └────────┬────────┘
                             │
┌────────────┐    ┌─────────┴─────────┐    ┌────────────┐
│ TickManager│───>│     World.js      │<───│  Socket.io │
└────────────┘    └─────────┬─────────┘    └────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
   ┌────┴────┐        ┌─────┴─────┐       ┌────┴────┐
   │Managers │        │ Systems   │       │  Data   │
   │Combat   │        │ AI        │       │ mobs    │
   │Item     │        │ Combat    │       │ quests  │
   │Map      │        │ Loot      │       │ skills  │
   │Mob      │        │ Quest     │       └─────────┘
   │Player   │        │ Spawn     │
   └─────────┘        └───────────┘
```

---

## Tecnologias

| Camada | Stack |
|--------|-------|
| Servidor | Node.js, Express, Socket.io, bcrypt, jsonwebtoken |
| Cliente | Phaser 3, Vite, socket.io-client |
| Dados | JSON file (estilo SQLite) |
| Mapas | JSON compatível com Tiled |

---

## Scripts NPM

| Comando | Ação |
|---------|------|
| `npm run dev` | Inicia servidor + cliente (portas 3000 e 5173) |
| `npm run dev:clean` | Mata portas 3000/5173 e inicia dev |
| `npm run server` | Apenas servidor |
| `npm run client` | Apenas cliente |
| `npm run build` | Build do cliente (Vite) |
| `npm run check` | Testa se API está ok |
| `npm run download-assets` | Download de assets |

---

*Documento atualizado com a estrutura atual do projeto.*
