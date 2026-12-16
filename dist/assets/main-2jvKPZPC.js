import"./modulepreload-polyfill-BonPLR5H.js";import{C as e,E as t,S as n,T as r,_ as i,c as a,f as o,g as s,h as c,i as l,p as u,r as d,t as f,u as p,v as m,y as h}from"./three.module-CemrpPx3.js";var g=document.getElementById(`particle-sphere-canvas`);g&&function(g){let v=window.matchMedia?window.matchMedia(`(prefers-reduced-motion: reduce)`):null,y=v?v.matches:!1,b=window.innerWidth<=768?11e3:18e3,x=1.62,S=3.15,C=5.8,w;try{w=new f({canvas:g,antialias:!0,alpha:!0,powerPreference:`high-performance`})}catch{_(g);return}if(!w||!w.getContext()){_(g);return}let T=Math.min(window.devicePixelRatio||1,2);w.setPixelRatio(T),w.setClearColor(0,0);let E=new n,D=new c(38,1,.1,40);D.position.set(0,0,6.55);let O=new p;E.add(O);let k={uEnergy:{value:0}},ee=new s(5.4,5.4),te=new e({uniforms:k,transparent:!0,depthWrite:!1,blending:2,vertexShader:`
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,fragmentShader:`
            uniform float uEnergy;
            varying vec2 vUv;
            void main() {
                float d = length(vUv - vec2(0.5)) * 2.0;
                if (d > 1.0) discard;
                float core = exp(-d * d * 4.2);
                float outer = pow(max(0.0, 1.0 - d), 3.2) * 0.45;
                vec3 col = mix(vec3(0.09, 0.13, 0.28), vec3(0.13, 0.32, 0.44), core + uEnergy * 0.18);
                float boost = 1.0 + uEnergy * 0.22;
                gl_FragColor = vec4(col, (core * 0.16 + outer * 0.08) * boost);
            }
        `}),ne=new u(ee,te);ne.position.z=-.35,E.add(ne);function A(e,t,n){let r=Math.sin(e*1.18+Math.cos(t*1.32))*Math.cos(t*1.24+Math.sin(n*1.12))*Math.sin(n*1.28+Math.cos(e*1.06)),i=Math.sin(e*2.45-n*1.95+1.15)*Math.cos(t*2.55+e*1.72-.85),a=Math.cos(e*4.15+t*3.55-n*3.85+2.1)*Math.sin(n*4.25-t*3.15+.6);return r*.56+i*.3+a*.14}function re(e,t,n,r){let i=.08,a=(A(e+i,t,n)-A(e-i,t,n))/(2*i),o=(A(e,t+i,n)-A(e,t-i,n))/(2*i),s=(A(e,t,n+i)-A(e,t,n-i))/(2*i),c=t*s-n*o,l=n*a-e*s,u=e*o-t*a,d=Math.sqrt(c*c+l*l+u*u)||1,f=e+c/d*r,p=t+l/d*r,m=n+u/d*r,h=Math.sqrt(f*f+p*p+m*m)||1;return[f/h,p/h,m/h]}function j(e,t,n){return e+(t-e)*n}let M=new Float32Array(b*3),N=new Float32Array(b*3),P=new Float32Array(b*3),F=new Float32Array(b*3),ie=new Float32Array(b),I=new Float32Array(b),L=new Float32Array(b),ae=[.4,.33,.68],R=[.42,.69,.95],z=[.27,.79,.85],oe=[.78,.93,1],B=0;for(;B<b;){let e=Math.random()*2-1,t=Math.random()*Math.PI*2,n=Math.sqrt(Math.max(0,1-e*e)),r=n*Math.cos(t),i=n*Math.sin(t),a=e,o=Math.random(),s,c,l;if(o<.56){let e=2+Math.floor(Math.random()*5);for(let t=0;t<e;t++)[r,i,a]=re(r,i,a,.11);s=.89+(Math.random()-.35)*.14,c=.95+Math.random()**1.35*1.9,l=.26+Math.random()*.46}else if(o<.85){let e=A(r*2.1+1.4,i*2.1-.8,a*2.1+2.3);if(Math.random()>.62+.38*(e*.5+.5))continue;s=.34+Math.random()**.58*.56,c=.88+Math.random()*1.35,l=.12+Math.random()*.24}else[r,i,a]=re(r,i,a,.15),s=1.02+Math.random()**2.1*.22,c=.72+Math.random()*1.1,l=.1+Math.random()*.22;let u=A(r*1.35,i*1.35,a*1.35),d=A(r*2.85+3.4,i*2.85-2.1,a*2.85+1),f=x*(1+u*.155+d*.06)*s,p=B*3;M[p]=r*f,M[p+1]=i*f,M[p+2]=a*f;let m=A(r*1.7-1.1,i*1.7+2.4,a*1.7-.5)*.5+.5,h=Math.min(1,Math.max(0,(s-.34)/.82)),g,_,v;if(m<.34){let e=m/.34;g=j(ae[0],R[0],e),_=j(ae[1],R[1],e),v=j(ae[2],R[2],e)}else if(m<.8){let e=(m-.34)/.46;g=j(R[0],z[0],e),_=j(R[1],z[1],e),v=j(R[2],z[2],e)}else{let e=(m-.8)/.2;g=j(z[0],oe[0],e*.78),_=j(z[1],oe[1],e*.78),v=j(z[2],oe[2],e*.78)}let y=.65+.35*h;F[p]=g*y,F[p+1]=_*y,F[p+2]=v*y,ie[B]=c,I[B]=Math.random()*120,L[B]=l,B++}let V=new l;V.setAttribute(`position`,new d(M,3));let se=new d(N,3);se.setUsage(a),V.setAttribute(`aDisplacement`,se),V.setAttribute(`aColor`,new d(F,3)),V.setAttribute(`aSize`,new d(ie,1)),V.setAttribute(`aSeed`,new d(I,1)),V.setAttribute(`aAlpha`,new d(L,1));let H={uTime:{value:0},uPixelRatio:{value:T},uScale:{value:1}},ce=new e({uniforms:H,transparent:!0,depthWrite:!1,blending:2,vertexShader:`
            attribute vec3 aDisplacement;
            attribute vec3 aColor;
            attribute float aSize;
            attribute float aSeed;
            attribute float aAlpha;

            uniform float uTime;
            uniform float uPixelRatio;
            uniform float uScale;

            varying vec3 vColor;
            varying float vAlpha;
            varying float vBrightness;

            void main() {
                float t = uTime * 0.28 + aSeed;
                vec3 pNorm = normalize(position + vec3(0.0001));
                vec3 flowWave = vec3(
                    sin(t + position.y * 1.25 + position.z * 0.6),
                    cos(t * 0.85 + position.z * 1.20 - position.x * 0.55),
                    sin(t * 0.72 + position.x * 1.22 - position.y * 0.65)
                );
                vec3 tangentFlow = flowWave - pNorm * dot(flowWave, pNorm);
                float breath = sin(uTime * 0.38 + length(position) * 1.6) * 0.014;
                vec3 finalPos = position + tangentFlow * 0.042 + pNorm * breath + aDisplacement;

                vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);

                // Chiaroscuro 3D lighting: sculpted key crescent + cool back-rim + Fresnel edge
                vec3 viewNormal = normalize(normalMatrix * normalize(finalPos + vec3(0.0001)));
                vec3 keyLight = normalize(vec3(-0.54, 0.70, 0.46));
                vec3 rimLight = normalize(vec3(0.66, -0.34, -0.66));

                float keyDiff = pow(max(dot(viewNormal, keyLight), 0.0), 1.35);
                float backRim = pow(max(dot(viewNormal, rimLight), 0.0), 2.1) * 0.38;
                float fresnel = pow(1.0 - abs(viewNormal.z), 2.7) * 0.52;

                // Strong depth separation between front and rear hemispheres
                float depthFactor = smoothstep(-8.6, -4.5, mvPosition.z);
                float depthAtten = mix(0.14, 1.0, depthFactor);

                float shimmer = 0.84 + 0.16 * sin(uTime * (0.9 + fract(aSeed) * 1.3) + aSeed * 2.7);

                // Kinetic luminance & cool pale-ice shift when disturbed by the cursor
                float dispMag = length(aDisplacement);
                float kineticGlow = smoothstep(0.02, 0.42, dispMag);

                vec3 shadedBase = mix(aColor * vec3(0.86, 0.84, 1.08), aColor * vec3(1.04, 1.08, 1.12), keyDiff + fresnel * 0.5);
                vColor = mix(shadedBase, vec3(0.72, 0.94, 1.00), kineticGlow * 0.52);
                vBrightness = (0.20 + 0.88 * keyDiff + backRim + fresnel + kineticGlow * 0.62) * depthAtten * shimmer;
                vAlpha = aAlpha * mix(0.24, 0.92, depthFactor) * (1.0 + kineticGlow * 0.35);

                float distSize = aSize * (1.0 + kineticGlow * 0.35) * uPixelRatio * uScale * (24.5 / max(1.0, -mvPosition.z));
                gl_PointSize = clamp(distSize, 1.25, 8.6 * uPixelRatio);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,fragmentShader:`
            varying vec3 vColor;
            varying float vAlpha;
            varying float vBrightness;

            void main() {
                vec2 uv = gl_PointCoord - vec2(0.5);
                float d = length(uv) * 2.0;
                if (d > 1.0) discard;

                float core = exp(-d * d * 8.5) * 0.92;
                float halo = pow(1.0 - d, 2.8) * 0.26;
                float intensity = core + halo;

                vec3 lit = vColor * vBrightness;
                vec3 mapped = lit / (lit + vec3(0.68)) * 1.48;

                gl_FragColor = vec4(mapped, vAlpha * intensity);
            }
        `}),U=new i(V,ce);O.add(U);let le=new h,W=new r(999,999),G=new r(0,0),ue=new o,K=new m,de=new t,et=new r(0,0),q=new t,tt=new t,nt=new t,J=!1,rt=!1,Y=0,it=0,at=0,X=0,ot=!1,Z=!1,Q=null,st=0;function ct(){let e=g.clientWidth||640,t=g.clientHeight||560,n=Math.min(window.devicePixelRatio||1,2);w.setPixelRatio(n),w.setSize(e,t,!1),D.aspect=e/t,D.updateProjectionMatrix(),H.uPixelRatio.value=n,H.uScale.value=Math.max(.75,Math.min(1.15,Math.min(e,t)/540)),(!Z||y)&&w.render(E,D)}function lt(e){if(!Z)return;let t=g.getBoundingClientRect();if(t.width<=0||t.height<=0)return;let n=(e.clientX-t.left)/t.width*2-1,r=-((e.clientY-t.top)/t.height)*2+1;if(!(n>=-1.25&&n<=1.25&&r>=-1.25&&r<=1.25)){J&&$();return}W.x=n,W.y=r,J||G.copy(W),J=!0;let i=Math.max(-1,Math.min(1,n)),a=Math.max(-1,Math.min(1,r));at=i*.11,it=-a*.085}function $(){J=!1,rt=!1,it=0,at=0,X=0}window.addEventListener(`pointermove`,lt,{passive:!0}),g.addEventListener(`pointerdown`,lt,{passive:!0}),document.addEventListener(`mouseleave`,$,{passive:!0}),window.addEventListener(`pointerup`,e=>{e.pointerType===`touch`&&$()},{passive:!0}),window.addEventListener(`pointercancel`,$,{passive:!0}),window.addEventListener(`resize`,ct,{passive:!0}),ct();function ut(e){let t=!1,n=0,r=0,i=0,a=0,o=0,s=1,c=0,l=0,u=0,d=0,f=0;if(J&&!y){let t=1-Math.exp(-7.5*e);et.copy(G),G.x=j(G.x,W.x,t),G.y=j(G.y,W.y,t),U.updateMatrixWorld(),le.setFromCamera(G,D),ue.copy(U.matrixWorld).invert(),K.copy(le.ray).applyMatrix4(ue),n=K.origin.x,r=K.origin.y,i=K.origin.z,a=K.direction.x,o=K.direction.y,s=K.direction.z,c=-(n*a+r*o+i*s);let l=n*n+r*r+i*i-c*c,u=3.1916;if(l<u*u){let t=c;if(l<x*x&&(t=c-Math.sqrt(Math.max(0,x*x-l))),tt.copy(K.origin).addScaledVector(K.direction,t),de.copy(tt),rt&&e>0){le.setFromCamera(et,D),K.copy(le.ray).applyMatrix4(ue);let t=K.origin.x,n=K.origin.y,r=K.origin.z,i=K.direction.x,a=K.direction.y,o=K.direction.z,s=-(t*i+n*a+r*o),c=t*t+n*n+r*r-s*s,l=s;c<x*x&&(l=s-Math.sqrt(Math.max(0,x*x-c))),nt.copy(K.origin).addScaledVector(K.direction,l);let u=1/e,d=(de.x-nt.x)*u,f=(de.y-nt.y)*u,p=(de.z-nt.z)*u,m=1-Math.exp(-6.5*e);q.x=j(q.x,d,m),q.y=j(q.y,f,m),q.z=j(q.z,p,m);let h=q.lengthSq();h>20.25&&q.multiplyScalar(4.5/Math.sqrt(h))}rt=!0,f=1,X=Math.min(1,q.length()*.45)}else rt=!1,X=0}else X=0;if(f===0){let t=Math.exp(-4*e);q.multiplyScalar(t)}let p=1-Math.exp(-6.5*e);Y=j(Y,f,p);let m=q.lengthSq();if(Y>.005&&m>1e-5&&(l=q.x*C*Y,u=q.y*C*Y,d=q.z*C*Y,t=!0),!t&&!ot)return;let h=0;for(let f=0;f<b;f++){let p=f*3,m=N[p],g=N[p+1],_=N[p+2],v=P[p],y=P[p+1],b=P[p+2],x=-1.85*m-S*v,C=-1.85*g-S*y,w=-1.85*_-S*b;if(t){let e=M[p]+m,t=M[p+1]+g,f=M[p+2]+_,h=(e-n)*a+(t-r)*o+(f-i)*s,v=h-c;if(v<1.4){let c=e-(n+a*h),p=t-(r+o*h),y=f-(i+s*h),b=c*c+p*p+y*y;if(b<1.6384){let n=Math.sqrt(b),r=1-n/1.28,i=r*r*(3-2*r),h=Math.min(1,Math.max(0,(v+.2)/1.6)),S=i*(1-h*h*(3-2*h))*Y,T=Math.sqrt(e*e+t*t+f*f)||1,E=e/T,D=t/T,O=f/T,k=l*E+u*D+d*O,ee=l-E*k,te=u-D*k,ne=d-O*k,A=1/(n+.18),re=c*A,j=p*A,M=y*A,N=o*M-s*j,P=s*re-a*M,F=a*j-o*re,ie=Math.min(1,Math.sqrt(l*l+u*u+d*d)*.14),I=2.6*S*ie,L=1.4*S*ie,ae=m*m+g*g+_*_,R=Math.max(0,1-ae*2.6014568158168574);x+=(ee*S+N*I+E*L)*R,C+=(te*S+P*I+D*L)*R,w+=(ne*S+F*I+O*L)*R}}}v+=x*e,y+=C*e,b+=w*e,m+=v*e,g+=y*e,_+=b*e;let T=m*m+g*g+_*_;if(T>.3844){let e=.62/Math.sqrt(T);m*=e,g*=e,_*=e}N[p]=m,N[p+1]=g,N[p+2]=_,P[p]=v,P[p+1]=y,P[p+2]=b;let E=T+(v*v+y*y+b*b)*.01;E>h&&(h=E)}se.needsUpdate=!0,ot=h>1e-6}function dt(e){if(Q=null,!Z)return;let t=st?Math.min(.033,Math.max(.001,(e-st)/1e3)):1/60;if(st=e,!y){H.uTime.value+=t,U.rotation.y+=.055*t,U.rotation.x=Math.sin(H.uTime.value*.13)*.07;let e=1-Math.exp(-2.4*t);O.rotation.x=j(O.rotation.x,it,e),O.rotation.y=j(O.rotation.y,at,e),k.uEnergy.value=j(k.uEnergy.value,X,e),ut(t)}w.render(E,D),!y&&Z&&(Q=requestAnimationFrame(dt))}function en(){y?w.render(E,D):Q===null&&Z&&(st=0,Q=requestAnimationFrame(dt))}function tn(){Q!==null&&(cancelAnimationFrame(Q),Q=null),st=0}v&&typeof v.addEventListener==`function`&&v.addEventListener(`change`,e=>{(y=e.matches)?(tn(),w.render(E,D)):Z&&en()}),typeof IntersectionObserver<`u`?new IntersectionObserver(e=>{for(let t=0;t<e.length;t++)(Z=e[t].isIntersecting)?en():($(),tn())},{threshold:0}).observe(g):(Z=!0,en()),w.render(E,D)}(g);function _(e){let t=e.getContext(`2d`);if(!t)return;function n(){let n=e.clientWidth||640,r=e.clientHeight||560,i=Math.min(window.devicePixelRatio||1,2);e.width=n*i,e.height=r*i,t.setTransform(i,0,0,i,0,0),t.clearRect(0,0,n,r);let a=n*.5,o=r*.5,s=Math.min(n,r)*.28,c=[`rgba(69, 201, 217, `,`rgba(107, 176, 242, `,`rgba(102, 84, 173, `],l=9137,u=()=>(l=l*1664525+0x3c6ef35f>>>0)/4294967296;for(let e=0;e<2400;e++){let n=u()*Math.PI*2,r=u()*2-1,i=Math.sqrt(1-r*r),l=1+Math.sin(n*3+r*2)*.09+Math.cos(n*5-r*4)*.05,d=.42+u()**.65*.65,f=s*l*d,p=a+i*Math.cos(n)*f,m=o+r*f,h=(i*Math.sin(n)+1)*.5,g=.5+u()*1.2,_=(.08+h*.54).toFixed(3);t.fillStyle=c[e%c.length]+_+`)`,t.beginPath(),t.arc(p,m,g,0,Math.PI*2),t.fill()}}n(),window.addEventListener(`resize`,n,{passive:!0})}