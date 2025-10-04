import * as T from "three";
import { Builder, palette as P } from "../../utils/Builder";
import { heightAt } from "../terrain/heightfield";
import { FacadeKit, type Opening } from "./FacadeKit";
import type { Solid } from "../../physics/CollisionWorld";
export type Door = {
  hinge: T.Group;
  collider: Solid;
  open: boolean;
  x: number;
  y: number;
  z: number;
  angle: number;
};
export class Architecture {
  doors: Door[] = [];
  seats: T.Vector3[] = [];
  lights: T.PointLight[] = [];
  root = new T.Group();
  facade: FacadeKit;
  constructor(public b: Builder) {
    this.facade=new FacadeKit(b,this.root);
    this.mainVilla();
    this.guest(-66, 13, 0.22, P.peach);
    this.guest(66, -33, -0.32, P.ivory);
    this.landscape();
  }
  roof(x: number, y: number, z: number, w: number, d: number) {
    const rise = 3.3,
      angle = Math.atan2(rise, d / 2),
      slope = Math.hypot(rise, d / 2);
    for (const sign of [-1, 1])
      this.b.shape(
        new T.BoxGeometry(w + 1.8, 0.28, slope + 0.65),
        this.b.mat(P.roof),
        x,
        y + rise / 2,
        z + (sign * d) / 4,
        sign * angle,
        0,
        0,
      );
    this.b.box(x, y + rise, z, w + 1.9, 0.3, 0.35, P.roofLight);
    // Actual curved terracotta tiles, batched by material.
    for (let side of [-1, 1])
      for (let row = 0; row < Math.ceil(slope / 0.75); row++) {
        const f = (row + 0.5) / Math.ceil(slope / 0.75);
        for (let col = 0; col < Math.ceil(w / 0.9); col++) {
          const tile = new T.CylinderGeometry(
            0.19,
            0.19,
            0.85,
            6,
            1,
            true,
            0,
            Math.PI,
          );
          tile.rotateZ(Math.PI / 2);
          tile.rotateY(Math.PI / 2);
          tile.rotateX(side * angle);
          this.b.shape(
            tile,
            this.b.mat(col % 4 === 0 ? P.roofLight : P.roof),
            x - w / 2 + (col + 0.5) * 0.9,
            y + rise * (1 - f) + 0.16,
            z + (side * f * d) / 2,
          );
        }
      }
    // Gable infills.
    for (const side of [-1, 1]) {
      const s = new T.Shape();
      s.moveTo(-d / 2, 0);
      s.lineTo(0, rise);
      s.lineTo(d / 2, 0);
      s.closePath();
      const g = new T.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false });
      this.b.shape(
        g,
        this.b.mat(P.ivory),
        x + (side * w) / 2,
        y,
        z,
        0,
        Math.PI / 2,
      );
    }
  }
  railing(x: number, y: number, z: number, w: number, axis: "x" | "z" = "x") {
    const along = axis === "x";
    this.b.box(x, y + 1, z, along ? w : 0.13, 0.15, along ? 0.13 : w, P.stone);
    for (let i = 0; i <= Math.floor(w / 0.9); i++) {
      const a = (i / Math.floor(w / 0.9) - 0.5) * w;
      this.b.cyl(
        x + (along ? a : 0),
        y + 0.5,
        z + (along ? 0 : a),
        0.07,
        1,
        P.ivory,
      );
    }
    this.b.physics.addBox(x, y + 0.6, z, along ? w : 0.2, 1.2, along ? 0.2 : w);
  }
  window(x:number,y:number,z:number,w=3,h=2.8,side=false,outward=1){this.facade.window(x,y,z,w,h,side,outward);}
  door(x: number, y: number, z: number) {
    const hinge = new T.Group();
    hinge.position.set(x - 1.35, y, z);
    const m = new T.Mesh(new T.BoxGeometry(2.7, 3.8, 0.18), this.b.mat(P.wood));
    m.position.set(1.35, 1.9, 0);
    m.castShadow = true;
    hinge.add(m);
    for (let i = 0; i < 6; i++) {
      const strip = new T.Mesh(
        new T.BoxGeometry(0.035, 3.5, 0.2),
        this.b.mat(P.darkWood),
      );
      strip.position.set(0.2 + i * 0.45, 1.9, 0);
      hinge.add(strip);
    }
    const handle = new T.Mesh(
      new T.SphereGeometry(0.08, 8, 6),
      this.b.mat(P.brass),
    );
    handle.position.set(2.4, 1.8, 0.2);
    hinge.add(handle);
    this.root.add(hinge);
    const collider = this.b.physics.addBox(x, y + 1.9, z, 2.7, 3.8, 0.2);
    const door = { hinge, collider, open: false, x, y: y + 1.8, z, angle: 0 };
    hinge.userData.door = door;
    hinge.children.forEach((c) => (c.userData.door = door));
    this.doors.push(door);
  }
  couch(x: number, y: number, z: number, rotation = 0) {
    const g = new T.Group();
    const add = (
      a: number,
      b: number,
      c: number,
      w: number,
      h: number,
      d: number,
      col: string,
    ) => {
      const v = new T.Vector3(a, b, c).applyAxisAngle(
        new T.Vector3(0, 1, 0),
        rotation,
      );
      this.b.box(x + v.x, y + v.y, z + v.z, w, h, d, col, false, rotation);
    };
    add(0, 0.38, 0, 4, 0.5, 1.6, P.wood);
    add(0, 0.78, 0, 3.8, 0.5, 1.5, P.linen);
    add(0, 1.35, -0.65, 4, 1, 0.3, P.linen);
    for (const s of [-1, 1]) {
      add(s * 1.85, 1, 0, 0.3, 0.8, 1.6, P.linen);
      add(s * 1.1, 1.2, -0.37, 0.65, 0.7, 0.25, s < 0 ? P.blue : P.peach);
    }
    this.b.physics.addBox(
      x,
      y + 0.8,
      z,
      rotation ? 1.6 : 4,
      1.6,
      rotation ? 4 : 1.6,
    );
  }
  chair(x: number, y: number, z: number) {
    this.b.box(x, y + 0.55, z, 1.4, 0.16, 2.4, P.wood, true);
    this.b.box(x, y + 0.68, z, 1.3, 0.15, 2.2, P.linen);
    this.b.box(x, y + 1.07, z - 0.85, 1.3, 0.85, 0.15, P.linen);
    for (const a of [-0.5, 0.5])
      for (const c of [-0.9, 0.9])
        this.b.box(x + a, y + 0.25, z + c, 0.1, 0.5, 0.1, P.wood);
    this.seats.push(new T.Vector3(x, y + 0.8, z));
  }
  bed(x: number, y: number, z: number) {
    this.b.box(x, y + 0.35, z, 3.6, 0.55, 4.6, P.wood, true);
    this.b.box(x, y + 0.75, z, 3.5, 0.55, 4.5, P.linen);
    this.b.box(x, y + 1.2, z - 2.2, 3.8, 1.8, 0.25, P.mint, true);
    this.b.box(x, y + 1.05, z + 0.6, 3.52, 0.12, 2.7, P.blue);
    for (const s of [-1, 1]) {
      this.b.box(x + s * 0.9, y + 1.1, z - 1.35, 1.4, 0.24, 0.8, P.white);
      this.b.box(x + s * 2.5, y + 0.6, z - 1.5, 0.9, 1.2, 0.9, P.wood, true);
      this.b.cyl(x + s * 2.5, y + 1.45, z - 1.5, 0.32, 0.5, P.linen, 0.2);
    }
  }
  bath(x: number, y: number, z: number) {
    this.b.box(x, y + 0.3, z, 2, 0.5, 3.4, P.ivory, true);
    this.b.box(x, y + 0.6, z - 1.6, 2, 0.6, 0.15, P.white);
    for (const s of [-1, 1])
      this.b.box(x + s * 0.9, y + 0.6, z, 0.18, 0.6, 3.4, P.white);
    this.b.box(x, y + 0.58, z, 1.6, 0.05, 2.9, P.water);
    this.b.cyl(x - 0.6, y + 0.9, z - 1.3, 0.06, 0.9, P.brass);
    this.b.box(x + 3, y + 0.7, z, 1.7, 1.3, 1, P.wood, true);
    this.b.box(x + 3, y + 1.4, z, 1.9, 0.15, 1.2, P.white);
    this.b.sphere(x + 3, y + 1.5, z, 0.45, P.ivory, 1, 0.2, 0.65);
    this.b.box(x + 3, y + 2.4, z - 0.55, 1.3, 1.4, 0.07, P.glass);
  }
  mainVilla() {
    const b = this.b,
      y = 14;
    b.box(0, y - 0.3, 1, 38, 0.6, 31, P.stone);
    b.physics.addFloor(0, 1, 38, 31, y);
    // Foundation ends at z=16.5. Meet it at the edge; overlapping coplanar
    // top faces cause visible broken patterns as the camera moves.
    b.box(0, y - 0.22, 24.75, 44, 0.44, 16.5, P.cream);
    b.physics.addFloor(0, 24.75, 44, 16.5, y);
    // Complete wall shells cut around finite windows and doors, without gaps.
    for(const floor of [0,1]){
      const fy=y+floor*6,front=floor?10:14,half=floor?16:18,back=-14;
      const frontWindows=[-12,-5,5,12];
      const frontOpenings:Opening[]=frontWindows.map(u=>({u,width:3.2,sill:.9,height:3.4}));
      frontOpenings.push({u:0,width:3.2,sill:0,height:4.5});
      this.facade.wall(0,fy,front,half*2+.5,6,false,frontOpenings,floor?P.peach:P.ivory);
      for(const x of frontWindows)this.window(x,fy+2.6,front,3.2,3.4);
      const rear=[-12,-4,4,12];
      this.facade.wall(0,fy,back,half*2+.5,6,false,rear.map(u=>({u,width:3.1,sill:1,height:3})),floor?P.peach:P.ivory);
      for(const x of rear)this.window(x,fy+2.5,back,3.1,3,false,-1);
      for(const sign of [-1,1]){
        const center=(front+back)/2,windows=floor?[-9,-2,5]:[-9.5,-2.5,4.5,11];
        this.facade.wall(sign*half,fy,center,front-back-.5,6,true,windows.map(z=>({u:z-center,width:3.1,sill:1,height:3.1})),floor?P.peach:P.ivory);
        for(const z of windows)this.window(sign*half,fy+2.55,z,3.1,3.1,true,sign);
        b.box(sign*half,fy+5.78,center,.68,.24,front-back+.5,P.ivory);
      }
      // A genuinely open balcony doorway remains separate from the closed windows.
      for(const sign of [-1,1])b.box(sign*1.52,fy+2.2,front,.14,4.4,.65,P.ivory,true);
      if(!floor){this.door(0,fy,front);b.box(0,fy+4.08,front,2.9,.54,.3,P.ivory,true);}
      b.box(0,fy+5.8,front,half*2+1,.35,.8,P.ivory);
      b.box(0,fy+5.8,back,half*2+1,.35,.8,P.ivory);
    }
    // Upstairs slab leaves a genuine stairwell at the east side.
    b.box(-4, y + 5.8, -2, 24, 0.4, 24, P.cream, true);
    b.physics.addFloor(-4, -2, 24, 24, 20);
    b.box(12, y + 5.8, -11, 8, 0.4, 6, P.cream, true);
    b.physics.addFloor(12, -11, 8, 6, 20);
    b.box(12, y + 5.8, 9, 8, 0.4, 2, P.cream, true);
    b.physics.addFloor(12, 9, 8, 2, 20);
    b.box(0, 19.8, 14, 34, 0.4, 8, P.cream);
    b.physics.addFloor(0, 14, 34, 8, 20);
    this.railing(0, 20, 18, 34);
    this.railing(-17, 20, 14, 8, "z");
    this.railing(17, 20, 14, 8, "z");
    for (let i = 0; i < 24; i++) {
      const z = 8 - ((i + 0.5) * 16) / 24,
        h = ((i + 1) * 6) / 24;
      b.box(12, 14 + h / 2, z, 3.6, h, 16 / 24, P.ivory);
    }
    b.physics.addRamp(12, 0, 3.6, 16, 20, 14);
    for (let i = 0; i < 24; i++) {
      let h = (i + 1) * 0.25;
      b.cyl(14.1, 14 + h + 0.5, 8 - (i * 16) / 24, 0.045, 1, P.wood);
    }
    b.shape(
      new T.BoxGeometry(0.12, 0.12, 17.1),
      b.mat(P.wood),
      14.1,
      18.1,
      0,
      Math.atan(6 / 16),
    );
    // Upstairs rooms: doorways connect bedrooms and bathroom to the east corridor.
    for (const z of [-4, 3]) {
      b.box(-8, 22.2, z, 16, 4.4, 0.22, P.ivory, true);
      b.box(6, 22.2, z, 4, 4.4, 0.22, P.ivory, true);
      b.box(2, 24.4, z, 4, 0.4, 0.22, P.ivory, true);
    }
    this.bed(-8, 20, -9);
    this.bed(-8, 20, 7);
    this.bath(-10, 20, -0.5);
    // Ground floor rooms, furniture and a clear circulation route.
    this.couch(-9, 14, 5);
    this.couch(-14, 14, 0, Math.PI / 2);
    b.box(-8.5, 14.55, 0, 3.7, 0.25, 2.2, P.wood, true);
    b.cyl(-8.8, 14.83, 0, 0.4, 0.2, P.ivory);
    b.box(-7.7, 14.76, 0.3, 0.6, 0.06, 0.8, P.blue);
    b.box(-9, 14.04, 2, 10, 0.035, 9, P.mint);
    b.box(-15, 15.1, -9, 2, 2.2, 7, P.mint, true);
    b.box(-9.5, 15.1, -12, 13, 2.2, 2, P.mint, true);
    b.box(-9.5, 16.25, -12, 13, 0.16, 2.2, P.white);
    for (let i = 0; i < 5; i++)
      b.box(-14 + i * 2.4, 15.1, -10.95, 0.07, 1.9, 0.08, P.wood);
    b.box(-11, 16.4, -12, 2, 0.1, 1.4, P.darkWood);
    for (const dx of [-0.45, 0.45])
      for (const dz of [-0.35, 0.35])
        b.cyl(-11 + dx, 16.48, -12 + dz, 0.25, 0.03, P.brass);
    b.box(-4, 15.1, -6, 4.5, 2.1, 2, P.ivory, true);
    b.box(-4, 16.25, -6, 4.8, 0.18, 2.3, P.stone);
    b.box(3, 15.35, -6, 5.4, 0.22, 2.4, P.wood, true);
    for (const dx of [-2, 2])
      for (const dz of [-0.8, 0.8])
        b.box(3 + dx, 14.65, -6 + dz, 0.14, 1.3, 0.14, P.wood);
    for (let j = 0; j < 3; j++)
      for (const s of [-1, 1]) {
        const x = 1 + j * 2;
        b.box(x, 14.7, -6 + s * 2, 0.9, 0.15, 1, P.wood, true);
        b.box(x, 15.3, -6 + s * 2.4, 0.9, 1, 0.12, P.mint);
        b.cyl(x, 15.52, -6, 0.35, 0.04, P.ivory);
      }
    b.box(4, 16.1, -10, 0.2, 4.2, 8, P.ivory, true);
    b.box(9.5, 16.1, -8, 3, 4.2, 0.2, P.ivory, true);
    this.bath(7, 14, -12);
    // Open vaulted loggia with human-scale arcades.
    for (let i = 0; i < 5; i++) {
      const x = -20 + i * 8;
      this.b.arch(x + 4, 14, 20, 8, 5.8, 0.65, P.ivory);
      b.physics.addBox(x + 0.25, 16.8, 20, 0.6, 5.6, 0.65);
    }
    b.physics.addBox(20, 16.8, 20, 0.6, 5.6, 0.65);
    b.box(0, 19.8, 20, 41, 0.45, 1.2, P.stone);
    this.roof(0, 25.9, -2, 33, 25);
    b.box(-11, 27, -6, 2, 4, 2, P.ivory);
    b.box(-11, 29.1, -6, 2.5, 0.3, 2.5, P.stone);
    this.chair(-10, 14, 26);
    this.chair(-6, 14, 26);
    this.chair(9, 20, 14);
    this.chair(12, 20, 14);
    b.cyl(-8, 14.7, 27, 0.7, 0.1, P.stone);
    b.cyl(-8, 14.35, 27, 0.08, 0.7, P.wood);
    // Infinity pool: separate basin, coping and shader water.
    b.box(0, 11.9, 42, 28, 1, 15, P.cream);
    b.box(0, 12.48, 42, 26, 0.12, 13, P.water);
    b.physics.addFloor(0, 42, 26, 13, 12.55);
    for (const s of [-1, 1]) {
      b.box(s * 13.8, 13.2, 42, 0.6, 1.6, 15, P.ivory, true);
      b.box(0, 13.1, 42 + s * 7.2, 28, 1.4, 0.6, P.ivory, true);
    }
    // Walkable pool stair at the northwest corner.
    for (let i = 0; i < 6; i++) {
      b.box(-11, 13.8 - i * 0.22, 36.2 + i * 0.42, 3, 0.25, 0.45, P.cream);
      b.physics.addFloor(-11, 36.2 + i * 0.42, 3, 0.45, 13.925 - i * 0.22);
    }
    for (const s of [-1, 1]) {
      this.chair(s * 18, 14, 39);
      this.chair(s * 18, 14, 44);
    }
    for (const x of [-15, 0, 15]) {
      const light = new T.PointLight("#ffd69c", 0, 16, 2);
      light.position.set(x, 17, 17);
      this.root.add(light);
      this.lights.push(light);
      b.sphere(x, 16.8, 17, 0.2, P.brass);
    }
    for (const [x, yy, z] of [
      [-8, 18, 0],
      [2, 18, -6],
      [-8, 23, -8],
      [-8, 23, 7],
    ]) {
      const light = new T.PointLight("#ffd7a6", 0, 17, 2);
      light.position.set(x, yy, z);
      this.root.add(light);
      this.lights.push(light);
      b.cyl(x, yy + 0.35, z, 0.45, 0.4, P.linen, 0.2);
      b.cyl(x, yy + 0.9, z, 0.025, 0.7, P.brass);
    }
    const poolLight = new T.PointLight("#73e8e2", 0, 35, 2);
    poolLight.position.set(0, 15, 42);
    this.root.add(poolLight);
    this.lights.push(poolLight);
  }
  guest(x: number, z: number, angle: number, color: string) {
    const b = this.b,
      y = heightAt(x, z) + 0.15;
    b.box(x, y - 0.3, z, 16, 0.6, 13, P.stone);
    b.physics.addFloor(x, z, 16, 13, y);
    this.facade.wall(x,y,z+6,15.5,5,false,[{u:0,width:3.2,sill:0,height:4.3},{u:-4.5,width:2.3,sill:1,height:2.8},{u:4.5,width:2.3,sill:1,height:2.8}],color);
    this.facade.wall(x,y,z-6,15.5,5,false,[{u:0,width:3,sill:1,height:2.8}],color);
    this.window(x,y+2.4,z-6,3,2.8,false,-1);
    for(const sign of [-1,1]){
      this.facade.wall(x+sign*7.5,y,z,11.5,5,true,[{u:0,width:3,sill:1,height:2.8}],color);
      this.window(x+sign*7.5,y+2.4,z,3,2.8,true,sign);
      this.window(x+sign*4.5,y+2.4,z+6,2.3,2.8);
    }
    this.door(x,y,z+6);
    this.roof(x, y + 5, z, 16, 13);
    this.bed(x - 2, y, z - 2);
    b.box(x, y - 0.1, z + 10, 18, 0.2, 7, P.cream);
    b.physics.addFloor(x, z + 10, 18, 7, y);
    this.chair(x + 4, y, z + 10);
    for (const s of [-1, 1])
      b.cyl(x + s * 8, y + 2.3, z + 13, 0.18, 4.6, P.ivory);
    for (let i = 0; i < 10; i++)
      b.box(x - 8 + i * 1.75, y + 4.6, z + 10, 0.25, 0.25, 7, P.wood);
  }
  landscape() {
    const b = this.b;
    // A gently graded stone route from the beach to the villa courtyard.
    for (let i = 0; i < 80; i++) {
      const z = 30 + i * 1.4,
        x = 27 + Math.sin(i * 0.065) * 12,
        y = heightAt(x, z) + 0.08;
      b.box(x, y, z, 4.5, 0.15, 1.36, i % 3 ? P.cream : P.stone);
      // Continuous support across the 4 cm grout joint avoids camera bobbing.
      b.physics.addFloor(x, z, 4.5, 1.4, y + 0.075);
    }
    for (let i = 0; i < 40; i++) {
      const x = -27 - i * 1.0,
        z = 18 + Math.sin(i * 0.08) * 3,
        y = heightAt(x, z) + 0.08;
      b.box(x, y, z, 0.96, 0.15, 3.2, P.stone);
      b.physics.addFloor(x, z, 1, 3.2, y + 0.075);
    }
    // A private timber pier enters the quiet bay.
    const px = 44,
      start = 123,
      end = 190,
      py = 2.6;
    for (let i = 0; i < 100; i++) {
      const z = start + ((end - 5 - start) * (i + 0.5)) / 100;
      b.box(px, py - 0.14, z, 5, 0.28, (end - 5 - start) / 100 - 0.025, P.wood);
    }
    b.physics.addFloor(px, (start + end) / 2, 5, end - start, py);
    for (let z = start; z <= end; z += 9)
      for (const s of [-1, 1]) {
        b.cyl(px + s * 2.7, 0.8, z, 0.15, 6, P.darkWood);
        b.sphere(px + s * 2.7, 3.9, z, 0.22, P.wood);
      }
    b.box(px, py - 0.14, end - 2, 15, 0.28, 6, P.wood);
    b.physics.addFloor(px, end - 2, 15, 6, py);
    // Connect land and dock with a short visible ramp.
    const landY = heightAt(px, 113) + 0.1;
    for (let i = 0; i < 20; i++) {
      const t = i / 20;
      b.box(px, landY + (py - landY) * t, 113 + 10 * t, 5, 0.2, 0.55, P.wood);
    }
    b.physics.addRamp(px, 118, 5, 10, landY + 0.1, py);
    // Gazebo at the western headland, fully modelled with roof and seating.
    const gx = -108,
      gz = 37,
      gy = heightAt(gx, gz) + 0.2;
    b.cyl(gx, gy - 0.2, gz, 8, 0.4, P.stone, 8, 8);
    b.physics.addFloor(gx, gz, 12, 12, gy);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        x = gx + 6.5 * Math.cos(a),
        z = gz + 6.5 * Math.sin(a);
      b.cyl(x, gy + 2.6, z, 0.22, 5.2, P.ivory);
    }
    b.shape(
      new T.ConeGeometry(9, 3.4, 8),
      b.mat(P.roof),
      gx,
      gy + 6.7,
      gz,
      0,
      Math.PI / 8,
    );
    b.sphere(gx, gy + 8.5, gz, 0.25, P.brass);
    this.chair(gx, gy, gz);
    // Highest-point lookout and a continuous ridge trail.
    const lx = -57,
      lz = -63,
      ly = heightAt(lx, lz) + 0.25;
    b.cyl(lx, ly - 0.2, lz, 7, 0.4, P.stone, 7, 16);
    b.physics.addFloor(lx, lz, 10, 10, ly);
    for (let i = 0; i < 45; i++) {
      const t = i / 44,
        x = -20 - 37 * t,
        z = -20 - 43 * t,
        y = heightAt(x, z) + 0.08;
      b.box(x, y, z, 3.5, 0.15, 1.6, P.stone);
      b.physics.addFloor(x, z, 3.5, 1.6, y + 0.075);
    }
    this.railing(lx, ly, lz - 6, 9);
    this.chair(lx + 1, ly, lz);
    // Courtyard fountain, planters, and carefully spaced terrace trees.
    b.cyl(-30, 14.15, 27, 4, 0.6, P.stone, 4, 24);
    b.cyl(-30, 14.5, 27, 3.4, 0.1, P.water, 3.4, 24);
    b.cyl(-30, 15.2, 27, 0.5, 2, P.ivory);
    b.sphere(-30, 16.3, 27, 0.65, P.stone, 1, 0.4, 1);
    for (const x of [-21, 21])
      for (const z of [17, 30]) {
        b.cyl(x, 14.6, z, 0.9, 1.2, P.roof, 0.7);
        b.sphere(x, 15.5, z, 1.1, P.leaf, 1, 0.7, 1);
        for (let i = 0; i < 7; i++) {
          const a = i * 2.4;
          b.sphere(
            x + Math.cos(a) * 0.7,
            15.8 + Math.sin(i) * 0.3,
            z + Math.sin(a) * 0.7,
            0.23,
            P.pink,
          );
        }
      }
  }
  update(dt: number, night: number) {
    this.b.time.value += dt;
    for (const door of this.doors) {
      const target = door.open ? -Math.PI * 0.52 : 0;
      door.angle = T.MathUtils.damp(door.angle, target, 6, dt);
      door.hinge.rotation.y = door.angle;
      const c = door.collider;
      c.x = door.x - 1.35 + Math.cos(door.angle) * 1.35;
      c.z = door.z - Math.sin(door.angle) * 1.35;
      c.w = Math.abs(Math.cos(door.angle)) * 2.7 + 0.18;
      c.d = Math.abs(Math.sin(door.angle)) * 2.7 + 0.18;
    }
    for (let i = 0; i < this.lights.length; i++)
      this.lights[i].intensity =
        night * (i === this.lights.length - 1 ? 250 : 95);
  }
}
