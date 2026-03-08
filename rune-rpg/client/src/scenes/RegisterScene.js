export default class RegisterScene extends Phaser.Scene {
  constructor() {
    super({ key: 'RegisterScene' });
  }

  create() {
    this.add.rectangle(640, 360, 1280, 720, 0x1a1a2e);
    this.add.text(640, 120, 'Criar conta', {
      fontSize: '36px',
      color: '#e0e0e0'
    }).setOrigin(0.5);

    this.createForm();
  }

  createForm() {
    const container = document.getElementById('game-container');
    this.form = document.createElement('div');
    this.form.className = 'auth-overlay';
    this.form.innerHTML = `
      <div style="text-align:center;">
      <input type="text" id="reg-username" placeholder="Usuário (mín. 3 caracteres)" style="display:block;margin:10px auto;padding:10px 15px;width:220px;font-size:14px;">
      <input type="password" id="reg-password" placeholder="Senha (mín. 6 caracteres)" style="display:block;margin:10px auto;padding:10px 15px;width:220px;font-size:14px;">
      <input type="password" id="reg-confirm" placeholder="Confirmar senha" style="display:block;margin:10px auto;padding:10px 15px;width:220px;font-size:14px;">
      <div id="reg-error" style="color:#c44;font-size:12px;min-height:18px;margin:5px;"></div>
      <button id="reg-submit" style="margin:10px 5px;padding:10px 25px;font-size:14px;cursor:pointer;">Registrar</button>
      <button id="reg-back" style="margin:10px 5px;padding:10px 25px;font-size:14px;cursor:pointer;">Voltar</button>
      </div>
    `;
    container.appendChild(this.form);

    document.getElementById('reg-submit').onclick = () => this.doRegister();
    document.getElementById('reg-back').onclick = () => {
      this.destroyForm();
      this.scene.start('LoginScene');
    };
  }

  async doRegister() {
    const username = document.getElementById('reg-username').value.trim();
    const password = document.getElementById('reg-password').value;
    const confirm = document.getElementById('reg-confirm').value;
    const errEl = document.getElementById('reg-error');
    errEl.textContent = '';
    if (!username || !password) {
      errEl.textContent = 'Preencha todos os campos';
      return;
    }
    if (password !== confirm) {
      errEl.textContent = 'Senhas não coincidem';
      return;
    }
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao registrar');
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
