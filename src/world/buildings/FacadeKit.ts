import * as T from 'three';
import { Builder,palette as P } from '../../utils/Builder';
import type { Solid } from '../../physics/CollisionWorld';
export type Opening={u:number;width:number;sill:number;height:number};
export type GlazedWindow={x:number;y:number;z:number;width:number;height:number;side:boolean;collider:Solid;mesh:T.Mesh};

/** Watertight wall partitions: the only voids are explicit door/window openings. */
export class FacadeKit {
  windows:GlazedWindow[]=[];
  glass=new T.MeshPhysicalMaterial({color:'#c1dedb',roughness:.09,metalness:0,transparent:true,opacity:.32,depthWrite:false,clearcoat:1,clearcoatRoughness:.07,ior:1.45,envMapIntensity:.8});
  constructor(public b:Builder,public root:T.Group){}
  wall(x:number,y:number,z:number,length:number,height:number,side:boolean,openings:Opening[],color:string=P.ivory,thickness=.5){
    const start=-length/2,end=length/2;
    const cuts=[start,end,...openings.flatMap(o=>[Math.max(start,o.u-o.width/2),Math.min(end,o.u+o.width/2)])].sort((a,b)=>a-b);
    for(let i=0;i<cuts.length-1;i++){
      const a=cuts[i],b=cuts[i+1];if(b-a<.0001)continue;const middle=(a+b)/2;
      const holes=openings.filter(o=>middle>o.u-o.width/2-.00001&&middle<o.u+o.width/2+.00001).sort((a,b)=>a.sill-b.sill);
      let bottom=0;
      for(const hole of [...holes,{sill:height,height:0}]){
        const top=Math.min(height,hole.sill);
        if(top>bottom+.0001)this.b.box(x+(side?0:middle),y+(bottom+top)/2,z+(side?middle:0),side?thickness:b-a,top-bottom,side?b-a:thickness,color,true);
        bottom=Math.max(bottom,hole.sill+hole.height);
      }
    }
  }
  window(x:number,y:number,z:number,w=3,h=2.8,side=false,outward=1){
    const b=this.b;
    const xy=(u:number,v:number,normal:number)=>new T.Vector3(x+(side?normal:u),y+v,z+(side?u:normal));
    const box=(u:number,v:number,normal:number,width:number,height:number,depth:number,color:string)=>{const p=xy(u,v,normal);b.box(p.x,p.y,p.z,side?depth:width,height,side?width:depth,color);};
    // The opaque reveal is outside the pane; no two faces share a plane.
    const face=outward*.31;
    for(const s of [-1,1])box(s*(w/2+.09),0,face,.18,h+.35,.2,P.ivory);
    for(const s of [-1,1])box(0,s*(h/2+.08),face,w+.35,.16,.25,P.ivory);
    for(const s of [-1,1])box(s*w/2,0,0,.08,h,.15,'#e5dfcb');
    for(const v of [-h/2,h/2])box(0,v,0,w,.08,.15,'#e5dfcb');
    box(0,0,0,.055,h,.13,'#e5dfcb');
    for(let row=1;row<4;row++)box(0,-h/2+h*row/4,0,w,.045,.13,'#e5dfcb');
    // Visible transparent glass plus a full-height, non-stepable solid collider.
    const geometry=new T.BoxGeometry(side?.04:w,h,side?w:.04);
    const mesh=new T.Mesh(geometry,this.glass);mesh.position.set(x,y,z);mesh.name='Glazed window — closed';mesh.renderOrder=2;mesh.castShadow=false;mesh.receiveShadow=false;this.root.add(mesh);
    const collider=b.physics.addBox(x,y,z,side?.28:w,h,side?w:.28);collider.stepable=false;
    this.windows.push({x,y,z,width:w,height:h,side,collider,mesh});
    for(const s of [-1,1]){
      const u=s*(w/2+.48);box(u,0,face,.55,h,.10,'#70958a');
      for(let row=0;row<9;row++)box(u,-h/2+.16+row*(h-.25)/9,face+outward*.065,.48,.052,.05,'#9eb7a4');
    }
    box(0,-h/2-.16,outward*.35,w+.7,.18,.7,P.stone);
    // A shallow masonry arch and triangular pediment supply the reference silhouette.
    const archPoints:T.Vector3[]=[];
    for(let i=0;i<=24;i++){const a=Math.PI*i/24;archPoints.push(xy(Math.cos(a)*(w/2+.15),h/2+.10+Math.sin(a)*.57,outward*.32));}
    b.shape(new T.TubeGeometry(new T.CatmullRomCurve3(archPoints),24,.075,6,false),b.mat(P.ivory),0,0,0);
  }
}
