// World builders by type. A world type is any class with the Environment
// interface (group, collision, blockers, entities, generics, markings,
// update, setEntityVisible, dispose). Register new types here.
import { Environment } from './Environment.js';
import { Kampung } from './Kampung.js';
import { Scene } from './Scene.js';

export const WORLD_TYPES = {
  room: Environment,
  kampung: Kampung,
  scene: Scene,
};
