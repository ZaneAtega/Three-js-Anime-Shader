uniform vec4 uQuat; uniform vec3 uScale; uniform float uFull,uParticle; uniform vec3 uOffset;
attribute vec2 aUv1;
varying vec2 vUv0,vUv1;
void main(){
  vUv0=uv; vUv1=aUv1;
  if(uFull>0.5){ gl_Position=vec4(position.xy,0.0,1.0); return; }
  // sparkle: offset from the black hole in view space, so it keeps facing the viewer like the black hole does
  if(uParticle>0.5){
    vec4 c=modelViewMatrix*vec4(0.0,0.0,0.0,1.0); c.xyz+=uOffset; c.xy+=position.xy*uScale.x;
    gl_Position=projectionMatrix*c; return;
  }
  // FBX (metres, Y flipped) -> Unreal centimetres
  vec3 p=position*vec3(100.0,-100.0,100.0)*uScale;
  p+=2.0*cross(uQuat.xyz,cross(uQuat.xyz,p)+uQuat.w*p);
  // Niagara CameraPlane facing: mesh +X toward the viewer, +Z up, -Y right
  vec4 mv=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);
  mv.xyz+=vec3(-p.y,p.z,p.x)*0.01;
  gl_Position=projectionMatrix*mv;
}