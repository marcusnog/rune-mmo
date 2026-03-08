export default class LoginScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LoginScene' });
  }

  create() {
    this.add.rectangle(640, 360, 1280, 720, 0x1a1a2e);
    this.add.text(640, 120, 'RUNE RPG', {
      fontSize: '48px',
      color: '#e0e0e0',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    this.add.text(640, 210, 'Entre na sua conta', {
      fontSize: '24px',
      color: '#aaa'
    }).setOrigin(0.5);

    this.createForm();
  }

  createForm() {
    const container = document.getElementById('game-container');
    this.form = document.createElement('div');
    this.form.className = 'auth-overlay';
    this.form.innerHTML = `
      <div style="text-align:center;">
      <input type="text" id="login-username" placeholder="Usuário" style="display:block;margin:10px auto;padding:10px 15px;width:220px;font-size:14px;">
      <input type="password" id="login-password" placeholder="Senha" style="display:block;margin:10px auto;padding:10px 15px;width:220px;font-size:14px;">
      <div id="login-error" style="color:#c44;font-size:12px;min-height:18px;margin:5px;"></div>
      <button id="login-btn" style="margin:10px 5px;padding:10px 25px;font-size:14px;cursor:pointer;">Entrar</button>
      <button id="register-btn" style="margin:10px 5px;padding:10px 25px;font-size:14px;cursor:pointer;">Criar conta</button>
      <button id="play-offline" style="margin:10px 5px;padding:10px 25px;font-size:14px;cursor:pointer;">Jogar sem login</button>
      </div>
    `;
    container.appendChild(this.form);

    document.getElementById('login-btn').onclick = () => this.doLogin();
    document.getElementById('play-offline').onclick = () => {
      this.registry.set('characterId', 1);
      this.destroyForm();
      this.scene.start('BootScene', { characterId: 1 });
    };
    document.getElementById('register-btn').onclick = () => {
      this.destroyForm();
      this.scene.start('RegisterScene');
    };
  }

  async doLogin() {
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const errEl = document.getElementById('login-error');
    errEl.textContent = '';
    if (!username || !password) {
      errEl.textContent = 'Preencha usuário e senha';
      return;
    }
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao entrar');
      this.registry.set('token', data.token);
      this.registry.set('userId', data.userId);
      this.registry.set('username', data.username);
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
