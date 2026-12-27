# all sheets at once, in the scratch folder
H=$(dirname "$0");for k in m1 m2 m3 m4 m5 m6 m7 w8;do echo $k;done | xargs -P4 -I{} sh -c "python3 $H/pack2.py {} > pack-{}.txt"
grep -h match pack-*.txt | sort -t' ' -k3 | head -8
