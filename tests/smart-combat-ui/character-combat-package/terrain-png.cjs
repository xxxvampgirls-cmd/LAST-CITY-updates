const {deflateSync}=require('node:zlib');
const table=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0});
function crc(b){let c=0xffffffff;for(const v of b)c=table[(c^v)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function chunk(type,data){const body=Buffer.concat([Buffer.from(type,'ascii'),data]),h=Buffer.alloc(4),tail=Buffer.alloc(4);h.writeUInt32BE(data.length);tail.writeUInt32BE(crc(body));return Buffer.concat([h,body,tail]);}
function encodeRGBA(raw,W,H){if(!Number.isSafeInteger(W)||!Number.isSafeInteger(H)||W<1||H<1||W>2048||H>2048||raw.length!==W*H*4)throw Error('RGBA dimensions');const header=Buffer.alloc(13);header.writeUInt32BE(W);header.writeUInt32BE(H,4);header[8]=8;header[9]=6;const scan=Buffer.alloc(H*(W*4+1));for(let y=0;y<H;y++)raw.copy(scan,y*(W*4+1)+1,y*W*4,(y+1)*W*4);return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(scan,{level:6})),chunk('IEND',Buffer.alloc(0))]);}
module.exports={encodeRGBA};
