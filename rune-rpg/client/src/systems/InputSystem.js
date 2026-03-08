/**
 * Captura input e emite actions - desacoplado das cenas
 * @module systems/InputSystem
 */
export const InputAction = {
  MOVE_UP: 'MOVE_UP',
  MOVE_DOWN: 'MOVE_DOWN',
  MOVE_LEFT: 'MOVE_LEFT',
  MOVE_RIGHT: 'MOVE_RIGHT',
  ATTACK: 'ATTACK',
  INTERACT: 'INTERACT',
  INVENTORY: 'INVENTORY',
  CHAT: 'CHAT'
};

export class InputSystem {
  constructor(scene) {
    this.scene = scene;
    this.actions = {
      [InputAction.MOVE_UP]: false,
      [InputAction.MOVE_DOWN]: false,
      [InputAction.MOVE_LEFT]: false,
      [InputAction.MOVE_RIGHT]: false,
      [InputAction.ATTACK]: false,
      [InputAction.INTERACT]: false,
      [InputAction.INVENTORY]: false,
      [InputAction.CHAT]: false
    };
    this.justPressed = {};
    this._setupKeys();
  }

  _setupKeys() {
    const kb = this.scene?.input?.keyboard;
    if (!kb) {
      this.cursors = { up: {}, down: {}, left: {}, right: {} };
      this.attackKey = this.interactKey = this.inventoryKey = this.chatKey = {};
      ['up', 'down', 'left', 'right'].forEach(k => Object.defineProperty(this.cursors[k], 'isDown', { get: () => false }));
      return;
    }
    const keys = kb.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D
    });
    this.cursors = keys;
    this.attackKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.interactKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.inventoryKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.I);
    this.chatKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
  }

  update() {
    if (!this.cursors?.up) return;
    this.actions[InputAction.MOVE_UP] = !!this.cursors.up?.isDown;
    this.actions[InputAction.MOVE_DOWN] = !!this.cursors.down?.isDown;
    this.actions[InputAction.MOVE_LEFT] = !!this.cursors.left?.isDown;
    this.actions[InputAction.MOVE_RIGHT] = !!this.cursors.right?.isDown;
    try {
      this.justPressed[InputAction.ATTACK] = Phaser.Input.Keyboard.JustDown(this.attackKey);
      this.justPressed[InputAction.INTERACT] = Phaser.Input.Keyboard.JustDown(this.interactKey);
      this.justPressed[InputAction.INVENTORY] = Phaser.Input.Keyboard.JustDown(this.inventoryKey);
      this.justPressed[InputAction.CHAT] = Phaser.Input.Keyboard.JustDown(this.chatKey);
    } catch (_) {}
  }

  getMoveVector() {
    let vx = 0, vy = 0;
    if (this.actions[InputAction.MOVE_LEFT]) vx = -1;
    else if (this.actions[InputAction.MOVE_RIGHT]) vx = 1;
    if (this.actions[InputAction.MOVE_UP]) vy = -1;
    else if (this.actions[InputAction.MOVE_DOWN]) vy = 1;
    return { vx, vy };
  }

  getDirection() {
    const { vx, vy } = this.getMoveVector();
    if (vy < 0) return 'up';
    if (vy > 0) return 'down';
    if (vx < 0) return 'left';
    if (vx > 0) return 'right';
    return null;
  }

  isMoving() {
    const { vx, vy } = this.getMoveVector();
    return vx !== 0 || vy !== 0;
  }

  getJustPressed(action) {
    const v = this.justPressed[action];
    this.justPressed[action] = false;
    return v;
  }
}
