/**
 * DialogueBox - NPC dialogue with typewriter, portrait, response buttons
 */
export class DialogueBox {
  constructor(scene, config = {}) {
    this.scene = scene;
    this.x = config.x ?? 640;
    this.y = config.y ?? 560;
    this.width = 600;
    this.height = 200;
    this.visible = false;
    this.onResponse = config.onResponse || (() => {});
    this.typewriterSpeed = 30;
    this.typewriterTimer = null;

    this.create();
  }

  create() {
    this.panel = this.scene.add.rectangle(this.x, this.y, this.width, this.height, 0x0f0a05, 0.95);
    this.panel.setStrokeStyle(2, 0xc8a84b);
    this.panel.setScrollFactor(0);

    this.portrait = this.scene.add.rectangle(this.x - 260, this.y - 30, 64, 64, 0x2d2d2d, 1);
    this.portrait.setStrokeStyle(2, 0xc8a84b);
    this.portrait.setScrollFactor(0);

    this.nameText = this.scene.add.text(this.x - 200, this.y - 70, '', {
      fontSize: '12px', color: '#c8a84b', fontFamily: 'Press Start 2P'
    }).setOrigin(0, 0.5).setScrollFactor(0);

    this.dialogueText = this.scene.add.text(this.x - 220, this.y - 30, '', {
      fontSize: '10px', color: '#ddd', fontFamily: 'Press Start 2P',
      wordWrap: { width: 380 }
    }).setOrigin(0, 0).setScrollFactor(0);

    this.buttons = [];
    this.setVisible(false);
  }

  setVisible(visible) {
    this.visible = visible;
    this.panel.setVisible(visible);
    this.portrait.setVisible(visible);
    this.nameText.setVisible(visible);
    this.dialogueText.setVisible(visible);
    this.buttons.forEach(b => { b.bg.setVisible(visible); b.text.setVisible(visible); });
  }

  show(npcName, text, responses = []) {
    this.setVisible(true);
    this.nameText.setText(npcName || 'NPC');
    this.dialogueText.setText('');
    this.buttons.forEach(b => { b.bg.destroy(); b.text.destroy(); });
    this.buttons = [];

    let idx = 0;
    const doTypewriter = () => {
      if (idx < text.length) {
        this.dialogueText.setText(text.slice(0, idx + 1));
        idx++;
        this.typewriterTimer = this.scene.time.delayedCall(this.typewriterSpeed, doTypewriter);
      } else {
        responses.forEach((r, i) => {
          const btn = this.scene.add.rectangle(this.x - 250 + i * 120, this.y + 55, 100, 28, 0x4a3728, 1);
          btn.setStrokeStyle(1, 0xc8a84b);
          btn.setScrollFactor(0);
          btn.setInteractive();
          const lbl = this.scene.add.text(btn.x, btn.y, r.label, {
            fontSize: '9px', color: '#fff', fontFamily: 'Press Start 2P'
          }).setOrigin(0.5).setScrollFactor(0);
          btn.on('pointerdown', () => {
            this.onResponse(r.key);
            this.setVisible(false);
          });
          this.buttons.push({ bg: btn, text: lbl });
        });
      }
    };
    doTypewriter();
  }

  skipTypewriter() {
    if (this.typewriterTimer) {
      this.typewriterTimer.remove();
      this.typewriterTimer = null;
    }
  }

  destroy() {
    this.panel?.destroy();
    this.portrait?.destroy();
    this.nameText?.destroy();
    this.dialogueText?.destroy();
    this.buttons.forEach(b => { b.bg?.destroy(); b.text?.destroy(); });
  }
}
