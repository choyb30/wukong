import json
# distance from a turn after n frames: slows to a stop and starts again gently
M=10
def ease(n):return n*n/(2*M) if n<M else n-M/2
def leg(a,b):
  D=abs(b-a);T=D+M;s=1 if b>a else -1;o=[]   # steps from a to b, easing both ends
  for n in range(T):
    d=ease(n) if n<=T/2 else D-ease(T-n)
    o.append(round(a+s*d,4))
  return o
S=leg(1,174)+leg(174,152)+leg(152,174)+leg(174,1)
U=sorted(set(S));json.dump({'S':[U.index(x) for x in S],'U':U},open('seq.json','w'));print(len(S),len(U),len(S)/24,S[:14],S[178:190])
