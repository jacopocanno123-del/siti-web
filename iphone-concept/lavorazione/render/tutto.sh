cd /tmp/claude-0/s/784014492903/scratchpad/bl
O="0 59 30 15 45 $(seq 0 4 59) $(seq 2 4 59) $(seq 1 2 59)"
export SALTA=1 FILI=4
v/bin/python scena.py largo 1920 36 $PWD/fl2 $O > fl.log 2>&1
v/bin/python scena.py alto 860 40 $PWD/fa2 $O > fa.log 2>&1
