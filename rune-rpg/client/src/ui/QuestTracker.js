/**
 * QuestTracker - Right-side quest list with objectives
 */
const GAME_WIDTH = 1280;

export class QuestTracker {
  constructor(scene, config = {}) {
    this.scene = scene;
    this.x = config.x ?? GAME_WIDTH - 150;
    this.y = config.y ?? 200;
    this.width = config.width ?? 220;
    this.quests = [];

    this.create();
  }

  create() {
    this.panel = this.scene.add.rectangle(this.x, this.y, this.width, 180, 0x0f0a05, 0.9);
    this.panel.setStrokeStyle(2, 0xc8a84b);
    this.panel.setScrollFactor(0);

    this.title = this.scene.add.text(this.x, this.y - 85, 'Quests', {
      fontSize: '10px', color: '#c8a84b', fontFamily: 'Press Start 2P'
    }).setOrigin(0.5).setScrollFactor(0);

    this.questTexts = [];
    for (let i = 0; i < 5; i++) {
      const t = this.scene.add.text(this.x - this.width / 2 + 12, this.y - 65 + i * 32, '', {
        fontSize: '8px', color: '#aaa', fontFamily: 'Press Start 2P', wordWrap: { width: this.width - 24 }
      }).setOrigin(0, 0).setScrollFactor(0);
      this.questTexts.push(t);
    }
  }

  update(quests) {
    this.setQuests(quests);
  }

  setQuests(quests) {
    this.quests = quests || [];
    this.questTexts.forEach((t, i) => {
      const q = this.quests[i];
      if (q) {
        const obj = q.objectives?.[0];
        const prog = obj ? ` (${obj.current}/${obj.required})` : '';
        const done = obj && obj.current >= obj.required ? ' ✓' : '';
        t.setText(`${q.name}${prog}${done}`);
        t.setColor(obj && obj.current >= obj.required ? '#44cc44' : '#aaa');
      } else {
        t.setText('');
      }
    });
  }

  destroy() {
    this.panel?.destroy();
    this.title?.destroy();
    this.questTexts.forEach(t => t?.destroy());
  }
}
