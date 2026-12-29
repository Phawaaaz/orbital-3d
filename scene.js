import * as T from "three";
const canvas = document.querySelector("canvas");
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
camera.position.z = 10;
const load = new T.TextureLoader();
const map = (file) => load.load("/maps/" + file);
const ringMap = map("saturn_ring_alpha.png");
const sky = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    uniforms: { sky: { value: map("stars_milky_way.jpg") } },
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.999,1.);}`,
    fragmentShader: `varying vec2 v;uniform sampler2D sky;
void main(){
vec2 p=v-.5;vec3 dust=texture2D(sky,vec2(.47+p.x*.58,.49+p.y*.48-p.x*.35)).rgb;
float haze=exp(-6.*dot(p-vec2(.28,.08),p-vec2(.28,.08)));
gl_FragColor=vec4(vec3(.009,.015,.031)+haze*vec3(.044,.063,.092)+dust*vec3(.38,.46,.61)*(.38+.7*v.x),1.);}`,
  }),
);
scene.add(sky);
const stars = new T.Group();
scene.add(stars);
for (let i = 0; i < 3; i++) {
  const pts = [];
  for (let j = 0; j < [5000, 800, 100][i]; j++)
    pts.push(Math.random() * 6 - 3, Math.random() * 3 - 1.5, -3);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  stars.add(
    new T.Points(
      g,
      new T.PointsMaterial({
        color: 0xdce8ff,
        size: [0.0014, 0.002, 0.003][i],
        transparent: true,
        opacity: [0.32, 0.56, 0.91][i],
      }),
    ),
  );
}
const world = new T.Group();
scene.add(world);
const common = `
varying vec3 n,p;varying vec2 v;
uniform sampler2D rings;
uniform vec3 axis;
const vec3 L=vec3(-.83,.54,.11);
`;
const vertexShader = `varying vec3 n,p;varying vec2 v;
void main(){n=normalMatrix*normal;p=mat3(modelMatrix)*position/length(modelMatrix[0].xyz);v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const uniforms = {
  rings: { value: ringMap },
  axis: { value: new T.Vector3() },
  surface: { value: null },
  saturn: { value: false },
  tint: { value: new T.Vector3() },
};
const globe = new T.Mesh(
  new T.SphereGeometry(1, 160, 120),
  new T.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader:
      common +
      `
uniform sampler2D surface;uniform bool saturn;uniform vec3 tint;
void main(){
vec3 N=normalize(n);float sun=dot(N,L);
float rim=1.-max(0.,N.z);
vec3 base=texture2D(surface,v).rgb;
if(saturn)base=(base-.57)*1.56+.52;
float d=pow(smoothstep(-.23,1.,sun),.39);
float t=-dot(p,axis)/dot(axis,L);
float r=(length(p+L*t)-1.08)/1.31;
if(saturn&&t>0.&&r>0.&&r<1.)d*=1.-.72*texture2D(rings,vec2(r,.5)).a;
vec3 color=base*(d*vec3(1.16,1.12,1.09)+vec3(.018,.026,.053));
color+=tint*pow(rim,3.)*(.08+.6*d);
gl_FragColor=vec4(color,1.);
}`,
  }),
);
const ring = new T.Mesh(
  new T.RingGeometry(1.08, 2.39, 512).rotateX(-Math.PI / 2),
  new T.ShaderMaterial({
    uniforms,
    vertexShader,
    transparent: true,
    side: T.DoubleSide,
    fragmentShader:
      common +
      `
void main(){
float r=(length(p)-1.08)/1.31;
vec4 ice=texture2D(rings,vec2(r,.5));
float lit=smoothstep(.96,1.02,length(p+max(0.,-dot(p,L))*L));
vec3 c=(ice.rgb*1.55+vec3(.10,.075,.055))*(.12+.88*lit);
gl_FragColor=vec4(c,ice.a);
}`,
  }),
);
world.add(globe, ring);
let index,
  scale,
  x,
  y,
  dragX = 0,
  dragY = 0,
  time = 0,
  mobile;
const textures = {};
export function select(i, file, color) {
  index = i;
  ring.visible = uniforms.saturn.value = i === 5;
  uniforms.surface.value = textures[file] ??= map(file + ".jpg");
  uniforms.tint.value.fromArray(color);
  dragX = dragY = 0;
}
export function resize() {
  const a = innerWidth / innerHeight;
  mobile = a <= 1;
  camera.left = -a;
  camera.right = a;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  stars.scale.x = Math.max(1, a / 2.5);
  x = mobile ? 0 : a * 0.39;
  y = mobile ? 0.39 : 0.015;
  scale = mobile ? Math.min(0.344, a * 0.55) : Math.min(0.64, a * 0.355);
}
resize();
export function rotate(dx, dy) {
  dragX += dx * 0.009;
  dragY = Math.max(-1.35, Math.min(1.35, dragY + dy * 0.006));
}
export function render(dt, travel, px, py) {
  time += dt;
  stars.position.set(px * 0.018, py * 0.018 + Math.sin(time * 0.11) * 0.008, 0);
  world.position.set(
    x + px * 0.018,
    y + py * 0.018 + Math.sin(time * 0.42) * 0.009 + travel * 1.8,
    0,
  );
  world.scale.setScalar(scale * (1 - Math.abs(travel) * 0.55));
  world.rotation.set(
    (index === 5 ? 0.275 : 0.06) + dragY + 0.048 * Math.sin(time * 0.43),
    0,
    (index === 5 ? 0.39 : 0.22) + 0.065 * Math.sin(time * 0.32) + travel * 0.4,
    "ZXY",
  );
  globe.rotation.y = time * 0.066 + dragX;
  uniforms.axis.value.set(0, 1, 0).applyQuaternion(world.quaternion);
  renderer.render(scene, camera);
}
