// Read-only live Babylon geometry ownership, exact attributes; no silent omission.
export function vertexKinds(mesh){
 const g=mesh.geometry??mesh.sourceMesh?.geometry;
 if(!g)throw Error('native geometry owner missing '+mesh.name);
 const viaBuffers=typeof g.getVertexBuffers==='function'?g.getVertexBuffers():null;
 const viaKinds=typeof g.getVerticesDataKinds==='function'?g.getVerticesDataKinds():null;
 const a=viaBuffers?Object.keys(viaBuffers).sort():null,b=Array.isArray(viaKinds)?viaKinds.slice().sort():null;
 if(a&&b&&JSON.stringify(a)!==JSON.stringify(b))throw Error('native attribute API mismatch '+mesh.name);
 const kinds=a??b;
 if(!kinds?.includes('position')||!kinds.includes('normal'))throw Error('native position/normal witness missing '+mesh.name);
 for(const k of kinds)if(!g.isVerticesDataPresent(k))throw Error('native attribute missing '+k+' '+mesh.name);
 return kinds;
}
