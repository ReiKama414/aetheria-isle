import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** Blender-authored, skinned character with five authored animation clips. */
export class Explorer {
  root=new T.Group();
  ready:Promise<void>;
  private mixer:T.AnimationMixer|null=null;
  private actions=new Map<string,T.AnimationAction>();
  private active='';
  private disposed=false;
  constructor(){
    this.root.name='Aetheria — rose-haired explorer';
    this.ready=new GLTFLoader().loadAsync('/models/aetheria-explorer.glb').then(gltf=>{
      if(this.disposed){gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});return;}
      const model=gltf.scene;
      model.rotation.y=Math.PI;
      model.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;if(o instanceof T.SkinnedMesh)o.frustumCulled=false;}});
      this.root.add(model);this.mixer=new T.AnimationMixer(model);
      for(const clip of gltf.animations)this.actions.set(clip.name,this.mixer.clipAction(clip));
      for(const name of ['Idle','Walk','Run','Jump','Sit'])if(!this.actions.has(name))throw new Error(`Character animation missing: ${name}`);
      this.play('Idle');this.mixer.update(0);
    });
  }
  private play(name:string){
    if(name===this.active)return;
    const next=this.actions.get(name);if(!next)return;
    const previous=this.actions.get(this.active);next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();
    if(previous)next.crossFadeFrom(previous,0.16,true);
    this.active=name;
  }
  update(_t:number,moving:boolean,running:boolean,jumping:boolean,seated=false,dt=1/60){
    this.play(seated?'Sit':jumping?'Jump':moving?(running?'Run':'Walk'):'Idle');this.mixer?.update(dt);
  }
  dispose(){this.disposed=true;this.mixer?.stopAllAction();if(this.mixer)this.mixer.uncacheRoot(this.mixer.getRoot());}
}
