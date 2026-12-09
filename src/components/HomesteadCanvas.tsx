import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { getCopy } from '../i18n';
import type { HomesteadScene, SimState } from '../sim/types';
import { isHeatStressed } from '../sim/utils';
import {
  EXTERIOR_GROUND_Y,
  EXTERIOR_ROOF_Y,
  EXTERIOR_W,
  findNearestSideInteractable,
  getWorldInteractables,
  INTERIOR_FLOOR_Y,
  INTERIOR_X_MAX,
  INTERIOR_X_MIN,
  LADDER_X_MAX,
  LADDER_X_MIN,
  ROOF_X_MAX,
  ROOF_X_MIN,
  VIEW_H,
  VIEW_W,
  type InteractableKind,
  type WorldInteractable,
} from '../sim/worldGeometry';
import { drawExteriorWorld } from './canvas/drawExteriorScene';
import { drawInteriorRV } from './canvas/drawInteriorScene';
import { drawMojaveSky } from './canvas/drawSkyAndMountains';

export type HotspotKind = InteractableKind;

export interface CanvasPopupEvent {
  id: number;
  text: string;
}

interface WalkTarget {
  x: number;
  onRoofTarget: boolean;
  pendingInteract?: {
    kind: InteractableKind;
    id?: string;
    mode: 'primary' | 'secondary';
  };
}

interface HomesteadCanvasProps {
  simState: SimState;
  popupEvent: CanvasPopupEvent | null;
  inputLocked?: boolean;
  activeStation?: { kind: InteractableKind; targetId?: string } | null;
  walkToCommand?: { seq: number; kind: InteractableKind; targetId?: string; mode?: 'primary' | 'secondary' } | null;
  onStationOutOfRange?: () => void;
  onHotspotInteract: (kind: InteractableKind, targetId?: string, mode?: 'primary' | 'secondary') => void;
  onAvatarMoveSync: (
    x: number,
    y: number,
    facing: 'up' | 'down' | 'left' | 'right',
    isMoving: boolean,
    onRoof: boolean
  ) => void;
}

const LADDER_MID_X = (LADDER_X_MIN + LADDER_X_MAX) / 2;

export const HomesteadCanvas: React.FC<HomesteadCanvasProps> = ({
  simState,
  popupEvent,
  inputLocked = false,
  activeStation = null,
  walkToCommand = null,
  onStationOutOfRange,
  onHotspotInteract,
  onAvatarMoveSync,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<SimState>(simState);
  const inputLockedRef = useRef<boolean>(inputLocked);
  const hoveredRef = useRef<WorldInteractable | null>(null);
  const interactRef = useRef(onHotspotInteract);
  const syncRef = useRef(onAvatarMoveSync);
  const outOfRangeRef = useRef(onStationOutOfRange);
  const camXRef = useRef<number>(Math.max(0, Math.min(EXTERIOR_W - VIEW_W, simState.avatar.x - VIEW_W / 2)));
  const walkTargetRef = useRef<WalkTarget | null>(null);
  const [hoveredInfo, setHoveredInfo] = useState<{ label: string; sublabel: string; x: number; y: number } | null>(null);

  stateRef.current = simState;
  inputLockedRef.current = inputLocked;
  interactRef.current = onHotspotInteract;
  syncRef.current = onAvatarMoveSync;
  outOfRangeRef.current = onStationOutOfRange;

  const avatarPosRef = useRef({
    scene: simState.avatar.scene,
    onRoof: simState.avatar.onRoof,
    x: simState.avatar.x,
    y: simState.avatar.y,
    facing: simState.avatar.facing,
    isMoving: false,
    walkPhase: 0,
  });

  const activePopupsRef = useRef<Array<{ text: string; x: number; y: number; life: number }>>([]);
  const dustPuffsRef = useRef<Array<{ x: number; y: number; r: number; life: number }>>([]);
  const keysPressedRef = useRef<Set<string>>(new Set());
  const interactHeldRef = useRef<Set<string>>(new Set());

  // Sync scene transitions & resets from SimCore
  useEffect(() => {
    const cur = avatarPosRef.current;
    if (cur.scene !== simState.avatar.scene) {
      walkTargetRef.current = null;
      cur.scene = simState.avatar.scene;
      cur.onRoof = simState.avatar.onRoof;
      cur.x = simState.avatar.x;
      cur.y = simState.avatar.y;
      cur.facing = simState.avatar.facing;
      camXRef.current =
        cur.scene === 'OUTSIDE' ? Math.max(0, Math.min(EXTERIOR_W - VIEW_W, cur.x - VIEW_W / 2)) : 0;
    } else if (Math.hypot(simState.avatar.x - cur.x, simState.avatar.y - cur.y) > 90) {
      walkTargetRef.current = null;
      cur.x = simState.avatar.x;
      cur.y = simState.avatar.y;
      cur.onRoof = simState.avatar.onRoof;
    }
  }, [simState.avatar.scene, simState.avatar.x, simState.avatar.y, simState.avatar.onRoof, simState.avatar.facing]);

  // Walk-to-station command triggered from Station Directory or Quest shortcuts
  useEffect(() => {
    if (!walkToCommand || inputLockedRef.current || stateRef.current.phase !== 'PLAYING') return;
    const pos = avatarPosRef.current;
    const zones = getWorldInteractables(stateRef.current, pos.scene);
    const hit = zones.find((z) =>
      walkToCommand.targetId ? z.id === walkToCommand.targetId : z.kind === walkToCommand.kind
    );
    if (!hit) return;
    const mode = walkToCommand.mode ?? (hit.kind === 'GARDEN' ? 'secondary' : 'primary');
    const inRange = findNearestSideInteractable(pos.x, pos.y, pos.onRoof, [hit]) !== null;
    if (inRange) {
      walkTargetRef.current = null;
      interactRef.current(hit.kind, hit.id, mode);
    } else {
      walkTargetRef.current = {
        x: hit.cx,
        onRoofTarget: Boolean(hit.requiresRoof),
        pendingInteract: { kind: hit.kind, id: hit.id, mode },
      };
    }
  }, [walkToCommand]);

  // Walk-away auto-close tracker for active station drawers
  const stationTrackerRef = useRef<{
    scene: HomesteadScene;
    targetX: number;
    normalCloseDist: number;
    effectiveCloseDist: number;
    enteredNormalRange: boolean;
    closed: boolean;
  } | null>(null);

  useEffect(() => {
    if (!activeStation) {
      stationTrackerRef.current = null;
      return;
    }
    const pos = avatarPosRef.current;
    const interactables = getWorldInteractables(stateRef.current, pos.scene);
    const target = interactables.find((item) =>
      activeStation.targetId ? item.id === activeStation.targetId : item.kind === activeStation.kind
    );
    if (!target) {
      stationTrackerRef.current = null;
      return;
    }
    const openDx = Math.abs(pos.x - target.cx);
    const normalCloseDist = target.w / 2 + 78;
    const enteredNormalRange = openDx <= normalCloseDist && !pos.onRoof;
    stationTrackerRef.current = {
      scene: pos.scene,
      targetX: target.cx,
      normalCloseDist,
      effectiveCloseDist: enteredNormalRange ? normalCloseDist : openDx + 36,
      enteredNormalRange,
      closed: false,
    };
  }, [activeStation]);

  useEffect(() => {
    if (!popupEvent) return;
    activePopupsRef.current.push({
      text: popupEvent.text,
      x: avatarPosRef.current.x,
      y: avatarPosRef.current.y - 44,
      life: 1.25,
    });
  }, [popupEvent]);

  useEffect(() => {
    if (inputLocked) {
      keysPressedRef.current.clear();
      interactHeldRef.current.clear();
      walkTargetRef.current = null;
    }
  }, [inputLocked]);

  // A/D walk + W/S ladder + single-shot Space/E/F interact latch
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (inInput || inputLockedRef.current || stateRef.current.phase !== 'PLAYING') return;

      const k = e.key.toLowerCase();
      if (
        k === 'a' ||
        k === 'd' ||
        k === 'w' ||
        k === 's' ||
        k === 'arrowleft' ||
        k === 'arrowright' ||
        k === 'arrowup' ||
        k === 'arrowdown'
      ) {
        e.preventDefault();
        if (target?.tagName === 'BUTTON') {
          target.blur();
        }
        walkTargetRef.current = null;
        keysPressedRef.current.add(k);
      } else if (e.code === 'Space' || k === 'e' || k === 'f') {
        e.preventDefault();
        if (target?.tagName === 'BUTTON') {
          target.blur();
        }
        const latchKey = e.code === 'Space' ? 'Space' : k === 'e' ? 'KeyE' : 'KeyF';
        if (e.repeat || interactHeldRef.current.has(latchKey)) {
          return;
        }
        interactHeldRef.current.add(latchKey);

        const pos = avatarPosRef.current;
        syncRef.current(pos.x, pos.y, pos.facing, pos.isMoving, pos.onRoof);
        const interactables = getWorldInteractables(stateRef.current, pos.scene);
        const nearest = findNearestSideInteractable(pos.x, pos.y, pos.onRoof, interactables);
        if (nearest) {
          interactRef.current(nearest.kind, nearest.id, k === 'f' ? 'secondary' : 'primary');
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysPressedRef.current.delete(k);
      if (e.code === 'Space') interactHeldRef.current.delete('Space');
      if (k === 'e') interactHeldRef.current.delete('KeyE');
      if (k === 'f') interactHeldRef.current.delete('KeyF');
    };
    const onBlur = () => {
      keysPressedRef.current.clear();
      interactHeldRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let turbineAngle = 0;
    let lastTs = performance.now();
    let syncAccum = 0;
    let puffAccum = 0;
    let footstepAccum = 0;

    const sandParticles = Array.from({ length: 55 }, (_, i) => ({
      x: (i * 97) % VIEW_W,
      y: (i * 53) % VIEW_H,
      speed: 2.0 + (i % 5) * 0.8,
      size: 1.5 + (i % 3),
    }));

    const rainDrops = Array.from({ length: 75 }, (_, i) => ({
      x: (i * 71) % VIEW_W,
      y: (i * 43) % VIEW_H,
      len: 12 + (i % 4) * 6,
    }));

    const stars = Array.from({ length: 64 }, (_, i) => ({
      x: (i * 149 + 23) % VIEW_W,
      y: 18 + ((i * 67) % 240),
      r: i % 3 === 0 ? 1.6 : 1.0,
      twinkleOffset: i * 0.7,
    }));

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const s = stateRef.current;
      const pos = avatarPosRef.current;
      const scene: HomesteadScene = pos.scene;
      const copy = getCopy().canvas;

      // 1. Movement (keyboard OR click-to-walk), heat-stress speed, ladder & walk-away tracking
      if (s.phase === 'PLAYING' && !inputLockedRef.current) {
        const keys = keysPressedRef.current;
        let vx = 0;
        if (keys.has('a') || keys.has('arrowleft')) vx -= 1;
        if (keys.has('d') || keys.has('arrowright')) vx += 1;

        const wantUp = keys.has('w') || keys.has('arrowup');
        const wantDown = keys.has('s') || keys.has('arrowdown');
        const heatMult = isHeatStressed(s) ? 0.5 : 1.0;
        const moveSpeed = (scene === 'OUTSIDE' ? 200 : 185) * heatMult;
        const climbSpeed = 135 * heatMult;

        let didManualMove = false;
        let climbedLadder = false;

        if (scene === 'OUTSIDE') {
          const onLadderX = pos.x >= LADDER_X_MIN && pos.x <= LADDER_X_MAX;
          const midLadder = pos.y < EXTERIOR_GROUND_Y - 4 && pos.y > EXTERIOR_ROOF_Y + 4;

          if (onLadderX && (wantUp || wantDown)) {
            didManualMove = true;
            if (wantUp && pos.y > EXTERIOR_ROOF_Y) {
              pos.y = Math.max(EXTERIOR_ROOF_Y, pos.y - climbSpeed * dt);
              if (pos.y <= EXTERIOR_ROOF_Y + 4) {
                pos.y = EXTERIOR_ROOF_Y;
                pos.onRoof = true;
              } else {
                pos.onRoof = false;
              }
              pos.facing = 'up';
              pos.isMoving = true;
              pos.walkPhase += dt * 11 * heatMult;
              climbedLadder = true;
            } else if (wantDown && pos.y < EXTERIOR_GROUND_Y) {
              pos.y = Math.min(EXTERIOR_GROUND_Y, pos.y + climbSpeed * dt);
              if (pos.y >= EXTERIOR_GROUND_Y - 4) {
                pos.y = EXTERIOR_GROUND_Y;
              }
              pos.onRoof = pos.y <= EXTERIOR_ROOF_Y + 4;
              pos.facing = 'down';
              pos.isMoving = true;
              pos.walkPhase += dt * 11 * heatMult;
              climbedLadder = true;
            }
          } else if (!midLadder && vx !== 0) {
            didManualMove = true;
            pos.facing = vx < 0 ? 'left' : 'right';
            const minX = pos.onRoof ? ROOF_X_MIN : 36;
            const maxX = pos.onRoof ? ROOF_X_MAX : EXTERIOR_W - 36;
            pos.y = pos.onRoof ? EXTERIOR_ROOF_Y : EXTERIOR_GROUND_Y;
            pos.x = Math.max(minX, Math.min(maxX, pos.x + vx * moveSpeed * dt));
            pos.isMoving = true;
            pos.walkPhase += dt * 11 * heatMult;
          }

          // Click-to-Walk auto-navigation when idle of manual keys
          const wt = walkTargetRef.current;
          if (!didManualMove && wt) {
            const needRoofTransition = midLadder || pos.onRoof !== wt.onRoofTarget;
            if (needRoofTransition) {
              if (!midLadder && Math.abs(pos.x - LADDER_MID_X) > 4) {
                const dir = wt.onRoofTarget && pos.onRoof ? 0 : pos.x < LADDER_MID_X ? 1 : -1;
                if (dir !== 0) {
                  pos.facing = dir < 0 ? 'left' : 'right';
                  const minX = pos.onRoof ? ROOF_X_MIN : 36;
                  const maxX = pos.onRoof ? ROOF_X_MAX : EXTERIOR_W - 36;
                  const step = moveSpeed * dt;
                  if (Math.abs(LADDER_MID_X - pos.x) <= step) {
                    pos.x = LADDER_MID_X;
                  } else {
                    pos.x = Math.max(minX, Math.min(maxX, pos.x + dir * step));
                  }
                  pos.isMoving = true;
                  pos.walkPhase += dt * 11 * heatMult;
                }
              } else if (wt.onRoofTarget) {
                pos.y = Math.max(EXTERIOR_ROOF_Y, pos.y - climbSpeed * dt);
                if (pos.y <= EXTERIOR_ROOF_Y + 4) {
                  pos.y = EXTERIOR_ROOF_Y;
                  pos.onRoof = true;
                } else {
                  pos.onRoof = false;
                }
                pos.facing = 'up';
                pos.isMoving = true;
                pos.walkPhase += dt * 11 * heatMult;
                climbedLadder = true;
              } else {
                pos.y = Math.min(EXTERIOR_GROUND_Y, pos.y + climbSpeed * dt);
                if (pos.y >= EXTERIOR_GROUND_Y - 4) {
                  pos.y = EXTERIOR_GROUND_Y;
                }
                pos.onRoof = pos.y <= EXTERIOR_ROOF_Y + 4;
                pos.facing = 'down';
                pos.isMoving = true;
                pos.walkPhase += dt * 11 * heatMult;
                climbedLadder = true;
              }
            } else {
              const targetX = Math.max(pos.onRoof ? ROOF_X_MIN : 36, Math.min(pos.onRoof ? ROOF_X_MAX : EXTERIOR_W - 36, wt.x));
              const dx = targetX - pos.x;
              const arrivalTolerance = wt.pendingInteract ? 28 : 5;
              if (Math.abs(dx) <= arrivalTolerance) {
                pos.isMoving = false;
                const pending = wt.pendingInteract;
                walkTargetRef.current = null;
                if (pending) {
                  syncRef.current(pos.x, pos.y, pos.facing, false, pos.onRoof);
                  interactRef.current(pending.kind, pending.id, pending.mode);
                }
              } else {
                const dir = dx > 0 ? 1 : -1;
                pos.facing = dir < 0 ? 'left' : 'right';
                const step = Math.min(Math.abs(dx), moveSpeed * dt);
                pos.x += dir * step;
                pos.y = pos.onRoof ? EXTERIOR_ROOF_Y : EXTERIOR_GROUND_Y;
                pos.isMoving = true;
                pos.walkPhase += dt * 11 * heatMult;
              }
            }
          } else if (!didManualMove) {
            pos.isMoving = false;
          }

          if (pos.isMoving && !pos.onRoof && !climbedLadder) {
            puffAccum += dt;
            if (puffAccum > 0.16 / heatMult) {
              puffAccum = 0;
              dustPuffsRef.current.push({ x: pos.x, y: pos.y + 12, r: 3, life: 0.45 });
            }
          }

          const targetCamX = Math.max(0, Math.min(EXTERIOR_W - VIEW_W, pos.x - VIEW_W * 0.48));
          camXRef.current += (targetCamX - camXRef.current) * Math.min(1, dt * 8);
        } else {
          camXRef.current = 0;
          pos.onRoof = false;
          pos.y = INTERIOR_FLOOR_Y;
          if (vx !== 0) {
            pos.facing = vx < 0 ? 'left' : 'right';
            pos.x = Math.max(INTERIOR_X_MIN, Math.min(INTERIOR_X_MAX, pos.x + vx * moveSpeed * dt));
            pos.isMoving = true;
            pos.walkPhase += dt * 11 * heatMult;
          } else if (walkTargetRef.current) {
            const wt = walkTargetRef.current;
            const targetX = Math.max(INTERIOR_X_MIN, Math.min(INTERIOR_X_MAX, wt.x));
            const dx = targetX - pos.x;
            const arrivalTolerance = wt.pendingInteract ? 28 : 5;
            if (Math.abs(dx) <= arrivalTolerance) {
              pos.isMoving = false;
              const pending = wt.pendingInteract;
              walkTargetRef.current = null;
              if (pending) {
                syncRef.current(pos.x, pos.y, pos.facing, false, false);
                interactRef.current(pending.kind, pending.id, pending.mode);
              }
            } else {
              const dir = dx > 0 ? 1 : -1;
              pos.facing = dir < 0 ? 'left' : 'right';
              pos.x += dir * Math.min(Math.abs(dx), moveSpeed * dt);
              pos.isMoving = true;
              pos.walkPhase += dt * 11 * heatMult;
            }
          } else {
            pos.isMoving = false;
          }
        }

        // Surface-aware footsteps while walking/climbing
        if (pos.isMoving) {
          footstepAccum += dt * heatMult;
          if (footstepAccum >= 0.34) {
            footstepAccum = 0;
            soundEngine.playFootstep(scene === 'INSIDE_RV' ? 'wood' : pos.onRoof ? 'metal' : 'sand');
          }
        } else {
          footstepAccum = 0.24;
        }

        syncAccum += dt;
        if (syncAccum > 0.35) {
          syncAccum = 0;
          syncRef.current(pos.x, pos.y, pos.facing, pos.isMoving, pos.onRoof);
        }

        const tracker = stationTrackerRef.current;
        if (tracker && !tracker.closed) {
          if (pos.scene !== tracker.scene || pos.onRoof) {
            tracker.closed = true;
            outOfRangeRef.current?.();
          } else {
            const dx = Math.abs(pos.x - tracker.targetX);
            if (!tracker.enteredNormalRange && dx <= tracker.normalCloseDist) {
              tracker.enteredNormalRange = true;
              tracker.effectiveCloseDist = tracker.normalCloseDist;
            }
            if (dx > tracker.effectiveCloseDist) {
              tracker.closed = true;
              outOfRangeRef.current?.();
            }
          }
        }
      } else {
        pos.isMoving = false;
      }

      dustPuffsRef.current = dustPuffsRef.current
        .map((p) => ({ ...p, r: p.r + dt * 9, life: p.life - dt }))
        .filter((p) => p.life > 0);
      activePopupsRef.current = activePopupsRef.current
        .map((pop) => ({ ...pop, y: pop.y - dt * 28, life: pop.life - dt }))
        .filter((pop) => pop.life > 0);

      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(render);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== VIEW_W * dpr || canvas.height !== VIEW_H * dpr) {
        canvas.width = VIEW_W * dpr;
        canvas.height = VIEW_H * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const hour = s.minuteOfDay / 60;
      const camX = camXRef.current;
      const windMph = s.environment.windSpeedMph;
      turbineAngle += dt * (windMph > 5 ? windMph * 0.42 : 0.25);

      // 2. Render Sky & Scene
      drawMojaveSky(ctx, s, hour, now, stars, camX);

      if (scene === 'OUTSIDE') {
        drawExteriorWorld(ctx, s, camX, pos, turbineAngle, hour, now, dustPuffsRef.current);
      } else {
        drawInteriorRV(ctx, s, pos, hour);
      }

      // 3. Weather particles
      if (s.environment.weather === 'WIND_DUST') {
        ctx.fillStyle = scene === 'OUTSIDE' ? 'rgba(217, 119, 6, 0.34)' : 'rgba(217, 119, 6, 0.14)';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        if (scene === 'OUTSIDE') {
          ctx.fillStyle = 'rgba(254, 243, 199, 0.65)';
          for (const p of sandParticles) {
            p.x = (p.x + p.speed * (windMph * 0.3) * dt * 30) % VIEW_W;
            p.y = (p.y + Math.sin(now * 0.002 + p.x * 0.01) * 0.4 + VIEW_H) % VIEW_H;
            ctx.fillRect(p.x, p.y, p.size * 3.2, p.size * 0.7);
          }
        }
      } else if (s.environment.weather === 'MONSOON_RAIN' || s.environment.weather === 'COLD_RAIN') {
        ctx.fillStyle = scene === 'OUTSIDE' ? 'rgba(30, 41, 59, 0.24)' : 'rgba(30, 41, 59, 0.1)';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        if (scene === 'OUTSIDE') {
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.58)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (const r of rainDrops) {
            r.x = (r.x - 180 * dt + VIEW_W) % VIEW_W;
            r.y = (r.y + 460 * dt) % VIEW_H;
            ctx.moveTo(r.x, r.y);
            ctx.lineTo(r.x - 4, r.y + r.len);
          }
          ctx.stroke();
        }
      }

      // 4. Click-to-walk target marker, proximity prompt, hover highlight & floating popups
      const interactables = getWorldInteractables(s, scene);
      const nearest =
        s.phase === 'PLAYING' ? findNearestSideInteractable(pos.x, pos.y, pos.onRoof, interactables) : null;

      ctx.save();
      ctx.translate(-camX, 0);

      const wtDraw = walkTargetRef.current;
      if (wtDraw) {
        const markerY = scene === 'INSIDE_RV' ? INTERIOR_FLOOR_Y + 12 : wtDraw.onRoofTarget ? EXTERIOR_ROOF_Y + 6 : EXTERIOR_GROUND_Y + 12;
        const pulse = 5 + Math.sin(now * 0.01) * 1.5;
        ctx.strokeStyle = '#C85A32';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(wtDraw.x, markerY, pulse * 1.8, pulse * 0.7, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (nearest) {
        ctx.strokeStyle = '#3A7D5C';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(nearest.x - 2, nearest.y - 2, nearest.w + 4, nearest.h + 4);
        ctx.setLineDash([]);

        ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
        const textW = ctx.measureText(nearest.promptText).width;
        const bw = textW + 20;
        const worldMax = scene === 'OUTSIDE' ? EXTERIOR_W : VIEW_W;
        const bx = Math.min(camX + VIEW_W - bw - 12, Math.max(camX + 12, Math.min(worldMax - bw - 12, nearest.cx - bw / 2)));
        const by = Math.max(16, nearest.y - 34);

        ctx.fillStyle = 'rgba(44, 36, 30, 0.92)';
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, 26, 7);
        ctx.fill();
        ctx.fillStyle = '#FCF9F4';
        ctx.fillText(nearest.promptText, bx + 10, by + 17);
      }

      if (scene === 'OUTSIDE' && !pos.onRoof && pos.x >= LADDER_X_MIN - 10 && pos.x <= LADDER_X_MAX + 10) {
        ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
        const climbW = ctx.measureText(copy.climbRoof).width + 20;
        ctx.fillStyle = 'rgba(44, 36, 30, 0.85)';
        ctx.beginPath();
        ctx.roundRect(775, 340, climbW, 24, 6);
        ctx.fill();
        ctx.fillStyle = '#FCF9F4';
        ctx.fillText(copy.climbRoof, 785, 356);
      }

      const hovered = hoveredRef.current;
      if (hovered) {
        ctx.strokeStyle = '#C85A32';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(hovered.x - 3, hovered.y - 3, hovered.w + 6, hovered.h + 6);
        ctx.setLineDash([]);
      }

      for (const pop of activePopupsRef.current) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, pop.life * 1.35);
        ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#2C241E';
        ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
        ctx.fillStyle = '#FCF9F4';
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }
      ctx.restore();

      // 5. Scene badge & control hint bar (from i18n copy)
      ctx.save();
      const hintText = scene === 'OUTSIDE' ? copy.hintOutside : copy.hintInside;
      ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
      const hintW = ctx.measureText(hintText).width + 20;
      ctx.fillStyle = 'rgba(252, 249, 244, 0.88)';
      ctx.beginPath();
      ctx.roundRect(12, VIEW_H - 36, hintW, 24, 6);
      ctx.fill();
      ctx.fillStyle = '#2C241E';
      ctx.fillText(hintText, 22, VIEW_H - 20);

      const zoneText =
        scene === 'INSIDE_RV'
          ? copy.zoneInside
          : pos.onRoof
          ? copy.zoneRoof
          : s.story.prologueActive
          ? copy.zonePrologue
          : copy.zoneOutside;
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      const zoneW = ctx.measureText(zoneText).width + 22;
      ctx.fillStyle = 'rgba(44, 36, 30, 0.78)';
      ctx.beginPath();
      ctx.roundRect(12, 12, zoneW, 24, 6);
      ctx.fill();
      ctx.fillStyle = '#FCF9F4';
      ctx.fillText(zoneText, 22, 28);
      ctx.restore();

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const toWorldPoint = (e: React.MouseEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    const sy = ((e.clientY - rect.top) / rect.height) * VIEW_H;
    const camX = avatarPosRef.current.scene === 'OUTSIDE' ? camXRef.current : 0;
    return { x: sx + camX, y: sy };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = toWorldPoint(e);
    const zones = getWorldInteractables(stateRef.current, avatarPosRef.current.scene);
    const hit =
      [...zones].reverse().find((z) => pt.x >= z.x && pt.x <= z.x + z.w && pt.y >= z.y && pt.y <= z.y + z.h) || null;
    hoveredRef.current = hit;
    if (hit) {
      setHoveredInfo({
        label: hit.label,
        sublabel: hit.sublabel,
        x: e.nativeEvent.offsetX,
        y: e.nativeEvent.offsetY,
      });
    } else {
      setHoveredInfo(null);
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (inputLockedRef.current || stateRef.current.phase !== 'PLAYING') return;
    soundEngine.unlock();
    const pt = toWorldPoint(e);
    const pos = avatarPosRef.current;
    const zones = getWorldInteractables(stateRef.current, pos.scene);
    const hit = [...zones].reverse().find((z) => pt.x >= z.x && pt.x <= z.x + z.w && pt.y >= z.y && pt.y <= z.y + z.h);

    if (hit) {
      const mode: 'primary' | 'secondary' = hit.kind === 'GARDEN' ? 'secondary' : 'primary';
      const inRange = findNearestSideInteractable(pos.x, pos.y, pos.onRoof, [hit]) !== null;
      if (inRange) {
        walkTargetRef.current = null;
        onHotspotInteract(hit.kind, hit.id, mode);
      } else {
        walkTargetRef.current = {
          x: hit.cx,
          onRoofTarget: Boolean(hit.requiresRoof),
          pendingInteract: { kind: hit.kind, id: hit.id, mode },
        };
      }
      return;
    }

    // Empty ground/floor click -> walk there smoothly
    const minX = pos.scene === 'INSIDE_RV' ? INTERIOR_X_MIN : 36;
    const maxX = pos.scene === 'INSIDE_RV' ? INTERIOR_X_MAX : EXTERIOR_W - 36;
    walkTargetRef.current = {
      x: Math.max(minX, Math.min(maxX, pt.x)),
      onRoofTarget: false,
    };
  };

  const containerW = containerRef.current?.clientWidth || VIEW_W;
  const containerH = containerRef.current?.clientHeight || VIEW_H;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full flex items-center justify-center bg-[#1C2541] rounded-xl overflow-hidden border border-[#2C241E]/15"
    >
      <canvas
        ref={canvasRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => {
          hoveredRef.current = null;
          setHoveredInfo(null);
        }}
        onClick={handleClick}
        className="w-full h-full object-contain cursor-pointer select-none"
        style={{ aspectRatio: '3 / 2' }}
        aria-label="2D side-scrolling Joshua Tree RV homestead"
      />
      {hoveredInfo && (
        <div
          className="pointer-events-none absolute z-10 max-w-xs rounded-lg bg-[#FCF9F4]/95 px-3 py-2 text-xs text-[#2C241E] shadow-md border border-[#2C241E]/15"
          style={{
            left: Math.max(12, Math.min(hoveredInfo.x + 14, Math.max(12, containerW - 265))),
            top: Math.max(12, Math.min(hoveredInfo.y - 44, Math.max(12, containerH - 68))),
          }}
        >
          <div className="font-semibold text-[#2C241E]">{hoveredInfo.label}</div>
          <div className="text-[#6E5D4F] mt-0.5">{hoveredInfo.sublabel}</div>
        </div>
      )}
    </div>
  );
};
