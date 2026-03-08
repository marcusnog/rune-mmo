export default class CharacterSelectScene extends Phaser.Scene {
  constructor() {
    super({ key: 'CharacterSelectScene' });
  }

  create() {
    this.add.rectangle(640, 360, 1280, 720, 0x1a1a2e);
    this.add.text(640, 75, 'Seus Personagens', {
      fontSize: '32px',
      color: '#e0e0e0'
    }).setOrigin(0.5);

    const token = this.registry.get('token');
    if (!token) {
      this.add.text(640, 300, 'Sessão expirada. Faça login novamente.', { color: '#c44', fontSize: '18px' }).setOrigin(0.5);
      this.time.delayedCall(2000, () => this.scene.start('LoginScene'));
      return;
    }

    this.createUI();
    this.loadCharacters();
  }

  createUI() {
    const container = document.getElementById('game-container');
    this.panel = document.createElement('div');
    this.panel.className = 'auth-overlay';
    this.panel.innerHTML = `
      <div style="width:400px;">
      <div id="char-list" style="min-height:200px;margin-bottom:15px;"></div>
      <div id="char-error" style="color:#c44;font-size:12px;min-height:18px;"></div>
      <button id="char-create" style="padding:10px 25px;font-size:14px;cursor:pointer;">Criar personagem</button>
      <button id="char-logout" style="margin-left:10px;padding:10px 25px;font-size:14px;cursor:pointer;">Sair</button>
      </div>
    `;
    container.appendChild(this.panel);

    document.getElementById('char-create').onclick = () => {
      this.destroyUI();
      this.scene.start('CharacterCreateScene');
    };
    document.getElementById('char-logout').onclick = () => {
      this.registry.remove('token');
      this.registry.remove('userId');
      this.registry.remove('username');
      this.destroyUI();
      this.scene.start('LoginScene');
    };
  }

  async loadCharacters() {
    const token = this.registry.get('token');
    const listEl = document.getElementById('char-list');
    const errEl = document.getElementById('char-error');
    listEl.innerHTML = 'Carregando...';
    errEl.textContent = '';
    try {
      const res = await fetch('/api/characters', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Falha ao carregar personagens');
      const chars = await res.json();
      listEl.innerHTML = chars.length === 0
        ? '<p style="color:#888;">Nenhum personagem. Crie um novo!</p>'
        : chars.map(c => `
          <div style="border:1px solid #444;padding:10px;margin:5px 0;background:#2a2a3e;cursor:pointer;display:flex;justify-content:space-between;align-items:center;">
            <span><strong>${c.name}</strong> - ${c.race} ${c.class} (HP: ${c.hp}/${c.max_hp})</span>
            <button data-id="${c.id}" style="padding:5px 15px;">Jogar</button>
          </div>
        `).join('');
      listEl.querySelectorAll('[data-id]').forEach(btn => {
        btn.onclick = () => this.playCharacter(parseInt(btn.dataset.id, 10));
      });
    } catch (e) {
      errEl.textContent = e.message;
    }
  }

  playCharacter(characterId) {
    this.registry.set('characterId', characterId);
    this.destroyUI();
    this.scene.start('BootScene', { characterId });
  }

  destroyUI() {
    if (this.panel?.parentNode) this.panel.parentNode.removeChild(this.panel);
  }

  shutdown() {
    this.destroyUI();
  }
}
