import numpy as np, json, sys, os
B=os.environ.get('LIPS_DIR','lips-work')
from sklearn.neural_network import MLPClassifier
H=int(sys.argv[1]) if len(sys.argv)>1 else 32
D=np.fromfile(os.path.join(B,'corp/train.bin'),'<f4').reshape(-1,57); X=D[:,:56]; y=D[:,56].astype(int); print(np.bincount(y))
m=X.mean(0); s=1/(X.std(0)+1e-3); rng=np.random.default_rng(1); cap=60000; idx=[]
for c in range(9):
    i=np.where(y==c)[0]; idx.append(rng.permutation(i)[:cap] if len(i)>cap else np.concatenate([i,rng.choice(i,min(cap,len(i)*2)-len(i))]))
i=rng.permutation(np.concatenate(idx)); n=MLPClassifier((H,),batch_size=512,learning_rate_init=2e-3,max_iter=14,alpha=1e-3,early_stopping=False,verbose=False,random_state=2).fit((X[i]-m)*s,y[i])
print('loss',n.loss_)
q=lambda a:[float('%.4g'%v) for v in np.asarray(a).reshape(-1)]
json.dump({'h':H,'m':q(m),'s':q(s),'w1':q(n.coefs_[0].T),'b1':q(n.intercepts_[0]),'w2':q(n.coefs_[1].T),'b2':q(n.intercepts_[1])},open(os.path.join(B,'net.json'),'w'))
