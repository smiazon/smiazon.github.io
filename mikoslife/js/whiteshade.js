// A LITTLE GREY IN THE WHITE PEOPLE. 2026-12-28, the owner: "in mikos life the npcs are white and black border, they should have abit of defenition with gray, lets add abit".
// In the looks that paint them white (Nuit claire, Starry night, Minuit, Ligne claire by night) the drawn people and animals had only their black line. Two flat greys now, as if with the same pen:
// GA, a shade off white (hair, shoes, the neck under the chin, the side of the body and legs drawn in shade, an animal's patches), GB, deeper (the shade in the hair, thin lines: a collar, a placket, a pocket).
// The face stays clean. They are written into the figure mask's blue, under where its ink starts (chars2d.js F2_MASK), and core.js takes that much light off the white. Far off they go, the finest first.
export const FS_GREY=`#ifndef F2_OLD
mI=mI<0.3?0.:mI;{const float GA=0.12,GB=0.25;float sI=max(qs-W2.z,1e-4),px=max(fwidth(vG.x),fwidth(vG.y)),near=1.-step(0.0085,px),mid=1.-step(0.019,px),far=1.-step(0.034,px),g=0.;
  float sT=clamp((vT-0.6*step(0.47,vT))/0.35,0.,1.),vB=bb.w/max(cB,1e-3),sB=clamp((vB-0.6*step(0.47,vB))/0.35,0.,1.),sd=step(0.5,(kT*cT*sT+kB*cB*sB)/cov);
  if(vY.w>0.5){if(W0.y/sI>0.5)g=far*mix(GA,GB,sd*near);else if((W0.z+W0.w)/sI>0.5)g=GA*sd*mid;else if(W0.x/sI>0.5&&vG.y<0.055&&abs(vG.x)<0.06&&length(vG.xy-vec2(0.,0.155))>0.124)g=GA*mid;}
  else if(vE.w>0.5){vec2 p=vG.xy*BSC;g=GA*sd*mid;if(W2.x/sI>0.5)g=GA*far;if(W0.x/sI>0.5&&p.y>-0.05&&abs(p.x)<0.07)g=GA*mid;
    if(near>0.5){float k=0.;vec3 c=vec3(1.);if(vEp.x>0.5)detN(vEp.x,vec2(p.x/bodyW(p,vG.w),p.y),vG.w,px,step(0.5,(W0.y+W0.z)/sI)*step(mI,0.6),step(0.5,(W1.z+W1.w)/sI)*step(mI,0.6),0.,vec3(1.),vec3(1.),vec3(1.),c,k);
      float pt=vM.z,vw=vG.w;if(pt>0.5&&(W0.y+W0.z)/sI>0.5){float sx=vw>0.5?0.8:1.;
        if(bitf(pt,7.,4.)>8.5&&vw<1.5){vec2 q=vec2(p.x/sx,p.y),a=vec2(abs(q.x),q.y),b=abs(q-vec2(0.066,-0.165))-vec2(0.03,0.034);float d=min(min(sgS(a,vec2(0.05,-0.004),vec2(0.032,-0.078)),sgS(a,vec2(0.032,-0.078),vec2(0.004,-0.058))),sgS(q,vec2(0.004,-0.062),vec2(0.004,-0.44)));
          d=min(d,abs(length(max(b,0.))+min(max(b.x,b.y),0.)));k=max(k,step(d,max(0.0016,px*0.6)));}
        if(bitf(pt,11.,1.)>0.5&&abs(vw-2.)>0.5)k=max(k,step(sgS(p,vec2(0.09*(vw>0.5&&vw<3.5?0.7:1.),-0.03),vec2(-0.12*(vw>0.5&&vw<3.5?0.7:1.),-0.37)),0.011));}
      if(k>0.25&&mI<0.3)g=GB;}}
  else{g=GA*sd*mid;if(W0.z/sI>0.5)g=GA*far;}
  mI=max(mI,g);}
#endif
`;
/* the same for whoever stands in a shop's room (their mark in the picture's alpha, read back by rooms.js: (0.96-a)*2.2) */
export const RM_GREY='rmA=mI<0.01?1.:mI<0.28?0.96-mI/2.2:1.-0.5*mI;';
