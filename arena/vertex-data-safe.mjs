// Babylon VertexData includes a bound enumerable _applyTo. Copy only actual
// static mesh fields, never Object.assign/spread its instance internals.
const channels={positions:3,normals:3,tangents:4,colors:4,uvs:2,uvs2:2,uvs3:2,uvs4:2,uvs5:2,uvs6:2};
export function copyStaticVertexData(B,source,override={}){
 if(source.matricesIndices?.length||source.matricesWeights?.length)throw Error('not a static vertex source');
 const data=new B.VertexData(),n=(override.positions??source.positions)?.length/3;
 if(!Number.isInteger(n)||n<1)throw Error('invalid static vertex source');
 for(const [k,stride] of Object.entries(channels)){const v=Object.hasOwn(override,k)?override[k]:source[k];if(v==null)continue;if(v.length!==n*stride)throw Error('invalid static channel '+k);data[k]=v;}
 const I=override.indices??source.indices;if(!I?.length||I.length%3||I.some(i=>!Number.isInteger(i)||i<0||i>=n))throw Error('invalid source index');data.indices=I;
 return data;
}
