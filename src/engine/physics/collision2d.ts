export type Vector2 = {
  x: number;
  y: number;
};

export type CircleCollider = {
  kind: "circle";
  radius: number;
};

export type AabbCollider = {
  kind: "aabb";
  width: number;
  height: number;
};

export type Collider2D = CircleCollider | AabbCollider;

export type PhysicsBounds = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

export type SolidCollider = {
  id: number;
  position: Vector2;
  collider: Collider2D;
};

export type MoveAndCollideInput = {
  entity: number;
  position: Vector2;
  velocity: Vector2;
  collider: Collider2D;
  solids: readonly SolidCollider[];
  bounds?: PhysicsBounds;
  delta: number;
};

export type MoveAndCollideResult = {
  position: Vector2;
  velocity: Vector2;
  collisions: number[];
};

export function overlapCircleCircle(
  leftPosition: Vector2,
  left: CircleCollider,
  rightPosition: Vector2,
  right: CircleCollider
): boolean {
  const radius = left.radius + right.radius;
  const deltaX = leftPosition.x - rightPosition.x;
  const deltaY = leftPosition.y - rightPosition.y;

  return deltaX * deltaX + deltaY * deltaY <= radius * radius;
}

export function overlapAabbAabb(
  leftPosition: Vector2,
  left: AabbCollider,
  rightPosition: Vector2,
  right: AabbCollider
): boolean {
  return (
    Math.abs(leftPosition.x - rightPosition.x) <= (left.width + right.width) / 2 &&
    Math.abs(leftPosition.y - rightPosition.y) <= (left.height + right.height) / 2
  );
}

export function overlapCircleAabb(
  circlePosition: Vector2,
  circle: CircleCollider,
  aabbPosition: Vector2,
  aabb: AabbCollider
): boolean {
  const closestX = clamp(
    circlePosition.x,
    aabbPosition.x - aabb.width / 2,
    aabbPosition.x + aabb.width / 2
  );
  const closestY = clamp(
    circlePosition.y,
    aabbPosition.y - aabb.height / 2,
    aabbPosition.y + aabb.height / 2
  );
  const deltaX = circlePosition.x - closestX;
  const deltaY = circlePosition.y - closestY;

  return deltaX * deltaX + deltaY * deltaY <= circle.radius * circle.radius;
}

export function overlapsAt(
  leftPosition: Vector2,
  left: Collider2D,
  rightPosition: Vector2,
  right: Collider2D
): boolean {
  if (left.kind === "circle" && right.kind === "circle") {
    return overlapCircleCircle(leftPosition, left, rightPosition, right);
  }

  if (left.kind === "aabb" && right.kind === "aabb") {
    return overlapAabbAabb(leftPosition, left, rightPosition, right);
  }

  if (left.kind === "circle" && right.kind === "aabb") {
    return overlapCircleAabb(leftPosition, left, rightPosition, right);
  }

  if (left.kind === "aabb" && right.kind === "circle") {
    return overlapCircleAabb(rightPosition, right, leftPosition, left);
  }

  return false;
}

export function moveAndCollide(input: MoveAndCollideInput): MoveAndCollideResult {
  const collisions = new Set<number>();
  let position = { ...input.position };
  let velocity = { ...input.velocity };

  const attemptedX = { x: position.x + velocity.x * input.delta, y: position.y };

  if (hasCollision(input.entity, attemptedX, input.collider, input.solids, collisions)) {
    velocity = { ...velocity, x: 0 };
  } else {
    position = attemptedX;
  }

  const attemptedY = { x: position.x, y: position.y + velocity.y * input.delta };

  if (hasCollision(input.entity, attemptedY, input.collider, input.solids, collisions)) {
    velocity = { ...velocity, y: 0 };
  } else {
    position = attemptedY;
  }

  if (input.bounds !== undefined) {
    const bounded = clampToBounds(position, velocity, input.collider, input.bounds);
    position = bounded.position;
    velocity = bounded.velocity;
  }

  return {
    position,
    velocity,
    collisions: [...collisions].sort((left, right) => left - right)
  };
}

export function clampToBounds(
  position: Vector2,
  velocity: Vector2,
  collider: Collider2D,
  bounds: PhysicsBounds
): { position: Vector2; velocity: Vector2 } {
  const halfWidth = collider.kind === "circle" ? collider.radius : collider.width / 2;
  const halfHeight = collider.kind === "circle" ? collider.radius : collider.height / 2;
  const next = {
    x: clamp(position.x, bounds.minX + halfWidth, bounds.maxX - halfWidth),
    y: clamp(position.y, bounds.minY + halfHeight, bounds.maxY - halfHeight)
  };

  return {
    position: next,
    velocity: {
      x: next.x === position.x ? velocity.x : 0,
      y: next.y === position.y ? velocity.y : 0
    }
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function hasCollision(
  entity: number,
  position: Vector2,
  collider: Collider2D,
  solids: readonly SolidCollider[],
  collisions: Set<number>
): boolean {
  let blocked = false;

  for (const solid of solids) {
    if (solid.id === entity) {
      continue;
    }

    if (overlapsAt(position, collider, solid.position, solid.collider)) {
      collisions.add(solid.id);
      blocked = true;
    }
  }

  return blocked;
}
