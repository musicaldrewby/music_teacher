// Software path for machines where school policy or device drivers disable
// WebGL. It projects the same 3D meshes and resolves occlusion per pixel.
import {Matrix4,Vector3,Color} from 'three'
const local=new Matrix4(),world=new Matrix4(),vp=new Matrix4(),screen=new Matrix4()
const vector=new Vector3(),base=new Color()
const norm=x=>Math.min(255,Math.max(0,x))
const unit=x=>Math.max(0,x)
function tri(buf,zbuf,width,height,A,i,j,k){
 const ax=A[i],ay=A[i+1],bx=A[j],by=A[j+1],cx=A[k],cy=A[k+1]
 const e0=bx-ax,e1=by-ay,f0=cx-ax,f1=cy-ay
 const area=e0*f1-f0*e1
 if(area>=-.001)return
 const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(width-1,Math.floor(Math.max(ax,bx,cx)))
 const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(height-1,Math.floor(Math.max(ay,by,cy)))
 if(x1<x0||y1<y0)return
 const a=f1/area,b=-f0/area,c=-e1/area,d=e0/area
 const z=A[i+2],dz0=A[j+2]-z,dz1=A[k+2]-z
 const ar=A[i+3],ag=A[i+4],ab=A[i+5]
 const br=A[j+3]-ar,bg=A[j+4]-ag,bb=A[j+5]-ab
 const cr=A[k+3]-ar,cg=A[k+4]-ag,cb=A[k+5]-ab
 for(let y=y0;y<=y1;y++){
  let u=(x0-ax)*a+(y-ay)*b,v=(x0-ax)*c+(y-ay)*d,p=y*width+x0
  for(let x=x0;x<=x1;x++,p++,u+=a,v+=c){
   if(u<-.0001||v<-.0001||u+v>1.0001)continue
   const depth=z+u*dz0+v*dz1
   if(depth>zbuf[p])continue
   zbuf[p]=depth
   buf[p]=0xff000000|(ab+u*bb+v*cb)<<16|(ag+u*bg+v*cg)<<8|(ar+u*br+v*cr)
  }
 }
}
export class Software{
 constructor(canvas){
  this.ctx=canvas.getContext('2d')
  this.canvas=canvas
  this.temp=new Float32Array(6*4096)
  this.shadowMap={}
  this.software=true
 }
 setClearColor(){}
 setPixelRatio(r){this.ratio=r}
 setSize(w,h){
  const r=Math.min(this.ratio,Math.sqrt(880000/(w*h)))
  const W=this.canvas.width=Math.max(1,Math.round(w*r)),H=this.canvas.height=Math.max(1,Math.round(h*r))
  this.frame=this.ctx.createImageData(W,H)
  this.rgba=new Uint32Array(this.frame.data.buffer);this.depth=new Float32Array(W*H)
 }
 render(scene,camera){
  const {width:w,height:h}=this.canvas
  scene.updateMatrixWorld()
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  this.rgba.fill(0);this.depth.fill(1e6)
  const key=scene.children.find(l=>l.isDirectionalLight).color
  const tintR=.75+key.r*.25,tintG=.75+key.g*.25,tintB=.75+key.b*.25
  const ortho=camera.isOrthographicCamera
  const pixels=h*camera.projectionMatrix.elements[5]*.5/(ortho?1:camera.position.length())
  for(let root of scene.children){
   if(!root.visible||!root.isGroup)continue
   for(let mesh of root.children){
    if(!mesh.isInstancedMesh||mesh.count===0)continue
    const g=mesh.geometry, P=g.attributes.position.array,N=g.attributes.normal.array,I=g.index?.array
    const light=mesh.material.isMeshBasicMaterial,verts=P.length/3
    if(verts*6>this.temp.length)this.temp=new Float32Array(6*verts)
    const points=this.temp
    for(let p=0;p<mesh.count;p++){
     mesh.getMatrixAt(p,local)
     world.multiplyMatrices(mesh.matrixWorld,local)
     screen.multiplyMatrices(vp,world)
     const m=screen.elements,n=world.elements
     mesh.getColorAt(p,base);base.convertLinearToSRGB()
     let red=base.r*255*tintR,green=base.g*255*tintG,blue=base.b*255*tintB
     const inv=1/Math.max(.001,Math.hypot(n[0],n[1],n[2]))
     for(let q=0,v=0;q<P.length;q+=3,v+=6){
      const x=P[q],y=P[q+1],z=P[q+2],depth=m[3]*x+m[7]*y+m[11]*z+m[15]
      points[v]=w*.5*(1+(m[0]*x+m[4]*y+m[8]*z+m[12])/depth)
      points[v+1]=h*.5*(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/depth)
      points[v+2]=ortho?m[2]*x+m[6]*y+m[10]*z+m[14]:depth
      if(light){points[v+3]=red;points[v+4]=green;points[v+5]=blue;continue}
      const u=N[q],r=N[q+1],t=N[q+2]
      const w1=n[0]*u+n[4]*r+n[8]*t,w2=n[1]*u+n[5]*r+n[9]*t,w3=n[2]*u+n[6]*r+n[10]*t
      const mult=ortho?1/(Math.sqrt(w1*w1+w2*w2+w3*w3)||1):inv
      const nx=w1*mult,ny=w2*mult,nz=w3*mult
      const sun=unit(-.48*nx+.73*ny+.48*nz)
      const fill=unit(.71*nx+.32*ny+.62*nz)
      const spec=unit(-.35*nx+.51*ny+.78*nz)**32*58
      const f=.53+.5*sun+.14*fill+.095*ny
      points[v+3]=norm(red*f+spec)
      points[v+4]=norm(green*(f+.012)+spec)
      points[v+5]=norm(blue*(f+.075)+spec+3)
     }
     const length=I?I.length:verts
     for(let h0=0;h0<length;h0+=3){
      const a=I?I[h0]:h0,b=I?I[h0+1]:h0+1,c=I?I[h0+2]:h0+2
      tri(this.rgba,this.depth,w,h,points,a*6,b*6,c*6)
     }
    }
   }
  }
  this.ctx.putImageData(this.frame,0,0)
  const ctx=this.ctx
  ctx.save()
  if(ortho){
   ctx.globalCompositeOperation='source-atop'
   for(const root of scene.children)if(root.visible&&root.isGroup)for(let mesh of root.children){
    if(!mesh.visible||!mesh.userData.footprint)continue
    vector.setFromMatrixPosition(mesh.matrixWorld).project(camera)
    let [sx,sy]=mesh.userData.footprint
    const r=pixels*sx*.53*root.matrixWorld.getMaxScaleOnAxis()
    ctx.save();ctx.translate((1+vector.x)*w/2,(1-vector.y)*h/2);ctx.scale(1,.55*sy/sx)
    const a=ctx.createRadialGradient(0,0,0,0,0,r)
    a.addColorStop(0,'rgba(16,37,95,.48)');a.addColorStop(1,'rgba(20,55,105,0)')
    ctx.fillStyle=a;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore()
   }
  }else{
  const center=vector.set(0,0,0).project(camera)
  const centerX=w*.5*(1+center.x),centerY=h*.5*(1-center.y)
  ctx.translate(centerX,centerY)
  ctx.scale(1,.06+Math.abs(Math.sin(camera.rotation.x)))
  const size=pixels*this.radius*.72
  const ambient=ctx.createRadialGradient(0,0,0,0,0,size)
  ambient.addColorStop(0,'rgba(4,24,60,.39)')
  ambient.addColorStop(1,'rgba(4,24,60,0)')
  ctx.globalCompositeOperation='source-atop'
  ctx.fillStyle=ambient;ctx.fillRect(-size,-size,2*size,2*size)
  }
  ctx.restore()
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  for(const root of scene.children)if(root.visible&&root.isGroup)for(let sprite of root.children){
   if(!sprite.isSprite||!sprite.visible)continue
   vector.setFromMatrixPosition(sprite.matrixWorld).project(camera)
   const sx=(1+vector.x)*w/2,sy=(1-vector.y)*h/2,r=pixels*sprite.scale.x*.58*root.matrixWorld.getMaxScaleOnAxis()
   if(!r)continue
   ctx.globalAlpha=Math.min(1,sprite.material.opacity*(ortho?.9:1.25))
   const light=ctx.createRadialGradient(sx,sy,0,sx,sy,r)
   light.addColorStop(0,'rgba(255,179,41,.57)');light.addColorStop(1,'rgba(255,179,41,0)')
   ctx.fillStyle=light;ctx.fillRect(sx-r,sy-r,r*2,r*2)
  }
  ctx.restore()
  ctx.save()
  ctx.globalCompositeOperation='destination-over'
  vector.set(0,ortho?-2.65:-1.37,0).project(camera)
  const x=(vector.x+1)*w/2,y=(1-vector.y)*h/2
  ctx.translate(x,y);ctx.scale(1,Math.sin(camera.rotation.x*-1)+.13)
  const radius=this.radius*pixels*(ortho?1.21:1.42)
  const shade=ctx.createRadialGradient(0,0,0,0,0,radius)
  shade.addColorStop(0,'rgba(2,14,53,.83)');shade.addColorStop(.66,'rgba(2,14,53,.53)');shade.addColorStop(1,'rgba(2,14,53,0)')
  ctx.fillStyle=shade;ctx.fillRect(-radius,-radius,2*radius,2*radius);ctx.restore()
 }
}
