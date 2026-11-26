import * as THREE from 'three';

export interface PlayerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  staffCrystal: THREE.Mesh;
  runeHalo: THREE.Mesh;
  capeMesh: THREE.Mesh;
}

export function createPlayerModel(): PlayerRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a5f,
    roughness: 0.72,
    metalness: 0.08,
  });
  const trimGoldMat = new THREE.MeshStandardMaterial({
    color: 0xe6b85c,
    roughness: 0.24,
    metalness: 0.88,
  });
  const darkLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x2a2433,
    roughness: 0.65,
    metalness: 0.15,
  });
  const visorGlowMat = new THREE.MeshStandardMaterial({
    color: 0x7df9ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.8,
    roughness: 0.2,
    metalness: 0.1,
  });
  const staffWoodMat = new THREE.MeshStandardMaterial({
    color: 0x4b3629,
    roughness: 0.6,
    metalness: 0.15,
  });

  // Legs (pivoted at hip y = 0.62 so feet touch y = 0)
  const makeLeg = (xOffset: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOffset, 0.62, 0);

    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.09, 0.38, 10),
      darkLeatherMat
    );
    thigh.position.y = -0.19;
    thigh.castShadow = true;
    legGroup.add(thigh);

    const boot = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.24, 0.26),
      darkLeatherMat
    );
    boot.position.set(0, -0.5, 0.03);
    boot.castShadow = true;
    legGroup.add(boot);

    const bootCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.115, 0.06, 10),
      trimGoldMat
    );
    bootCuff.position.y = -0.37;
    legGroup.add(bootCuff);

    return legGroup;
  };

  const leftLeg = makeLeg(-0.17);
  const rightLeg = makeLeg(0.17);
  bodyGroup.add(leftLeg, rightLeg);

  // Lower tunic / skirt
  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.27, 0.42, 0.56, 12),
    cloakMat
  );
  skirt.position.y = 0.72;
  skirt.castShadow = true;
  bodyGroup.add(skirt);

  // Belt & gold buckle
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.285, 0.29, 0.1, 12),
    darkLeatherMat
  );
  belt.position.y = 0.94;
  bodyGroup.add(belt);

  const buckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.12, 0.06),
    trimGoldMat
  );
  buckle.position.set(0, 0.94, 0.28);
  bodyGroup.add(buckle);

  // Torso armor & tunic
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.26, 0.52, 12),
    cloakMat
  );
  torso.position.y = 1.2;
  torso.castShadow = true;
  bodyGroup.add(torso);

  const chestCrest = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11, 0),
    visorGlowMat
  );
  chestCrest.scale.set(0.8, 1.2, 0.45);
  chestCrest.position.set(0, 1.26, 0.28);
  bodyGroup.add(chestCrest);

  // Armored Pauldrons
  const pauldronGeo = new THREE.SphereGeometry(0.17, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const leftPauldron = new THREE.Mesh(pauldronGeo, trimGoldMat);
  leftPauldron.position.set(-0.38, 1.38, 0);
  leftPauldron.rotation.z = 0.35;
  leftPauldron.castShadow = true;

  const rightPauldron = new THREE.Mesh(pauldronGeo, trimGoldMat);
  rightPauldron.position.set(0.38, 1.38, 0);
  rightPauldron.rotation.z = -0.35;
  rightPauldron.castShadow = true;
  bodyGroup.add(leftPauldron, rightPauldron);

  // Flowing Cape (back)
  const capeMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.96, 0.05),
    new THREE.MeshStandardMaterial({
      color: 0x0f5e78,
      roughness: 0.78,
      metalness: 0.05,
    })
  );
  capeMesh.position.set(0, 0.98, -0.3);
  capeMesh.rotation.x = 0.16;
  capeMesh.castShadow = true;
  bodyGroup.add(capeMesh);

  // Hooded Head + Glowing Eyes
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.66, 0);
  bodyGroup.add(headGroup);

  const faceMask = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x111524, roughness: 0.5, metalness: 0.2 })
  );
  headGroup.add(faceMask);

  const hood = new THREE.Mesh(
    new THREE.ConeGeometry(0.29, 0.46, 12),
    cloakMat
  );
  hood.position.set(0, 0.08, -0.05);
  hood.rotation.x = -0.22;
  hood.castShadow = true;
  headGroup.add(hood);

  const hoodTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.21, 0.028, 8, 16, Math.PI * 1.4),
    trimGoldMat
  );
  hoodTrim.position.set(0, 0.01, 0.04);
  hoodTrim.rotation.y = Math.PI * 0.5;
  hoodTrim.rotation.x = 0.2;
  headGroup.add(hoodTrim);

  const eyeGeo = new THREE.BoxGeometry(0.06, 0.032, 0.04);
  const eyeL = new THREE.Mesh(eyeGeo, visorGlowMat);
  eyeL.position.set(-0.07, 0.01, 0.18);
  const eyeR = new THREE.Mesh(eyeGeo, visorGlowMat);
  eyeR.position.set(0.07, 0.01, 0.18);
  headGroup.add(eyeL, eyeR);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.38, 1.34, 0);
  const leftSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, 0.46, 8),
    cloakMat
  );
  leftSleeve.position.y = -0.22;
  leftSleeve.castShadow = true;
  leftArm.add(leftSleeve);
  bodyGroup.add(leftArm);

  // Right Arm + Enchanted Staff
  const rightArm = new THREE.Group();
  rightArm.position.set(0.38, 1.34, 0);
  const rightSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, 0.46, 8),
    cloakMat
  );
  rightSleeve.position.y = -0.22;
  rightSleeve.castShadow = true;
  rightArm.add(rightSleeve);

  const staffGroup = new THREE.Group();
  staffGroup.position.set(0.04, -0.42, 0.12);
  staffGroup.rotation.x = Math.PI * 0.36;

  const staffShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.028, 1.55, 8),
    staffWoodMat
  );
  staffShaft.position.y = 0.2;
  staffShaft.castShadow = true;
  staffGroup.add(staffShaft);

  const staffCrown = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.022, 8, 16),
    trimGoldMat
  );
  staffCrown.position.y = 1.02;
  staffGroup.add(staffCrown);

  const staffCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.095, 0),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 2.0,
      roughness: 0.15,
      metalness: 0.2,
    })
  );
  staffCrystal.position.y = 1.02;
  staffGroup.add(staffCrystal);

  rightArm.add(staffGroup);
  bodyGroup.add(rightArm);

  // Floating Arcane Halo behind shoulders
  const runeHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.022, 8, 28),
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.5,
    })
  );
  runeHalo.position.set(0, 1.35, -0.32);
  bodyGroup.add(runeHalo);

  return {
    root,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    staffCrystal,
    runeHalo,
    capeMesh,
  };
}

export function createCinderWispModel(): THREE.Group {
  const group = new THREE.Group();

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xff7b39,
    emissive: 0xf97316,
    emissiveIntensity: 2.2,
    roughness: 0.2,
    metalness: 0.1,
  });
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b26,
    roughness: 0.35,
    metalness: 0.8,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd99b43,
    roughness: 0.25,
    metalness: 0.88,
  });

  // Core orb (elevated at y=1.35 so bottom-center pivot sits cleanly above ground shadow)
  const body = new THREE.Group();
  body.position.y = 1.35;
  body.name = 'wispBody';
  group.add(body);

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), coreMat);
  core.castShadow = true;
  body.add(core);

  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.045, 8, 24), obsidianMat);
  ring1.name = 'ring1';
  ring1.castShadow = true;
  body.add(ring1);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.035, 8, 24), brassMat);
  ring2.name = 'ring2';
  ring2.rotation.x = Math.PI / 2;
  body.add(ring2);

  // Side crystal fins
  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 5), obsidianMat);
    fin.position.set(side * 0.92, 0, 0);
    fin.rotation.z = side * -Math.PI * 0.5;
    fin.castShadow = true;
    body.add(fin);
  }

  // Eye slit
  const eye = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.1, 0.12),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 2.5,
    })
  );
  eye.position.set(0, 0.05, 0.42);
  body.add(eye);

  return group;
}

export function createStoneSentinelModel(): THREE.Group {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x454c5e,
    roughness: 0.85,
    metalness: 0.1,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xc28e42,
    roughness: 0.3,
    metalness: 0.85,
  });
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 1.9,
    roughness: 0.25,
    metalness: 0.15,
  });

  // Heavy feet & legs (bottom-center pivot y = 0)
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.85, 0.48), stoneMat);
    leg.position.set(side * 0.36, 0.425, 0);
    leg.castShadow = true;
    leg.receiveShadow = true;
    group.add(leg);
  }

  // Broad torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.15, 0.82), stoneMat);
  torso.position.y = 1.42;
  torso.castShadow = true;
  torso.receiveShadow = true;
  group.add(torso);

  // Glowing chest core
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), runeMat);
  core.name = 'core';
  core.position.set(0, 1.45, 0.42);
  group.add(core);

  // Bronze shoulder plates
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 0.92), bronzeMat);
    pauldron.position.set(side * 0.78, 1.85, 0);
    pauldron.rotation.z = side * -0.18;
    pauldron.castShadow = true;
    group.add(pauldron);

    // Massive stone fist arm
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 0.46), stoneMat);
    arm.position.set(side * 0.9, 1.18, 0.15);
    arm.name = side < 0 ? 'leftArm' : 'rightArm';
    arm.castShadow = true;
    group.add(arm);
  }

  // Horned helm head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.56), stoneMat);
  head.position.set(0, 2.24, 0.04);
  head.castShadow = true;
  group.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.08), runeMat);
  visor.position.set(0, 2.26, 0.32);
  group.add(visor);

  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.48, 6), bronzeMat);
    horn.position.set(side * 0.32, 2.55, 0.04);
    horn.rotation.z = side * -0.35;
    horn.castShadow = true;
    group.add(horn);
  }

  return group;
}

export function createAegisDroneModel(): THREE.Group {
  const group = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x26324d,
    roughness: 0.32,
    metalness: 0.78,
  });
  const shieldMat = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0x9333ea,
    emissiveIntensity: 1.8,
    roughness: 0.2,
    metalness: 0.2,
    transparent: true,
    opacity: 0.78,
  });

  const body = new THREE.Group();
  body.position.y = 1.4;
  body.name = 'droneBody';
  group.add(body);

  const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), hullMat);
  prism.scale.set(1, 1.35, 1);
  prism.castShadow = true;
  body.add(prism);

  const shieldRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 8, 24), shieldMat);
  shieldRing.name = 'shieldRing';
  shieldRing.rotation.x = Math.PI * 0.35;
  body.add(shieldRing);

  const topSpire = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 6), hullMat);
  topSpire.position.y = 0.95;
  body.add(topSpire);

  const coreGem = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 10),
    new THREE.MeshStandardMaterial({
      color: 0xe879f9,
      emissive: 0xd946ef,
      emissiveIntensity: 2.2,
    })
  );
  coreGem.position.set(0, 0.05, 0.46);
  body.add(coreGem);

  return group;
}

export interface BossRig {
  root: THREE.Group;
  torsoGroup: THREE.Group;
  leftGauntlet: THREE.Group;
  rightGauntlet: THREE.Group;
  coreMesh: THREE.Mesh;
  crownGroup: THREE.Group;
  orbitMonoliths: THREE.Group;
}

export function createBossModel(): BossRig {
  const root = new THREE.Group();

  const obsidianArmor = new THREE.MeshStandardMaterial({
    color: 0x191a26,
    roughness: 0.36,
    metalness: 0.78,
  });
  const astralGold = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.22,
    metalness: 0.92,
  });
  const darkStone = new THREE.MeshStandardMaterial({
    color: 0x2d3145,
    roughness: 0.8,
    metalness: 0.15,
  });
  const astralCoreMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0xa855f7,
    emissiveIntensity: 2.4,
    roughness: 0.15,
    metalness: 0.2,
  });

  // Grounded colossal pedestal legs
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.7, 2.0, 8), darkStone);
    leg.position.set(side * 0.95, 1.0, 0);
    leg.castShadow = true;
    leg.receiveShadow = true;
    root.add(leg);

    const kneeGuard = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 0.95), obsidianArmor);
    kneeGuard.position.set(side * 0.95, 1.55, 0.18);
    kneeGuard.castShadow = true;
    root.add(kneeGuard);
  }

  // Waist & Upper Torso Group
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 2.0;
  root.add(torsoGroup);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.82, 0.9, 10), obsidianArmor);
  waist.position.y = 0.45;
  waist.castShadow = true;
  torsoGroup.add(waist);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.1, 2.1, 8), obsidianArmor);
  chest.position.y = 1.85;
  chest.castShadow = true;
  torsoGroup.add(chest);

  // Gold ribcage trim
  const chestPlate = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.14, 8, 8), astralGold);
  chestPlate.position.set(0, 2.1, 0.42);
  chestPlate.rotation.x = 0.2;
  torsoGroup.add(chestPlate);

  // Glowing Astral Core
  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 1), astralCoreMat);
  coreMesh.position.set(0, 2.05, 0.95);
  torsoGroup.add(coreMesh);

  // Massive Pauldrons
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(
      new THREE.ConeGeometry(1.15, 1.6, 6),
      obsidianArmor
    );
    pauldron.position.set(side * 2.15, 2.75, 0);
    pauldron.rotation.z = side * -0.65;
    pauldron.castShadow = true;
    torsoGroup.add(pauldron);

    const pauldronTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.82, 0.1, 6, 12),
      astralGold
    );
    pauldronTrim.position.set(side * 2.05, 2.6, 0);
    pauldronTrim.rotation.y = Math.PI / 2;
    torsoGroup.add(pauldronTrim);
  }

  // Head & Horned Astral Crown
  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, 3.45, 0.15);
  torsoGroup.add(crownGroup);

  const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.55, 1.05, 8), obsidianArmor);
  helm.castShadow = true;
  crownGroup.add(helm);

  const eyeVisor = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.18, 0.22), astralCoreMat);
  eyeVisor.position.set(0, 0.08, 0.54);
  crownGroup.add(eyeVisor);

  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.45, 6), astralGold);
    horn.position.set(side * 0.65, 0.85, -0.05);
    horn.rotation.z = side * -0.4;
    horn.castShadow = true;
    crownGroup.add(horn);
  }

  // Floating Detached Gauntlets
  const makeGauntlet = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 3.5, 0.8);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 1.5, 6), obsidianArmor);
    forearm.castShadow = true;
    g.add(forearm);

    const fist = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.95, 1.05), darkStone);
    fist.position.y = -1.0;
    fist.castShadow = true;
    g.add(fist);

    const knuckleRing = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.22, 1.12), astralGold);
    knuckleRing.position.y = -0.65;
    g.add(knuckleRing);

    return g;
  };

  const leftGauntlet = makeGauntlet(-3.1);
  const rightGauntlet = makeGauntlet(3.1);
  root.add(leftGauntlet, rightGauntlet);

  // Orbiting Rune Monoliths behind boss
  const orbitMonoliths = new THREE.Group();
  orbitMonoliths.position.set(0, 4.4, -0.5);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const mono = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), astralGold);
    mono.scale.set(0.65, 1.9, 0.65);
    mono.position.set(Math.cos(ang) * 2.9, Math.sin(ang) * 2.9, 0);
    mono.rotation.z = ang + Math.PI / 2;
    orbitMonoliths.add(mono);
  }
  root.add(orbitMonoliths);

  return {
    root,
    torsoGroup,
    leftGauntlet,
    rightGauntlet,
    coreMesh,
    crownGroup,
    orbitMonoliths,
  };
}

export function createCheckpointPillar(): {
  group: THREE.Group;
  crystal: THREE.Mesh;
  ring: THREE.Mesh;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x384159,
    roughness: 0.78,
    metalness: 0.14,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4a448,
    roughness: 0.26,
    metalness: 0.85,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.36, 8), stoneMat);
  base.position.y = 0.18;
  base.receiveShadow = true;
  base.castShadow = true;
  group.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 1.9, 6), stoneMat);
  shaft.position.y = 1.25;
  shaft.castShadow = true;
  group.add(shaft);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.45, 0.2, 6), goldMat);
  collar.position.y = 2.25;
  group.add(collar);

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38, 0),
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: 0x334155,
      emissiveIntensity: 0.6,
      roughness: 0.2,
      metalness: 0.3,
    })
  );
  crystal.position.y = 2.85;
  group.add(crystal);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.035, 8, 24),
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      emissive: 0x475569,
      emissiveIntensity: 0.5,
    })
  );
  ring.position.y = 2.85;
  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  return { group, crystal, ring };
}

export function createResonanceCrystal(): {
  group: THREE.Group;
  gem: THREE.Mesh;
} {
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.8, 0.45, 6),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8, metalness: 0.15 })
  );
  base.position.y = 0.225;
  base.castShadow = true;
  group.add(base);

  const frame = new THREE.Mesh(
    new THREE.TorusGeometry(0.58, 0.055, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xe6b85c, roughness: 0.25, metalness: 0.88 })
  );
  frame.position.y = 1.25;
  group.add(frame);

  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.45, 0),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.4,
      roughness: 0.15,
      metalness: 0.2,
    })
  );
  gem.position.y = 1.25;
  group.add(gem);

  return { group, gem };
}

export function createShardMesh(): THREE.Group {
  const g = new THREE.Group();
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.34, 0),
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.9,
      roughness: 0.12,
      metalness: 0.25,
    })
  );
  gem.scale.set(0.85, 1.35, 0.85);
  g.add(gem);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.025, 6, 18),
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xfacc15,
      emissiveIntensity: 1.1,
      roughness: 0.25,
      metalness: 0.8,
    })
  );
  halo.rotation.x = Math.PI * 0.35;
  g.add(halo);
  return g;
}

export function createVitalityOrbMesh(): THREE.Group {
  const g = new THREE.Group();
  const orb = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.34, 1),
    new THREE.MeshStandardMaterial({
      color: 0x4ade80,
      emissive: 0x22c55e,
      emissiveIntensity: 1.9,
      roughness: 0.18,
      metalness: 0.15,
    })
  );
  g.add(orb);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.5, 0.03, 6, 18),
    new THREE.MeshStandardMaterial({
      color: 0xbbf7d0,
      emissive: 0x4ade80,
      emissiveIntensity: 1.2,
    })
  );
  ring.rotation.y = Math.PI / 4;
  g.add(ring);
  return g;
}

export function createVoidStalkerModel(): THREE.Group {
  const group = new THREE.Group();

  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0x1c1429,
    roughness: 0.65,
    metalness: 0.25,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x6b21a8,
    roughness: 0.3,
    metalness: 0.72,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xdb2777,
    emissiveIntensity: 2.1,
    roughness: 0.15,
    metalness: 0.2,
  });

  // Tapered shadow shroud lower body (bottom-center pivot y = 0)
  const shroud = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.15, 7), cloakMat);
  shroud.position.y = 0.65;
  shroud.rotation.x = Math.PI;
  shroud.castShadow = true;
  group.add(shroud);

  // Armored chest
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.75, 6), trimMat);
  torso.position.y = 1.38;
  torso.castShadow = true;
  group.add(torso);

  // Horned shadow mask
  const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), cloakMat);
  head.position.set(0, 1.92, 0.04);
  head.castShadow = true;
  group.add(head);

  const eyeSlit = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.12), bladeMat);
  eyeSlit.position.set(0, 1.94, 0.2);
  group.add(eyeSlit);

  // Twin curved energy blades
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.36, 5), bladeMat);
    horn.position.set(side * 0.18, 2.16, 0);
    horn.rotation.z = side * -0.45;
    group.add(horn);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.14), cloakMat);
    arm.position.set(side * 0.44, 1.38, 0.12);
    arm.rotation.x = -0.7;
    group.add(arm);

    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.95, 4), bladeMat);
    blade.position.set(side * 0.48, 1.25, 0.6);
    blade.rotation.x = Math.PI * 0.48;
    blade.name = side < 0 ? 'leftBlade' : 'rightBlade';
    group.add(blade);
  }

  return group;
}

export function createFrostObeliskModel(): THREE.Group {
  const group = new THREE.Group();

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.65,
  });
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 1.9,
    roughness: 0.12,
    metalness: 0.2,
  });

  // Grounded tiered plinth
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 0.45, 6), obsidianMat);
  base.position.y = 0.225;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 0.55, 6), obsidianMat);
  mid.position.y = 0.72;
  mid.castShadow = true;
  group.add(mid);

  // Floating rotating cryo spire
  const turret = new THREE.Group();
  turret.position.y = 1.65;
  turret.name = 'obeliskTurret';
  group.add(turret);

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), iceMat);
  core.scale.set(0.85, 1.65, 0.85);
  core.castShadow = true;
  turret.add(core);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.045, 6, 18), obsidianMat);
  ring.rotation.x = Math.PI * 0.35;
  turret.add(ring);

  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2;
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 4), iceMat);
    shard.position.set(Math.cos(ang) * 0.75, 0, Math.sin(ang) * 0.75);
    turret.add(shard);
  }

  return group;
}

export function createGrappleAnchorModel(): {
  group: THREE.Group;
  ring: THREE.Mesh;
  core: THREE.Mesh;
} {
  const group = new THREE.Group();

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.075, 8, 24),
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.2,
      metalness: 0.85,
    })
  );
  group.add(ring);

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.34, 0),
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 2.4,
      roughness: 0.15,
      metalness: 0.25,
    })
  );
  group.add(core);

  return { group, ring, core };
}

