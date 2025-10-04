import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { CameraMode } from "../stores/useExperience";
import { useExperience } from "../stores/useExperience";
import { terrainHeightAt } from "../world/terrain/heightfield";
import { CollisionWorld } from "../physics/CollisionWorld";
import { Explorer } from "../characters/BlenderExplorer";
import type { Architecture, Door } from "../world/buildings/Architecture";
import { viewQuaternion } from "./math";
export class Exploration {
  orbit: OrbitControls;
  player = new T.Vector3(0, 14, 27);
  avatar = new Explorer();
  velocityY = 0;
  yaw = 0;
  pitch = -0.12;
  keys = new Set<string>();
  moving = false;
  running = false;
  grounded = true;
  seated = false;
  mode: CameraMode = "orbit";
  horizontalVelocity = new T.Vector3();
  transition = 0;
  fromPosition = new T.Vector3();
  fromQuaternion = new T.Quaternion();
  lastMode: CameraMode = "orbit";
  homePosition = new T.Vector3(245, 175, 290);
  homeTarget = new T.Vector3(0, 7, 5);
  private listeners: Array<() => void> = [];
  private nearestDoor: Door | null = null;
  private nearestSeat: T.Vector3 | null = null;
  private lastSafe = new T.Vector3(0, 14, 27);
  private seatApproach = new T.Vector3();
  constructor(
    public camera: T.PerspectiveCamera,
    public canvas: HTMLCanvasElement,
    public physics: CollisionWorld,
    public architecture: Architecture,
  ) {
    this.camera.position.copy(this.homePosition);
    this.camera.lookAt(this.homeTarget);
    this.orbit = new OrbitControls(camera, canvas);
    this.orbit.target.copy(this.homeTarget);
    this.orbit.enableDamping = true;
    this.orbit.dampingFactor = 0.06;
    this.orbit.minDistance = 4;
    this.orbit.maxDistance = 650;
    this.orbit.maxPolarAngle = Math.PI / 2 - 0.045;
    this.orbit.autoRotateSpeed = 0.16;
    const on = (target: EventTarget, type: string, fn: EventListener) => {
      target.addEventListener(type, fn);
      this.listeners.push(() => target.removeEventListener(type, fn));
    };
    on(window, "keydown", ((e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.matches("input,select,textarea")) return;
      this.keys.add(e.code);
      if (
        ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
          e.code,
        )
      )
        e.preventDefault();
      if (e.code === "KeyF" && !e.repeat) this.interact();
      if (e.code === "KeyR" && !e.repeat) this.recover();
      if (
        e.code === "Space" &&
        this.grounded &&
        !this.seated &&
        this.mode !== "orbit"
      ) {
        this.velocityY = 6;
        this.grounded = false;
      }
      if (e.code === "KeyH" && !e.repeat) {
        const s = useExperience.getState();
        s.set({ hud: !s.hud });
      }
    }) as EventListener);
    on(window, "keyup", ((e: KeyboardEvent) => {
      this.keys.delete(e.code);
    }) as EventListener);
    on(window, "blur", (() => this.keys.clear()) as EventListener);
    on(document, "pointerlockchange", (() => {
      useExperience
        .getState()
        .set({ locked: document.pointerLockElement === canvas });
      this.keys.clear();
    }) as EventListener);
    on(document, "pointerlockerror", (() => {
      useExperience.getState().set({
        locked: false,
        prompt: "Mouse lock unavailable. Hold and drag to look around.",
      });
    }) as EventListener);
    let dragging = false,
      lastX = 0,
      lastY = 0;
    on(canvas, "pointerdown", ((e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      if (this.mode !== "orbit" && !document.pointerLockElement) {
        const request = canvas.requestPointerLock();
        request?.catch(() => {});
      }
      if (e.button === 0) this.clickDoor(e);
    }) as EventListener);
    on(window, "pointerup", (() => {
      dragging = false;
    }) as EventListener);
    on(window, "mousemove", ((e: MouseEvent) => {
      if (this.mode === "orbit" || useExperience.getState().panel) return;
      if (document.pointerLockElement === canvas) {
        this.yaw -= e.movementX * 0.002;
        this.pitch -= e.movementY * 0.002;
      } else if (dragging) {
        this.yaw -= (e.clientX - lastX) * 0.004;
        this.pitch -= (e.clientY - lastY) * 0.004;
        lastX = e.clientX;
        lastY = e.clientY;
      }
      this.pitch = T.MathUtils.clamp(this.pitch, -1.35, 1.35);
    }) as EventListener);
  }
  clickDoor(e: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect(),
      mouse =
        document.pointerLockElement === this.canvas
          ? new T.Vector2()
          : new T.Vector2(
              ((e.clientX - rect.left) / rect.width) * 2 - 1,
              (-(e.clientY - rect.top) / rect.height) * 2 + 1,
            ),
      ray = new T.Raycaster();
    ray.setFromCamera(mouse, this.camera);
    const hits = ray.intersectObjects(this.architecture.root.children, true);
    const door = hits[0]?.object.userData.door as Door | undefined;
    if (door && (this.mode === "orbit" || hits[0].distance < 5))
      door.open = !door.open;
  }
  interact() {
    if (this.mode === "orbit") return;
    if (this.seated) {
      this.seated = false;
      this.player.copy(this.seatApproach);
      if (!this.physics.depenetrate(this.player)) this.resetPlayer();
      useExperience.getState().set({ seated: false });
      return;
    }
    if (this.nearestDoor) {
      this.nearestDoor.open = !this.nearestDoor.open;
      return;
    }
    if (this.nearestSeat) {
      this.seatApproach.copy(this.player);
      this.seated = true;
      this.player.copy(this.nearestSeat).add(new T.Vector3(0, -0.55, 0));
      this.yaw = Math.PI;
      this.pitch = 0.03;
      useExperience.getState().set({ seated: true });
    }
  }
  resetPlayer() {
    this.player.set(0, 14, 27);
    this.lastSafe.copy(this.player);
    this.horizontalVelocity.set(0, 0, 0);
    this.velocityY = 0;
    this.grounded = true;
    this.seated = false;
    this.keys.clear();
    this.yaw = 0;
    this.pitch = -0.12;
    useExperience.getState().set({ seated: false, prompt: "" });
  }
  recover() {
    this.resetPlayer();
    this.transition = 0;
    if (this.mode === "orbit") this.mode = "first";
    this.orbit.enabled = false;
    const eye = this.player.clone().add(new T.Vector3(0, 1.68, 0));
    if (this.mode === "third") {
      this.camera.position.copy(
        this.cameraCollision(eye, eye.clone().add(new T.Vector3(0, 1.2, 5.5))),
      );
      this.camera.quaternion.copy(viewQuaternion(this.camera.position, eye));
    } else {
      this.camera.position.copy(eye);
      this.camera.quaternion.setFromEuler(
        new T.Euler(this.pitch, this.yaw, 0, "YXZ"),
      );
    }
    if (document.pointerLockElement) document.exitPointerLock();
    useExperience
      .getState()
      .set({ entered: true, mode: this.mode, panel: null });
  }
  setMode(mode: CameraMode) {
    if (mode === this.mode) return;
    this.fromPosition.copy(this.camera.position);
    this.fromQuaternion.copy(this.camera.quaternion);
    this.transition = 1.35;
    this.lastMode = this.mode;
    this.mode = mode;
    this.orbit.enabled = false;
    this.keys.clear();
    if (document.pointerLockElement) document.exitPointerLock();
    if (mode === "orbit") {
      this.orbit.target.copy(this.player).add(new T.Vector3(0, 1, 0));
    }
    this.avatar.root.visible = mode === "third";
  }
  bestView() {
    this.keys.clear();
    this.horizontalVelocity.set(0, 0, 0);
    if (document.pointerLockElement) document.exitPointerLock();
    useExperience.getState().set({ mode: "orbit" });
    this.mode = "orbit";
    this.fromPosition.copy(this.camera.position);
    this.fromQuaternion.copy(this.camera.quaternion);
    this.transition = 1.35;
    this.orbit.target.copy(this.homeTarget);
    this.lastMode = "orbit";
    this.orbit.enabled = false;
  }
  cameraCollision(target: T.Vector3, desired: T.Vector3) {
    const delta = desired.clone().sub(target),
      distance = delta.length(),
      ray = new T.Ray(target, delta.normalize()),
      box = new T.Box3(),
      hit = new T.Vector3();
    let nearest = distance;
    for (const b of this.physics.solids) {
      if (!b.enabled) continue;
      box.min.set(
        b.x - b.w / 2 - 0.2,
        b.y - b.h / 2 - 0.2,
        b.z - b.d / 2 - 0.2,
      );
      box.max.set(
        b.x + b.w / 2 + 0.2,
        b.y + b.h / 2 + 0.2,
        b.z + b.d / 2 + 0.2,
      );
      if (box.containsPoint(target)) continue;
      if (ray.intersectBox(box, hit))
        nearest = Math.min(nearest, target.distanceTo(hit) - 0.18);
    }
    for (let along = 0.35; along < nearest; along += 0.35) {
      const p = target.clone().addScaledVector(ray.direction, along);
      if (p.y < terrainHeightAt(p.x, p.z) + 0.3) {
        nearest = Math.max(0, along - 0.35);
        break;
      }
    }
    return target
      .clone()
      .addScaledVector(ray.direction, Math.max(0, Math.min(distance, nearest)));
  }
  update(dt: number, t: number, entered: boolean) {
    const s = useExperience.getState();
    if (s.mode !== this.mode) this.setMode(s.mode);
    this.orbit.autoRotate = !entered;
    const paused = !!s.panel || document.hidden;
    this.moving = false;
    this.running = false;
    if (
      this.mode !== "orbit" &&
      !paused &&
      !this.seated &&
      this.transition <= 0
    ) {
      const forward =
        Number(this.keys.has("KeyW") || this.keys.has("ArrowUp")) -
        Number(this.keys.has("KeyS") || this.keys.has("ArrowDown"));
      const right =
        Number(this.keys.has("KeyD") || this.keys.has("ArrowRight")) -
        Number(this.keys.has("KeyA") || this.keys.has("ArrowLeft"));
      const v = new T.Vector3(right, 0, -forward);
      if (v.lengthSq() > 0) {
        this.moving = true;
        this.running =
          this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
        v.normalize()
          .applyAxisAngle(new T.Vector3(0, 1, 0), this.yaw)
          .multiplyScalar(this.running ? 8 : 4);
      }
      this.horizontalVelocity.lerp(v, 1 - Math.exp(-dt * 14));
      const valid = this.physics.stepCharacter(
        this.player,
        this,
        this.horizontalVelocity.x * dt,
        this.horizontalVelocity.z * dt,
        dt,
        this.keys.has("KeyC"),
      );
      if (
        !valid ||
        !Number.isFinite(this.player.x + this.player.y + this.player.z)
      ) {
        this.player.copy(this.lastSafe);
        this.velocityY = 0;
        this.horizontalVelocity.set(0, 0, 0);
        if (!this.physics.depenetrate(this.player)) this.resetPlayer();
      }
      this.player.x = T.MathUtils.clamp(this.player.x, -270, 270);
      this.player.z = T.MathUtils.clamp(this.player.z, -270, 270);
      if (
        this.grounded &&
        !this.physics.blocked(this.player.x, this.player.y, this.player.z)
      )
        this.lastSafe.copy(this.player);
    }
    this.avatar.root.position.copy(this.player);
    this.avatar.root.rotation.y = this.yaw;
    this.avatar.update(t, this.moving, this.running, !this.grounded,this.seated,dt);
    this.avatar.root.visible = this.mode === "third";
    if (this.seated) {
      this.avatar.root.position.y -= 0.45;
    }
    if (this.mode === "orbit") {
      if (this.transition > 0) {
        this.transition -= dt;
        const f = 1 - T.MathUtils.smoothstep(this.transition / 1.35, 0, 1);
        this.camera.position.lerpVectors(
          this.fromPosition,
          this.homePosition,
          f,
        );
        this.camera.lookAt(this.orbit.target);
        if (this.transition <= 0) this.orbit.enabled = true;
      } else {
        this.orbit.enabled = !paused;
        const previous = this.camera.position.clone();
        this.orbit.update();
        this.camera.position.copy(
          this.cameraCollision(previous, this.camera.position),
        );
        const minimum =
          terrainHeightAt(this.camera.position.x, this.camera.position.z) + 1.5;
        this.camera.position.y = Math.max(this.camera.position.y, minimum, 1.1);
      }
    } else {
      const eye = this.player
        .clone()
        .add(new T.Vector3(0, this.seated ? 1.05 : 1.68, 0));
      let desired = eye;
      const q = new T.Quaternion().setFromEuler(
        new T.Euler(this.pitch, this.yaw, 0, "YXZ"),
      );
      if (this.mode === "third") {
        const offset = new T.Vector3(0, 1.2, 5.5).applyQuaternion(q);
        desired = this.cameraCollision(eye, eye.clone().add(offset));
        desired.y = Math.max(
          desired.y,
          terrainHeightAt(desired.x, desired.z) + 0.45,
        );
        q.copy(viewQuaternion(desired, eye));
      }
      if (this.transition > 0) {
        this.transition -= dt;
        const f = 1 - T.MathUtils.smoothstep(this.transition / 1.35, 0, 1);
        this.camera.position.lerpVectors(this.fromPosition, desired, f);
        this.camera.quaternion.slerpQuaternions(this.fromQuaternion, q, f);
      } else {
        this.camera.position.lerp(
          desired,
          this.mode === "first" ? 1 : 1 - Math.exp(-dt * 12),
        );
        if (this.mode === "third")
          this.camera.position.copy(
            this.cameraCollision(eye, this.camera.position),
          );
        this.camera.quaternion.slerp(q, 1 - Math.exp(-dt * 18));
      }
    }
    this.nearestDoor = null;
    this.nearestSeat = null;
    let distance = 3.5;
    for (const d of this.architecture.doors) {
      const dist = this.player.distanceTo(new T.Vector3(d.x, d.y - 1.8, d.z));
      if (dist < distance) {
        distance = dist;
        this.nearestDoor = d;
      }
    }
    for (const p of this.architecture.seats)
      if (this.player.distanceTo(p) < 2.3) {
        this.nearestSeat = p;
        break;
      }
    const prompt =
      this.mode === "orbit"
        ? ""
        : this.seated
          ? "Stand up"
          : this.nearestDoor
            ? this.nearestDoor.open
              ? "Close door"
              : "Open door"
            : this.nearestSeat
              ? "Sit & watch the sea"
              : "";
    const p = this.player;
    const location =
      this.mode === "orbit"
        ? "The island"
        : this.seated
          ? "A moment by the sea"
          : p.y > 30
            ? "The high lookout"
            : p.z > 140
              ? "The private pier"
              : p.y < 1.5
                ? "The shallows"
                : Math.abs(p.x) < 18 && p.z < 18 && p.z > -14
                  ? p.y > 19
                    ? "The upper rooms"
                    : "Villa Aetheria"
                  : Math.abs(p.x) < 25 && p.z > 33 && p.z < 53
                    ? "The infinity pool"
                    : p.z > 90
                      ? "Crescent beach"
                      : p.x < -90
                        ? "The sea pavilion"
                        : "The gardens";
    if (prompt !== s.prompt || location !== s.location)
      s.set({ prompt, location });
  }
  dispose() {
    this.avatar.dispose();
    this.listeners.forEach((fn) => fn());
    this.orbit.dispose();
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }
}
