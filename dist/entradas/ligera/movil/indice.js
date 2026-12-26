/* Generado por taller/movil-fotos.cjs. Índice de las tomas originales desde 0. */
window.mediosES=(()=>{
 const m=Object.fromEntries("e0051 e0063 e0071 e0083 e0093 e0103 e0113 e0123 e0131 e0141 e0151 e0313 e0321 e0331 e0342 e0352 e0362 e0372 e0381 e0394 e0403 e0413 e0421 e0434 e0442 e0451 e0476 e0481 e0493 e0505 e0512 e0521 e0531 e0545 e0555 m0013 m0023 m0033 m0043 m0054 m0061 m0072 m0084 m0092 m0102 m0114 m0123 m0133 m0141 m0152 m0163 m0171 m0184 m0193 m0202 m0211 m0223 m0231 m0242 m0251 m0262 m0274 m0283 m0291 m0302 m0312 m0322 m0331".split(' ').map(s=>[(s[0]==='e'?'esc-':'mov-')+s.slice(1,4),+s.slice(4)]))
 const previas=new Set(["esc-005","esc-006","esc-008","esc-010","esc-011","esc-012","esc-013","esc-014","esc-021","esc-028","esc-031","esc-039","esc-042","esc-044","esc-045","esc-052","esc-053","mov-001","mov-002","mov-003","mov-007","mov-008","mov-009","mov-010","mov-011","mov-013","mov-015"]),tomas={"esc-006-1":"esc-006-02","esc-006-2":"esc-006-03","esc-008-1":"esc-008-02","esc-008-2":"esc-008-03","esc-009-1":"esc-009-02","esc-011-1":"esc-011-02","esc-012-2":"esc-012-03","esc-031-1":"esc-031-02","esc-031-2":"esc-031-03","esc-034-1":"esc-034-02","esc-036-1":"esc-036-02","esc-039-1":"esc-039-02","esc-039-2":"esc-039-03","esc-039-3":"esc-039-04","esc-040-1":"esc-040-02","esc-040-2":"esc-040-03","esc-041-1":"esc-041-02","esc-041-2":"esc-041-03","esc-044-1":"esc-044-03","mov-001-2":"mov-001-03","mov-002-1":"mov-002-02","mov-002-2":"mov-002-03","mov-007-1":"mov-007-02","mov-008-1":"mov-008-02","mov-008-2":"mov-008-03","mov-008-3":"mov-008-04","mov-009-1":"mov-009-01","mov-010-1":"mov-010-02","mov-011-1":"mov-011-02","mov-011-2":"mov-011-03","mov-011-3":"mov-011-04","mov-015-1":"mov-015-04"},originales={"mov-001":"archivo/mov-001-01","mov-002":"archivo/mov-002-01","mov-008":"archivo/mov-008-01","mov-009-1":"archivo/mov-009-01","mov-010":"archivo/mov-010-01","mov-011":"archivo/mov-011-01","mov-013":"archivo/mov-013-01"}
 const completas=Object.fromEntries((window.coleccion||[]).filter(o=>o.foto.startsWith('../assets/arc-')||o.ref==='mov-006').map(o=>[o.ref,o]))
 // La toma de detalle anterior queda en segundo lugar.
 m['mov-006']=2
 completas['mov-006-1']={mini:'ligera/archivo/mov-006.webp',foto:'../archivo/mov-006-01.webp'}
 const pase=new Set(["circle","figure","wire","arcs","corrugated"])
 const k=(r,i)=>i?r+'-'+i:r
 return {num:r=>m[r]||1,es3d:r=>!!m[r],
  mini(r,i=0){const id=k(r,i);return completas[id]?.mini||'ligera/'+(tomas[id]?'fotos/'+tomas[id]:previas.has(id)?'archivo/'+id:'movil/mini/'+id)+'.webp'},
  foto(r,i=0){const id=k(r,i);return completas[id]?.foto||(originales[id]?'../'+originales[id]:'ligera/movil/foto/'+id)+'.webp'},
  pase:n=>'ligera/'+(pase.has(n)?'archivo/'+(n.startsWith('retrato-')?n:'hero-work-'+n+'-real-neutral-v3'):'movil/pase/'+n)+'.webp'}
})()
