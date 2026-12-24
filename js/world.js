/* ============================================================
 * WORLD_CONFIG — 主岛世界布局唯一数据源
 * ============================================================ */
export const P = (x, y, z) => [x, y, z];

export const WORLD_CONFIG = {
  island: {
    halfX: 11.4, halfZ: 9.1, radius: 3.15, topY: 0, lowerY: 0.55, deckY: 0.72, upperY: 2.6, waterY: 0.24,
    bayCenter: [4.3, 4.9], bayRadii: [6.8, 4.9],
    shoreCircles: [[-6.1,3.45,1.02,1],[-3.8,3.55,0.95,0.9],[-1.3,3.5,0.92,0.9],[1.1,3.3,0.95,0.85],[3.5,3.2,0.95,0.8],[5.6,3.0,0.95,0.75],[7.45,3.25,0.98,0.8]],
    plateau: [[-10.5,-8.2],[5.8,-8.2],[6.8,-6.8],[6.8,-3.2],[6.1,-1.9],[4.9,-1.15],[3.0,-1.15],
      [2.2,-1.5],[1.2,-2.0],[0.2,-2.0],[-1.0,-1.55],[-2.2,-1.2],[-3.3,-0.5],[-4.6,0.15],
      [-6.0,0.3],[-7.2,0.0],[-8.4,-0.5],[-9.5,-1.2],[-10.5,-2.0]]
  },
  buildings: [
    { name:'house-cream',  type:'house', pos:P(-8.55,2.6,-5.95), rot:0.03, args:{w:2.7,h:2.0,d:2.45,wall:'#fff0d2',roof:'#e85a3c',shutter:'#35a47e',door:'#2b8a78',awning:'#3fa9a1',trim:'#fffaf1',chimney:true,flowers:true} },
    { name:'house-apricot',type:'house', pos:P(-5.85,2.6,-6.3), rot:-0.02, args:{w:2.55,h:2.3,d:2.3,wall:'#ffd06a',roof:'#e85a3c',shutter:'#2f9b78',door:'#c95334',awning:'#ff8e63',trim:'#fff8e8',chimney:true,flowers:true} },
    { name:'house-coral',  type:'house', pos:P(-3.2,2.6,-6.35), rot:0.015, args:{w:2.45,h:2.15,d:2.3,wall:'#f4866c',roof:'#e3543a',shutter:'#fff0d6',door:'#2f8f85',awning:'#f8e5c4',trim:'#fff7e8',chimney:true,flowers:true} },
    { name:'house-peach',  type:'house', pos:P(-0.72,2.6,-6.7), rot:-0.03, args:{w:2.35,h:2.0,d:2.2,wall:'#ffc089',roof:'#dc5438',shutter:'#338c72',door:'#2c8a78',awning:'#ffb562',trim:'#fff6e5',chimney:true,flowers:true} },
    { name:'keeper-house', type:'house', pos:P(3.82,2.6,-5.72), rot:0.04, args:{w:1.7,h:1.25,d:1.55,wall:'#fff3df',roof:'#e85a3c',shutter:'#3b9d7d',door:'#2b7e74',trim:'#fffaf0',simple:true,chimney:false} },
    { name:'windmill',     type:'windmill', pos:P(1.82,2.6,-6.5), rot:0.12, args:{moundRadius:1.38,moundHeight:0.58,towerH:2.25,bladeR:1.58,scale:1.06} },
    { name:'lighthouse',   type:'lighthouse', pos:P(5.42,2.6,-4.86), rot:0, args:{height:4.35} },
    { name:'boathouse',    type:'boathouse', pos:P(0.1,0.55,-0.15), rot:0, args:{w:3.25,h:1.65,d:2.4} },
    { name:'fish-stall-blue', type:'fish-stall', pos:P(-5.45,0.55,0.72), rot:0.03, args:{stripeA:'#2b7ce0',stripeB:'#fffaf0',sign:'fish',w:1.75,d:1.15} },
    { name:'fish-stall-red',  type:'fish-stall', pos:P(-3.55,0.55,0.96), rot:-0.02, args:{stripeA:'#e8523f',stripeB:'#fffaf0',sign:'fish',w:1.75,d:1.15} },
    { name:'ice-cream-cart',  type:'ice-cream', pos:P(-5.15,0.71,2.88), rot:-0.18, args:{hideUmbrella:true} },
    { name:'stone-ramp',   type:'ramp', pos:P(0,0,0), rot:0, args:{} },
    // 下端起于木栈道顶面 deckY=0.72，7×0.27143 + 0.055(踏面收边) = 1.955 → 顶级踏面 y=2.675，与上层石板路一致
    { name:'stone-stairs', type:'stairs', pos:P(3.55,0.72,0.98), rot:0, args:{steps:7,rise:0.27143,run:0.34,width:1.42} },
    { name:'wood-dock',    type:'wood-dock', pos:P(0,0,0), rot:0, args:{} },
    { name:'crane',        type:'crane', pos:P(4.72,0.72,1.6), rot:0, args:{armYaw:-0.32,armPitch:0.58,armLen:4.0,scale:1.15} }
  ],
  props: [
    { name:'postbox', type:'postbox', pos:P(-9.55,2.6,-3.78), rot:0.4, args:{} },
    { name:'tree-left', type:'tree', pos:P(-10.05,2.6,-4.65), rot:0.3, args:{scale:0.82,color:'#2fb36c'} },
    { name:'tree-windmill', type:'tree', pos:P(0.05,2.6,-7.1), rot:1.1, args:{scale:0.95,color:'#34b874'} },
    { name:'tree-lighthouse', type:'tree', pos:P(6.25,2.6,-6.35), rot:2.0, args:{scale:0.72,color:'#28a866'} },
    { name:'lamppost-street-1', type:'lamppost', pos:P(-7.15,2.6,-3.45), rot:0, args:{} },
    { name:'lamppost-street-2', type:'lamppost', pos:P(-3.3,2.6,-2.15), rot:0, args:{} },
    { name:'lamppost-dock', type:'lamppost', pos:P(-6.65,0.55,2.2), rot:0, args:{scale:0.86} },
    { name:'fence-lighthouse', type:'fence', pos:P(0,0,0), rot:0, args:{points:[P(3.95,2.6,-3.35),P(4.5,2.6,-2.65),P(5.35,2.6,-2.25),P(6.2,2.6,-2.55),P(6.55,2.6,-3.35)], color:'#b97a42'} },
    { name:'fence-windmill', type:'fence', pos:P(0,0,0), rot:0, args:{points:[P(0.2,2.6,-5.55),P(0.75,2.6,-5.0),P(1.6,2.6,-4.9),P(2.45,2.6,-5.1)]} },
    { name:'bush-plaza-1', type:'bush', pos:P(-9.85,2.6,-3.2), rot:0, args:{scale:1.0,color:'#42b85a',flowers:'#ffd45e'} },
    { name:'bush-plaza-2', type:'bush', pos:P(-6.95,2.6,-3.15), rot:0, args:{scale:0.75,color:'#3cb568',flowers:'#ff8a8a'} },
    { name:'bush-windmill', type:'bush', pos:P(2.75,2.6,-6.95), rot:0, args:{scale:0.9,color:'#52c36a',flowers:null} },
    { name:'bush-lighthouse', type:'bush', pos:P(6.35,2.6,-3.55), rot:0, args:{scale:0.8,color:'#36ad6b',flowers:'#fff0b8'} },
    { name:'bush-dock', type:'bush', pos:P(-7.1,0.55,1.5), rot:0, args:{scale:0.72,color:'#43b866',flowers:'#ff9ca8'} },
    { name:'planter-plaza-1', type:'planter', pos:P(-4.35,2.675,-2.86), rot:0.04, args:{w:1.0} },
    { name:'planter-plaza-2', type:'planter', pos:P(1.42,2.675,-2.88), rot:-0.03, args:{w:0.9} },
    { name:'rock-cliff-1', type:'rock', pos:P(-0.4,0.78,-1.75), rot:0.3, args:{scale:0.85,color:'#a99884'} },
    { name:'rock-cliff-2', type:'rock', pos:P(2.35,0.72,-1.12), rot:1.2, args:{scale:0.7,color:'#b9a892'} },
    { name:'rock-cliff-3', type:'rock', pos:P(6.55,0.66,-1.25), rot:0.7, args:{scale:0.95,color:'#9f8d79'} },
    { name:'rock-cliff-4', type:'rock', pos:P(6.95,0.5,-2.3), rot:1.5, args:{scale:0.8,color:'#b7a48f'} },
    { name:'rock-cliff-5', type:'rock', pos:P(-10.35,0.55,-0.75), rot:0.2, args:{scale:0.85,color:'#9d8b78'} },
    { name:'rowboat-1', type:'rowboat', pos:P(-5.0,0.26,4.90), rot:0.55, args:{color:'#c88a4d'} },
    { name:'rowboat-2', type:'rowboat', pos:P(-2.75,0.26,5.00), rot:-0.25, args:{color:'#a9663e'} },
    { name:'rowboat-3', type:'rowboat', pos:P(-0.15,0.26,4.85), rot:0.20, args:{color:'#d39a58'} }
  ],
  vehicles: [
    { name:'yellow-truck', type:'truck', pos:P(-4.35,2.6725,-4.42), rot:0.02, args:{color:'#ffcc29', route:{ y:2.6725, speed:0.62, turnDur:1.8, points:[[-5.05,-4.0],[-3.4,-4.06],[-1.6,-4.02],[0.1,-4.0],[0.9,-4.02]] }} },
    { name:'sailboat', type:'sailboat', pos:P(3.1,0.24,6.25), rot:0, args:{path:{ points:[[2.00,6.45],[2.11,7.17],[3.20,7.50],[4.29,7.17],[4.40,6.45],[4.29,5.73],[3.20,5.40],[2.11,5.73]], duration:24, phase:0.0 }} },
    { name:'tugboat', type:'tugboat', pos:P(8.55,0.24,5.5), rot:0, args:{path:{ points:[[7.35,5.50],[7.79,6.53],[8.55,6.95],[9.31,6.53],[9.75,5.50],[9.31,4.47],[8.55,4.05],[7.79,4.47]], duration:30, phase:0.2 }} },
    { name:'gull-1', type:'gull', pos:P(-3.5,10.6,0.8), rot:0, args:{center:[-3.5,10.6,0.8],radius:2.8,speed:0.34,phase:0.2,bob:0.28} },
    { name:'gull-2', type:'gull', pos:P(4.6,11.9,1.4), rot:0, args:{center:[4.6,11.9,1.4],radius:3.2,speed:-0.27,phase:2.1,bob:0.34} },
    { name:'gull-3', type:'gull', pos:P(8.8,9.4,4.8), rot:0, args:{center:[8.8,9.4,4.8],radius:2.1,speed:0.38,phase:4.3,bob:0.24} }
  ],
  skyClouds: [
    { pos:P(17.6, 9.0, -4.6), scale:1.35, flat:0.50, seed:11, warm:1.0 },
    { pos:P(21.0, 9.5, 1.2), scale:1.45, flat:0.48, seed:23, warm:0.9 },
    { pos:P(-14.0, 7.5, 8.8), scale:1.30, flat:0.50, seed:37, warm:0.98 },
    { pos:P(-14.5, 5.8, -8.6), scale:1.25, flat:0.52, seed:41, warm:0.95 },
    { pos:P(24.5, 11.0, -8.5), scale:1.55, flat:0.45, seed:53, warm:0.9 }
  ],
  characters: [
    { id:'walrus-captain', name:'walrus-captain', pos:P(0.55, 0.72, 2.95), rot:0.12, args:{} },
    { id:'penguin-clerk', name:'penguin-clerk', pos:P(-2.55, 0.72, 2.55), rot:0.08, args:{} },
    { id:'otter-dockworker', name:'otter-dockworker', pos:P(5.75, 0.72, 1.60), rot:0.15, args:{} },
    { id:'pelican-postman', name:'pelican-postman', pos:P(0.55, 2.6725, -3.55), rot:-0.25, args:{} }
  ],
  characterSlots: [
    { id:'dock-captain', pos:P(-3.1,0.55,2.15), rot:0.2 },
    { id:'stall-keeper-blue', pos:P(-5.45,0.55,1.72), rot:0 },
    { id:'stall-keeper-red', pos:P(-3.55,0.55,1.95), rot:0 },
    { id:'ramp-walker', pos:P(-8.8,1.28,0.9), rot:0.5 },
    { id:'plaza-trucker', pos:P(-4.2,2.6,-4.0), rot:0 },
    { id:'crane-operator', pos:P(4.15,0.84,1.55), rot:0 }
  ]
};
