import * as T from 'three';
import { random } from '../terrain/heightfield';
/** Seamless, seeded Fourier surface slopes. No external bitmap is required. */
export function surfaceNormals(){
  const size=256,data=new Uint8Array(size*size*4),rng=random(57191);
  const waves=Array.from({length:36},()=>{const a=rng()*Math.PI*2,k=3+rng()*25;return {x:Math.round(Math.cos(a)*k),z:Math.round(Math.sin(a)*k),phase:rng()*Math.PI*2,amplitude:0.024+rng()*0.027};});
  for(let z=0;z<size;z++)for(let x=0;x<size;x++){
    let dx=0,dz=0;
    for(const wave of waves){const f=(x*wave.x+z*wave.z)/size*Math.PI*2+wave.phase,c=Math.cos(f)*wave.amplitude;dx+=wave.x*c;dz+=wave.z*c;}
    const n=new T.Vector3(-dx,5,-dz).normalize(),i=(z*size+x)*4;data[i]=Math.round((n.x*0.5+0.5)*255);data[i+1]=Math.round((n.y*0.5+0.5)*255);data[i+2]=Math.round((n.z*0.5+0.5)*255);data[i+3]=255;
  }
  const texture=new T.DataTexture(data,size,size,T.RGBAFormat);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;texture.needsUpdate=true;return texture;
}
