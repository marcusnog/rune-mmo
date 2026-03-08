/**
 * ChatBox - Tabs (Local/Guild/World), 8 lines, scroll, DOM input
 * WoW/Tibia style
 */
const GAME_WIDTH = 1280;
const GAME_HEIGHT = 720;

export class ChatBox {
  constructor(scene, config = {}) {
    this.scene = scene;
    this.x = config.x ?? 320;
    this.y = config.y ?? 560;
    this.width = config.width ?? 400;
    this.height = config.height ?? 180;
    this.lines = 8;
    this.messages = [];
    this.channel = 'local';
    this.onSend = config.onSend || (() => {});
    this.channels = [
      { key: 'local', label: 'Local', color: '#ffffff' },
      { key: 'guild', label: 'Guild', color: '#44cc44' },
      { key: 'world', label: 'World', color: '#ffaa00' }
    ];

    this.create();
  }

  create() {
    this.panel = this.scene.add.rectangle(this.x, this.y, this.width, this.height, 0x050508, 0.9);
    this.panel.setStrokeStyle(2, 0xc8a84b);
    this.topBorder = this.scene.add.rectangle(this.x, this.y - this.height / 2, this.width, 3, 0xc8a84b, 1);
    this.topBorder.setScrollFactor(0);
    this.panel.setScrollFactor(0);

    const tabWidth = 80;
    const tabY = this.y - this.height / 2 + 14;
    this.tabs = [];
    this.channels.forEach((ch, i) => {
      const tabX = this.x - this.width / 2 + 12 + i * (tabWidth + 4) + tabWidth / 2 + 2;
      const bg = this.scene.add.rectangle(tabX, tabY, tabWidth, 22, i === 0 ? 0x2a2415 : 0x0d0d0a, 0.95);
      bg.setStrokeStyle(1, 0x4a3728);
      bg.setScrollFactor(0);
      bg.setInteractive();
      const text = this.scene.add.text(tabX, tabY - 2, ch.label, {
        fontSize: '9px', color: i === 0 ? ch.color : '#666', fontFamily: 'Press Start 2P'
      }).setOrigin(0.5).setScrollFactor(0);
      bg.on('pointerdown', () => this.setChannel(i));
      this.tabs.push({ bg, text, channel: ch });
    });

    this.lineTexts = [];
    const lineStartY = this.y - this.height / 2 + 42;
    for (let i = 0; i < this.lines; i++) {
      const t = this.scene.add.text(this.x - this.width / 2 + 12, lineStartY + i * 20, '', {
        fontSize: '10px', color: '#b0b0b0', fontFamily: 'Press Start 2P', wordWrap: { width: this.width - 24 }
      }).setOrigin(0, 0).setScrollFactor(0);
      this.lineTexts.push(t);
    }

    const container = document.getElementById('game-container');
    if (container) {
      this.inputEl = document.createElement('input');
      this.inputEl.type = 'text';
      this.inputEl.placeholder = 'Press Enter to chat...';
      this.inputEl.style.cssText = 'position:absolute;padding:6px;font-size:12px;font-family:"Press Start 2P";background:#1a1a1a;border:2px solid #4a3728;color:#fff;display:none;z-index:20;box-sizing:border-box;';
      this.inputEl.maxLength = 200;
      container.appendChild(this.inputEl);
    }

    this.enterKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.enterKey.on('down', () => this.toggleInput());
  }

  setChannel(index) {
    this.channel = this.channels[index].key;
    this.tabs.forEach((t, i) => {
      t.bg.setFillStyle(i === index ? 0x2a2415 : 0x0d0d0a, 0.95);
      t.text.setColor(i === index ? this.channels[i].color : '#666');
    });
  }

  addMessage(name, message, isSystem = false) {
    if (typeof name === 'string' && message === undefined) {
      message = name;
      name = 'Sistema';
      isSystem = true;
    }
    const text = isSystem ? message : `${name}: ${message}`;
    this.messages.unshift({ text, isSystem });
    if (this.messages.length > 50) this.messages.pop();
    this.refreshLines();
  }

  refreshLines() {
    for (let i = 0; i < this.lines; i++) {
      const msg = this.messages[i];
      this.lineTexts[i].setText(msg ? msg.text : '');
      this.lineTexts[i].setColor(msg?.isSystem ? '#aaaaff' : '#b0b0b0');
      this.lineTexts[i].setFontStyle(msg?.isSystem ? 'italic' : '');
    }
  }

  toggleInput() {
    if (!this.inputEl) return;
    if (this.inputEl.style.display === 'none' || !this.inputEl.style.display) {
      this.inputEl.style.display = 'block';
      this.inputEl.value = '';
      this.inputEl.focus();
    } else if (this.inputEl.value.trim()) {
      this.onSend(this.inputEl.value.trim(), this.channel);
      this.inputEl.value = '';
      this.inputEl.style.display = 'none';
      this.inputEl.blur();
    } else {
      this.inputEl.style.display = 'none';
      this.inputEl.blur();
    }
  }

  updateInputPosition() {
    if (!this.inputEl?.parentNode) return;
    const container = document.getElementById('game-container');
    const canvas = this.scene.scale?.canvas;
    if (!container || !canvas) return;
    const cr = container.getBoundingClientRect();
    const ccr = canvas.getBoundingClientRect();
    const scaleX = ccr.width / this.scene.scale.width;
    const scaleY = ccr.height / this.scene.scale.height;
    const left = (this.x - this.width / 2 + 12) * scaleX + (ccr.left - cr.left);
    const top = (this.y + this.height / 2 - 38) * scaleY + (ccr.top - cr.top);
    const w = (this.width - 24) * scaleX;
    this.inputEl.style.left = left + 'px';
    this.inputEl.style.top = top + 'px';
    this.inputEl.style.width = w + 'px';
  }

  destroy() {
    this.panel?.destroy();
    this.topBorder?.destroy();
    this.tabs.forEach(t => { t.bg?.destroy(); t.text?.destroy(); });
    this.lineTexts.forEach(l => l?.destroy());
    if (this.inputEl?.parentNode) this.inputEl.parentNode.removeChild(this.inputEl);
  }
}
