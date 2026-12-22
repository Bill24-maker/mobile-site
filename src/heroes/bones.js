// Skeleton shared by the mesh tool and the game.
export const BONES = [ // name, parent, rest position (T pose, facing +Z, left side is +X)
  ['hips', -1, 0, 1.06, 0], ['spine', 0, 0, 1.2, 0], ['chest', 1, 0, 1.42, -0.01], ['neck', 2, 0, 1.72, -0.01], ['head', 3, 0, 1.82, 0.01],
  ['clavL', 2, 0.04, 1.66, 0], ['armL', 5, 0.215, 1.655, -0.01], ['foreL', 6, 0.53, 1.655, -0.01], ['handL', 7, 0.815, 1.655, -0.01],
  ['clavR', 2, -0.04, 1.66, 0], ['armR', 9, -0.215, 1.655, -0.01], ['foreR', 10, -0.53, 1.655, -0.01], ['handR', 11, -0.815, 1.655, -0.01],
  ['thighL', 0, 0.105, 1.03, 0], ['shinL', 13, 0.115, 0.56, 0.01], ['footL', 14, 0.12, 0.1, -0.02],
  ['thighR', 0, -0.105, 1.03, 0], ['shinR', 16, -0.115, 0.56, 0.01], ['footR', 17, -0.12, 0.1, -0.02],
];
