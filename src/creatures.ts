type Brush = CanvasRenderingContext2D;
const circle = Math.PI * 2;
const ink = (h: number, l: number, a = 1) => `hsl(${h} 94% ${l}% / ${a})`;

export function paintJelly(g: Brush, x: number, y: number, size: number, hue: number, time: number, seed: number) {
  const beat = time * 2.45 + seed;
  const squeeze = ((1 + Math.cos(beat)) / 2) ** 3;
  const breadth = 1 - .19 * squeeze;
  const dome = .78 + .25 * squeeze;
  g.save();
  g.translate(x + size * .24 * Math.sin(time * .57 + seed), y - size * .24 * Math.sin(beat));
  g.rotate(-.16 + .17 * Math.sin(time * .62 + seed));
  g.scale(size, size);
  g.lineCap = 'round';
  // Distal points feel the thrust later than the attachment at the bell rim.
  for (let strand = 0; strand < 32; strand++) {
    const angle = strand * 2.39996 + seed;
    const root = Math.cos(angle) * .93;
    const depth = Math.sin(angle);
    const length = 1.65 + 1.85 * (.5 + .5 * Math.sin(strand * 5.18));
    g.beginPath();
    for (let joint = 0; joint <= 44; joint++) {
      const t = joint / 44;
      const bend = .34 * Math.sin(beat - 5*t + root) + .21 * Math.sin(9*t - time * 1.5 + angle);
      const xx = root * breadth * (1 - .49*t) + t * (bend + .48*Math.sin(time*.6 + seed - 2*t));
      const yy = depth*.12 + length*t + .11*t*Math.cos(beat - 6*t + root);
      if (!joint) g.moveTo(xx, yy); else g.lineTo(xx, yy);
    }
    g.strokeStyle = ink(hue + root*48, 71, .35 + .21*depth);
    g.lineWidth = .009 + .006*(depth+1);
    g.stroke();
  }
  // Oral arms twist into pleats around a translucent central ribbon.
  for (let arm = 0; arm < 4; arm++) {
    const phase = seed + arm*1.83;
    const length = 1.72 + .33*Math.cos(phase);
    g.beginPath();
    for (let side = 0; side < 2; side++) {
      for (let j = 0; j <= 56; j++) {
        const t = side ? 1-j/56 : j/56;
        const axis = (arm-1.5)*.24*breadth + t*.33*Math.sin(beat-4*t+phase);
        const fold = Math.sin(33*t-time*2+phase);
        const edge = (1-t)**.65 * (.045+.125*(1+fold)/2);
        const xx = axis + (side ? -edge : edge);
        const yy = length*t+.06*Math.sin(beat-5*t+phase)*t;
        if (!j && !side) g.moveTo(xx,yy); else g.lineTo(xx,yy);
      }
    }
    g.closePath(); g.fillStyle = ink(hue+arm*14, 63, .28); g.fill();
    g.lineWidth = .015; g.strokeStyle = ink(hue+28, 83, .67); g.stroke();
  }
  g.scale(breadth,dome);
  const bell = new Path2D();
  bell.moveTo(-1,0);
  bell.bezierCurveTo(-.99,-1.23,.84,-1.55,1,0);
  for (let k=0;k<12;k++) {
    const xx = 1-k/6;
    const rim = (v:number) => .18*(1-v*v);
    bell.quadraticCurveTo(xx-1/12,rim(xx-1/12)+.09,xx-1/6,rim(xx-1/6));
  }
  bell.closePath();
  const glass = g.createRadialGradient(-.26,-.66,.025,.02,-.26,1.08);
  glass.addColorStop(0,ink(hue+82,91,.94)); glass.addColorStop(.21,ink(hue+35,69,.79));
  glass.addColorStop(.55,ink(hue-10,46,.55)); glass.addColorStop(.83,ink(hue+18,26,.73));
  glass.addColorStop(1,ink(hue+62,83,.93));
  g.fillStyle=glass; g.fill(bell);
  g.save(); g.clip(bell);
  for(let rib=-6;rib<=6;rib++) {
    const end=rib/6;
    g.beginPath(); g.moveTo(-.13,-1);
    g.bezierCurveTo(end*.7,-1.04,end*1.27,-.28,end,.23);
    g.strokeStyle=ink(hue+46,88,.43); g.lineWidth=.014; g.stroke();
  }
  for(let n=0;n<74;n++) {
    const xx=Math.sin(n*46.1)*.98, yy=-.85+1.07*((n*.61803)%1);
    g.beginPath(); g.arc(xx,yy,.008+.012*((n*.732)%1),0,circle);
    g.fillStyle=ink(hue+65,90,.5); g.fill();
  }
  for(let lobe=0;lobe<4;lobe++) {
    const angle=lobe*Math.PI/2+.5;
    g.beginPath(); g.ellipse(.26*Math.cos(angle),-.27+.14*Math.sin(angle),.15,.077,angle*.35,0,circle);
    g.strokeStyle=ink(hue+72,84,.8); g.lineWidth=.028; g.stroke();
  }
  g.restore(); g.lineWidth=.024; g.strokeStyle=ink(hue+60,85,.93); g.stroke(bell);
  g.beginPath(); g.ellipse(0,.01,1,.13,0,Math.PI,circle);
  g.lineWidth=.023; g.strokeStyle=ink(hue-22,82,.66); g.stroke(); g.restore();
}

export function paintFish(g: Brush, kind: number, hue: number, phase: number) {
  const deep = [ .37, .65, .255 ][kind]!;
  const sway = .21*Math.sin(phase);
  g.lineWidth=.021;
  // Rays run from the caudal peduncle to the moving trailing edge of the fin.
  function fin(rootX:number, rootY:number, edge:(t:number)=>[number,number], h:number) {
    const membrane = new Path2D();
    membrane.moveTo(rootX,rootY);
    const rays = new Path2D();
    for(let i=0;i<=24;i++) {
      const [x,y]=edge(i/24);
      membrane.lineTo(x,y);
      if(i%2===0) { rays.moveTo(rootX,rootY); rays.quadraticCurveTo((rootX+x)/2,(rootY+y)/2+.05,x,y); }
    }
    membrane.closePath(); g.fillStyle=ink(h,58,.38); g.fill(membrane);
    g.strokeStyle=ink(h+28,76,.77); g.stroke(membrane);
    g.lineWidth=.013; g.strokeStyle=ink(h+42,83,.53); g.stroke(rays);
  }
  fin(-.6,0,t=>{
    const fan=Math.sin(Math.PI*t);
    const reach=kind===0 ? 1.32+.34*fan : 1.62-.51*fan;
    return [-reach,(t-.5)*(kind===2?.86:1.26)+sway+.05*Math.sin(phase+9*t)];
  },hue+24);
  for(const sign of [-1,1]) {
    fin(.23,sign*deep*.66,t=>[-.65+t*.99,sign*(deep*(.45+.53*Math.sin(Math.PI*t))+(1-t)**2*(kind===1?.83:.28))+.045*Math.sin(phase+3*t)*(1-t)],hue-25);
  }
  const body=new Path2D();
  body.moveTo(.98,.015); body.bezierCurveTo(.8,-.10,.66,-deep*1.3,.14,-deep);
  body.bezierCurveTo(-.36,-deep*1.06,-.48,-.10,-.78,-.065);
  body.lineTo(-.78,.07); body.bezierCurveTo(-.5,.075,-.28,deep*1.18,.19,deep);
  body.quadraticCurveTo(.69,deep,.98,.015); body.closePath();
  const skin=g.createLinearGradient(-.12,-deep,.12,deep);
  skin.addColorStop(0,ink(hue+45,82)); skin.addColorStop(.22,ink(hue,47));
  skin.addColorStop(.55,ink(hue-32,29)); skin.addColorStop(.8,ink(hue+22,58)); skin.addColorStop(1,ink(hue+66,83));
  g.fillStyle=skin; g.fill(body); g.save(); g.clip(body);
  for(let band=0;band<5;band++) {
    const x=-.6+band*.26;
    g.beginPath(); g.moveTo(x,-deep); g.quadraticCurveTo(x+.31,0,x-.12,deep);
    g.strokeStyle=ink(hue+88,kind===1?80:18,.74); g.lineWidth=kind===2?.027:.085; g.stroke();
  }
  g.beginPath();
  for(let row=-2;row<=2;row++) for(let col=0;col<8;col++) {
    const x=-.59+col*.132+(row%2)*.05,y=row*deep*.32;
    g.moveTo(x,y-.05); g.quadraticCurveTo(x+.105,y,x,y+.05);
  }
  g.strokeStyle=ink(hue+60,92,.53); g.lineWidth=.019; g.stroke(); g.restore();
  g.strokeStyle=ink(hue+22,78,.88); g.lineWidth=.024; g.stroke(body);
  g.beginPath(); g.moveTo(.44,-deep*.67); g.quadraticCurveTo(.16,0,.4,deep*.71);
  g.strokeStyle=ink(hue+65,87); g.stroke();
  fin(.29,.05,t=>[-.27+.38*t,.15+.17*Math.sin(Math.PI*t)+.06*Math.sin(phase)],hue+48);
  for(const [r,fill] of [[.105,ink(hue+68,78)],[.071,'#061322']] as const) {
    g.beginPath(); g.arc(.64,-deep*.27,r,0,circle); g.fillStyle=fill; g.fill();
  }
  g.beginPath(); g.arc(.668,-deep*.27-.025,.024,0,circle); g.fillStyle='white'; g.fill();
}
