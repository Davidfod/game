'use strict';
// Troque pelos links dos instaladores reais (ex.: GitHub Releases)
const DOWNLOADS={studios:'',game:''};
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function toast(m){const t=$('#toast');($('#dlg').open?$('#dlg'):document.body).append(t);t.textContent=m;t.style.display='block';clearTimeout(t.h);t.h=setTimeout(()=>t.style.display='none',3000)}

/* Texturas */
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function textura(tipo,cor,w=64,h=64){
  const c=canvas(w,h),g=c.getContext('2d');g.fillStyle=cor;g.fillRect(0,0,w,h);
  for(let i=0;i<w*h/30;i++){g.fillStyle=i%2?'#ffffff14':'#00000018';g.fillRect(Math.random()*w,Math.random()*h,3,3)}
  g.strokeStyle='#00000045';g.lineWidth=2;g.beginPath();
  if(tipo==='Tijolo')for(let y=0;y<h;y+=16){g.moveTo(0,y);g.lineTo(w,y);for(let x=(y/16%2)*16;x<w;x+=32){g.moveTo(x,y);g.lineTo(x,y+16)}}
  if(tipo==='Madeira')for(let y=8;y<h;y+=11){g.moveTo(0,y);g.bezierCurveTo(w/3,y-5,w/1.5,y+5,w,y)}
  if(tipo==='Metal')for(let x=0;x<w*2;x+=14){g.moveTo(x,0);g.lineTo(x-h,h)}
  if(tipo==='Tecido')for(let x=0;x<w;x+=8){g.moveTo(x,0);g.lineTo(x,h)}
  g.stroke();return c}

/* Banco local */
const camiseta=()=>{const c=canvas(585,559),g=c.getContext('2d');g.fillStyle='#ffd23f';g.beginPath();g.arc(295,138,48,0,7);g.fill();g.fillStyle='#141726';g.font='800 64px sans-serif';g.textAlign='center';g.fillText('C',295,161);return c};
const INICIAIS=[
 {id:'s1',nome:'Camisa Circuito',tipo:'Camisa',preco:0,dono:'Cyber',img:textura('Metal','#1f8f86',585,559).toDataURL('image/webp')},
 {id:'t1',nome:'T-Shirt Emblema C',tipo:'T-Shirt',preco:0,dono:'Cyber',img:camiseta().toDataURL()},
 {id:'p1',nome:'Calça Jeans Neon',tipo:'Calça',preco:0,dono:'Cyber',img:textura('Tecido','#35488f',585,559).toDataURL('image/webp')}];
let db={users:{},items:[],games:[]},sessao=null;
try{db=JSON.parse(localStorage.getItem('cyber_db'))||db;sessao=localStorage.getItem('cyber_user')}catch{}
const eu=()=>db.users[sessao];
const itens=()=>[...INICIAIS,...db.items];
function salvar(){try{localStorage.setItem('cyber_db',JSON.stringify(db));localStorage.setItem('cyber_user',sessao||'');return true}catch{toast('Armazenamento cheio. Use imagens mais simples.');return false}}

/* Desenho 3D em blocos (projeção ortográfica) */
const F=[[[-1,1,1],[1,1,1],[1,-1,1],[-1,-1,1],[0,0,1]],[[1,1,-1],[-1,1,-1],[-1,-1,-1],[1,-1,-1],[0,0,-1]],
 [[1,1,1],[1,1,-1],[1,-1,-1],[1,-1,1],[1,0,0]],[[-1,1,-1],[-1,1,1],[-1,-1,1],[-1,-1,-1],[-1,0,0]],
 [[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1],[0,1,0]],[[-1,-1,1],[1,-1,1],[1,-1,-1],[-1,-1,-1],[0,-1,0]]];
function rot([x,y,z],rx,ry,rz){let c=Math.cos(rx),s=Math.sin(rx);[y,z]=[y*c-z*s,y*s+z*c];c=Math.cos(ry);s=Math.sin(ry);[x,z]=[x*c+z*s,z*c-x*s];c=Math.cos(rz);s=Math.sin(rz);return[x*c-y*s,x*s+y*c,z]}
function desenhar(cv,blocos,yaw,escala,cy){
  const g=cv.getContext('2d'),faces=[],ver=p=>rot(rot(p,0,yaw,0),.25,0,0);g.clearRect(0,0,cv.width,cv.height);
  for(const b of blocos){const r=[b.rx,b.ry,b.rz].map(a=>(a||0)*Math.PI/180);
    F.forEach((f,i)=>{if(ver(rot(f[4],...r))[2]<=.01)return;
      const p=f.slice(0,4).map(v=>{const q=rot([v[0]*b.sx/2,v[1]*b.sy/2,v[2]*b.sz/2],...r),w=ver([q[0]+b.x,q[1]+b.y-cy,q[2]+b.z]);return[cv.width/2+w[0]*escala,cv.height/2-w[1]*escala,w[2]]});
      faces.push({p,i,b,z:p.reduce((a,v)=>a+v[2],0)/4})})}
  for(const {p,i,b} of faces.sort((a,c)=>a.z-c.z)){
    const caminho=()=>{g.beginPath();p.forEach(v=>g.lineTo(v[0],v[1]));g.closePath()};
    const mapa=(im,sx,sy,sw,sh)=>{g.save();g.setTransform((p[1][0]-p[0][0])/sw,(p[1][1]-p[0][1])/sw,(p[3][0]-p[0][0])/sh,(p[3][1]-p[0][1])/sh,p[0][0],p[0][1]);g.drawImage(im,sx,sy,sw,sh,0,0,sw,sh);g.restore()};
    caminho();g.fillStyle=b.cor;g.fill();
    if(b.mat&&b.mat!=='Plástico')mapa(b.tx||(b.tx=textura(b.mat,b.cor)),0,0,64,64);
    if(i===0)for(const d of b.decal||[])if(d[0].complete&&d[0].naturalWidth)mapa(...d);
    caminho();g.fillStyle=['#0000','#0006','#0003','#0004','#fff2','#0007'][i];g.fill();g.strokeStyle='#0005';g.stroke()}
}

/* Avatar R15: 15 partes [nome,x,y,largura,altura] */
const R15=[['Head',0,4.65,1.2,1.2],['UpperTorso',0,3.45,2,1.2],['LowerTorso',0,2.6,2,.4]];
for(const [l,s] of [['Left',1],['Right',-1]])R15.push([l+'UpperArm',1.5*s,3.55,.95,.95],[l+'LowerArm',1.5*s,2.65,.95,.8],[l+'Hand',1.5*s,2.02,.95,.4],[l+'UpperLeg',.5*s,1.9,.95,.95],[l+'LowerLeg',.5*s,.95,.95,.9],[l+'Foot',.5*s,.28,.95,.4]);
const cache={},imagem=src=>{if(!cache[src]){cache[src]=new Image();cache[src].onload=()=>avatar();cache[src].src=src}return cache[src]};
let yawH=.4;
function avatar(){
  const u=eu(),vest=u?itens().filter(i=>Object.values(u.equip).includes(i.id)):INICIAIS;
  const de=t=>vest.find(i=>i.tipo===t),cam=de('Camisa'),cal=de('Calça'),ts=de('T-Shirt'),ac=de('Acessório');
  const blocos=R15.map(([n,x,y,w,h])=>{
    const braco=/Arm|Hand/.test(n),perna=/Leg|Foot/.test(n),tronco=/Torso/.test(n);
    const b={x,y,z:0,sx:w,sy:h,sz:n==='Head'?1.2:1,cor:perna?'#4a5070':'#e8b48c',decal:[]};
    const roupa=perna?cal:(braco&&!/Hand/.test(n))||tronco?cam:null;
    if(roupa){const topo=tronco?4.05:perna?2.38:4.03,total=tronco?1.65:perna?2.3:2.2;
      const sx=tronco?231:x<0?217:308,sy=tronco?74:355,sw=tronco?128:64;
      b.decal.push([imagem(roupa.img),sx,sy+(topo-y-h/2)/total*128,sw,Math.min(1,h/total)*128])}
    if(n==='UpperTorso'&&ts)b.decal.push([imagem(ts.img),231,74,128,128]);
    return b});
  for(const s of [-.22,.22])blocos.push({x:s,y:4.75,z:.62,sx:.14,sy:.22,sz:.05,cor:'#1b1b2b'});
  if(ac)ac.blocos.forEach(b=>blocos.push({...b,y:b.y+4.65,tx:null}));
  const cv=$('#hero'),g=cv.getContext('2d');desenhar(cv,blocos,yawH,62,2.9);
  g.textAlign='center';g.font='800 16px Manrope,sans-serif';g.fillStyle='#fff';g.fillText(u?u.nome:'Visitante',180,30);
  g.fillStyle='#ffd23f';g.fillText('● '+(u?u.coins:0),180,52)}
function girar(cv,fn){let x=null;cv.onpointerdown=e=>{x=e.clientX;cv.setPointerCapture(e.pointerId)};cv.onpointerup=cv.onpointercancel=()=>x=null;cv.onpointermove=e=>{if(x!==null){fn((e.clientX-x)*.012);x=e.clientX}}}

/* Conta */
async function hash(s){return[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('')}
function abrir(html){const d=$('#dlg');document.body.append($('#toast'));d.innerHTML=html+'<p><button type="button" class="ghost" data-fechar>Fechar</button></p>';if(!d.open)d.showModal()}
function auth(novo){
  abrir(`<h3>${novo?'Criar conta':'Entrar'}</h3><form id="fl"><label>Nome de usuário<input name="u" required minlength="3" maxlength="20" pattern="[A-Za-z0-9_]+" title="Letras, números e _" autocomplete="username"></label>
  <label>Senha<input name="s" type="password" required minlength="6"></label>${novo?'<label>Confirmar senha<input name="c" type="password" required></label>':''}<button>${novo?'Criar conta':'Entrar'}</button></form>`);
  $('#fl').onsubmit=async e=>{e.preventDefault();const f=e.target,nome=f.u.value,k=nome.toLowerCase(),h=await hash(f.s.value);
    if(novo){if(db.users[k])return toast('Esse nome já está em uso.');if(f.s.value!==f.c.value)return toast('As senhas não são iguais.');
      db.users[k]={nome,hash:h,coins:500,inv:['s1','t1','p1'],equip:{Camisa:'s1','T-Shirt':'t1','Calça':'p1'}}}
    else if(!db.users[k]||db.users[k].nome!==nome||db.users[k].hash!==h)return toast('Nome ou senha incorretos.');
    sessao=k;salvar();$('#dlg').close();render()}}
const logado=()=>eu()?true:(auth(false),false);

/* Telas */
const DEMOS=[['d1','Torre de Obstáculos','Tijolo','#b4533c'],['d2','Ilha dos Construtores','Madeira','#9a6b35'],['d3','Fábrica Neon','Metal','#4b56a8']].map(([id,nome,m,cor])=>{
  const c=textura(m,cor,320,240),g=c.getContext('2d');[[40,150],[130,110],[220,70]].forEach(([x,y])=>{g.fillStyle='#ffd23f';g.fillRect(x,y,60,18);g.fillStyle='#0006';g.fillRect(x,y+18,60,12)});
  return{id,nome,criador:'Cyber (demonstração)',capa:c.toDataURL('image/webp')}});
const jogos=()=>[...db.games,...DEMOS];
let filtro='Todos';
const miniatura=a=>{const c=canvas(240,180);desenhar(c,a.blocos.map(b=>({...b,tx:null})),.6,55,0);return c.toDataURL()};
function card(i){const u=eu(),tem=u&&u.inv.includes(i.id),usa=tem&&u.equip[i.tipo]===i.id;
  return`<article class="card"><img alt="" src="${esc(i.img||miniatura(i))}"><h3>${esc(i.nome)}</h3><span class="mu">${esc(i.tipo)} de ${esc(i.dono)}</span><strong>${i.preco?i.preco+' moedas':'Grátis'}</strong><button data-item="${esc(i.id)}" class="${tem?'alt':''}">${usa?'Remover do avatar':tem?'Equipar':'Comprar'}</button></article>`}
function render(){
  const u=eu(),h=location.hash.slice(1)||'inicio';
  document.querySelectorAll('section').forEach(s=>s.classList.toggle('on',s.id===h));
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+h));
  $('#conta').innerHTML=u?`<strong>${esc(u.nome)}</strong> <span style="color:var(--y)">● ${u.coins}</span> <button class="ghost" data-sair>Sair</button>`:'<button class="ghost" data-auth="0">Entrar</button> <button data-auth="1">Criar conta</button>';
  $('#jogos').innerHTML=jogos().map(j=>`<article class="card"><img alt="" src="${esc(j.capa)}"><h3>${esc(j.nome)}</h3><span class="mu">por ${esc(j.criador)}</span><button data-jogar="${esc(j.id)}">Abrir no Cyber Game</button></article>`).join('');
  $('#filtros').className='row';$('#filtros').innerHTML=['Todos','Camisa','T-Shirt','Calça','Acessório'].map(f=>`<button class="${f===filtro?'':'ghost'}" data-filtro="${f}">${f}</button>`).join('');
  $('#itens').innerHTML=itens().filter(i=>filtro==='Todos'||i.tipo===filtro).map(card).join('')||'<p>Nenhum item aqui ainda. Publique o primeiro.</p>';
  if(!u)$('#pf').innerHTML='<p>Entre na sua conta para ver o perfil. <button data-auth="0">Entrar</button></p>';
  else{const lista=a=>a.length?`<div class="grid">${a.map(card).join('')}</div>`:'<p class="mu">Nada por aqui ainda.</p>',meus=itens().filter(i=>i.dono===u.nome),mj=db.games.filter(j=>j.criador===u.nome);
    $('#pf').innerHTML=`<p><b>${esc(u.nome)}</b>, ${u.coins} moedas</p><h2>Inventário</h2>${lista(itens().filter(i=>u.inv.includes(i.id)))}<h2>Roupas criadas</h2>${lista(meus.filter(i=>i.tipo!=='Acessório'))}<h2>Acessórios criados</h2>${lista(meus.filter(i=>i.tipo==='Acessório'))}<h2>Jogos publicados</h2><p>${mj.map(j=>esc(j.nome)).join(', ')||'Nenhum ainda. A publicação chega com o Cyber Studios.'}</p>`}
  avatar()}

document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.auth)auth(d.auth==='1');
  if('fechar'in d)$('#dlg').close();
  if('sair'in d){sessao=null;salvar();render()}
  if(d.filtro){filtro=d.filtro;render()}
  if(d.dl){const a=document.createElement('a'),nome=d.dl==='studios'?'CyberStudios':'CyberGame';
    a.href=DOWNLOADS[d.dl]||URL.createObjectURL(new Blob([nome+' - arquivo de teste. O instalador real ainda não foi publicado.']));a.download=nome+'-teste.txt';a.click();toast(DOWNLOADS[d.dl]?'Download iniciado':'Arquivo de teste baixado')}
  if(d.jogar){const j=jogos().find(x=>x.id===d.jogar);abrir(`<h3>${esc(j.nome)}</h3><p>Este jogo abre no aplicativo Cyber Game. Se ele estiver instalado, clique abaixo.</p><p><a href="cyber://play?game=${encodeURIComponent(j.id)}" style="color:var(--t)">Iniciar no Cyber Game</a></p><p><button data-dl="game">Baixar Cyber Game</button></p>`)}
  if(d.item&&logado()){const u=eu(),i=itens().find(x=>x.id===d.item);
    if(!u.inv.includes(i.id)){if(u.coins<i.preco)return toast('Moedas insuficientes.');u.coins-=i.preco;const v=db.users[i.dono.toLowerCase()];if(v)v.coins+=i.preco;u.inv.push(i.id);toast('Comprado')}
    else u.equip[i.tipo]=u.equip[i.tipo]===i.id?null:i.id;
    salvar();render()}});

function publicar(form,dados){if(!logado())return false;const nome=form.nome.value.trim(),preco=Math.floor(+form.preco.value);
  if(!nome){toast('Digite um nome.');return false}
  const u=eu(),i={id:uid(),nome,preco,dono:u.nome,...dados};db.items.push(i);u.inv.push(i.id);
  if(!salvar()){db.items.pop();u.inv.pop();return false}
  toast('Publicado');render();return true}

/* Roupas 585x559 */
let molde=false;
$('#fr').img.onchange=e=>{const file=e.target.files[0];molde=false;const g=$('#tpl').getContext('2d');g.clearRect(0,0,585,559);if(!file)return;
  const im=new Image();im.onload=()=>{const k=Math.max(585/im.width,559/im.height);g.drawImage(im,(585-im.width*k)/2,(559-im.height*k)/2,im.width*k,im.height*k);molde=true;URL.revokeObjectURL(im.src)};
  im.onerror=()=>toast('Não foi possível ler essa imagem.');im.src=URL.createObjectURL(file)};
$('#fr').onsubmit=e=>{e.preventDefault();const f=e.target;if(!molde)return toast('Escolha uma imagem.');
  if(publicar(f,{tipo:f.tipo.value,img:$('#tpl').toDataURL('image/webp',.85)})){f.reset();molde=false;$('#tpl').getContext('2d').clearRect(0,0,585,559)}};

/* Acessórios */
const novo=()=>({x:0,y:.8,z:0,sx:1,sy:.4,sz:1,rx:0,ry:0,rz:0,cor:'#2fd6c3',mat:'Plástico'});
let blocos=[novo()],at=0,yawA=.6;
const ver=()=>desenhar($('#ac'),[{x:0,y:0,z:0,sx:1.2,sy:1.2,sz:1.2,cor:'#e8b48c'},...blocos],yawA,110,.2);
function editor(){
  $('#sel').innerHTML=blocos.map((_,i)=>`<option value="${i}" ${i===at?'selected':''}>Bloco ${i+1}</option>`).join('');
  const b=blocos[at];
  $('#props').innerHTML=[['x','Posição X'],['y','Posição Y'],['z','Posição Z'],['sx','Largura'],['sy','Altura'],['sz','Profund.'],['rx','Rotação X'],['ry','Rotação Y'],['rz','Rotação Z']].map(([k,n])=>`<label>${n}<input type="number" data-k="${k}" value="${b[k]}" step="${k[0]==='r'?15:.1}"></label>`).join('')+
  `<label>Cor<input type="color" data-k="cor" value="${b.cor}"></label><label style="grid-column:span 2">Material<select data-k="mat">${['Plástico','Madeira','Metal','Tijolo','Tecido'].map(m=>`<option ${m===b.mat?'selected':''}>${m}</option>`).join('')}</select></label>`;ver()}
$('#props').oninput=e=>{const k=e.target.dataset.k;let v=e.target.value;if(k!=='cor'&&k!=='mat'){v=parseFloat(v);if(!Number.isFinite(v))return;if(k[0]==='s')v=Math.min(5,Math.max(.1,v))}blocos[at][k]=v;blocos[at].tx=null;ver()};
$('#sel').onchange=e=>{at=+e.target.value;editor()};
const somar=b=>{if(blocos.length>=60)return toast('Limite de 60 blocos.');blocos.push(b);at=blocos.length-1;editor()};
$('#add').onclick=()=>somar(novo());
$('#dup').onclick=()=>somar({...blocos[at],y:blocos[at].y+.4,tx:null});
$('#del').onclick=()=>{if(blocos.length<2)return toast('O acessório precisa de um bloco.');blocos.splice(at,1);at=0;editor()};
$('#fa').onsubmit=e=>{e.preventDefault();if(publicar(e.target,{tipo:'Acessório',blocos:blocos.map(({tx,...b})=>b)})){e.target.reset();blocos=[novo()];at=0;editor()}};

girar($('#hero'),d=>{yawH+=d;avatar()});girar($('#ac'),d=>{yawA+=d;ver()});
addEventListener('hashchange',render);
editor();render();
