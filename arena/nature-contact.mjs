// Baked contact lighting only. Actual moving shadows remain native.
export function contactProfile(asset){
 if(['grass','flower'].includes(asset))return [[.07,.09,.75,.57,'#30453524'],[0,0,.42,.32,'#24382c4a']];
 if(['sakura','maple','pine','bamboo'].includes(asset))return [[.12,.16,1.28,1.06,'#44543d38'],[0,0,.54,.47,'#293b2b75']];
 if(['bush','cedar','vermilion'].includes(asset))return [[.1,.15,1.25,1.02,'#344b3838'],[0,0,.87,.72,'#203b3285']];
 return [[.22,.25,1.44,1.12,'#35493c46'],[0,0,1.05,.82,'#253b328e']];
}
