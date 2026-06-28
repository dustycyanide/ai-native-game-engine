export type PlaceholderAsset = {
  id: string;
  role: "player" | "enemy" | "projectile" | "tile";
  mediaType: "image/svg+xml";
  width: number;
  height: number;
  bytes: number;
  dataUri: string;
};

export type PlaceholderAssetManifest = {
  kind: "game-forge.placeholder-assets";
  assets: readonly PlaceholderAsset[];
};

const placeholderSpecs: readonly Omit<PlaceholderAsset, "bytes" | "dataUri">[] = [
  {
    id: "placeholder.player",
    role: "player",
    mediaType: "image/svg+xml",
    width: 32,
    height: 32
  },
  {
    id: "placeholder.enemy",
    role: "enemy",
    mediaType: "image/svg+xml",
    width: 32,
    height: 32
  },
  {
    id: "placeholder.projectile",
    role: "projectile",
    mediaType: "image/svg+xml",
    width: 16,
    height: 16
  },
  {
    id: "placeholder.tile",
    role: "tile",
    mediaType: "image/svg+xml",
    width: 32,
    height: 32
  }
];

const colors: Record<PlaceholderAsset["role"], string> = {
  player: "#58d58d",
  enemy: "#f26d6d",
  projectile: "#f6d365",
  tile: "#748094"
};

export function createPlaceholderAssetManifest(): PlaceholderAssetManifest {
  return {
    kind: "game-forge.placeholder-assets",
    assets: placeholderSpecs.map((spec) => {
      const svg = createPlaceholderSvg(spec.role, spec.width, spec.height);

      return {
        ...spec,
        bytes: svg.length,
        dataUri: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
      };
    })
  };
}

function createPlaceholderSvg(
  role: PlaceholderAsset["role"],
  width: number,
  height: number
): string {
  const fill = colors[role];
  const label = role.slice(0, 1).toUpperCase();

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<rect width="${width}" height="${height}" rx="4" fill="#161b22"/>`,
    `<circle cx="${width / 2}" cy="${height / 2}" r="${Math.min(width, height) / 2 - 4}" fill="${fill}"/>`,
    `<text x="50%" y="55%" text-anchor="middle" dominant-baseline="middle" font-family="monospace" font-size="${Math.max(8, width / 3)}" fill="#0b0f14">${label}</text>`,
    "</svg>"
  ].join("");
}
