# recover the six studio cameras from landmarks shared between views
import numpy as np, json
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Rt
C={'a1':('sd',130,290,2.969),'a2':('sd',760,290,2.969),'a3':('sd',1200,290,3.1667),'a4':('fr',370,180,2.695),'a5':('fl',220,130,2.48),'a6':('fl',900,130,2.48),'b1':('rl',200,120,2.049),'b2':('rl',800,120,1.889),'b3':('hr',200,120,2.049),'b4':('hr',850,150,2.073),'b5':('rr',370,180,2.18)}
V=['sd','fr','fl','rl','hr','rr']
# name: (kind, [(img,X,Y,sign)])  sign -1 = the car's right-hand twin
L={
'hubF':[('a1',1095,1075,1),('a6',853,1405,1),('b1',227,1063,1),('b3',427,826,1)],'hubR':[('a3',618,1125,1),('b1',986,1157,1),('b4',493,1332,1)],
'crest0':[('a4',1590,1033,1),('a5',930,1058,1)],'cam0':[('b5',1285,905,1),('b2',1086,850,1)],
'wsLow':[('a1',1765,507,1),('a4',513,592,-1),('a6',957,686,1),('b3',776,596,1)],'wsTop':[('a2',405,152,1),('a4',820,137,-1),('a6',950,295,1),('a5',1492,302,-1),('b3',1128,427,1)],
'rwTop':[('b2',34,245,1),('b2',818,250,-1),('b5',705,97,1),('b4',465,572,1),('b4',832,287,-1)],'rwLow':[('b2',293,440,1),('b2',1167,433,-1),('b4',926,880,1),('b4',1283,557,-1),('b5',620,350,1)],
'lidLamp':[('b2',206,650,1),('b4',1025,1166,1),('b5',302,615,1),('a3',1350,622,1)],'lidGr':[('a3',1260,478,1),('b4',1088,985,1),('b5',598,447,1)],
'tlTip':[('a3',1093,648,1),('b4',819,1157,1),('b2',3,665,1)],
'refA':[('b5',140,1172,1),('b2',115,1085,1),('a3',1412,1085,1)],'refB':[('b5',413,1126,1),('b2',433,1038,1),('a3',1645,1018,1),('b4',1237,1437,1)],
'blA':[('b5',75,1382,1),('b1',1145,1357,1),('a3',1092,1290,1),('b4',758,1537,1)],'blB':[('b5',103,1382,1),('b1',1275,1350,1),('a3',1305,1268,1),('b4',905,1563,1)],
'psO':[('b5',319,963,1),('b2',353,914,1),('b4',1205,1376,1),('a3',1632,893,1)],'psI':[('b5',838,968,1),('b2',766,906,1),('b2',1353,887,-1)],
'plA':[('b5',913,925,1),('b2',822,873,1),('b2',1308,860,-1)],'plB':[('b5',915,1089,1),('b2',825,997,1),('b2',1310,976,-1)],
'drF':[('a1',1700,1182,1),('b1',395,1173,1),('b3',722,987,1)],'drT':[('a2',1127,475,1),('b1',872,577,1),('b4',116,760,1)],
'hnF':[('a2',868,692,1),('b1',673,787,1),('a6',1477,897,1),('b3',1250,935,1)],'hnR':[('a2',1115,657,1),('b1',760,750,1),('b3',1392,965,1)],
'mkF':[('a1',577,832,1),('a4',130,1077,-1),('a6',592,1119,1)],'spT':[('a2',1178,190,1),('b1',1026,307,1),('b4',212,563,1)],'spB':[('a2',1098,462,1),('b1',880,572,1),('b4',105,750,1)],
'sillS':[('a1',1523,1190,1),('b1',318,1172,1),('b3',621,972,1)],'sillB':[('b1',332,1237,1),('b3',631,1007,1)],'sillR':[('b1',822,1322,1),('b4',235,1342,1)],
'fbA':[('a1',357,1236,1),('a4',227,1740,-1),('a6',360,1693,1)],'fbB':[('a4',80,1718,-1),('a6',693,1666,1)],
'fsO':[('a4',285,1270,-1),('a6',275,1287,1),('a1',301,938,1),('a5',75,1220,-1)],'fsI':[('a4',1078,1310,-1),('a5',1169,1304,1),('a5',435,1276,-1)],
'hdC':[('a4',932,1125,-1),('a5',422,1115,-1),('a5',1378,1150,1)],'inC':[('a4',832,1450,-1),('a5',322,1380,-1),('a5',1420,1428,1)],
'miA':[('a4',1088,1460,-1),('a5',458,1402,-1),('a5',1174,1432,1)],'miB':[('a4',1088,1685,-1),('a5',470,1583,-1),('a5',1186,1618,1)],
'exh':[('b5',682,1315,1),('b2',660,1178,1),('b2',1455,1137,-1)]}
N=list(L); obs=[]
for i,n in enumerate(N):
    for im,X,Y,s in L[n]:
        v,x0,y0,k=C[im]; x=x0+X/k; y=y0+Y/k; obs.append((V.index(v),i,s,x,y))
        if v=='fr' or v=='rr':
            if not n.endswith('0') and v in('fr','rr'): obs.append((V.index(v),i,-s,1920-x,y))
obs=np.array(obs)
# initial: camera position guesses
P0={'sd':(9,1,0),'fr':(0,1,8),'fl':(4,1.2,7),'rl':(4,1.2,-7),'hr':(6,4,-5),'rr':(0,1,-8)}
def look(p,t=(0,.6,0)):
    p=np.array(p,float);z=np.array(t)-p;z/=np.linalg.norm(z);x=np.cross(z,[0,1,0]);x/=np.linalg.norm(x);y=np.cross(z,x);return Rt.from_matrix(np.stack([x,y,z])).as_rotvec()  # x right,y down,z fwd
cam0=np.concatenate([np.r_[look(P0[v]),P0[v],np.log(2900)] for v in V])
def x3(p):
    X=p[42:].reshape(-1,3).copy();
    for i,n in enumerate(N):
        if n.endswith('0'):X[i,0]=0
    return X
def proj(p,obs):
    X=x3(p)[obs[:,1].astype(int)]*np.c_[obs[:,2],np.ones(len(obs)),np.ones(len(obs))]; c=p[:42].reshape(6,7)[obs[:,0].astype(int)]
    R=Rt.from_rotvec(c[:,:3]);q=R.apply(X-c[:,3:6]);f=np.exp(c[:,6]);return np.c_[960+f*q[:,0]/q[:,2],540+f*q[:,1]/q[:,2]]
def res(p,w=1):
    r=(proj(p,obs)-obs[:,3:5]).ravel();X=x3(p);h=X[N.index('hubF')],X[N.index('hubR')]
    pr=[(h[0][2]-1.225)*3000,(h[1][2]+1.225)*3000,(h[0][1]-.337)*1500,(h[1][1]-.352)*1500];c=p[:42].reshape(6,7)
    return np.r_[r,pr,c[1,3]*300,c[5,3]*300,(X.ravel()-X0.ravel())*.2]
X0=np.zeros((len(N),3));g={'hubF':(.85,.34,1.2),'hubR':(.88,.35,-1.2)}
for i,n in enumerate(N): 
    im=[C[o[0]][0] for o in L[n]];front=('fl' in im or 'fr' in im) and 'rl' not in im
    X0[i]=g.get(n,(.6,.6,1.8 if front else (-1.8 if 'rr' in im else 0)))
p=np.r_[cam0,X0.ravel()]
for ls in (30,3): 
    s=least_squares(res,p,loss='soft_l1',f_scale=ls,max_nfev=400,x_scale='jac');p=s.x
e=np.linalg.norm(proj(p,obs)-obs[:,3:5],axis=1);print('cost',s.cost,'median px',np.median(e),'p90',np.percentile(e,90))
for v in range(6):
    c=p[7*v:7*v+7];print(V[v],'pos',np.round(c[3:6],3),'f',round(np.exp(c[6]),1),'err',round(np.median(e[obs[:,0]==v]),2))
X=x3(p)
for i,n in enumerate(N):print(n,np.round(X[i],3),np.round(e[obs[:,1]==i],1))
np.savez('cams.npz',cams=p[:42].reshape(6,7),X=X,names=N)
