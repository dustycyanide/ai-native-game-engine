import type { World } from "../ecs";
import {
  Position,
  Sprite,
  readArenaCamera,
  readArenaConfig
} from "../gameplay";
import type { RenderEntity, RenderScene } from "./types";

export function createArenaRenderScene(world: World): RenderScene {
  const config = readArenaConfig(world);

  return {
    camera: readArenaCamera(world),
    bounds: {
      width: config.width,
      height: config.height
    },
    entities: world
      .query([Position, Sprite])
      .flatMap((entity): RenderEntity[] => {
        const position = entity.get(Position);
        const sprite = entity.get(Sprite);

        if (position === undefined || sprite === undefined) {
          return [];
        }

        return [
          {
            id: entity.id,
            x: position.x,
            y: position.y,
            color: sprite.color,
            layer: sprite.layer,
            shape:
              sprite.shape === "circle"
                ? {
                    kind: "circle",
                    radius: sprite.radius ?? 8
                  }
                : {
                    kind: "rect",
                    width: sprite.width ?? 16,
                    height: sprite.height ?? 16
                  }
          }
        ];
      })
      .sort((left, right) => left.layer - right.layer || left.id - right.id)
  };
}
