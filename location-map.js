(() => {
  'use strict';
  const params=new URLSearchParams(location.hash.slice(1));
  const lat=Number(params.get('lat')),lng=Number(params.get('lng'));
  const message=document.getElementById('message');
  if(!params.has('lat')||!params.has('lng')||!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>85||Math.abs(lng)>180){message.hidden=false;message.textContent='No valid location received.';return;}
  if(typeof L==='undefined'){message.hidden=false;message.textContent='Map could not load. Use Open map below.';return;}
  const map=L.map('map',{scrollWheelZoom:false}).setView([lat,lng],15);
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>'}).addTo(map);
  tiles.on('tileerror',()=>{message.hidden=false;message.textContent='Some map tiles could not load. Use Open map below.';});
  tiles.on('load',()=>{if(document.querySelector('.leaflet-tile-loaded'))message.hidden=true;});
  const icon=L.divIcon({className:'red-pin',iconSize:[32,42],iconAnchor:[16,42],html:'<svg viewBox="0 0 32 42" width="32" height="42" role="img" aria-label="Red location marker"><path d="M16 1C7.7 1 1 7.7 1 16c0 10 15 25 15 25s15-15 15-25C31 7.7 24.3 1 16 1Z" fill="#dc2626" stroke="#fff" stroke-width="2"/><circle cx="16" cy="16" r="5.5" fill="#fff"/></svg>'});
  L.marker([lat,lng],{icon,keyboard:true,title:'Last shared location',alt:'Red location marker'}).addTo(map);
})();
