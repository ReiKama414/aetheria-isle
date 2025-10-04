import * as T from "three";
import type { Quality } from "../../stores/useExperience";
import { surfaceNormals } from "./SurfaceNormals";
const vertex = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
uniform float uTime;
uniform float uPool;
uniform mat4 uReflectionMatrix;
varying vec3 vWorld;
varying vec3 vNormalW;
varying vec4 vReflection;
void wave(vec2 dir, float length, float steepness, float speed, inout vec3 p, inout vec3 tangent, inout vec3 binormal) {
  float k=6.283185/length;
  vec2 phasePoint=position.xz+vec2(sin(dot(position.xz,vec2(0.021,0.037))+uTime*0.07)*6.,cos(dot(position.xz,vec2(-0.031,0.019))+uTime*0.05)*5.);
  float f=k*(dot(dir,phasePoint)-speed*uTime);
  float a=steepness/k*(1.0-uPool*0.94);
  p.x+=dir.x*a*cos(f); p.y+=a*sin(f); p.z+=dir.y*a*cos(f);
  tangent+=vec3(-dir.x*dir.x*k*a*sin(f),dir.x*k*a*cos(f),-dir.x*dir.y*k*a*sin(f));
  binormal+=vec3(-dir.x*dir.y*k*a*sin(f),dir.y*k*a*cos(f),-dir.y*dir.y*k*a*sin(f));
}
void main(){
  vec3 p=position;
  vec3 tangent=vec3(1.,0.,0.), binormal=vec3(0.,0.,1.);
  wave(normalize(vec2(1.,0.28)),37.,0.12,3.5,p,tangent,binormal);
  wave(normalize(vec2(-0.6,1.)),17.,0.10,2.2,p,tangent,binormal);
  wave(normalize(vec2(0.3,1.)),8.6,0.075,1.6,p,tangent,binormal);
  wave(normalize(vec2(-1.,-0.6)),4.3,0.045,1.1,p,tangent,binormal);
  wave(normalize(vec2(0.7,-1.)),61.,0.035,2.9,p,tangent,binormal);
  wave(normalize(vec2(-0.8,0.3)),3.1,0.04,0.9,p,tangent,binormal);
  vec4 world=modelMatrix*vec4(p,1.);
  vWorld=world.xyz; vNormalW=normalize(cross(binormal,tangent));vReflection=uReflectionMatrix*world;
  gl_Position=projectionMatrix*viewMatrix*world;
  #include <logdepthbuf_vertex>
}`;
const fragment = /* glsl */ `
#include <logdepthbuf_pars_fragment>
uniform float uTime; uniform float uPool; uniform float uNight;
uniform sampler2D uDepth; uniform vec3 uSun; uniform vec3 uSky;
uniform sampler2D uSurfaceNormals;
uniform sampler2D uReflectionMap; uniform float uReflectionEnabled;
varying vec3 vWorld; varying vec3 vNormalW;
varying vec4 vReflection;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void normalWave(vec2 dir,float wavelength,float steepness,float speed,float footprint,inout vec3 tangent,inout vec3 binormal){
  vec2 phasePoint=vWorld.xz+vec2(sin(dot(vWorld.xz,vec2(0.021,0.037))+uTime*0.07)*6.,cos(dot(vWorld.xz,vec2(-0.031,0.019))+uTime*0.05)*5.);
  float k=6.283185/wavelength, f=k*(dot(dir,phasePoint)-speed*uTime);
  float amplitude=steepness*(1.-uPool*0.94)*(1.-smoothstep(wavelength*0.2,wavelength*0.8,footprint));
  float s=sin(f)*amplitude,c=cos(f)*amplitude;
  tangent+=vec3(-dir.x*dir.x*s,dir.x*c,-dir.x*dir.y*s);
  binormal+=vec3(-dir.x*dir.y*s,dir.y*c,-dir.y*dir.y*s);
}
void main(){
  #include <logdepthbuf_fragment>
  vec2 uv=vWorld.xz/600.+0.5;
  float bed=texture2D(uDepth,clamp(uv,0.,1.)).r;
  float depth=max(0.0,vWorld.y-bed);
  if(uPool>0.5) depth=1.6;
  float swell=sin(vWorld.x*0.39+vWorld.z*0.24-uTime*1.6)*0.25;
  float microA=sin(dot(vWorld.xz,vec2(1.6,2.1))+uTime*1.3+sin(vWorld.z*0.7+uTime)*0.65);
  float microB=sin(dot(vWorld.xz,vec2(-2.3,1.4))-uTime*1.1+sin(vWorld.x*0.9)*0.7);
  float footprint=max(length(dFdx(vWorld.xz)),length(dFdy(vWorld.xz)));
  float microFade=1.-smoothstep(0.2,1.2,footprint);
  vec3 tangent=vec3(1.,0.,0.),binormal=vec3(0.,0.,1.);
  normalWave(normalize(vec2(1.,0.28)),37.,0.12,3.5,footprint,tangent,binormal);
  normalWave(normalize(vec2(-0.6,1.)),17.,0.10,2.2,footprint,tangent,binormal);
  normalWave(normalize(vec2(0.3,1.)),8.6,0.075,1.6,footprint,tangent,binormal);
  normalWave(normalize(vec2(-1.,-0.6)),4.3,0.045,1.1,footprint,tangent,binormal);
  normalWave(normalize(vec2(0.7,-1.)),61.,0.035,2.9,footprint,tangent,binormal);
  normalWave(normalize(vec2(-0.8,0.3)),3.1,0.04,0.9,footprint,tangent,binormal);
  vec3 rippleA=texture2D(uSurfaceNormals,vWorld.xz*0.036+uTime*vec2(-0.011,0.007)).rgb*2.-1.;
  vec3 rippleB=texture2D(uSurfaceNormals,vWorld.xz*0.079+uTime*vec2(0.009,-0.005)).rgb*2.-1.;
  vec3 swellNormal=normalize(cross(binormal,tangent));
  vec2 ripple=(rippleA.xz*0.25+rippleB.xz*0.11)*(1.-uPool*0.85);
  vec3 n=normalize(vec3(swellNormal.x*0.48+ripple.x,1.,swellNormal.z*0.48+ripple.y)+vec3(microA*0.012,0.,microB*0.012)*microFade);
  vec3 view=normalize(cameraPosition-vWorld);
  float fresnel=0.025+0.975*pow(1.-max(dot(n,view),0.),5.);
  vec3 shallow=vec3(0.22,0.63,0.53), lagoon=vec3(0.018,0.31,0.34), deep=vec3(0.005,0.065,0.12);
  vec3 water=mix(shallow,lagoon,1.-exp(-depth*0.13)); water=mix(water,deep,1.-exp(-depth*0.055));
  if(uPool>0.5) water=vec3(0.12,0.52,0.53);
  vec3 reflected=reflect(-view,n);
  vec3 sky=mix(uSky*0.72,uSky*1.25,clamp(reflected.y,0.,1.));
  if(uReflectionEnabled>0.5&&vReflection.w>0.){vec2 reflectionUV=vReflection.xy/vReflection.w+n.xz*0.011; if(reflectionUV.x>0.&&reflectionUV.x<1.&&reflectionUV.y>0.&&reflectionUV.y<1.)sky=mix(sky,texture2D(uReflectionMap,reflectionUV).rgb,0.85);}
  water=mix(water,sky,fresnel*0.72);
  vec3 halfway=normalize(view+uSun);
  float sun=pow(max(dot(n,halfway),0.),260.);
  float glitter=pow(max(dot(n,halfway),0.),38.)*0.10;
  water+=(sun*1.7+glitter)*mix(vec3(1.0,0.89,0.65),vec3(0.35,0.5,0.8),uNight);
  float grains=noise(vWorld.xz*1.7+uTime*vec2(0.28,-0.32));
  float reach=1.4+sin(uTime*0.62+noise(vWorld.xz*0.045)*7.)*0.95;
  float shoreline=(1.-smoothstep(reach-0.8,reach+0.7,depth))*smoothstep(-0.1,0.45,depth);
  float foam=shoreline*smoothstep(0.24,0.74,grains+swell)*0.76*(1.-uPool);
  float crest=smoothstep(0.72,0.92,vWorld.y)*smoothstep(0.6,0.9,grains)*0.12*(1.-uPool);
  water=mix(water,vec3(0.86,0.94,0.87),clamp(foam+crest,0.,0.9));
  water*=mix(1.,0.22,uNight);
  if(cameraPosition.y < 0.25 && uPool<0.5) water=mix(water,vec3(0.02,0.31,0.34),0.6);
  float alpha=mix(0.44,0.98,1.-exp(-depth*0.19)); alpha=max(alpha,fresnel); alpha=mix(alpha,0.78,uPool);
  gl_FragColor=vec4(water,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export class Ocean {
  normals = surfaceNormals();
  mesh: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  pools: T.Mesh[] = [];
  uniforms;
  constructor(depth: T.DataTexture) {
    this.uniforms = {
      uTime: { value: 0 },
      uPool: { value: 0 },
      uNight: { value: 0 },
      uDepth: { value: depth },
      uSun: { value: new T.Vector3(-0.5, 0.7, 0.4) },
      uSky: { value: new T.Color("#b2d4d7") },
      uReflectionMap: { value: depth as T.Texture },
      uReflectionMatrix: { value: new T.Matrix4() },
      uReflectionEnabled: { value: 0 },
      uSurfaceNormals: { value: this.normals },
    };
    const material = new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
    });
    const g = new T.PlaneGeometry(4000, 4000, 260, 260);
    g.rotateX(-Math.PI / 2);
    // Concentrate vertices around shore while retaining a distant horizon.
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / 2000,
        z = p.getZ(i) / 2000;
      p.setX(i, Math.sign(x) * Math.pow(Math.abs(x), 2.5) * 2000);
      p.setZ(i, Math.sign(z) * Math.pow(Math.abs(z), 2.5) * 2000);
    }
    this.mesh = new T.Mesh(g, material);
    this.mesh.position.y = 0.3;
    this.mesh.renderOrder = 3;
    this.mesh.name = "Four-layer Gerstner ocean";
  }
  pool(x: number, y: number, z: number, w: number, d: number) {
    const g = new T.PlaneGeometry(w, d, 32, 24);
    g.rotateX(-Math.PI / 2);
    const m = this.mesh.material.clone();
    m.uniforms.uPool.value = 1;
    m.uniforms.uSurfaceNormals.value = this.normals;
    m.uniforms.uDepth.value = this.uniforms.uDepth.value;
    const mesh = new T.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.renderOrder = 4;
    this.pools.push(mesh);
    return mesh;
  }
  setQuality(q: Quality) {
    this.mesh.material.uniformsNeedUpdate = true;
  }
  update(t: number, sun: T.Vector3, sky: T.Color, night: number) {
    this.uniforms.uTime.value = t;
    this.uniforms.uSun.value.copy(sun);
    this.uniforms.uSky.value.copy(sky);
    this.uniforms.uNight.value = night;
    for (const p of this.pools) {
      const m = p.material as T.ShaderMaterial;
      m.uniforms.uTime.value = t;
      m.uniforms.uNight.value = night;
      m.uniforms.uSun.value.copy(sun);
      m.uniforms.uSky.value.copy(sky);
    }
  }
}
