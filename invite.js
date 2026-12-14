'use strict';
// Render in the browser only. The QR contains the trial URL, never the result.
// No score, name, identifier or referral parameter is sent to the web host.
(() => {
  const q=s=>document.querySelector(s);
  const dialog=q('#invitation'),open=q('#card'),close=q('#close-card');
  const save=q('#save-card'),send=q('#send-card'),preview=q('#card-image'),details=q('#card-status');
  const en=document.documentElement.lang==='en',t=(zh,eng)=>en?eng:zh;
  const big=q('#big-code'),qrURL=en?'Trial-en.svg':'Trial-zh.svg';
  const link=q('link[rel=canonical]').href;
  let flight=null,url=null,file=null,generation=0;
  const renderImage=async src=>{
    const picture=new Image();
    picture.src=src;
    await picture.decode();
    return picture;
  };
  async function poster(r){
    const c=document.createElement('canvas');
    c.width=1200;c.height=1500;
    const ctx=c.getContext('2d',{alpha:false});
    if(!ctx)throw Error('Canvas');
    const [art,code]=await Promise.all([
      renderImage('furnace.jpg'),renderImage(qrURL),
      en?Promise.resolve():document.fonts.load('108px Plume','飞越熔城').catch(()=>{})
    ]);
    const ink='#061629',cream='#fff6df',gold='#ffdb8f',mist='#bed5e6';
    const font='-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",Arial,sans-serif';
    const serif='Georgia,"Songti SC",SimSun,serif';
    const pen=(s,x,y,face,color=cream,align='left',width=1040)=>{
      ctx.fillStyle=color;ctx.font=face;ctx.textAlign=align;ctx.textBaseline='alphabetic';
      ctx.fillText(s,x,y,width);
    };
    const line=(x,y,x2,y2,color=gold,weight=2)=>{
      ctx.lineWidth=weight;ctx.strokeStyle=color;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();
    };
    const kite=(x,y,w)=>{
      ctx.fillStyle=gold;ctx.beginPath();ctx.moveTo(x-w,y);ctx.lineTo(x,y-w);
      ctx.lineTo(x+w,y);ctx.lineTo(x,y+w);ctx.closePath();ctx.fill();
    };
    ctx.fillStyle=ink;ctx.fillRect(0,0,c.width,c.height);
    const size=Math.max(1200/art.width,814/art.height);
    const width=art.width*size;
    ctx.drawImage(art,(1200-width)/2,0,width,art.height*size);
    const wash=ctx.createLinearGradient(0,0,0,815);
    wash.addColorStop(0,'#03101bf3');wash.addColorStop(.25,'#06162920');
    wash.addColorStop(.57,'#06162906');wash.addColorStop(.98,ink);
    ctx.fillStyle=wash;ctx.fillRect(0,0,1200,820);
    pen('C I N D E R S O A R',72,85,'bold 37px Georgia,serif',gold);
    pen(t('风 信   /   0 2','L E T T E R   /   0 2'),1128,85,'600 30px '+font,cream,'right');
    line(72,119,1128,119,'#fff0d480');
    pen(t('飞越熔城','Kiln Sprint'),70,831,en?'94px '+serif:'116px Plume,'+serif,cream,'left',920);
    line(75,879,535,879,'#f7cf7d8c');kite(558,879,9);
    line(581,879,1127,879,'#f7cf7d8c');
    pen(r.won?t('我 的 用 时','M Y   T I M E'):t('镜 影 用 时','G H O S T   T I M E'),78,963,'600 35px '+font,mist);
    const clock=r.won?r.time:r.target;
    pen(clock,68,1140,'bold 193px Georgia,serif',gold,'left',604);
    const offset=Math.min(604,ctx.measureText(clock).width);
    pen('s',83+offset,1138,'italic 77px Georgia,serif',gold);
    pen(r.won?t('镜影   '+r.target+' s','Ghost   '+r.target+' s'):t('穿过环心，乘上热风','Catch the updraft'),1123,987,'500 45px '+font,cream,'right',363);
    pen(r.won?t(r.hits+' 环  /  '+r.score+' 分',r.hits+' rings  /  '+r.score+' pts'):t('试试你的路线','Take your own line'),1123,1071,'500 39px '+font,mist,'right',374);
    line(74,1209,742,1209,'#c4ddea52');
    pen(r.won?t('下一位，轮到你。','Your turn.'):t('来飞一程？','Up for a race?'),74,1320,'bold 65px '+serif,cream,'left',675);
    pen(t('扫码免费试飞    /    烬羽逐日','Scan to fly free    /    Cindersoar'),77,1419,'500 38px '+font,gold,'left',684);
    ctx.imageSmoothingEnabled=false;
    const qrSize=code.width%16===0?code.width*8/16:328;
    const x=1120-qrSize,y=1440-qrSize;
    ctx.fillStyle='#fff';ctx.fillRect(x-5,y-5,qrSize+10,qrSize+10);
    ctx.drawImage(code,x,y,qrSize,qrSize);
    return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Blob')),'image/png'));
  }
  function reset(){
    ++generation;
    if(url)URL.revokeObjectURL(url);
    url=null;file=null;
    preview.removeAttribute('src');
    save.removeAttribute('href');
    preview.classList.remove('enlarged');
    big.textContent=big.dataset.code;
    preview.hidden=save.hidden=send.hidden=big.hidden=true;
  }
  window.updateInvitation=data=>{
    flight=data;open.hidden=!data;
    open.textContent=(data?.invitation?open.dataset.pre:open.dataset.finish)+' ↗';
    reset();
  };
  big.onclick=()=>{
    if(!url)return;
    const expanded=preview.classList.toggle('enlarged');
    preview.src=expanded?qrURL:url;
    preview.alt=expanded?t('免费试飞二维码','QR for the free trial'):preview.dataset.caption;
    big.textContent=expanded?big.dataset.default:big.dataset.code;
  };
  open.onclick=async()=>{
    if(!flight||dialog.open)return;
    reset();
    const version=generation;
    dialog.showModal();
    details.textContent=t('正在绘制挑战卡…','Drawing your card…');
    try{
      const png=await poster(flight);
      if(!dialog.open||version!==generation)return;
      url=URL.createObjectURL(png);
      preview.src=url;
      preview.alt=flight.won?t('本次用时 '+flight.time+' 秒的挑战卡','Challenge card showing '+flight.time+' seconds'):t('22.41 秒挑战邀请','Invitation to beat 22.41 seconds');
      preview.dataset.caption=preview.alt;
      save.href=url;
      save.hidden=preview.hidden=big.hidden=false;
      if(window.File&&navigator.canShare&&navigator.share){
        file=new File([png],save.download,{type:'image/png'});
        try{send.hidden=!navigator.canShare({files:[file]});}catch(e){send.hidden=true}
      }
      details.textContent=t('只在本机生成。二维码仅包含试玩网址。','Made on your device. The QR contains just the trial link.');
    }catch(e){
      details.textContent=t('当前浏览器无法绘制挑战卡。你仍可分享文字和网址。','This browser could not draw the card. You can still share the text and link.');
    }
  };
  send.onclick=async()=>{
    if(!file||send.hidden)return;
    try{await navigator.share({files:[file],url:link,title:document.title})}
    catch(e){if(e.name!=='AbortError')details.textContent=t('可以先保存图片，再分享。','Save the image first to share it.')}
  };
  close.onclick=()=>dialog.close();
  dialog.addEventListener('close',reset);
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
})();