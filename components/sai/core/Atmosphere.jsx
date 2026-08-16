import React from 'react';

// La identidad del sistema. Una atmósfera por superficie, nunca dos en el mismo cuadro.
// Capa 1: dominante girada 8–16° y escalada más allá del cuadro.
// Capa 2: secundaria entrando por la orilla opuesta al 62–72%.
// Capa 3: blanca, comparativamente nítida — es lo que hace que se lea vidrio y no pintura.
const RECETAS = {
  aurora: { dom: '#C6D9FF', sec: '#DDD2F8', capas: [
    { pos: { left: '-5%', top: '-10%', width: '85%', height: '85%' }, g: 'linear-gradient(125deg,#C6D9FF,#DCE8FF 60%,rgba(255,255,255,0))', blur: 150, op: .9, rot: -15 },
    { pos: { right: '-10%', top: '5%', width: '65%', height: '75%' }, g: 'linear-gradient(205deg,#DDD2F8,rgba(255,255,255,0) 72%)', blur: 175, op: .7, rot: 11 },
    { pos: { left: '25%', bottom: '-25%', width: '70%', height: '60%' }, g: 'linear-gradient(0deg,#EAF1FF,rgba(255,255,255,0) 80%)', blur: 160, op: .6 },
    { pos: { left: '30%', top: '-15%', width: '45%', height: '80%' }, g: 'linear-gradient(150deg,#FFFFFF,rgba(255,255,255,0))', blur: 110, op: .85 }] },
  pulse: { dom: '#CFE6F7', sec: '#F6DEE4', capas: [
    { pos: { right: '-8%', top: '-12%', width: '85%', height: '85%' }, g: 'linear-gradient(215deg,#CFE6F7,#E2F0FA 58%,rgba(255,255,255,0))', blur: 155, op: .9, rot: 14 },
    { pos: { left: '-12%', top: '10%', width: '60%', height: '70%' }, g: 'linear-gradient(140deg,#F6DEE4,rgba(255,255,255,0) 74%)', blur: 185, op: .66, rot: -10 },
    { pos: { left: '15%', bottom: '-22%', width: '75%', height: '55%' }, g: 'linear-gradient(0deg,#EDF4FA,rgba(255,255,255,0) 82%)', blur: 165, op: .58 }] },
  neuron: { dom: '#D5D3F9', sec: '#C9E6F5', capas: [
    { pos: { left: '-15%', top: '-8%', width: '90%', height: '90%' }, g: 'linear-gradient(105deg,#D5D3F9,#E4E2FC 62%,rgba(255,255,255,0))', blur: 170, op: .9, rot: -8 },
    { pos: { right: '-12%', bottom: '-15%', width: '70%', height: '75%' }, g: 'linear-gradient(320deg,#C9E6F5,rgba(255,255,255,0) 76%)', blur: 195, op: .7, rot: 9 },
    { pos: { left: '20%', top: '-10%', width: '55%', height: '70%' }, g: 'linear-gradient(160deg,#FFFFFF,rgba(255,255,255,0))', blur: 120, op: .8 }] },
  clinical: { dom: '#DCE6EE', sec: '#E7EEF7', capas: [
    { pos: { left: '5%', top: '-15%', width: '90%', height: '85%' }, g: 'linear-gradient(180deg,#DCE6EE,#EFF3F6 65%,rgba(255,255,255,0))', blur: 140, op: .92 },
    { pos: { right: '-5%', top: '0%', width: '55%', height: '70%' }, g: 'linear-gradient(200deg,#E7EEF7,rgba(255,255,255,0) 78%)', blur: 160, op: .7, rot: 7 },
    { pos: { left: '10%', bottom: '-25%', width: '80%', height: '55%' }, g: 'linear-gradient(0deg,#F4F6F8,rgba(255,255,255,0) 85%)', blur: 150, op: .6 }] },
  diffusion: { dom: '#C9E8E0', sec: '#D6DFFA', capas: [
    { pos: { left: '-10%', bottom: '-18%', width: '90%', height: '90%' }, g: 'linear-gradient(35deg,#C9E8E0,#DDF0EB 60%,rgba(255,255,255,0))', blur: 200, op: .9, rot: -12 },
    { pos: { right: '-10%', top: '-15%', width: '70%', height: '75%' }, g: 'linear-gradient(215deg,#D6DFFA,rgba(255,255,255,0) 75%)', blur: 220, op: .68, rot: 10 },
    { pos: { left: '25%', top: '5%', width: '55%', height: '65%' }, g: 'linear-gradient(170deg,#FFFFFF,rgba(255,255,255,0))', blur: 130, op: .82 }] },
  mist: { dom: '#E7ECEF', sec: '#DFE9F2', capas: [
    { pos: { left: '-8%', top: '-12%', width: '95%', height: '90%' }, g: 'linear-gradient(130deg,#E7ECEF,#F4F6F8 68%,rgba(255,255,255,0))', blur: 230, op: .95, rot: -14 },
    { pos: { right: '-12%', bottom: '-20%', width: '65%', height: '70%' }, g: 'linear-gradient(310deg,#DFE9F2,rgba(255,255,255,0) 80%)', blur: 240, op: .62 },
    { pos: { left: '20%', top: '10%', width: '60%', height: '60%' }, g: 'linear-gradient(160deg,#FFFFFF,rgba(255,255,255,0))', blur: 140, op: .9 }] },
  signal: { dom: '#BBD5FF', sec: '#CFF0E4', capas: [
    { pos: { right: '-15%', top: '-5%', width: '90%', height: '95%' }, g: 'linear-gradient(250deg,#BBD5FF,#D8E6FF 62%,rgba(255,255,255,0))', blur: 150, op: .88, rot: 8 },
    { pos: { left: '-10%', bottom: '-15%', width: '65%', height: '70%' }, g: 'linear-gradient(40deg,#CFF0E4,rgba(255,255,255,0) 76%)', blur: 170, op: .66 },
    { pos: { left: '30%', top: '0%', width: '50%', height: '70%' }, g: 'linear-gradient(190deg,#FFFFFF,rgba(255,255,255,0))', blur: 115, op: .8 }] },
  cell: { dom: '#D9EEE4', sec: '#E9E4FA', capas: [
    { pos: { right: '-8%', top: '-10%', width: '88%', height: '88%' }, g: 'linear-gradient(225deg,#D9EEE4,#E9F5EF 60%,rgba(255,255,255,0))', blur: 175, op: .9, rot: 12 },
    { pos: { left: '-12%', top: '15%', width: '65%', height: '75%' }, g: 'linear-gradient(120deg,#E9E4FA,rgba(255,255,255,0) 78%)', blur: 190, op: .66, rot: -9 },
    { pos: { left: '20%', bottom: '-22%', width: '70%', height: '55%' }, g: 'linear-gradient(0deg,#F1F7F4,rgba(255,255,255,0) 84%)', blur: 160, op: .6 }] },
  oxygen: { dom: '#D3ECF7', sec: '#E6F3EC', capas: [
    { pos: { left: '0%', top: '-18%', width: '92%', height: '90%' }, g: 'linear-gradient(185deg,#D3ECF7,#E6F4FA 64%,rgba(255,255,255,0))', blur: 195, op: .9 },
    { pos: { right: '-10%', bottom: '-18%', width: '68%', height: '68%' }, g: 'linear-gradient(315deg,#E6F3EC,rgba(255,255,255,0) 80%)', blur: 210, op: .64 },
    { pos: { left: '25%', top: '5%', width: '55%', height: '65%' }, g: 'linear-gradient(175deg,#FFFFFF,rgba(255,255,255,0))', blur: 125, op: .86 }] },
  dusk: { dom: '#F0CBDD', sec: '#D9D4F6', capas: [
    { pos: { left: '-10%', top: '-15%', width: '92%', height: '92%' }, g: 'linear-gradient(150deg,#F0CBDD,#F7DEEA 58%,rgba(255,255,255,0))', blur: 165, op: .9, rot: -13 },
    { pos: { right: '-12%', bottom: '-18%', width: '72%', height: '78%' }, g: 'linear-gradient(320deg,#D9D4F6,rgba(255,255,255,0) 74%)', blur: 190, op: .68, rot: 10 },
    { pos: { left: '22%', top: '-8%', width: '55%', height: '70%' }, g: 'linear-gradient(165deg,#FFFFFF,rgba(255,255,255,0))', blur: 120, op: .82 }] },
  flow: { dom: '#C4DCF5', sec: '#D9D4F6', capas: [
    { pos: { right: '-12%', bottom: '-15%', width: '92%', height: '92%' }, g: 'linear-gradient(300deg,#C4DCF5,#DBE9F9 58%,rgba(255,255,255,0))', blur: 185, op: .9, rot: 10 },
    { pos: { left: '-15%', top: '-12%', width: '70%', height: '75%' }, g: 'linear-gradient(115deg,#D9D4F6,rgba(255,255,255,0) 74%)', blur: 200, op: .7, rot: -11 },
    { pos: { left: '15%', top: '20%', width: '65%', height: '60%' }, g: 'linear-gradient(200deg,#FFFFFF,rgba(255,255,255,0))', blur: 130, op: .8 }] }
};

export function Atmosphere({ name = 'clinical', scale = 'full', intensity = 1, blurScale = 1, style, ...rest }) {
  const receta = RECETAS[name] ?? RECETAS.clinical;
  // En una card el arte es un líquido: mismo dibujo a 42–56px de desenfoque, en la mitad superior.
  const card = scale === 'card';
  const capas = card ? receta.capas.slice(0, 2) : receta.capas;
  return (
    <div aria-hidden="true" style={{
      position: 'absolute', inset: card ? 0 : '-45%', pointerEvents: 'none',
      opacity: intensity, ...style
    }} {...rest}>
      {capas.map((c, i) => (
        <div key={i} style={{
          position: 'absolute', ...(card ? { left: i === 0 ? '-25%' : undefined, right: i === 1 ? '-30%' : undefined, top: i === 0 ? '-55%' : '-45%', width: i === 0 ? '110%' : '90%', height: i === 0 ? '100%' : '85%' } : c.pos),
          background: c.g,
          filter: `blur(${card ? Math.round(c.blur * 0.28 * blurScale) : c.blur}px)`,
          opacity: c.op,
          transform: c.rot && !card ? `rotate(${c.rot}deg)` : undefined
        }} />
      ))}
    </div>
  );
}
