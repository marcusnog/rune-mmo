export default class CharacterCreateScene extends Phaser.Scene {
  constructor() {
    super({ key: 'CharacterCreateScene' });
  }

  create() {
    this.add.rectangle(640, 360, 1280, 720, 0x1a1a2e);
    this.add.text(640, 75, 'Criar Personagem', {
      fontSize: '32px',
      color: '#e0e0e0'
    }).setOrigin(0.5);

    this.races = ['humano', 'elfo', 'anao', 'orc'];
    this.classes = ['guerreiro', 'mago', 'ladino', 'clerigo'];

    this.createForm();
    this.createPreview();
  }

  createForm() {
    const container = document.getElementById('game-container');
    this.form = document.createElement('div');
    this.form.className = 'auth-overlay';
    this.form.innerHTML = `
      <div style="text-align:center;">
      <input type="text" id="char-name" placeholder="Nome do personagem" style="display:block;margin:10px auto;padding:10px 15px;width:250px;font-size:14px;">
      <div style="margin:15px 0;">
        <label style="color:#aaa;">Raça:</label>
        <select id="char-race" style="margin-left:8px;padding:6px;">
          ${this.races.map(r => `<option value="${r}">${r.charAt(0).toUpperCase() + r.slice(1)}</option>`).join('')}
        </select>
      </div>
      <div style="margin:15px 0;">
        <label style="color:#aaa;">Classe:</label>
        <select id="char-class" style="margin-left:8px;padding:6px;">
          ${this.classes.map(c => `<option value="${c}">${c.charAt(0).toUpperCase() + c.slice(1)}</option>`).join('')}
        </select>
      </div>
      <div id="char-error" style="color:#c44;font-size:12px;min-height:18px;"></div>
      <button id="char-submit" style="margin:15px 5px;padding:10px 25px;font-size:14px;cursor:pointer;">Criar</button>
      <button id="char-back" style="margin:15px 5px;padding:10px 25px;font-size:14px;cursor:pointer;">Voltar</button>
      </div>
    `;
    container.appendChild(this.form);

    document.getElementById('char-submit').onclick = () => this.doCreate();
    document.getElementById('char-back').onclick = () => {
      this.destroyForm();
      this.scene.start('CharacterSelectScene');
    };

    document.getElementById('char-race').onchange = () => this.updatePreview();
    document.getElementById('char-class').onchange = () => this.updatePreview();
  }

  createPreview() {
    const key = this.textures.exists('player-sheet') ? 'player-sheet' : 'player-placeholder';
    this.preview = this.add.sprite(640, 570, key, this.textures.exists('player-sheet') ? 5 : 0);
    this.preview.setScale(2);
  }

  updatePreview() {
    if (this.preview) {
      const charClass = document.getElementById('char-class')?.value || 'guerreiro';
      const key = `player-${charClass}`;
      if (this.textures.exists(key)) {
        this.preview.setTexture(key);
      }
    }
  }

  async doCreate() {
    const name = document.getElementById('char-name').value.trim();
    const race = document.getElementById('char-race').value;
    const charClass = document.getElementById('char-class').value;
    const errEl = document.getElementById('char-error');
    errEl.textContent = '';
    if (!name || name.length < 2) {
      errEl.textContent = 'Nome deve ter pelo menos 2 caracteres';
      return;
    }
    const token = this.registry.get('token');
    if (!token) {
      errEl.textContent = 'Sessão expirada. Faça login novamente.';
      return;
    }
    try {
      const res = await fetch('/api/characters', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name, race, class: charClass })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao criar personagem');
      this.destroyForm();
      this.scene.start('CharacterSelectScene');
    } catch (e) {
      errEl.textContent = e.message;
    }
  }

  destroyForm() {
    if (this.form?.parentNode) this.form.parentNode.removeChild(this.form);
  }

  shutdown() {
    this.destroyForm();
  }
}
