"""Small deterministic source migration; the original source is in artifacts/revision-backup."""
from pathlib import Path
p=Path(__file__).resolve().parents[1]/'src/world/buildings/Architecture.ts'
s=p.read_text(encoding='utf-8')
s=s.replace('import type { Solid }', 'import { FacadeKit, type Opening } from "./FacadeKit";\nimport type { Solid }')
s=s.replace('  constructor(public b: Builder) {','  facade: FacadeKit;\n  constructor(public b: Builder) {\n    this.facade=new FacadeKit(b,this.root);')
start=s.index('  window(');end=s.index('  door(',start)
s=s[:start]+'''  window(x:number,y:number,z:number,w=3,h=2.8,side=false,outward=1){this.facade.window(x,y,z,w,h,side,outward);}
'''+s[end:]
start=s.index('    // Continuous two-storey shell');end=s.index('    // Upstairs slab',start)
s=s[:start]+'''    // Complete wall shells cut around finite windows and doors, without gaps.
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
'''+s[end:]
# Guest rooms use the same closed wall system, rather than windows pasted over full walls.
start=s.index('    for (const s of [-1, 1])',s.index('  guest('))
end=s.index('    this.roof(',start)
s=s[:start]+'''    this.facade.wall(x,y,z+6,15.5,5,false,[{u:0,width:3.2,sill:0,height:4.3},{u:-4.5,width:2.3,sill:1,height:2.8},{u:4.5,width:2.3,sill:1,height:2.8}],color);
    this.facade.wall(x,y,z-6,15.5,5,false,[{u:0,width:3,sill:1,height:2.8}],color);
    this.window(x,y+2.4,z-6,3,2.8,false,-1);
    for(const sign of [-1,1]){
      this.facade.wall(x+sign*7.5,y,z,11.5,5,true,[{u:0,width:3,sill:1,height:2.8}],color);
      this.window(x+sign*7.5,y+2.4,z,3,2.8,true,sign);
      this.window(x+sign*4.5,y+2.4,z+6,2.3,2.8);
    }
    this.door(x,y,z+6);
'''+s[end:]
p.write_text(s,encoding='utf-8')
print('Rebuilt villa and guest facades with explicit aperture partitions.')
