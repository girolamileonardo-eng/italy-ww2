import {livrea} from './livree.js';
// misure delle carrozzerie
export const FORME={
 sport:{L:4.5,W:2.02,H:1.2,r:.37,pa:1.32,pp:-1.45,cint:.8,nero:1},
 berl:{L:4.72,W:1.88,H:1.44,r:.36,pa:1.42,pp:-1.42,cint:.95,coda:.42,par:.1,str:.03},
 ammi:{L:5.08,W:1.94,H:1.48,r:.38,pa:1.55,pp:-1.55,cint:.98,coda:.4,par:.05,str:.03},
 suv:{L:4.7,W:1.97,H:1.7,r:.43,pa:1.42,pp:-1.4,cint:1.14,coda:.7,par:.12,str:.02,nero:1},
 polizia:{L:4.72,W:1.88,H:1.44,r:.36,pa:1.42,pp:-1.42,cint:.95,coda:.42,par:.1,str:.03,liv:o=>livrea('ps',o)},
 automed:{L:4.7,W:1.97,H:1.7,r:.43,pa:1.42,pp:-1.4,cint:1.14,coda:.7,par:.12,str:.02,liv:o=>livrea('am',o)},
 ps_suv:{L:4.7,W:1.97,H:1.7,r:.43,pa:1.42,pp:-1.4,cint:1.14,coda:.7,par:.12,str:.02,liv:o=>livrea('ps',o)},
 cc_berl:{L:4.72,W:1.88,H:1.44,r:.36,pa:1.42,pp:-1.42,cint:.95,coda:.42,par:.1,str:.03,liv:o=>livrea('cc',o)},
 cc_suv:{L:4.7,W:1.97,H:1.7,r:.43,pa:1.42,pp:-1.4,cint:1.14,coda:.7,par:.12,str:.02,liv:o=>livrea('cc',o)},
 cc_city:{L:3.65,W:1.69,H:1.5,r:.325,pa:1.17,pp:-1.17,cint:.93,coda:.8,par:.25,str:.03,liv:o=>livrea('cc',o)},
 fam:{L:4.62,W:1.84,H:1.49,r:.355,pa:1.4,pp:-1.36,cint:.96,coda:.72,par:.15,str:.02},
 city:{L:3.65,W:1.69,H:1.5,r:.325,pa:1.17,pp:-1.17,cint:.93,coda:.8,par:.25,str:.03}};
