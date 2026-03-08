/**
 * NPCEntity - NPC with floating icon (quest, merchant)
 */
export class NPCEntity extends Phaser.GameObjects.Container {
  constructor(scene, x, y, data) {
    super(scene, x, y);
    scene.add.existing(this);

    const texKey = scene.textures.exists('npc_sheet') ? 'npc_sheet' : 'mob-placeholder';
    const sprite = scene.add.sprite(0, 0, texKey);
    sprite.setOrigin(0.5, 1);
    this.add(sprite);

    this.npcId = data.npcId || data.id || 'npc';
    this.npcType = data.type || 'lore';
    this.depth = 5;

    if (data.icon) {
      this.icon = scene.add.text(0, -40, data.icon, {
        fontSize: '16px', color: '#ffdd00', fontFamily: 'Press Start 2P'
      }).setOrigin(0.5);
      this.add(this.icon);
    }
  }
}
