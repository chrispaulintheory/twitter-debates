export function wave(){
  let paths='';
  for(let k of [0,1]){
    const color=k?'#ce5227':'#2555c9';
    for(let i=0;i<25;i++){
      const t=i/24;
      const d=k?`M 0 ${63+36*t} C 88 ${74-110*t} 113 ${88+145*t} 206 ${105+32*t} S 318 ${4-23*t} 420 ${88-27*t}`:
        `M 0 ${131-33*t} C 88 ${145+62*t} 123 ${-25-8*t} 216 ${82-25*t} S 319 ${208+3*t} 420 ${85+44*t}`;
      paths+=`<path d="${d}" stroke="${color}" stroke-width=".95" opacity=".8" fill="none"/>`;
    }
  }
  return `<svg id="wave" viewBox="0 0 420 200" aria-hidden="true">${paths}</svg>`;
}
