import Phaser from 'phaser';

// Step 0 placeholder: an empty Phaser game to confirm the toolchain works.
// Scenes are added in later steps.
const game = new Phaser.Game({
  type: Phaser.AUTO,
  width: 960,
  height: 540,
  parent: 'app',
  backgroundColor: '#1b1b2f',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
});

export default game;
