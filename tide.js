import * as T from 'three';
import { tau, canvasMap } from './art-mesh.js';
import { mulberry32 } from './logic.js';
const { cos, sin, hypot } = Math;
export function tide(water, reduced) {
  const time = { value: 0 };
  const glints = canvasMap(512, (c, n) => {
    const r = mulberry32(101);
    c.fillStyle = '#000';
    c.fillRect(0, 0, n, n);
    c.lineCap = 'round';
    for (let i = 0; i < 490; i++) {
      const x = n * r(),
        y = n * r(),
        s = 2 + 16 * r();
      c.lineWidth = 0.9 + r() * 3.3;
      c.strokeStyle = i % 10 ? '#666666' : '#ffffff';
      for (const start of [x, x - 512]) {
        c.beginPath();
        c.moveTo(start, y);
        c.quadraticCurveTo(start + s * 0.5, y + 2.5, start + s, y);
        c.stroke();
        if (i % 10 === 0) {
          c.beginPath();
          c.moveTo(start + s * 0.55, y - 4);
          c.lineTo(start + s * 0.55, y + 5);
          c.stroke();
        }
      }
    }
  });
  const mesh = new T.PlaneGeometry(2, 2, 152, 152),
    pos = mesh.attributes.position;
  function span(v) {
    const t = Math.abs(v);
    return Math.sign(v) * (t * 55 + Math.pow(t, 12) * 237);
  }
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, span(pos.getX(i)), span(pos.getY(i)), 0);
  water.geometry.dispose();
  water.geometry = mesh;
  water.material.roughness = 0.65;
  water.material.onBeforeCompile = (shader) => {
    shader.uniforms.seaTime = time;
    shader.uniforms.flecks = { value: glints };
    shader.vertexShader =
      'uniform float seaTime; varying vec2 coast;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        [
          '#include <begin_vertex>',
          'coast=position.xy;',
          'transformed.z+=.025*sin(position.x*1.68+position.y*2.7+seaTime)+.019*sin(position.y*3.6+position.x*.38-seaTime*.79);',
        ].join('\n'),
      );
    shader.fragmentShader =
      'uniform float seaTime; uniform sampler2D flecks; varying vec2 coast;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          [
            'vec2 uvSea=coast;float st=seaTime*.64;',
            'float dSea=length(uvSea);float shadeSea=smoothstep(20.,56.,dSea+1.85*sin(uvSea.x*.48));',
            'float bend=sin(uvSea.x*.75+uvSea.y*.52+st*.36)+.66*sin(uvSea.y*1.14-uvSea.x*.41+st*.57);',
            'float bands=sin(uvSea.y*1.12+1.74*bend+st)*.81+sin(uvSea.x*1.04+uvSea.y*3.46-st+1.3*bend)*.74+.41*sin(uvSea.x*2.-st+uvSea.y*1.6+bend);',
            'vec2 g=vec2(uvSea.x*.092,uvSea.y*.115)+vec2(.011*sin(uvSea.y*1.5-st),.004*sin(uvSea.x*2.3-st));',
            'float f=texture2D(flecks,g+vec2(st*.009,st*.004)).r;',
            'float shimmer=.66+.34*sin(uvSea.y*4.32+st*2.71);',
            'vec3 tint=mix(vec3(.124,.814,.892),vec3(.083,.467,.915),shadeSea);',
            'tint+=vec3(.025,.046,.034)*bands+vec3(.74,.8,.68)*f*shimmer;',
            'tint+=vec3(.14,.18,.12)*smoothstep(1.46,1.92,bands);',
            'diffuseColor.rgb*=tint;',
          ].join('\n'),
        )
        .replace(
          '#include <fog_fragment>',
          [
            '#ifdef USE_FOG',
            'float mist=smoothstep(max(14.,fogNear),max(86.,fogFar),vFogDepth);',
            'gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,mist*.81);',
            '#endif',
          ].join('\n'),
        );
  };
  return (t) => {
    time.value = reduced ? 0 : t;
  };
}
export function coast(island, rocks, foam) {
  const { local, group } = island,
    r = mulberry32(597 + island.index);
  const pos = [],
    col = [],
    index = [];
  const tint = [0x85eee0, 0x94f3db, 0xf8ffed, 0xf6ffff, 0x8feadd, 0xadfff7].map((x) => new T.Color(x));
  for (let i = 0; i < local.length; i++) {
    const p = local[i],
      q = local[(i + 1) % local.length],
      n = Math.ceil(hypot(p.x - q.x, p.z - q.z) * 7);
    for (let j = 0; j < n; j++) {
      const x = p.x + ((q.x - p.x) * j) / n,
        z = p.z + ((q.z - p.z) * j) / n;
      const ux = x / hypot(x, z),
        uz = z / hypot(x, z);
      const m = 0.15 + 0.064 * sin(x * 3.8 + z * 5) + 0.029 * sin(z * 11 + x * 4),
        f = 0.033 + 0.025 * sin(x * 5 - z * 4);
      const widths = [-0.16, m * 0.57, m, m + f, m + f + 0.04, m + f + 0.47];
      for (let k = 0; k < 6; k++) {
        pos.push(x * 1.08 + widths[k] * ux, 0.055 + 0.0009 * island.index, z * 1.08 + widths[k] * uz);
        col.push(...tint[k].toArray(), [0.83, 0.63, 0.93, 0.94, 0.51, 0][k]);
      }
      if (r() < 0.117) {
        const w = m + 0.12 + 0.25 * r(),
          s = 0.013 + r() * 0.037;
        rocks.ball(0xf2fff0, 1.08 * x + w * ux, 0.061, 1.08 * z + w * uz, s, 0.015, s, 5);
      }
    }
    for (let j = 0; j < 3; j++) {
      const frac = r(),
        x = (p.x + (q.x - p.x) * frac) * 1.055,
        z = (p.z + (q.z - p.z) * frac) * 1.055;
      const h = 0.054 + r() * 0.079;
      rocks.ball([0xffdaad, 0xdba279, 0xe6b791][j], x, 0.297, z, h * 1.38, h * 0.7, h, 7);
      if (j === 1)
        for (let a = -1; a < 2; a++)
          rocks.ball(a === 0 ? 0x35955f : 0x83b945, x + a * 0.048, 0.385, z, 0.044, 0.112, 0.032, 6, [0, 0.3, -a * 0.55]);
      if (j === 0)
        for (let a = 0; a < 5; a++)
          rocks.ball(0xff9064, x + 0.053 * cos((a * tau) / 5), 0.32, z + 0.053 * sin((a * tau) / 5), 0.072, 0.024, 0.029, 6, [
            0,
            (-a * tau) / 5,
            0,
          ]);
    }
  }
  for (let i = 0; i < pos.length / 3; i += 6) {
    const j = (i + 6) % (pos.length / 3);
    for (let k = 0; k < 5; k++) index.push(i + k, j + k, i + k + 1, j + k, j + k + 1, i + k + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 4));
  g.setIndex(index);
  const fringe = new T.Mesh(g, foam);
  fringe.name = 'Porcelain foam';
  fringe.renderOrder = 1;
  group.add(fringe);
  island.terrain.add(fringe);
}
